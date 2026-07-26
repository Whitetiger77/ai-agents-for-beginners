#!/usr/bin/env python3
"""
Convert all lesson notebooks to HTML for easy sharing.

Usage:
  python export_notebooks.py                  # English notebooks only -> html_export/
  python export_notebooks.py --output ./docs  # Custom output directory
  python export_notebooks.py --translations   # Include all translated notebooks
  python export_notebooks.py --format pdf     # Export as PDF instead (requires Chromium)
"""

import argparse
import subprocess
import sys
from pathlib import Path


def find_notebooks(root: Path, include_translations: bool) -> list[Path]:
    pattern = "**/code_samples/*.ipynb"
    notebooks = [
        p for p in root.glob(pattern)
        if "-backup" not in p.name
        and (include_translations or not p.parts[len(root.parts):][0].startswith("translations"))
    ]
    return sorted(notebooks)


def convert(notebook: Path, output_dir: Path, fmt: str, root: Path) -> tuple[bool, str]:
    # Mirror the source directory structure under output_dir
    relative = notebook.parent.relative_to(root)
    dest = output_dir / relative
    dest.mkdir(parents=True, exist_ok=True)

    def run(extra_flags: list[str] = []) -> subprocess.CompletedProcess:
        cmd = [
            sys.executable, "-m", "jupyter", "nbconvert",
            "--to", fmt,
            "--output-dir", str(dest),
            *extra_flags,
            str(notebook),
        ]
        if fmt == "webpdf":
            cmd.append("--no-input")
        return subprocess.run(cmd, capture_output=True, text=True)

    result = run()
    if result.returncode == 0:
        return True, ""

    # Fallback: strip saved outputs (fixes corrupted widget state errors)
    result2 = run(["--clear-output"])
    if result2.returncode == 0:
        return True, "(outputs cleared due to widget error)"

    return False, result.stderr.strip().splitlines()[-1] if result.stderr else "unknown error"


def main():
    parser = argparse.ArgumentParser(description="Export notebooks to HTML or PDF")
    parser.add_argument("--output", default="html_export", help="Output directory (default: html_export)")
    parser.add_argument("--translations", action="store_true", help="Include translated notebooks")
    parser.add_argument("--format", choices=["html", "webpdf", "markdown"], default="html",
                        help="Output format (default: html)")
    args = parser.parse_args()

    root = Path(__file__).parent
    output_dir = Path(args.output)
    notebooks = find_notebooks(root, args.translations)

    if not notebooks:
        print("No notebooks found.")
        sys.exit(1)

    print(f"Found {len(notebooks)} notebooks. Exporting to '{output_dir}/' as {args.format}...\n")

    passed, failed = [], []
    for nb in notebooks:
        label = nb.relative_to(root)
        success, note = convert(nb, output_dir, args.format, root)
        if success:
            passed.append(label)
            suffix = f"  ({note})" if note else ""
            print(f"  [ok]   {label}{suffix}")
        else:
            failed.append((label, note))
            print(f"  [FAIL] {label}")

    print(f"\nDone: {len(passed)} converted, {len(failed)} failed.")
    if failed:
        print("\nFailed notebooks:")
        for path, reason in failed:
            print(f"  {path}")
            if reason:
                print(f"    {reason}")
        sys.exit(1)


if __name__ == "__main__":
    main()
