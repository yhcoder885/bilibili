"""Measure visible motion in the running game and check its reduced-motion stills."""

import argparse
import base64
import io
from pathlib import Path
import shutil
import numpy as np
from PIL import Image
from playwright.sync_api import expect, sync_playwright
from verify_game import serve_offline


def frame(page):
    raw = page.locator("#world").evaluate("c => c.toDataURL().split(',')[1]")
    return np.asarray(
        Image.open(io.BytesIO(base64.b64decode(raw))).convert("RGB"), dtype=np.int16
    )


def inspect(page, name, area, min_changes):
    samples = []
    for _ in range(5):
        samples.append(frame(page))
        page.wait_for_timeout(360)
    regions = np.maximum.reduce(
        [np.abs(s - samples[0]).max(axis=2) for s in samples[1:]]
    )
    x, y, w, h = area
    moving = np.count_nonzero(regions[y : y + h, x : x + w] > 8)
    assert moving >= min_changes, (name, moving, min_changes)
    page.locator("#motion").click()
    expect(page.locator("#motion")).to_have_attribute("aria-pressed", "true")
    page.wait_for_timeout(200)
    still = frame(page)
    page.wait_for_timeout(430)
    assert np.array_equal(still, frame(page)), name + " moves in reduced-motion mode"
    page.locator("#motion").click()
    print(
        f"{name}: {moving:,} pixels visibly changed in the subject area; reduced-motion capture remained steady."
    )


def cross(page, k):
    page.locator("[data-spot=" + k + "]").click()
    page.get_by_role("button", name="沿砖墙绕行 · 9 分钟").click()
    page.wait_for_timeout(250)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        context = browser.new_context(
            viewport={"width": 1280, "height": 800},
            offline=True,
            reduced_motion="no-preference",
        )
        page = context.new_page()
        errors = []
        network = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        url = "http://cinder.test/"
        serve_offline(page, args.html, url, network)
        page.goto(url)
        expect(page.locator("#loading")).to_be_hidden()
        inspect(page, "brickworks", (95, 22, 315, 140), 2900)
        cross(page, "shop")
        inspect(page, "workshop", (143, 12, 328, 190), 2000)
        cross(page, "street")
        cross(page, "shaft")
        inspect(page, "shaft", (228, 68, 140, 135), 2500)
        assert not network, network
        assert not errors, errors
        print("Three scenes ran offline without network requests or runtime errors.")
        browser.close()
