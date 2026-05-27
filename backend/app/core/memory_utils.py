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
    if obj in session:
        session.expunge(obj)


def clear_relationship_cache(obj: Any, *relationship_names: str) -> None:
    state = getattr(obj, '_sa_instance_state', None)
    if state is None:
        return

    for name in relationship_names:
        if name in state.dict:
            del state.dict[name]


def expire_relationships(session: Union[Session, AsyncSession], obj: Any, *relationship_names: str) -> None:
    for name in relationship_names:
        session.expire(obj, [name])


def make_weak_reference(obj: T, callback: Optional[Callable[[weakref.ref], None]] = None) -> weakref.ref:
    return weakref.ref(obj, callback)


def collect_garbage(generations: int = 2) -> int:
    return gc.collect(generations)


class WeakMethodRef:

    def __init__(self, method: Callable, callback: Optional[Callable] = None):
        try:
            # Try to get the underlying function and instance
            self._func_ref = weakref.ref(method.__func__)
            self._obj_ref = weakref.ref(method.__self__, callback)
        except AttributeError:
            # Not a bound method, just store a regular reference
            self._func_ref = weakref.ref(method)
            self._obj_ref = None

    def __call__(self) -> Optional[Callable]:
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

    # Override these in your model
    _parent_attr: str = 'parent'
    _children_attr: str = 'children'

    def get_ancestors(self, include_self: bool = False) -> list:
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
        ancestors = self.get_ancestors()
        return ancestors[-1] if ancestors else self

    def get_depth(self) -> int:
        return len(self.get_ancestors())


def cleanup_session_objects(session: Union[Session, AsyncSession]) -> None:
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
