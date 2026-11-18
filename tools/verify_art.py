"""Exercise native-pixel hit regions and inspect the affected render layers."""

import argparse
import shutil
from playwright.sync_api import expect, sync_playwright


def sample(page, box):
    """Hash a native-pixel region and count the pixels showing the plate below."""
    return page.locator("#scene-fx").evaluate(
        """(canvas, box) => {
          const pixels=canvas.getContext("2d").getImageData(...box).data;
          let hash=2166136261, clear=0;
          for (let i=0; i<pixels.length; i++) {
            hash=Math.imul(hash ^ pixels[i],16777619);
            if(i%4===3 && pixels[i]===0) clear++;
          }
          return {hash:hash>>>0,clear};
        }""",
        box,
    )


def at(page, x, y):
    layer = page.locator("#hotspots").bounding_box()
    page.mouse.click(
        layer["x"] + layer["width"] * x / 512, layer["y"] + layer["height"] * y / 288
    )


def run(page):
    click = lambda selector: page.locator(selector).click()
    page.keyboard.press("h")
    page.wait_for_timeout(250)
    hull = sample(page, [421, 124, 40, 15])
    at(page, 15, 129)
    expect(page.locator("#panel-title")).to_have_text("渡口值班柜")
    page.wait_for_timeout(220)
    upper, lower = [11, 140, 14, 9], [12, 156, 15, 9]
    filled = sample(page, upper)
    cotton = sample(page, lower)
    click("#take-locker-fuse")
    page.wait_for_timeout(220)
    assert sample(page, upper) != filled
    assert sample(page, lower) == cotton
    assert sample(page, [421, 124, 40, 15]) == hull
    click("#leave")
    at(page, 257, 192)
    expect(page.locator("h1")).to_have_text("粤渡三号")
    expect(page.locator("#travel-shade")).not_to_have_class("on")
    at(page, 407, 158)
    knob = page.locator("#tune-knob")
    knob.focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    expect(knob).to_have_attribute("aria-valuetext", "156.425 MHz")
    click("#leave")
    click("[data-spot=passage]")
    click("#to-pump")
    click("#cross")
    expect(page.locator("h1")).to_have_text("西汊泵房")
    expect(page.locator("#travel-shade")).not_to_have_class("on")
    pool = [155, 180, 30, 62]
    full = sample(page, pool)["clear"]
    click("[data-spot=valve]")
    click("#turn")
    page.wait_for_timeout(1250)
    middle = sample(page, pool)["clear"]
    page.wait_for_timeout(2000)
    dry = sample(page, pool)["clear"]
    assert full < middle < dry, (full, middle, dry)
    page.reload()
    page.wait_for_timeout(320)
    assert sample(page, pool)["clear"] == dry
    print(
        f"Verified the two shelf items independently, hull continuity, object picking, tuning and progressive drain ({full} → {middle} → {dry} exposed pixels)."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:4173")
    parser.add_argument("--chromium", default=shutil.which("chromium"))
    opt = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=opt.chromium)
        page = browser.new_page(
            viewport={"width": 1440, "height": 900}, reduced_motion="no-preference"
        )
        page.goto(opt.url)
        run(page)
        browser.close()
