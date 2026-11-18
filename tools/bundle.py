"""Pack the game and all its art into a standalone HTML file using the standard library."""
import argparse
import base64
import json
import mimetypes
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[1]


def inline_script(match):
    source = (ROOT / match[1]).read_text(encoding="utf-8")
    return '<script>\n' + re.sub(r'</script', lambda _: r'<\/script', source, flags=re.I) + '\n</script>'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination HTML file, outside the source files")
    path = parser.parse_args().output.resolve()
    if path == ROOT / "index.html" or path.suffix.lower() != ".html":
        parser.error("Use a separate .html file for the standalone version.")
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    page = re.sub(r'<link\s+rel="stylesheet"\s+href="style\.css"\s*/?>',
                  lambda _: '<style>\n' + (ROOT / "style.css").read_text(encoding="utf-8") + '\n</style>', page)
    page = re.sub(r'<script\s+src="([\w.-]+\.js)"\s*>\s*</script>', inline_script, page)
    if re.search(r'<script\s+src=|<link\s+rel="stylesheet"', page):
        parser.error("An asset reference still needs to be bundled.")
    media = {}
    for asset in sorted((ROOT / "assets").rglob("*")):
        if not asset.is_file() or asset.suffix.lower() not in {".mp3", ".webp", ".png", ".ogg"}:
            continue
        key = asset.relative_to(ROOT).as_posix()
        mime = mimetypes.guess_type(key)[0] or "application/octet-stream"
        media[key] = "data:" + mime + ";base64," + base64.b64encode(asset.read_bytes()).decode("ascii")
    media_script = "<script>globalThis.ASHTIDE_MEDIA=" + json.dumps(media, separators=(",", ":")) + ";</script>"
    page = page.replace("<script>", media_script + "<script>", 1)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(page, encoding="utf-8")
    print(f"{path} ({path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
