"""Record a real keyboard and multitouch playthrough, Chromium's composited frames, and stereo game audio.

Run the game over localhost, then run python tools/record.py.
Python needs Playwright. Chromium, ffmpeg and ffprobe must be on PATH.
"""

import argparse
import base64
import json
import math
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from playwright.sync_api import Page, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT, FPS = 1280, 800, 24

# The extra stereo destination receives exactly the signal sent to the speakers.
# This hook changes neither the game's visual output nor any gameplay state.
CAPTURE_SETUP = """
(() => {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...args) {
    const result = connect.call(this, destination, ...args);
    if (destination === this.context.destination && !window.galleryAudio) {
      const stream = this.context.createMediaStreamDestination();
      stream.channelCount = 2;
      connect.call(this, stream);
      window.galleryAudio = stream;
    }
    return result;
  };

})();
"""

START_RECORDING = """
() => {
  const stream = galleryAudio.stream;
  const mimeType = ['audio/webm;codecs=opus','audio/webm']
    .find(x => MediaRecorder.isTypeSupported(x));
  if (!mimeType) throw Error('Chromium needs WebM audio recording');
  const recorder = new MediaRecorder(stream, {
    mimeType, audioBitsPerSecond: 192000
  });
  // Serialize writes so a delayed browser-to-Python transfer cannot reorder packets.
  let pending = Promise.resolve();
  recorder.ondataavailable = event => {
    if (!event.data.size) return;
    pending = pending.then(() => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => resolve(reader.result.slice(reader.result.lastIndexOf(',') + 1));
      reader.readAsDataURL(event.data);
    })).then(encoded => window.galleryChunk(encoded));
  };
  window.endGalleryCapture = () => new Promise((resolve, reject) => {
    recorder.onerror = e => reject(e.error);
    recorder.onstop = () => pending.then(resolve, reject);
    recorder.stop();
  });
  window.galleryStart = performance.now();
  window.galleryEpoch = (performance.timeOrigin + window.galleryStart) / 1000;
  recorder.start(1000);
}
"""


def pause(page: Page, seconds: float):
    page.wait_for_timeout(round(seconds * 1000))


def snapshot(page: Page):
    return page.evaluate("""() => {
      const {state, player, hunter, mode} = Game;
      return {scene:state.scene, x:player.x, y:player.y, hp:player.hp, pose:player.pose,
        stamina:player.stamina, hunter:hunter && {x:hunter.x, y:hunter.y, mode:hunter.mode,
        timer:hunter.modeTime, fx:hunter.headingX, fy:hunter.headingY}, mode, near:Game.near()?.id, hidden:player.hidden,
        occluded:Game.cover?.id === "switchbox" && (!hunter || Terrain.blockSight(state.scene,hunter.x,hunter.y,player.x,player.y))};
    }""")


def mark(page: Page, label: str):
    seconds = page.evaluate("(performance.now() - window.galleryStart) / 1000")
    print(f"{seconds:5.1f}s  {label}", flush=True)


class Walker:
    """Follow passable floor waypoints exclusively by pressing real movement keys."""

    def __init__(self, page: Page):
        self.page = page
        self.held = set()

    def hold(self, keys=()):
        keys = set(keys)
        for key in self.held - keys:
            self.page.keyboard.up(key)
        for key in keys - self.held:
            self.page.keyboard.down(key)
        self.held = keys

    def walk(self, target, point=None, run=False, encounter=None, until=None):
        started = time.monotonic()
        p = self.page
        while time.monotonic() - started < 16:
            info = snapshot(p)
            if info["mode"] != "play":
                raise RuntimeError(f"Unable to walk to {target}: {info}")
            goal = target(info) if callable(target) else target
            dx, dy = goal[0] - info["x"], goal[1] - info["y"]
            if (
                (point and info["near"] == point)
                or (until and until(info))
                or (not point and not until and math.hypot(dx, dy) < 6)
            ):
                self.hold()
                return
            if encounter and encounter(info):
                continue
            if until and math.hypot(dx, dy) < 1.1:
                self.hold()
                pause(p, 0.065)
                continue
            waypoint = p.evaluate(
                """([scene,x,y,tx,ty]) => Terrain.steer(scene,x,y,tx,ty)""",
                [info["scene"], info["x"], info["y"], *goal],
            )
            dx, dy = waypoint["x"] - info["x"], (waypoint["y"] - info["y"]) / 0.60
            keys = set()
            if abs(dx) > abs(dy) * 0.38:
                keys.add("d" if dx > 0 else "a")
            if abs(dy) > abs(dx) * 0.38:
                keys.add("s" if dy > 0 else "w")
            if run and info["stamina"] > 22:
                keys.add("Shift")
            self.hold(keys)
            pause(p, 0.075)
        self.hold()
        raise RuntimeError(f"Floor route stalled at {snapshot(p)}, headed for {target}")

    def interact(self, target, point, completed, run=False, encounter=None):
        self.walk(target, point, run, encounter)
        self.page.keyboard.press("e")
        self.page.wait_for_function(completed, timeout=5000)


