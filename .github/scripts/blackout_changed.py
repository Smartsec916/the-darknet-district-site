"""Print the GitHub Actions output for Blackout's checks, comparing two Git trees."""
import json
import subprocess
import sys


PATHS = (
    "blackout-protocol/", "static/blackout-protocol/", "tools/blackout-tesana/",
    "exports/blackout-protocol-*.zip", "blackout_api.py",
    "firebase-auth.js", "static/firebase-auth.js", "district-identity.js", "static/district-identity.js",
    "identity_api.py", "server.py", "site-return.js", "static/site-return.js",
    "games-list.html", "static/games-list.html",
    "void-runner/district-arcade.js", "void-runner/achievements.js",
    "package.json", "package-lock.json", "requirements-void-runner.txt",
    "tools/assets/build-pages.cjs", "tools/assets/game-asset-policy.cjs", "tools/assets/mirror-pages-r2.cjs",
    "tests/serve-modern.cjs", "tests/*blackout*", "tests/test_identity_api.py",
    ".github/workflows/tests.yml", ".github/workflows/pages.yml", ".github/workflows/r2-browser-mirror.yml",
    ".github/scripts/blackout_changed.py",
)
MANIFEST = "void-runner/asset-manifest.json"


def asset_entries(revision):
    if not subprocess.check_output(["git", "ls-tree", revision, "--", MANIFEST]):
        return {}
    manifest = json.loads(subprocess.check_output(["git", "show", f"{revision}:{MANIFEST}"]))
    return {path: entry for path, entry in manifest.items() if path.startswith("blackout-protocol/")}


def needs_checks(base, head):
    # --no-renames includes deletions and both sides of a rename in the comparison.
    changed = subprocess.check_output([
        "git", "diff", "--no-renames", "--name-only", "-z", base, head, "--", *PATHS, MANIFEST
    ]).split(b"\0")
    files = set(filter(None, changed))
    if files - {MANIFEST.encode()}:
        return True
    return bool(files) and asset_entries(base) != asset_entries(head)


if __name__ == "__main__":
    print("blackout=" + str(needs_checks(*sys.argv[1:])).lower())
