"""Headless geometry, reload recovery, fullscreen, and volume checks on the game URL."""
import math
import os
from pathlib import Path
import shutil
import sys

from playwright.sync_api import expect, sync_playwright

from playthrough import CORE, archive, click, label, live_art, opening, point, say, scene, stage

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


def assert_actor(page, x, y):
    page.wait_for_function("""([x,y]) => {
      const pos = document.querySelector('.actor')?.style;
      return Math.abs(parseFloat(pos?.left) - x) < 2 && Math.abs(parseFloat(pos?.top) - y) < 2;
    }""", arg=[x, y])


def verify_home_reminders(page):
    objects = [
        (220, 1015), (528, 884), (1100, 970), (877, 120), (1285, 204),
        (1405, 147), (1740, 1010), (1430, 1030), (1293, 729),
    ]
    subtitle = page.locator("#subtitle")
    approaches = [(340, 930), (544, 846), (1080, 850), (862, 266), (1210, 278),
                  (1410, 265), (1745, 942), (1460, 962), (1300, 641)]
    clicks = len(objects) + 1
    page.evaluate("""() => {
      const subtitle = document.querySelector('#subtitle');
      window.reminderReads = 0;
      const observer = new MutationObserver(() => {
        if (subtitle.textContent === '출근해야 됩니다') window.reminderReads++;
      });
      observer.observe(subtitle, {childList:true});
      window.stopReminderObserver = () => observer.disconnect();
    }""")
    for i, (coordinates, approach) in enumerate(zip(
        [*objects, objects[-1]], [*approaches, approaches[-1]]
    ), 1):
        point(page, *coordinates)
        page.wait_for_function("(count) => window.reminderReads === count", arg=i)
        expect(subtitle).to_have_text("출근해야 됩니다")
        assert page.locator(".actor").evaluate(
            "(actor, [x,y]) => parseFloat(actor.style.left) === x && parseFloat(actor.style.top) === y",
            list(approach),
        )
    assert page.evaluate("window.reminderReads") == clicks
    page.evaluate("window.stopReminderObserver()")


def verify_home_revision(page):
    door = (1868, 780)
    label(page, "게임 시작").click()
    scene(page, "home")
    live_art(page, "home-background-open-doors.png")
    page.wait_for_function("getComputedStyle(document.querySelector('#subtitle')).opacity === '1'")
    assert page.locator("#subtitle").evaluate("""node => {
      const style = getComputedStyle(node);
      return style.color === 'rgb(255, 255, 255)' &&
        style.backgroundColor === 'rgba(0, 0, 0, 0.5)' &&
        style.padding === '23px 38px' && style.fontSize === '31px';
    }""")
    point(page, *door)
    say(page, "아직 챙기실 물건이")
    assert_actor(page, 571, 464)
    verify_home_reminders(page)
    page.evaluate("""() => {
      window.guardArrivals = 0;
      window.entranceClickedDuringPickup = false;
      new MutationObserver(() => {
        if (document.querySelector('#stage').dataset.scene === 'guardTop') window.guardArrivals++;
      }).observe(document.querySelector('#stage'), {attributes:true,attributeFilter:['data-scene']});
      window.addEventListener('click', () => {
        if (document.querySelector('#world').inert &&
            document.querySelector('#subtitle').textContent.includes('순찰 수첩을 챙겼습니다.')) {
          window.entranceClickedDuringPickup = true;
        }
      });
    }""")
    click(page, "home_notebook")
    page.wait_for_function("document.querySelector('#subtitle').textContent.includes('순찰 수첩을 챙겼습니다.')")
    point(page, *door)
    assert page.evaluate("window.entranceClickedDuringPickup"), "early click must occur during pickup lock"
    scene(page, "guardTop")
    assert page.evaluate("window.guardArrivals") == 1
    say(page, "의자에 앉아 주세요.")
    click(page, "guard_chair")
    scene(page, "guard", timeout=10000)

    label(page, "설정").click()
    label(page, "타이틀로 돌아가기").click()
    label(page, "확인").click()
    label(page, "게임 시작").click()
    scene(page, "home")
    click(page, "home_notebook")
    say(page, "순찰 수첩을 챙겼습니다.")
    scene(page, "home")
    verify_home_reminders(page)
    say(page, "순찰 수첩을 챙겼습니다.")
    point(page, 323, 921)
    assert_actor(page, 323, 921)
    archive(page, "lower-opening-traversed")
    dimensions(page, 1140, 850)
    label(page, "설정").click()
    label(page, "전체 화면").click()
    page.wait_for_function("Boolean(document.fullscreenElement)")
    label(page, "계속하기").click()
    for _ in range(3):
        point(page, *door)
    page.wait_for_function("""() => {
      const actor = document.querySelector('.actor');
      return document.querySelector('#stage').dataset.scene === 'home' &&
        parseFloat(actor?.style.left) > 370;
    }""")
    expect(stage(page)).to_have_attribute("data-scene", "guardTop", timeout=15000)
    scene(page, "guardTop")
    assert page.evaluate("window.guardArrivals") == 2
    say(page, "의자에 앉아 주세요.")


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
        point(page, *CORE[1])
        live_art(page, "memory-01-cut01.png")
        page.wait_for_function("audioStarts.some(path => path.endsWith('/memory-theme.mp3'))")
        assert 0 <= max(page.evaluate("levels()")) < 1
        expect(page.locator("#subtitle")).to_contain_text("수첩에 기록해 주세요.", timeout=20000)
        label(page, "설정").click()
        label(page, "타이틀로 돌아가기").click()
        label(page, "취소").click()
        label(page, "계속하기").click()
        say(page, "수첩에 기록해 주세요.")
        label(page, "설정").click()
        label(page, "타이틀로 돌아가기").click()
        label(page, "확인").click()
        expect(label(page, "게임 시작")).to_be_enabled()
        verify_home_revision(page)

        failure = browser.new_context(viewport={"width": 1100, "height": 750})
        failure.route("**/images/home-background-open-doors.png", lambda route: route.abort())
        load = failure.new_page()
        load.goto(URL, wait_until="domcontentloaded")
        label(load, "게임 시작").click()
        expect(load.get_by_role("dialog", name="이미지 불러오기")).to_be_visible(timeout=18000)
        failure.unroute("**/images/home-background-open-doors.png")
        label(load, "다시 불러오기").click()
        live_art(load, "home-background-open-doors.png")
        expect(load.locator("#world")).not_to_have_attribute("inert", "")
        point(load, 310, 210)
        say(load, "이제 슬슬 나갈 시간이군.")
        print(f"Chromium {browser.version}: 1920×1080 at DPR 2, 4K CSS pixels, 1280×900, full screen, click alignment,"
              "  settings cancel/reset, audio start/gain/loop, failed image retry, and two corrected front-door trips passed.")
        browser.close()


if __name__ == "__main__":
    main()