def start_game(page: Page, url: str):
    page.goto(url)
    page.wait_for_function("window.Game && window.Terrain && Game.player")
    expect(page.locator("#loading")).not_to_be_visible()
    # This is a normal pointer gesture and cannot affect a floor target.
    page.mouse.click(2, 2)
    dialog = page.locator("#dialog")
    if dialog.is_visible():
        dialog.locator("#d-actions button").first.click()
    sound = page.locator("#sound")
    if sound.get_attribute("aria-pressed") != "true":
        sound.click()
    page.mouse.click(2, 2)
    page.wait_for_function("window.galleryAudio")


def play(page: Page, url: str, out: Path, capture):
    start_game(page, url)
    walker = Walker(page)
    capture.start()
    mark(page, "Street approach")
    pause(page, 1.1)
    walker.interact((104, 244), "wrap", "Game.state.taken.includes('wrap')")
    page.keyboard.press("f")
    expect(page.locator("#fullscreen")).to_have_attribute("aria-pressed", "true")
    pause(page, 0.7)
    walker.walk((200, 270), run=True)
    page.screenshot(path=str(out / "00-street.png"))
    mark(page, "Entering hound patrol")

    # The hound commits its attack direction at the warning. Dodge across its line.
    saw_chase = False
    dodged = False

    def evade(info):
        nonlocal saw_chase, dodged
        hunter = info["hunter"]
        if not hunter:
            return False
        mode = hunter["mode"]
        if mode == "chase" and not saw_chase:
            mark(page, "Hound pursuit")
            saw_chase = True
        if mode == "warn" and 0.39 < hunter["timer"] < 0.80:
            dx, dy = info["x"] - hunter["x"], (info["y"] - hunter["y"]) / 0.60
            lateral = ("s" if info["y"] < 267 else "w") if abs(dx) > abs(dy) else "d"
            walker.hold([lateral])
            page.keyboard.press("Space")
            mark(page, "Dodge across pounce")
            pause(page, 0.08)
            if not dodged:
                page.screenshot(path=str(out / "05-pursuit.png"))
            pause(page, 0.42)
            dodged = True
            return True
        return False

    def patrol_front(info):
        h = info["hunter"]
        return (h["x"] + h["fx"] * 40, h["y"] + h["fy"] * 24)

    walker.walk(patrol_front, run=True, encounter=evade, until=lambda info: dodged)

    # Regroup behind the rail switch cabinet during the recovery window.
    def shelter_side(info):
        h = info["hunter"]
        return page.evaluate(
            """([px,py,hx,hy]) => {
          const sites = [];
          for (let x=305; x<383; x+=4) for (let y=232; y<271; y+=4) {
            const floor = Terrain.move("street",x,y,0,0);
            if (floor.x === x && floor.y === y && Terrain.coverAt("street",x,y)?.id==="switchbox" &&
                Terrain.blockSight("street",hx,hy,x,y))
              sites.push([x,y, Math.hypot(px-x,(py-y)/0.6)]);
          }
          sites.sort((a,b)=>a[2]-b[2]); return sites[0]?.slice(0,2) || [315,253];
        }""",
            [info["x"], info["y"], h["x"], h["y"]],
        )

    walker.walk(
        shelter_side, run=True, encounter=evade, until=lambda info: info["occluded"]
    )
    page.keyboard.press("c")
    page.wait_for_function("Game.player.hidden", timeout=2500)
    mark(page, "Crouching behind switch cabinet")
    pause(page, 1.6)
    page.keyboard.press("c")
    walker.interact(
        (463, 211), "toShop", "Game.state.scene === 'shop'", encounter=evade
    )
    mark(page, "Workshop")
    pause(page, 1.2)
    walker.walk((271, 238), "belt")
    page.screenshot(path=str(out / "01-workshop.png"))
    page.keyboard.press("e")
    page.wait_for_function("Game.state.belt", timeout=5000)
    pause(page, 1.0)
    walker.interact((99, 207), "toStreet", "Game.state.scene === 'street'")
    mark(page, "Return crossing")
    walker.walk((366, 241), run=True, encounter=evade)
    page.keyboard.press("q")
    mark(page, "Throw decoy")
    pause(page, 0.7)
    walker.interact(
        (337, 198), "toShaft", "Game.state.scene === 'shaft'", encounter=evade
    )
    mark(page, "Vent shaft")
    walker.interact((219, 229), "fit", "Game.state.installed", encounter=evade)
    pause(page, 1.1)
    page.screenshot(path=str(out / "02-windshaft.png"))
    walker.walk((449, 237), "gate", encounter=evade)
    page.wait_for_function("Game.state.gateOpen", timeout=6500)
    page.keyboard.press("e")
    page.wait_for_function("Game.mode === 'won'", timeout=3000)
    mark(page, "Shelter")
    pause(page, 1.4)
    page.get_by_role("button", name="看一眼风井").click()
    pause(page, 1.2)
    page.screenshot(path=str(out / "03-shelter.png"))
    pause(page, 1.5)
    if not saw_chase or not dodged:
        raise RuntimeError("Missing chase or evasive move in this take")
    capture.stop()


