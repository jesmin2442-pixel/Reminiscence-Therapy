"""Headless geometry, reload recovery, fullscreen, and volume checks on the game URL."""
import math
import os
from pathlib import Path
import shutil
import sys

from playwright.sync_api import expect, sync_playwright

from playthrough import archive, click, label, live_art, opening, point, say, stage

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/"
AUDIO_PROBE = """(() => {
  const connect = AudioNode.prototype.connect;
  const play = HTMLMediaElement.prototype.play;
  const createTrack = AudioContext.prototype.createMediaElementSource;
  const analyzers = [];
  window.audioStarts = [];
  window.tracks = [];
  AudioContext.prototype.createMediaElementSource = function(element) {
    window.tracks.push(element);
    return createTrack.call(this, element);
  };
  AudioNode.prototype.connect = function(destination, ...args) {
    if (destination instanceof AudioDestinationNode && this instanceof GainNode) {
      const meter = this.context.createAnalyser();
      meter.fftSize = 1024;
      connect.call(this, meter);
      analyzers.push(meter);
    }
    return connect.call(this, destination, ...args);
  };
  HTMLMediaElement.prototype.play = function(...args) {
    const origin = this.src;
    return play.call(this, ...args).then(() => window.audioStarts.push(origin));
  };
  window.levels = () => analyzers.map(node => {
    const data = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(data);
    return Math.max(...data.map(Math.abs));
  });
})();"""


def dimensions(page, width, height):
    page.set_viewport_size({"width": width, "height": height})
    scale = min(width / 1920, height / 1080)
    page.wait_for_function("(w) => Math.abs(document.querySelector('#stage').getBoundingClientRect().width-w) < 1",
                           arg=width if width < height * 16/9 else height * 16/9)
    bounds = stage(page).bounding_box()
    assert math.isclose(bounds["width"], 1920 * scale, abs_tol=1)
    assert math.isclose(bounds["height"], 1080 * scale, abs_tol=1)
    assert math.isclose(bounds["y"], (height - 1080 * scale) / 2, abs_tol=1)
    assert math.isclose(bounds["x"], (width - 1920 * scale) / 2, abs_tol=1)


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"), args=["--no-sandbox"]
        )
        context = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=2)
        context.add_init_script("Math.random = () => 0.99999;")
        context.add_init_script(AUDIO_PROBE)
        page = context.new_page()
        page.goto(URL, wait_until="domcontentloaded")
        live_art(page, "start-screen-background.png")
        assert page.evaluate("devicePixelRatio") == 2
        assert page.locator("#pictures img").evaluate("image => [image.naturalWidth, image.naturalHeight]") == [3840, 2160]
        archive(page, "1920-2x")
        dimensions(page, 3840, 2160)
        dimensions(page, 1280, 900)
        label(page, "설정").click()
        label(page, "전체 화면").click()
        page.wait_for_function("Boolean(document.fullscreenElement)")
        label(page, "전체 화면 해제").click()
        page.wait_for_function("!document.fullscreenElement")
        volume = page.get_by_role("slider", name="BGM 음량")
        page.wait_for_function("levels().length === 3 && levels()[0] > 0.0001", timeout=10000)
        volume.fill("0")
        page.wait_for_function("levels()[0] === 0")
        volume.fill("45")
        page.wait_for_function("levels()[0] > 0.0001")
        mute = label(page, "BGM 음량 음소거")
        mute.click()
        expect(mute).to_have_attribute("aria-pressed", "true")
        page.wait_for_function("levels()[0] === 0")
        mute.click()
        page.wait_for_function("levels()[0] > 0.0001")
        page.wait_for_function("tracks[0].currentTime > .35 && Number.isFinite(tracks[0].duration)")
        page.evaluate("tracks[0].currentTime = tracks[0].duration - .72")
        page.wait_for_function("tracks[0].currentTime > .48 && tracks[0].currentTime < 2", timeout=12000)
        page.wait_for_function("levels()[0] > 0.0001")
        expect(page.get_by_role("dialog", name="설정")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#modal")).not_to_be_visible()
        opening(page)
        page.locator(".monitor.active").click()
        expect(page.get_by_role("dialog", name="CCTV 상세 화면")).to_be_visible()
        label(page, "순찰 시작").click()
        click(page, "arrow-h02")
        click(page, "door-h05")
        click(page, "door-r01")
        label(page, "CCTV 비교").click()
        archive(page, "compare-letterboxed")
        label(page, "닫기").click()
        point(page, 1796, 954)
        live_art(page, "memory-01-cut01.png")
        page.wait_for_function("audioStarts.some(path => path.endsWith('/memory-theme.mp3'))")
        assert 0 <= max(page.evaluate("levels()")) < 1
        say(page, "수첩에 기록해 주세요.")
        label(page, "설정").click()
        label(page, "타이틀로 돌아가기").click()
        label(page, "취소").click()
        label(page, "계속하기").click()
        say(page, "수첩에 기록해 주세요.")
        label(page, "설정").click()
        label(page, "타이틀로 돌아가기").click()
        label(page, "확인").click()
        expect(label(page, "게임 시작")).to_be_enabled()

        failure = browser.new_context(viewport={"width": 1100, "height": 750})
        failure.route("**/images/home-background.png", lambda route: route.abort())
        load = failure.new_page()
        load.goto(URL, wait_until="domcontentloaded")
        label(load, "게임 시작").click()
        expect(load.get_by_role("dialog", name="이미지 불러오기")).to_be_visible(timeout=18000)
        failure.unroute("**/images/home-background.png")
        label(load, "다시 불러오기").click()
        live_art(load, "home-background.png")
        expect(load.locator("#world")).not_to_have_attribute("inert", "")
        point(load, 310, 210)
        say(load, "이제 슬슬 나갈 시간이군.")
        print(f"Chromium {browser.version}: 1920×1080 at DPR 2, 4K CSS pixels, 1280×900, full screen, click alignment,"
              " settings cancel/reset, audio start/gain/loop and failed image retry passed.")
        browser.close()


if __name__ == "__main__":
    main()
