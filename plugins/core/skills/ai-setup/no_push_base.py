#!/usr/bin/env python3
"""Blocks a `git push` to the base branch before Claude runs it. PreToolUse hook on Bash.

Usage: no_push_base.py <base branch>. This stops the pushes Claude normally
writes; a branch rule on the git host is the real guard. Self-check:
test_no_push_base.py.
"""

import json
import re
import shlex
import subprocess
import sys

SEPARATORS = {"&&", "||", ";", "|", "&", "(", ")"}
TAKES_VALUE = {"-o", "--push-option", "--repo", "--receive-pack", "--exec"}


def segments(command: str) -> list[list[str]]:
    """Splits a shell command into its simple commands, as word lists."""
    lex = shlex.shlex(command.replace("\n", ";"), posix=True, punctuation_chars=True)
    lex.whitespace_split = True
    out: list[list[str]] = [[]]
    skip = False
    for word in lex:
        if skip:
            skip = False
        elif word in SEPARATORS or set(word) <= set(";&|()"):
            out.append([])
        elif set(word) <= set(
            "<>&"
        ):  # a redirect: drop it, its target and its fd number
            if out[-1] and out[-1][-1].isdigit():
                out[-1].pop()
            skip = True
        else:
            out[-1].append(word)
    return [s for s in out if s]


def push_args(words: list[str]) -> list[str] | None:
    """The words after `git [options] push`, or None if this is not a push."""
    if "git" not in words:
        return None
    rest = words[words.index("git") + 1 :]
    while rest and rest[0].startswith("-"):
        rest = rest[2:] if rest[0] in ("-C", "-c") else rest[1:]
    return rest[1:] if rest[:1] == ["push"] else None


def targets(args: list[str], branch: str, base: str) -> list[str]:
    """The branches a push writes to."""
    words = iter(args)
    plain = []
    for arg in words:
        if arg in ("--all", "--mirror"):
            return [base]
        if arg in TAKES_VALUE:
            next(words, None)
        elif not arg.startswith("-"):
            plain.append(arg)
    refspecs = plain[1:]  # the first plain word is the remote
    if not refspecs:
        return [branch]
    out = []
    for spec in refspecs:
        dst = spec.split(":")[-1].lstrip("+").removeprefix("refs/heads/")
        out.append(branch if dst == "HEAD" else dst)
    return out


def blocked(command: str, branch: str, base: str) -> bool:
    try:
        parts = segments(command)
    except ValueError:  # unbalanced quotes: block only if it looks like a push
        return bool(re.search(r"\bgit\b.*\bpush\b", command))
    for words in parts:
        args = push_args(words)
        if args is not None and base in targets(args, branch, base):
            return True
    return False


def main() -> int:
    base = sys.argv[1]
    data = json.load(sys.stdin)
    command = data.get("tool_input", {}).get("command", "")
    if "push" not in command:
        return 0
    branch = subprocess.run(
        ["git", "branch", "--show-current"],
        cwd=data.get("cwd") or None,
        capture_output=True,
        text=True,
        check=False,
    ).stdout.strip()
    if blocked(command, branch, base):
        print(
            f"Blocked: changes reach {base} by pull request, never by a push. "
            "Push your own branch and open a pull request.",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