def mobile_play(page: Page, url: str, out: Path, capture):
    start_game(page, url)
    pad = page.locator("#stick").bounding_box()
    dodge = page.locator('[data-action="dodge"]').bounding_box()
    if not pad or not dodge:
        raise RuntimeError("Touch controls are missing in the mobile viewport")
    session = page.context.new_cdp_session(page)

    def touch(event, contacts):
        session.send(
            "Input.dispatchTouchEvent", {"type": event, "touchPoints": contacts}
        )

    def finger(i, box, fx, fy):
        return {
            "id": i,
            "x": box["x"] + fx * box["width"],
            "y": box["y"] + fy * box["height"],
            "radiusX": 5,
            "radiusY": 5,
            "force": 0.8,
        }

    pad_right = finger(1, pad, 0.92, 0.54)
    evade = finger(2, dodge, 0.50, 0.50)
    start = snapshot(page)
    capture.start()
    pause(page, 0.8)
    touch("touchStart", [finger(1, pad, 0.5, 0.5)])
    touch("touchMove", [pad_right])
    pause(page, 1.0)
    touch("touchStart", [pad_right, evade])
    pause(page, 0.09)
    after = snapshot(page)
    assert math.hypot(after["x"] - start["x"], after["y"] - start["y"]) > 15, after
    page.screenshot(path=str(out / "04-touch.png"))
    touch("touchEnd", [pad_right])
    pause(page, 0.85)
    touch("touchEnd", [])
    pause(page, 0.6)
    touch("touchStart", [finger(1, pad, 0.5, 0.5)])
    touch("touchMove", [finger(1, pad, 0.84, 0.27)])
    pause(page, 1.1)
    touch("touchEnd", [])
    pause(page, 0.65)
    capture.stop()


