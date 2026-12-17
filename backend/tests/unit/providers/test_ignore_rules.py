"""The .gitignore patterns a linked folder uses."""

from app.providers.workspace.ignore_rules import IgnoreRules

RULES = IgnoreRules("# build\n*.log\nsecret/\n/out\ndocs/*.tmp\n!keep.log\n")


def test_names_and_globs_match_anywhere() -> None:
    assert RULES.ignored("app.log", is_dir=False)
    assert RULES.ignored("src/deep/app.log", is_dir=False)
    assert not RULES.ignored("app.py", is_dir=False)


def test_folder_rules_match_only_folders() -> None:
    assert RULES.ignored("src/secret", is_dir=True)
    assert not RULES.ignored("src/secret", is_dir=False)


def test_anchored_rules_match_from_the_root() -> None:
    assert RULES.ignored("out", is_dir=True)
    assert RULES.ignored("docs/a.tmp", is_dir=False)
    assert not RULES.ignored("src/docs/a.tmp", is_dir=False)


def test_negation_does_not_bring_files_back() -> None:
    assert RULES.ignored("keep.log", is_dir=False)
