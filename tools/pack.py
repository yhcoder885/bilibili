"""Embed the game, its native pixel art, and synthesizer in a single offline HTML."""

import argparse
import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def pack(destination):
    html = (ROOT / "index.html").read_text()
    images = {
        p.relative_to(ROOT).as_posix(): "data:image/png;base64,"
        + base64.b64encode(p.read_bytes()).decode("ascii")
        for p in sorted((ROOT / "art").glob("*.png"))
    }
    css = (ROOT / "src/style.css").read_text()
    html, count = re.subn(
        r'<link\b[^>]*href="src/style\.css"[^>]*>',
        lambda _: "<style>" + css + "</style>",
        html,
    )
    if count != 1:
        raise ValueError("Expected one game stylesheet")
    imports = re.compile(r'<script\b[^>]*src="([^"]+)"[^>]*>\s*</script>')
    scripts = imports.findall(html)
    if not scripts:
        raise ValueError("Game scripts are missing")
    html = imports.sub("", html)
    code = "window.EmbeddedArt = " + json.dumps(images, separators=(",", ":")) + ";\n"
    code += "\n".join((ROOT / script).read_text() for script in scripts)
    html = html.replace("</body>", "<script>\n" + code + "\n</script>\n</body>")
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text("\n".join(line.rstrip() for line in html.splitlines()) + "\n")
    print(f"{destination} ({destination.stat().st_size:,} bytes, {len(images)} images)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "file", nargs="?", type=Path, default=ROOT / "release/CinderDistrict.html"
    )
    pack(parser.parse_args().file)
