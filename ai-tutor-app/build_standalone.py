#!/usr/bin/env python3
"""Generate standalone.html: a single self-contained file with data/styles/script
inlined, so it can be opened directly (file://) with no local server -- useful for
phones, email, or anywhere python3 -m http.server isn't practical.

Run this after editing data/*.json, styles.css, or app.js to regenerate it:

    python3 build_standalone.py

It is a build step only -- index.html + data/*.json remain the source of truth.
"""
import json
import re
from pathlib import Path

APP_DIR = Path(__file__).parent
REPO_BLOB_BASE = "https://github.com/Whitetiger77/ai-agents-for-beginners/blob/main/"


def load_json(name):
    return json.loads((APP_DIR / "data" / name).read_text())


def absolutize_course_urls(courses_data):
    """Standalone builds may be opened from anywhere (not next to the repo), so
    internal lesson links need to be absolute GitHub URLs instead of relative
    ../NN-lesson/README.md paths."""
    data = json.loads(json.dumps(courses_data))  # deep copy
    for course in data["courses"]:
        if not course["external"] and course["url"].startswith("../"):
            course["url"] = REPO_BLOB_BASE + course["url"][len("../"):]
    return data


def main():
    models = load_json("models.json")
    courses = absolutize_course_urls(load_json("courses.json"))
    videos = load_json("videos.json")

    styles = (APP_DIR / "styles.css").read_text()
    app_js = (APP_DIR / "app.js").read_text()
    index_html = (APP_DIR / "index.html").read_text()

    data_script = (
        "<script>\nwindow.__AI_TUTOR_DATA__ = "
        + json.dumps({"models": models, "courses": courses, "videos": videos})
        + ";\n</script>"
    )

    out = index_html
    out = out.replace(
        '<link rel="stylesheet" href="styles.css">',
        f"<style>\n{styles}\n</style>",
    )
    out = out.replace(
        '<script src="app.js"></script>',
        f"{data_script}\n<script>\n{app_js}\n</script>",
    )
    out = re.sub(
        r"<title>AI Tutor</title>",
        "<title>AI Tutor (standalone)</title>",
        out,
    )
    # This build has no data/ directory alongside it, so the footer's relative
    # link to the parent repo README won't resolve -- point it at GitHub instead.
    out = out.replace(
        '<a href="../README.md">AI Agents for Beginners</a>',
        f'<a href="{REPO_BLOB_BASE}README.md">AI Agents for Beginners</a>',
    )

    out_path = APP_DIR / "standalone.html"
    out_path.write_text(out)
    print(f"Wrote {out_path} ({out_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
