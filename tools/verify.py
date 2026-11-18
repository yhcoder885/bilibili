"""Play the voyage in Chromium and verify its persistent world changes."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]

def play(page, mobile):
    click = lambda selector: page.locator(selector).click(timeout=5000)
    def spot(name):
        click(f'[data-spot="{name}"]')
    def position(title):
        expect(page.locator("h1")).to_have_text(title)
        expect(page.locator("#travel-shade")).not_to_have_class("on")
        page.locator("#art").evaluate("art => art.decode()")
    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('tidemark.v1.voyage'))")

    position("白沙渡口")
    page.keyboard.press("m")
    expect(page.locator('[data-go="pump"]')).to_be_disabled()
    page.keyboard.press("Escape")
    spot("locker")
    click("#take-locker-fuse")
    click("#take-locker-filter")
    click("#leave")
    page.keyboard.press("b")
    click('[data-item="2"]')
    click("#stash")
    assert state()["cache"]["ferry"] == ["fuse"]
    click('[data-cache="0"]')
    page.keyboard.press("Escape")

    spot("board")
    position("粤渡三号")
    spot("engine")
    click("#take-engine-tin")
    click("#leave")
    assert len(state()["bag"]) == 5
    spot("chart")
    expect(page.locator("#panel")).to_contain_text("156.425")
    click("#leave")
    page.reload()
    position("粤渡三号")
    assert state()["flags"]["chart"]

    spot("radio")
    click("#transmit")
    expect(page.locator("#panel")).to_contain_text("没有回音")
    click("#higher")
    click("#higher")
    click("#transmit")
    expect(page.locator("#panel")).to_contain_text("还是看不见")
    click("#leave")
    spot("passage")
    click("#to-pump")
    click("#wait-tide")
    position("西汊泵房")
    spot("breaker")
    expect(page.locator("#panel")).to_contain_text("锁扣")
    click("#leave")
    spot("valve")
    click("#turn")
    click("#leave")
    spot("breaker")
    click("#install")
    click("#energize")
    expect(page.locator("#panel")).to_contain_text("保护器弹开")
    for branch in range(3):
        click(f"#circuit-{branch}")
    click("#energize")
    click("#leave")
    assert state()["flags"]["power"]
    assert "fuse" not in state()["bag"]

    spot("back")
    click("#cross")
    position("粤渡三号")
    spot("radio")
    click("#transmit")
    click("#meet" if mobile else "#guide")
    position("白沙渡口")
    assert state()["flags"]["ending"] == ("接船人" if mobile else "守灯人")
    spot("moored")
    expect(page.locator("#panel")).to_contain_text("江上有回音")
    click("#leave")
    page.reload()
    expect(page.locator("#goal")).to_have_text("穗禾已经靠岸")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:4173")
    parser.add_argument("--standalone", type=Path, help="Test an embedded HTML file with network disabled")
    parser.add_argument("--mobile", action="store_true")
    parser.add_argument("--chromium", default=shutil.which("chromium"))
    options = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=options.chromium)
        page = browser.new_page(viewport={"width": 390 if options.mobile else 1440,
                                         "height": 844 if options.mobile else 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        if options.standalone:
            body = options.standalone.read_bytes()
            document = "http://tidemark.test/"
            def offline(route):
                if route.request.url == document:
                    route.fulfill(content_type="text/html; charset=utf-8", body=body)
                else:
                    errors.append("External resource request: " + route.request.url)
                    route.abort()
            page.context.route("**/*", offline)
            page.context.set_offline(True)
            page.goto(document)
        else:
            page.goto(options.url)
        play(page, options.mobile)
        browser.close()
        assert not errors, errors
        print("Verified exploration, inventory, tide crossing, circuit protection, radio tuning, ending and reload.")

if __name__ == "__main__":
    main()
