"""Exercise the delivered game through Chromium. Pass an HTML file path or URL."""

import argparse
import shutil
from pathlib import Path

from playwright.sync_api import Page, expect, sync_playwright


def button(page: Page, text: str):
    return page.locator("#d-body").get_by_role("button", name=text, exact=True)


def spot(page: Page, key: str):
    page.locator(f'#spots [data-spot="{key}"]').click()


def close_panel(page: Page):
    page.keyboard.press("Escape")
    expect(page.locator("#dialog")).not_to_be_visible()


def cross(page: Page, destination: str, detour: bool = False):
    spot(page, destination)
    button(page, "沿砖墙绕行 · 9 分钟" if detour else "穿过露天路段 · 5 分钟").click()


def state(page: Page):
    return page.evaluate("Game.state")


def play(page: Page, url: str, touch: bool):
    page.goto(url)
    expect(page.locator("#scene-name")).to_have_text("砖厂环线")
    expect(page.locator("#loading")).to_be_hidden()
    page.keyboard.press("h")
    bounds = page.locator("#field").bounding_box()
    x = bounds["x"] + 62 / 576 * bounds["width"]
    y = bounds["y"] + 194 / 324 * bounds["height"]
    if touch:
        page.touchscreen.tap(x, y)
    else:
        page.mouse.click(x, y)
    expect(page.locator("#d-title")).to_have_text("废线电车")
    icons = page.locator(".game-loot img")
    expect(icons).to_have_count(2)
    assert icons.evaluate_all(
        "async images => { await Promise.all(images.map(i => i.decode())); return images.every(i => i.naturalWidth > 0) }"
    )
    close_panel(page)
    page.keyboard.press("h")
    page.keyboard.press("1")
    button(page, "收下棉纱布").click()
    button(page, "收下带盖铁罐").click()
    close_panel(page)
    cross(page, "shop", detour=True)
    spot(page, "locker")
    button(page, "收下一罐净水").click()
    close_panel(page)
    spot(page, "lathe")
    button(page, "收下传动皮带").click()
    expect(page.locator(".game-feedback")).to_contain_text("背包已满")
    button(page, "查看背包").click()
    button(page, "就地存放带盖铁罐").click()
    assert state(page)["stash"]["shop"] == ["tin"]
    close_panel(page)
    spot(page, "lathe")
    button(page, "收下传动皮带").click()
    button(page, "查看背包").click()
    button(page, "蒙住口鼻").click()
    button(page, "饮用净水").click()
    button(page, "取回带盖铁罐 ×1").click()
    assert state(page)["wrap"] == 2
    assert state(page)["bag"].count("tin") == 2
    close_panel(page)
    spot(page, "locker")
    button(page, "用铁罐接水 · 4 分钟").click()
    assert "water" in state(page)["bag"]
    button(page, "查看背包").click()
    button(page, "就地存放带盖铁罐").click()
    close_panel(page)
    cross(page, "street")
    page.locator("#bag-open").click()
    expect(page.locator("#d-body")).to_contain_text("此处尚未存放物资")
    assert state(page)["stash"]["shop"] == ["tin"]
    close_panel(page)
    cross(page, "shaft")
    assert state(page)["wrap"] == 0
    spot(page, "shelter")
    button(page, "检查引风机").click()
    button(page, "装上传动皮带 · 5 分钟").click()
    button(page, "锁紧风闸").click()
    expect(page.locator(".game-feedback")).to_contain_text("55–70%")
    assert not state(page)["aligned"]
    slider = page.locator("#louver")
    if touch:
        slider.scroll_into_view_if_needed()
        bounds = slider.bounding_box()
        page.touchscreen.tap(
            bounds["x"] + bounds["width"] * 0.64, bounds["y"] + bounds["height"] / 2
        )
        assert 55 <= int(slider.input_value()) <= 70
    else:
        slider.focus()
        slider.press("End")
        for _ in range(35):
            slider.press("ArrowLeft")
        expect(slider).to_have_value("65")
    button(page, "锁紧风闸").click()
    assert state(page)["aligned"]
    close_panel(page)

    for control in ("markers", "motion", "sound"):
        page.locator("#" + control).click()
    saved_controls = {
        key: page.locator("#" + key).get_attribute("aria-pressed")
        for key in ("markers", "motion", "sound")
    }
    snapshot = state(page)
    page.reload()
    expect(page.locator("#scene-name")).to_have_text("三号风井")
    assert state(page) == snapshot
    for key, setting in saved_controls.items():
        expect(page.locator("#" + key)).to_have_attribute("aria-pressed", setting)
    page.keyboard.press("h")
    spot(page, "shelter")
    button(page, "进入隔间过夜").click()
    expect(page.locator("#d-title")).to_have_text("风机响了一夜")
    assert state(page)["ending"] and state(page)["shelteredOnce"]
    page.reload()
    expect(page.locator("#condition")).to_have_text("安睡")
    spot(page, "shelter")
    button(page, "次日继续探索").click()
    assert state(page)["day"] == 2 and not state(page)["ending"]
    page.keyboard.press("j")
    expect(page.locator(".game-log")).to_contain_text("在灰暴抵达前")
    close_panel(page)

    # Keep crossing in real weather until dust exhausts the player.
    for _ in range(18):
        destination = "shop" if state(page)["scene"] == "street" else "street"
        cross(page, destination)
        if page.locator("#dialog").is_visible():
            break
    expect(page.locator("#d-title")).to_have_text("喘一口气")
    button(page, "扶墙站起来").click()
    assert state(page)["scene"] == "shop" and state(page)["breath"] == 62

    # Wait beside the road through the warning time, then resume from shelter.
    spot(page, "street")
    for _ in range(55):
        if page.locator("#d-title").inner_text() == "风把街埋了":
            break
        button(page, "等一阵风 · 2 分钟").click()
    expect(page.locator("#d-title")).to_have_text("风把街埋了")
    button(page, "掀开油布").click()
    assert state(page)["day"] == 3 and state(page)["installed"]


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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", help="game HTML path or HTTP(S) URL")
    parser.add_argument(
        "--mobile", action="store_true", help="exercise a narrow touch viewport"
    )
    source = parser.parse_args()
    embedded = "://" not in source.game
    url = "http://cinder.test/" if embedded else source.game
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        viewport = (
            {"width": 390, "height": 844}
            if source.mobile
            else {"width": 1440, "height": 950}
        )
        page = browser.new_page(
            viewport=viewport, has_touch=source.mobile, is_mobile=source.mobile
        )
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        if embedded:
            serve_offline(page, Path(source.game), url, errors)
        try:
            play(page, url, touch=source.mobile)
            assert not errors, errors
            print(
                "Passed exploration, inventory, weather, shelter, save/reload, recovery and storm."
            )
        finally:
            browser.close()


if __name__ == "__main__":
    main()
