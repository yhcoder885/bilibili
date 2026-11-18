"""Play the shared-water ending through the UI. Requires Playwright and Chromium."""
from pathlib import Path
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import argparse
import shutil
from playwright.sync_api import expect, sync_playwright


@contextmanager
def game_url(explicit_url):
    if explicit_url:
        yield explicit_url
        return

    class SilentHandler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    root = Path(__file__).resolve().parents[1]
    handler = partial(SilentHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def play(page):
    dialog = page.locator("#dialog")
    action = lambda name: page.locator(f'[data-act="{name}"]')
    state = lambda: page.evaluate("Game.load()")
    expect(page.locator("#location-name")).to_have_text("泵站前哨")
    page.keyboard.press("e")
    expect(action("handover")).to_be_visible()

    def destination(site):
        if page.locator("#overlay").is_visible():
            page.keyboard.press("Escape")
        page.keyboard.press("m")
        page.locator(f'[data-pin="{site}"]').click()
        page.locator(f'[data-go="{site}"]').click()
        expect(dialog).to_have_attribute("data-kind", "site", timeout=30000)
        expected = page.evaluate("(id) => World.siteById[id].name", site)
        expect(page.locator("#dialog-title")).to_have_text(expected)

    def instrument(name, value):
        action(name).click()
        panel = page.locator(".ash-instrument")
        expect(panel).to_be_visible()
        panel.locator(".ai-submit").click()
        expect(panel.locator(".ai-feedback")).to_have_attribute("data-state", "error")
        if name in ("radio", "prime"):
            slider = panel.locator("input")
            slider.focus()
            slider.press("Home")
            for _ in range(value):
                slider.press("ArrowRight")
        else:
            panel.locator(".ai-choices button").nth(value).click()
        panel.locator(".ai-submit").click()
        expect(dialog).to_have_attribute("data-kind", "site")
        assert state()["flags"][name] is True

    action("handover").click()
    page.locator('[data-go="station"]').click()
    expect(action("radio")).to_be_visible(timeout=15000)
    instrument("radio", 7)
    page.reload()
    assert state()["flags"]["radio"]
    destination("spring")
    action("sample").click()
    destination("grove")
    action("trace").click()
    action("forage").click()
    destination("station")
    instrument("compare", 2)
    destination("yard")
    action("manifest").click()
    action("salvage").click()
    destination("greenhouse")
    action("testimony").click()
    action("mend").click()
    destination("clinic")
    action("register").click()
    action("deliver").click()
    destination("relay")
    instrument("tune", 0)
    destination("sluice")
    action("ferry").click()
    action("gauge").click()
    assert page.evaluate("Game.objective(Game.load()).targetId") == "grove"
    destination("grove")
    action("cut").click()
    page.keyboard.press("Escape")
    page.keyboard.press("c")
    page.locator('[data-craft="filter"]').click()
    assert state()["bag"]["filter"] == 1
    page.keyboard.press("Escape")
    page.keyboard.press("1")
    page.keyboard.press("2")
    destination("station")
    instrument("prime", 6)
    destination("camp")
    action("rest").click()
    action("rollcall").click()
    destination("sluice")
    expect(action("share")).to_be_enabled()
    action("share").click()
    expect(dialog).to_have_attribute("data-kind", "ending")
    assert state()["endingId"] == "share"
    page.get_by_role("button", name="回到河口，自由巡护").click()
    page.reload()
    page.keyboard.press("j")
    page.locator('[data-sub="log"]').click()
    expect(page.locator(".record h4").first).to_have_text("轮到你时，灯亮着")
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    page.locator('[data-open="reset"]').click()
    page.get_by_role("button", name="保留当前进度").click()
    assert state()["endingId"] == "share"
    print("Desktop: six chapters, four instruments (with retries), both side quests, crafting, supplies, rescue-free travel, shared ending and reload passed.")


def mobile(page, screenshots):
    expect(page.locator("#touch-pad")).to_be_visible()
    if screenshots:
        page.screenshot(path=str(screenshots / "mobile.png"))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("#interact").tap()
    page.locator('[data-act="handover"]').tap()
    page.locator('[data-go="station"]').tap()
    page.locator('[data-act="radio"]').tap(timeout=15000)
    expect(page.locator(".ai-submit")).to_be_visible()
    for _ in range(5):
        page.get_by_role("button", name="升高频率").tap()
    page.locator(".ai-submit").tap()
    assert page.evaluate("Game.load().flags.radio")
    page.locator("#close").tap()
    page.locator("#minimap-open").tap()
    page.locator('[data-pin="grove"]').tap()
    expect(page.locator('[data-go="grove"]')).to_be_visible()
    page.locator("#close").tap()
    page.locator("[data-bag]").tap()
    page.locator('[data-sub="craft"]').tap()
    expect(page.locator('[data-craft="filter"]')).to_be_disabled()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print("Touch: portrait layout, map, station approach, tuner, inventory and unavailable recipe passed.")


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--url", help="Use an existing server. The default starts a local server.")
    args.add_argument("--chromium", default=shutil.which("chromium") or shutil.which("google-chrome"))
    args.add_argument("--screenshots", type=Path)
    options = args.parse_args()
    errors = []
    with game_url(options.url) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=options.chromium, args=["--no-sandbox"])
        if options.screenshots:
            options.screenshots.mkdir(parents=True, exist_ok=True)
        for touch in [False, True]:
            context = browser.new_context(viewport={"width": 390 if touch else 1440, "height": 844 if touch else 900}, has_touch=touch, is_mobile=touch)
            page = context.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("requestfailed", lambda request: errors.append(request.url))
            page.goto(url)
            expect(page.locator("#slot-0")).to_be_visible()
            if touch:
                mobile(page, options.screenshots)
            else:
                if options.screenshots:
                    page.screenshot(path=str(options.screenshots / "field.png"))
                play(page)
            context.close()
        browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
