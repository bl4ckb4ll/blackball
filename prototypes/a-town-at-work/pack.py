"""Build an offline HTML copy from the editable files next to this script."""
import base64
from pathlib import Path
import sys

SOURCE = Path(__file__).resolve().parent


def replace_once(page, marker, replacement):
    if page.count(marker) != 1:
        raise ValueError(f"Expected one occurrence of {marker}")
    return page.replace(marker, replacement, 1)


def build():
    page = (SOURCE / "index.html").read_text(encoding="utf-8")
    stylesheet = (SOURCE / "styles.css").read_text(encoding="utf-8")
    page = replace_once(page, '<link rel="stylesheet" href="styles.css">',
                        f"<style>\n{stylesheet}</style>")
    drawing = base64.b64encode((SOURCE / "scene.svg").read_bytes()).decode("ascii")
    page = replace_once(page, 'src="scene.svg"',
                        f'src="data:image/svg+xml;base64,{drawing}"')
    for script in ("delivery.js", "exploration.js", "scene.js", "app.js"):
        code = (SOURCE / script).read_text(encoding="utf-8")
        if "</script" in code.lower():
            raise ValueError(f"Script end tag in {script}")
        marker = f'  <script defer src="{script}"></script>\n'
        page = replace_once(page, marker, "")
        page = replace_once(page, "</body>",
                            f"<script>\n{code}</script>\n</body>")
    return page


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 pack.py OUTPUT.html")
    Path(sys.argv[1]).write_text(build(), encoding="utf-8")
