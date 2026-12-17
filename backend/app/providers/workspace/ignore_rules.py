"""The simple .gitignore patterns: names, globs, folder-only (`dir/`), anchored (`/x`), `**`.

Negation (`!pattern`) is not supported: a negated line is skipped, so that file stays ignored.
"""

from fnmatch import fnmatchcase
from pathlib import PurePosixPath


def _rule(line: str) -> tuple[str, bool, bool] | None:
    """(pattern, folders only, anchored to the root), or None for blanks and comments."""
    line = line.strip()
    if not line or line.startswith(("#", "!")):
        return None
    folders_only = line.endswith("/")
    pattern = line.strip("/")
    anchored = line.startswith("/") or "/" in pattern
    return (pattern, folders_only, anchored) if pattern else None


class IgnoreRules:
    """Answers "is this path ignored?" for paths relative to the folder (forward slashes)."""

    def __init__(self, text: str = "") -> None:
        self._rules = [rule for line in text.splitlines() if (rule := _rule(line))]

    def ignored(self, relative: str, is_dir: bool) -> bool:
        """True if any rule matches the path (a folder rule matches only folders)."""
        return any(self._matches(rule, relative, is_dir) for rule in self._rules)

    @staticmethod
    def _matches(rule: tuple[str, bool, bool], relative: str, is_dir: bool) -> bool:
        pattern, folders_only, anchored = rule
        if folders_only and not is_dir:
            return False
        if anchored:
            return fnmatchcase(relative, pattern) or fnmatchcase(relative, pattern + "/**")
        return fnmatchcase(PurePosixPath(relative).name, pattern)
