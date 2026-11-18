"""Drive the chase, touch controls and escape route in Chromium. Accepts an HTML file or URL."""

import argparse
import math
from pathlib import Path
import shutil
from playwright.sync_api import expect, sync_playwright
from record import Walker, snapshot


def serve_offline(page, file, url, errors):
    """Give the disconnected browser the local HTML as its only document."""
    body = file.read_bytes()

    def supply(route):
        if route.request.url == url and route.request.is_navigation_request():
            route.fulfill(content_type="text/html; charset=utf-8", body=body)
        else:
            errors.append("External resource requested: " + route.request.url)
            route.abort()

    page.context.route("**/*", supply)
    page.context.set_offline(True)


def open_game(page, url):
    page.goto(url)
    expect(page.locator("#loading")).to_be_hidden()
    page.wait_for_function("Game.mode==='play' && Game.elapsed>.3")


def hold_until(page, key, condition):
    page.keyboard.down(key)
    try:
        page.wait_for_function(condition, timeout=17000)
    finally:
        page.keyboard.up(key)


def touch_controls(page):
    session = page.context.new_cdp_session(page)

    def finger(selector, i, offset=0.5):
        box = page.locator(selector).bounding_box()
        return {
            "id": i,
            "x": box["x"] + box["width"] * offset,
            "y": box["y"] + box["height"] * 0.5,
        }

    def touch(kind, *contacts):
        session.send(
            "Input.dispatchTouchEvent", {"type": kind, "touchPoints": list(contacts)}
        )

    thumb = finger("#stick", 1, 0.94)
    evade = finger('[data-action="dodge"]', 2)
    start = snapshot(page)
    touch("touchStart", finger("#stick", 1))
    touch("touchMove", thumb)
    page.wait_for_function("Game.player.running")
    touch("touchStart", thumb, evade)
    page.wait_for_function("Game.player.dodging")
    touch("touchEnd", evade)
    page.wait_for_function("Game.player.running")
    touch("touchEnd")
    page.wait_for_function("!Game.player.running")
    end = snapshot(page)
    assert math.hypot(end["x"] - start["x"], end["y"] - start["y"]) > 25
    page.locator('[data-action="crouch"]').tap()
    page.wait_for_function("Game.player.crouch")
    page.locator('[data-action="crouch"]').tap()
    page.wait_for_function("!Game.player.crouch")


def fullscreen_pause(page):
    page.locator("#fullscreen").click()
    page.wait_for_function("document.fullscreenElement === document.documentElement")
    expect(page.locator("#fullscreen")).to_have_attribute("aria-pressed", "true")
    page.locator("#pause").click()
    expect(page.locator("#d-title")).to_have_text("喘口气")
    clock = page.evaluate("Game.elapsed")
    page.wait_for_timeout(260)
    assert page.evaluate("Game.elapsed") == clock
    page.keyboard.press("f")
    page.wait_for_function("!document.fullscreenElement")
    page.keyboard.press("Escape")
    page.wait_for_function("Game.mode === 'play'")
    expect(page.locator("#dialog")).not_to_be_visible()


def encounter(page):
    hold_until(page, "s", "Game.player.y>=280")
    page.keyboard.down("Shift")
    hold_until(page, "d", "Game.player.x>=395 || Game.hunter.mode==='chase'")
    page.keyboard.up("Shift")
    page.wait_for_function("Game.hunter.mode==='warn'", timeout=24000)
    hp = page.evaluate("Game.player.hp")
    page.keyboard.down("s")
    page.keyboard.press("Space")
    page.wait_for_function("Game.player.dodging && Game.player.stamina<80")
    page.wait_for_function("Game.hunter.mode==='recovery'")
    page.keyboard.up("s")
    assert page.evaluate("Game.player.hp") == hp
    page.keyboard.press("q")
    page.wait_for_function("Game.lure?.landed && Game.state.charges===1")
    page.wait_for_function("Game.hunter.mode==='search'")
    # Cross back into the patrol, then stand still to verify a committed strike can land.
    walker = Walker(page)
    walker.walk((420, 275), run=True)
    page.wait_for_function("Game.player.hp<2", timeout=30000)
    page.wait_for_function("Game.mode==='caught'", timeout=25000)
    page.get_by_role("button", name="从最近落脚点重试").click()
    page.wait_for_function("Game.mode==='play' && Game.player.hp===2")
    print(
        "Evaded a pounce, distracted the hound, took two hits and retried.", flush=True
    )


