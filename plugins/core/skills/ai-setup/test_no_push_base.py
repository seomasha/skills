"""Tests for no_push_base.py. Run: python3 -m unittest discover -s .claude/hooks"""

import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from no_push_base import blocked

HOOK = pathlib.Path(__file__).parent / "no_push_base.py"


class Blocked(unittest.TestCase):
    def test_pushes_to_main_from_another_branch(self):
        for cmd in [
            "git push origin main",
            "git push origin HEAD:main",
            "git push origin +feat:main",
            "git push origin refs/heads/main",
            "git push origin --delete main",
            "git push --all origin",
            "git push --mirror origin",
            "git -C /tmp/x push origin main",
            "git add a.py && git push origin main",
            "cd repo; git push -u origin main",
            "git commit -m 'x'\ngit push origin main",
        ]:
            with self.subTest(cmd=cmd):
                self.assertTrue(blocked(cmd, "feat", "main"))

    def test_bare_push_while_on_main(self):
        for cmd in [
            "git push",
            "git push origin",
            "git push -u origin HEAD",
            "git push 2>&1",
            "git push origin 2>&1 | tail -3",
            "git push origin >/dev/null",
        ]:
            with self.subTest(cmd=cmd):
                self.assertTrue(blocked(cmd, "main", "main"))

    def test_other_commands_pass(self):
        for cmd, branch in [
            ("git push", "feat"),
            ("git push -u origin feat", "feat"),
            ("git push origin HEAD", "feat"),
            ("git push origin feature-main", "feat"),
            ("git push -u origin docs/x", "main"),
            ("git status", "main"),
            ("git pull --ff-only", "main"),
            ("echo 'git push origin main'", "feat"),
            ("git commit -m 'never push to main'", "main"),
        ]:
            with self.subTest(cmd=cmd, branch=branch):
                self.assertFalse(blocked(cmd, branch, "main"))

    def test_unreadable_command_with_a_push_is_blocked(self):
        self.assertTrue(blocked("git push origin 'main", "feat", "main"))

    def test_another_base_branch(self):
        self.assertTrue(blocked("git push origin master", "feat", "master"))
        self.assertTrue(blocked("git push", "master", "master"))
        self.assertTrue(blocked("git push --all origin", "feat", "master"))
        self.assertFalse(blocked("git push origin main", "feat", "master"))


class Hook(unittest.TestCase):
    """The hook end to end: stdin JSON in, exit 2 and a reason out."""

    def run_hook(self, command, cwd, base="main"):
        data = {"tool_name": "Bash", "tool_input": {"command": command}, "cwd": cwd}
        return subprocess.run(
            [sys.executable, str(HOOK), base],
            input=json.dumps(data),
            capture_output=True,
            check=False,
            text=True,
        )

    def test_reads_the_branch_from_cwd(self):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", "-b", "main", d], check=True)
            done = self.run_hook("git push", d)
            self.assertEqual(done.returncode, 2)
            self.assertIn("main", done.stderr)
            subprocess.run(["git", "-C", d, "switch", "-q", "-c", "feat"], check=True)
            self.assertEqual(self.run_hook("git push", d).returncode, 0)

    def test_base_comes_from_the_argument(self):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(["git", "init", "-q", "-b", "master", d], check=True)
            done = self.run_hook("git push", d, "master")
            self.assertEqual(done.returncode, 2)
            self.assertIn("master", done.stderr)
            self.assertEqual(self.run_hook("git push", d).returncode, 0)

    def test_no_command_passes(self):
        done = subprocess.run(
            [sys.executable, str(HOOK), "main"],
            input="{}",
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(done.returncode, 0)


if __name__ == "__main__":
    unittest.main()
