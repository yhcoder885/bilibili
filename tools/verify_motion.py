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
    page.locator("#pause").click()
    page.get_by_role("button", name="环境动态 · 开启").click()
    page.get_by_role("button", name="继续行动").click()
    page.wait_for_timeout(350)
    still = frame(page)[y : y + h, x : x + w].copy()
    page.wait_for_timeout(470)
    assert np.array_equal(still, frame(page)[y : y + h, x : x + w]), (
        name + " background moves in reduced-motion mode"
    )
    print(
        f"{name}: {moving:,} native pixels changed in the scenery. Reduced motion held the same region still."
    )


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
        # Cold-load each checkpoint so actor movement cannot mask scenery defects.
        for scene, area, minimum in [
            ("street", (95, 22, 315, 110), 2600),
            ("shop", (143, 12, 328, 135), 1100),
            ("shaft", (228, 68, 140, 135), 2500),
        ]:
            page.goto(url)
            page.evaluate(
                """scene => {
                localStorage.setItem('cinder-district.hunt.v1', JSON.stringify({scene}));
                localStorage.setItem('cinder-district.hunt.settings', JSON.stringify({reduced:false}));
            }""",
                scene,
            )
            page.reload()
            expect(page.locator("#loading")).to_be_hidden()
            page.wait_for_timeout(420)
            inspect(page, scene, area, minimum)
        assert not network, network
        assert not errors, errors
        print("Three scenes ran offline without network requests or runtime errors.")
        browser.close()
