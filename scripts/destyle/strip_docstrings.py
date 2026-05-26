from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import libcst as cst


ROUTER_DECORATORS = {
    "router.get", "router.post", "router.put",
    "router.patch", "router.delete", "router.options",
    "router.head",
    "app.get", "app.post", "app.put",
    "app.patch", "app.delete",
}


@dataclass
class DocstringHit:
    qualified_name: str


class _Finder(cst.CSTVisitor):
    def __init__(self) -> None:
        self.hits: list[DocstringHit] = []
        self._scope: list[str] = []

    def _is_router_decorated(self, node: cst.FunctionDef) -> bool:
        for dec in node.decorators:
            try:
                rendered = cst.Module(body=[]).code_for_node(dec.decorator)
            except Exception:
                continue
            for marker in ROUTER_DECORATORS:
                if rendered.startswith(marker):
                    return True
        return False

    def _has_docstring(self, node: cst.FunctionDef | cst.ClassDef) -> bool:
        body = node.body
        if not isinstance(body, cst.IndentedBlock):
            return False
        first = body.body[0] if body.body else None
        if not isinstance(first, cst.SimpleStatementLine):
            return False
        if not first.body or not isinstance(first.body[0], cst.Expr):
            return False
        val = first.body[0].value
        return isinstance(val, (cst.SimpleString, cst.ConcatenatedString))

    def visit_FunctionDef(self, node: cst.FunctionDef) -> bool:
        if self._is_router_decorated(node):
            self._scope.append(node.name.value)
            return True
        if self._has_docstring(node):
            qname = ".".join([*self._scope, node.name.value])
            self.hits.append(DocstringHit(qualified_name=qname))
        self._scope.append(node.name.value)
        return True

    def leave_FunctionDef(self, node: cst.FunctionDef) -> None:
        self._scope.pop()

    def visit_ClassDef(self, node: cst.ClassDef) -> bool:
        if self._has_docstring(node):
            qname = ".".join([*self._scope, node.name.value])
            self.hits.append(DocstringHit(qualified_name=qname))
        self._scope.append(node.name.value)
        return True

    def leave_ClassDef(self, node: cst.ClassDef) -> None:
        self._scope.pop()


def _is_excluded_path(file_path: str) -> bool:
    p = Path(file_path)
    parts = set(p.parts)
    if "migrations" in parts or "tests" in parts or "test" in parts:
        return True
    return p.name.startswith("test_")


def find_internal_docstrings(tree: cst.Module, file_path: str) -> list[DocstringHit]:
    if _is_excluded_path(file_path):
        return []
    finder = _Finder()
    tree.visit(finder)
    return finder.hits
