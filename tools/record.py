"""Record a fresh playthrough using Chromium's current-tab capture, its real audio, and ffmpeg.

Run the game over localhost, then run python tools/record.py.
Python needs Playwright. Chromium, ffmpeg and ffprobe must be on PATH.
"""

import argparse
import base64
import json
import re
import shutil
import subprocess
import tempfile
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

  document.addEventListener('click', async function selectTab(event) {
    if (!event.target.closest('#sound')) return;
    document.removeEventListener('click', selectTab, true);
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({
        video: {width: 1280, height: 800, frameRate: 24, cursor: 'never'},
        preferCurrentTab: true, selfBrowserSurface: 'include', audio: false
      });
      const track = display.getVideoTracks()[0];
      if (track.getSettings().displaySurface !== 'browser')
        throw Error('Current-tab capture is required');
      track.contentHint = 'detail';
      window.galleryVideo = track;
    } catch (e) {
      window.galleryError = String(e);
    }
  }, true);
})();
"""

START_RECORDING = """
() => {
  const stream = new MediaStream([galleryVideo, galleryAudio.stream.getAudioTracks()[0]]);
  const mimeType = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus']
    .find(x => MediaRecorder.isTypeSupported(x));
  if (!mimeType) throw Error('Chromium needs WebM video and stereo Opus');
  const recorder = new MediaRecorder(stream, {
    mimeType, videoBitsPerSecond: 15000000, audioBitsPerSecond: 192000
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
  recorder.start(1000);
}
"""


def pause(page: Page, seconds: float):
    page.wait_for_timeout(round(seconds * 1000))


def quiet_frame(page: Page):
    # A pointer click in the outer page margin clears gameplay focus rings naturally.
    page.mouse.click(5, 5)


def button(page: Page, name: str):
    page.locator("#d-body").get_by_role("button", name=name, exact=True).click()


def inspect(page: Page, spot: str):
    page.locator(f'#spots [data-spot="{spot}"]').click()


def close_panel(page: Page):
    page.locator("#close").click()
    quiet_frame(page)


def mark(page: Page, label: str):
    seconds = page.evaluate("(performance.now() - window.galleryStart) / 1000")
    print(f"{seconds:5.1f}s  {label}", flush=True)


def capture_frame(page: Page, out: Path, name: str):
    expect(page.locator("#dialog")).not_to_be_visible()
    expect(page.locator("#toast")).not_to_have_class(
        re.compile(r"\bshow\b"), timeout=7000
    )
    page.screenshot(path=str(out / name), animations="allow")


def cross(page: Page, destination: str):
    inspect(page, destination)
    pause(page, 0.55)
    button(page, "沿砖墙绕行 · 9 分钟")
    quiet_frame(page)


def wait_for_wind(page: Page, label: str):
    expect(page.locator("#wind-state")).to_have_text(label, timeout=40000)


def play(page: Page, url: str, out: Path):
    page.goto(url)
    expect(page.locator("#loading")).not_to_be_visible()
    page.locator("#markers").click()
    page.locator("#sound").click()
    quiet_frame(page)
    page.wait_for_function(
        "window.galleryError || (window.galleryAudio && window.galleryVideo)"
    )
    error = page.evaluate("window.galleryError")
    if error:
        raise RuntimeError(error)

    # Start during a genuine lull. A second visit catches the opposite weather phase.
    wait_for_wind(page, "风歇")
    page.evaluate(START_RECORDING)
    mark(page, "Street in the lull")
    pause(page, 2)
    capture_frame(page, out, "00-street.png")
    pause(page, 7)
    mark(page, "Leave street")
    cross(page, "shop")
    pause(page, 3.8)
    mark(page, "Workshop, arrival notice cleared")
    pause(page, 1.2)
    capture_frame(page, out, "01-workshop.png")
    pause(page, 6.8)
    mark(page, "Inspect lathe")
    inspect(page, "lathe")
    pause(page, 0.9)
    button(page, "收下传动皮带")
    pause(page, 0.65)
    close_panel(page)
    pause(page, 1.6)
    cross(page, "street")
    wait_for_wind(page, "强阵风")
    mark(page, "Street gust")
    pause(page, 8.8)
    mark(page, "Leave for shaft")
    cross(page, "shaft")
    pause(page, 5)
    inspect(page, "fan")
    pause(page, 0.8)
    button(page, "装上传动皮带 · 5 分钟")
    slider = page.locator("#louver")
    box = slider.bounding_box()
    if not box:
        raise RuntimeError("Wind louver is missing")
    page.mouse.click(box["x"] + box["width"] * 0.63, box["y"] + box["height"] / 2)
    if not 55 <= int(slider.input_value()) <= 70:
        raise RuntimeError("Selected setting is outside the clean-air band")
    pause(page, 0.7)
    button(page, "锁紧风闸")
    pause(page, 0.65)
    close_panel(page)
    mark(page, "Running shaft")
    pause(page, 4)
    capture_frame(page, out, "02-windshaft.png")
    pause(page, 5)
    mark(page, "Enter shelter")
    inspect(page, "shelter")
    pause(page, 0.7)
    button(page, "进入隔间过夜")
    expect(page.locator("#condition")).to_have_text("安睡")
    pause(page, 1.6)
    button(page, "守着风机")
    quiet_frame(page)
    mark(page, "Lit shelter")
    pause(page, 4)
    capture_frame(page, out, "03-shelter.png")
    pause(page, 5)
    page.evaluate("endGalleryCapture()")


def encode(source: Path, output: Path):
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(source),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-vf",
            f"fps={FPS},format=yuv420p",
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
            "-ar",
            "48000",
            "-ac",
            "2",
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
        and 50 <= duration <= 75
    ):
        raise RuntimeError(f"Unexpected capture format or duration: {metadata}")
    print(
        f"Recorded {duration:.1f}s, {WIDTH}×{HEIGHT}, {video['avg_frame_rate']} fps, stereo AAC."
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4180")
    parser.add_argument("--out", type=Path, default=ROOT / "gallery")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="cinder-capture-") as work:
        temp = Path(work)
        with (temp / "tab.webm").open("wb") as raw, sync_playwright() as driver:
            browser = driver.chromium.launch(
                executable_path=shutil.which("chromium"),
                args=[
                    "--auto-accept-this-tab-capture",
                    "--enable-usermedia-screen-capturing",
                    "--disable-renderer-backgrounding",
                    "--disable-background-timer-throttling",
                ],
            )
            try:
                page = browser.new_page(
                    viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1
                )
                page.add_init_script(script=CAPTURE_SETUP)
                page.expose_function(
                    "galleryChunk", lambda text: raw.write(base64.b64decode(text))
                )
                play(page, args.url, temp)
            finally:
                browser.close()
        encode(temp / "tab.webm", temp / "ashfall.mp4")
        args.out.mkdir(parents=True, exist_ok=True)
        for path in [*sorted(temp.glob("*.png")), temp / "ashfall.mp4"]:
            shutil.copy2(path, args.out / path.name)


if __name__ == "__main__":
    main()
