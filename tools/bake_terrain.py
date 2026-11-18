"""Bake the five static game backgrounds for faster loading on Android WebView."""
import argparse
import base64
import io
import shutil
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4173/')
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('google-chrome'))
    args = parser.parse_args()
    destination = Path(__file__).resolve().parents[1] / 'assets' / 'terrain'
    destination.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
        page = browser.new_page()
        page.goto(args.url)
        for region in page.evaluate('World.regions.map(r => r.id)'):
            data = page.evaluate("(id) => World.bakeTerrain(id).toDataURL('image/png').split(',')[1]", region)
            with Image.open(io.BytesIO(base64.b64decode(data))) as image:
                output = destination / (region + '.webp')
                image.save(output, lossless=True, method=5)
                print(f'{region}: {image.width} × {image.height}, {output.stat().st_size:,} bytes')
        browser.close()


if __name__ == '__main__':
    main()