class TouchWalker(Walker):
    """Drive the same waypoints with real captured joystick gestures."""

    def __init__(self, page):
        super().__init__(page)
        self.session = page.context.new_cdp_session(page)

    def hold(self, keys=()):
        keys = set(keys)
        if keys == self.held:
            return
        dx = int("d" in keys) - int("a" in keys)
        dy = int("s" in keys) - int("w" in keys)
        length = math.hypot(dx, dy)
        if length:
            pad = self.page.locator("#stick").bounding_box()
            travel = pad["width"] * (0.46 if "Shift" in keys else 0.35)
            touch = {
                "id": 1,
                "x": pad["x"] + pad["width"] / 2 + dx * travel / length,
                "y": pad["y"] + pad["height"] / 2 + dy * travel / length,
            }
            kind = "touchMove" if self.held else "touchStart"
            self.session.send(
                "Input.dispatchTouchEvent", {"type": kind, "touchPoints": [touch]}
            )
        elif self.held:
            self.session.send(
                "Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}
            )
        self.held = keys

    def interact(self, target, point, completed, run=False):
        self.walk(target, point, run)
        self.page.locator('[data-action="interact"]').tap()
        self.page.wait_for_function(completed, timeout=6000)


def route(page, mobile):
    walker = TouchWalker(page) if mobile else Walker(page)
    walker.interact((104, 244), "wrap", "Game.state.charges===3")
    walker.interact((463, 211), "toShop", "Game.state.scene==='shop'", run=True)
    walker.interact((271, 238), "belt", "Game.state.belt", run=True)
    page.reload()
    page.wait_for_function(
        "Game.mode==='play' && Game.state.scene==='shop' && Game.state.belt"
    )
    walker.interact((99, 207), "toStreet", "Game.state.scene==='street'")
    walker.interact((337, 198), "toShaft", "Game.state.scene==='shaft'", run=True)
    walker.interact((219, 229), "fit", "Game.state.installed")
    page.wait_for_function("Game.gateLift>0 && Game.gateLift<1")
    walker.walk((449, 237), "gate", run=True)
    page.wait_for_function("Game.state.gateOpen")
    if mobile:
        page.locator('[data-action="interact"]').tap()
    else:
        page.keyboard.press("e")
    page.wait_for_function("Game.mode==='escaping'")
    page.wait_for_function("Game.mode==='won'")
    assert page.evaluate(
        "Game.state.ending && !Game.runnerVisible && Game.gateLift===0"
    )
    expect(page.locator("#d-title")).to_have_text("甩掉它了")
    page.reload()
    expect(page.locator("#d-title")).to_have_text("甩掉它了")
    page.get_by_role("button", name="再走一次").click()
    page.wait_for_function("Game.mode==='play' && Game.state.scene==='street'")
    assert not page.evaluate(
        "Game.state.belt || Game.state.installed || Game.state.ending"
    )
    print(
        "Traversed all rooms, saved/reloaded the belt, repaired the winch and escaped.",
        flush=True,
    )


def diverted_hound(page):
    walker = Walker(page)
    walker.walk((337, 198), "toShaft", run=True)
    page.keyboard.press("q")
    page.wait_for_function("Game.hunter.distraction>.9")
    before = page.evaluate("[Game.hunter.x, Game.hunter.y]")
    page.keyboard.press("e")
    page.wait_for_function("Game.state.scene==='shaft'")
    assert page.evaluate("!Game.hunter && !Game.incoming")
    walker.interact((85, 253), "toStreet", "Game.state.scene==='street'")
    after = page.evaluate("[Game.hunter.x,Game.hunter.y]")
    assert math.dist(before, after) < 24, (before, after)
    print(
        "The diverted hound stayed on the street while the player slipped into the shaft.",
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", help="game HTML path or HTTP(S) URL")
    parser.add_argument(
        "--mobile",
        action="store_true",
        help="exercise simultaneous touch and full screen on a narrow viewport",
    )
    source = parser.parse_args()
    embedded = "://" not in source.game
    url = "http://cinder.test/" if embedded else source.game
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        viewport = (
            {"width": 390, "height": 844}
            if source.mobile
            else {"width": 1280, "height": 800}
        )
        page = browser.new_page(
            viewport=viewport, has_touch=source.mobile, is_mobile=source.mobile
        )
        page.on("pageerror", lambda error: errors.append(str(error)))
        if embedded:
            serve_offline(page, Path(source.game), url, errors)
        open_game(page, url)
        if source.mobile:
            touch_controls(page)
        fullscreen_pause(page)
        if not source.mobile:
            encounter(page)
        route(page, source.mobile)
        if not source.mobile:
            diverted_hound(page)
        assert not errors, errors
        print(
            "Passed fullscreen, pause, controls and offline resource checks."
            if embedded
            else "Passed fullscreen, pause and controls."
        )
        browser.close()


if __name__ == "__main__":
    main()
