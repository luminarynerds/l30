# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Memory management utilities for preventing circular reference issues.

This module provides utilities for breaking circular references that can
prevent garbage collection, especially in SQLAlchemy models with
bidirectional relationships.
"""
import gc
import weakref
from typing import Any, Callable, Optional, TypeVar, Union

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session


T = TypeVar('T')


def detach_from_session(obj: Any, session: Union[Session, AsyncSession]) -> None:
    """
    Detach an object from its SQLAlchemy session to break reference cycles.

    This is useful when you need to hold a reference to an object after
    the session is closed, but don't want to keep the session alive.

    Args:
        obj: The SQLAlchemy model instance to detach
        session: The session to detach from
    """
    if obj in session:
        session.expunge(obj)


def clear_relationship_cache(obj: Any, *relationship_names: str) -> None:
    """
    Clear cached relationship data from an object to free memory.

    Use this when you're done using related objects and want to free
    the memory they're consuming.

    Args:
        obj: The SQLAlchemy model instance
        relationship_names: Names of relationships to clear
    """
    state = getattr(obj, '_sa_instance_state', None)
    if state is None:
        return

    for name in relationship_names:
        if name in state.dict:
            del state.dict[name]


def expire_relationships(session: Union[Session, AsyncSession], obj: Any, *relationship_names: str) -> None:
    """
    Expire specific relationships on an object, forcing re-query on next access.

    This is useful for breaking circular reference chains where objects
    hold references to each other through relationships.

    Args:
        session: The SQLAlchemy session
        obj: The model instance
        relationship_names: Names of relationships to expire
    """
    for name in relationship_names:
        session.expire(obj, [name])


def make_weak_reference(obj: T, callback: Optional[Callable[[weakref.ref], None]] = None) -> weakref.ref:
    """
    Create a weak reference to an object.

    Weak references don't prevent garbage collection, so they're useful
    for caches or parent references in tree structures.

    Args:
        obj: The object to create a weak reference to
        callback: Optional callback when the object is garbage collected

    Returns:
        A weak reference to the object
    """
    return weakref.ref(obj, callback)


def collect_garbage(generations: int = 2) -> int:
    """
    Force garbage collection to clean up circular references.

    Python's garbage collector handles circular references, but it runs
    at arbitrary times. Call this explicitly when you know you've created
    and discarded many objects with circular references.

    Args:
        generations: Number of generations to collect (0, 1, or 2)

    Returns:
        Number of unreachable objects found
    """
    return gc.collect(generations)


class WeakMethodRef:
    """
    A weak reference to a bound method.

    Normal weak references to bound methods don't work because the method
    object is recreated each time you access it. This class properly
    handles weak references to instance methods.
    """

    def __init__(self, method: Callable, callback: Optional[Callable] = None):
        """
        Create a weak reference to a bound method.

        Args:
            method: A bound method to create a weak reference to
            callback: Optional callback when the instance is garbage collected
        """
        try:
            # Try to get the underlying function and instance
            self._func_ref = weakref.ref(method.__func__)
            self._obj_ref = weakref.ref(method.__self__, callback)
        except AttributeError:
            # Not a bound method, just store a regular reference
            self._func_ref = weakref.ref(method)
            self._obj_ref = None

    def __call__(self) -> Optional[Callable]:
        """
        Get the method if the instance is still alive.

        Returns:
            The bound method, or None if the instance was garbage collected
        """
        if self._obj_ref is None:
            func = self._func_ref()
            return func

        obj = self._obj_ref()
        if obj is None:
            return None

        func = self._func_ref()
        if func is None:
            return None

        return func.__get__(obj, type(obj))


class TreeNodeMixin:
    """
    Mixin for tree-structured models that helps prevent circular references.

    Use this with SQLAlchemy models that have parent-child relationships.
    It provides helper methods to traverse the tree without creating
    unnecessary reference cycles.
    """

    # Override these in your model
    _parent_attr: str = 'parent'
    _children_attr: str = 'children'

    def get_ancestors(self, include_self: bool = False) -> list:
        """
        Get all ancestors of this node without creating circular references.

        Args:
            include_self: Whether to include this node in the result

        Returns:
            List of ancestor nodes from immediate parent to root
        """
        ancestors = []
        if include_self:
            ancestors.append(self)

        current = getattr(self, self._parent_attr, None)
        visited = {id(self)}  # Track visited nodes to prevent infinite loops

        while current is not None and id(current) not in visited:
            visited.add(id(current))
            ancestors.append(current)
            current = getattr(current, self._parent_attr, None)

        return ancestors

    def get_descendants(self, include_self: bool = False) -> list:
        """
        Get all descendants of this node using iteration to avoid deep recursion.

        Args:
            include_self: Whether to include this node in the result

        Returns:
            List of all descendant nodes
        """
        descendants = []
        if include_self:
            descendants.append(self)

        # Use a stack for iterative traversal
        stack = list(getattr(self, self._children_attr, []) or [])
        visited = {id(self)}

        while stack:
            node = stack.pop()
            if id(node) in visited:
                continue
            visited.add(id(node))
            descendants.append(node)
            children = getattr(node, self._children_attr, None)
            if children:
                stack.extend(children)

        return descendants

    def get_root(self) -> Any:
        """
        Get the root ancestor of this node.

        Returns:
            The root node (one with no parent)
        """
        ancestors = self.get_ancestors()
        return ancestors[-1] if ancestors else self

    def get_depth(self) -> int:
        """
        Get the depth of this node in the tree.

        Returns:
            Depth (0 for root nodes)
        """
        return len(self.get_ancestors())


def cleanup_session_objects(session: Union[Session, AsyncSession]) -> None:
    """
    Clean up all tracked objects in a session to help garbage collection.

    Call this when you're done with a session and want to ensure
    all objects are properly released.

    Args:
        session: The SQLAlchemy session to clean up
    """
    # Expire all objects to release their cached data
    session.expire_all()

    # Remove objects from the identity map
    session.expunge_all()


# Relationship configurations for lazy loading
# Use these as defaults for relationships that could cause circular references

LAZY_SELECT = 'select'  # Lazy load with SELECT statement
LAZY_JOINED = 'joined'  # Eager load with JOIN (use sparingly)
LAZY_SUBQUERY = 'subquery'  # Eager load with subquery
LAZY_SELECTIN = 'selectin'  # Load using SELECT IN
LAZY_RAISE = 'raise'  # Raise error if accessed without eager loading
LAZY_RAISE_ON_SQL = 'raise_on_sql'  # Raise only if it would emit SQL
LAZY_DYNAMIC = 'dynamic'  # Returns a Query object for further filtering
LAZY_NOLOAD = 'noload'  # Never load (for write-only relationships)
LAZY_WRITE_ONLY = 'write_only'  # SQLAlchemy 2.0 write-only relationship