class SurfaceCapture:
    """Record the whole browser surface, including native fullscreen, on its compositor clock."""

    def __init__(self, page, work, name):
        self.page, self.work, self.name = page, work, name
        self.frames = []
        self.session = page.context.new_cdp_session(page)
        self.session.on("Page.screencastFrame", self.receive)

    def receive(self, event):
        stamp = event["metadata"]["timestamp"]
        if not self.frames or stamp - self.frames[-1][0] >= 1 / (FPS * 1.5):
            path = self.work / f"{self.name}-{len(self.frames):05}.jpg"
            path.write_bytes(base64.b64decode(event["data"]))
            self.frames.append((stamp, path))
        self.session.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})

    def start(self):
        self.session.send(
            "Page.startScreencast",
            {"format": "jpeg", "quality": 95, "maxWidth": WIDTH, "maxHeight": HEIGHT},
        )
        self.page.evaluate(START_RECORDING)
        self.start_time = self.page.evaluate("window.galleryEpoch")

    def stop(self):
        self.end_time = self.page.evaluate(
            "(performance.timeOrigin + performance.now()) / 1000"
        )
        self.page.evaluate("endGalleryCapture()")
        self.session.send("Page.stopScreencast")
        self.session.detach()

    def encode(self):
        # Choose the latest genuine composited frame at each 24 Hz presentation time.
        # The audio recording and compositor timestamps share the same browser clock.
        count = round((self.end_time - self.start_time) * FPS)
        if not self.frames or self.frames[-1][0] < self.end_time - 0.7:
            raise RuntimeError("Browser stopped sending composited frames")
        command = [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "image2pipe",
            "-framerate",
            str(FPS),
            "-c:v",
            "mjpeg",
            "-i",
            "-",
            "-i",
            str(self.work / f"{self.name}.webm"),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-vf",
            f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=decrease:flags=neighbor,"
            f"pad={WIDTH}:{HEIGHT}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "17",
            "-threads",
            "4",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ac",
            "2",
            "-ar",
            "48000",
            str(self.work / f"{self.name}.mp4"),
        ]
        proc = subprocess.Popen(command, stdin=subprocess.PIPE)
        index, cached = -1, b""
        try:
            for tick in range(count):
                stamp = self.start_time + tick / FPS
                wanted = max(index, 0)
                while (
                    wanted + 1 < len(self.frames)
                    and self.frames[wanted + 1][0] <= stamp
                ):
                    wanted += 1
                if wanted != index:
                    index = wanted
                    cached = self.frames[index][1].read_bytes()
                proc.stdin.write(cached)
        finally:
            proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Could not encode browser capture")
        print(
            f"{self.name}: {count / FPS:.2f}s, {len(self.frames)} genuine surface updates.",
            flush=True,
        )


def join(work):
    manifest = work / "segments.txt"
    manifest.write_text("file 'desktop.mp4'\nfile 'touch.mp4'\n")
    output = work / "ashfall.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(manifest),
            "-c",
            "copy",
            "-movflags",
            "+faststart",
            str(output),
        ],
        check=True,
    )
    metadata = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_streams",
                "-show_format",
                "-of",
                "json",
                str(output),
            ]
        )
    )
    video = next(s for s in metadata["streams"] if s["codec_type"] == "video")
    audio = next(s for s in metadata["streams"] if s["codec_type"] == "audio")
    duration = float(metadata["format"]["duration"])
    if not (
        video["codec_name"] == "h264"
        and video["width"] == WIDTH
        and video["height"] == HEIGHT
        and audio["codec_name"] == "aac"
        and audio["channels"] == 2
        and 24 <= duration <= 90
    ):
        raise RuntimeError(f"Unexpected capture format or duration: {metadata}")
    print(f"Recorded {duration:.1f}s, {WIDTH}×{HEIGHT}, {FPS} fps, stereo AAC.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4180")
    parser.add_argument("--out", type=Path, default=ROOT / "gallery")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="cinder-capture-") as work:
        temp = Path(work)
        with sync_playwright() as driver:
            browser = driver.chromium.launch(
                executable_path=shutil.which("chromium"),
                args=[
                    "--disable-renderer-backgrounding",
                    "--disable-background-timer-throttling",
                ],
            )
            captures = []
            try:
                for kind, route, viewport, mobile in [
                    ("desktop", play, {"width": WIDTH, "height": HEIGHT}, False),
                    ("touch", mobile_play, {"width": 896, "height": 504}, True),
                ]:
                    with (temp / f"{kind}.webm").open("wb") as raw:
                        page = browser.new_page(
                            viewport=viewport,
                            screen=viewport,
                            device_scale_factor=1,
                            is_mobile=mobile,
                            has_touch=mobile,
                        )
                        page.add_init_script(script=CAPTURE_SETUP)
                        page.expose_function(
                            "galleryChunk",
                            lambda text: raw.write(base64.b64decode(text)),
                        )
                        capture = SurfaceCapture(page, temp, kind)
                        route(page, args.url, temp, capture)
                        captures.append(capture)
                        page.close()
            finally:
                browser.close()
        for capture in captures:
            capture.encode()
        join(temp)
        args.out.mkdir(parents=True, exist_ok=True)
        for path in [*sorted(temp.glob("*.png")), temp / "ashfall.mp4"]:
            shutil.copy2(path, args.out / path.name)


if __name__ == "__main__":
    main()
