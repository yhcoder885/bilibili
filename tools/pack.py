"""Build a portable edition using only the Python standard library."""
import argparse
import base64
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

def pack(output):
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    scripts = re.findall(r'<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*</script>', source)
    source = re.sub(r'<script\b[^>]*\bsrc="[^"]+"[^>]*>\s*</script>', "", source)
    code = "\n".join((ROOT / path).read_text(encoding="utf-8") for path in scripts)
    for path in (ROOT / "assets").rglob("*.png"):
        key = path.relative_to(ROOT).as_posix()
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        code = code.replace(key, "data:image/png;base64," + data)
    source = re.sub(
        r'<link\b[^>]*href="src/style.css"[^>]*>',
        lambda _: "<style>" + (ROOT / "src/style.css").read_text(encoding="utf-8") + "</style>",
        source,
    )
    source = source.replace("</body>", "<script>" + code + "</script>\n</body>")
    source = "\n".join(line.rstrip() for line in source.splitlines()) + "\n"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(source, encoding="utf-8")
    print(f"{output} ({output.stat().st_size:,} bytes)")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination HTML file")
    pack(parser.parse_args().output)
