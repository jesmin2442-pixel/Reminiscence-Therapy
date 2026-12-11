"""Chromium walkthrough through the shipped HTML and real image hit areas.

Usage: python tests/playthrough.py http://localhost:8000/ [r01|all|silent]
Optional: RT_SCREENSHOTS=<directory> CHROMIUM_PATH=<executable>.
"""
import os
import re
import shutil
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROUTE = {
    1: ["arrow-h02", "door-h05", "door-r01"],
    2: ["arrow-h02", "door-r02"],
    3: ["arrow-h03", "door-r03"],
    4: ["arrow-h04", "door-r04"],
    5: ["arrow-h02", "door-h05", "door-r05"],
}
RETURN = {
    1: ["arrow-h05", "arrow-h02", "arrow-h01"],
    2: ["arrow-h02", "arrow-h01"],
    3: ["arrow-h03", "arrow-h01"],
    4: ["arrow-h04", "arrow-h01"],
    5: ["arrow-h05", "arrow-h02", "arrow-h01"],
}
CORE = {1: (111, 592), 2: (683, 755), 3: (589, 395), 4: (984, 716), 5: (1185, 370)}
CAM = {1: 4, 2: 6, 3: 13, 4: 17, 5: 20}
CUT = "memory-{number:02d}-cut{cut:02d}.png"
CAPTIONS = {
    1: ["회사 다닐 만하니?\n네, 요즘 잘 지내고 있어요.", "회사 다닐 만하니?\n네, 아버지",
        "하...\n아까 말씀드렸잖아요…", "그러니?...\n미안하구나"],
    2: ["혹시 열쇠 못 봤니?\n분명 여기 뒀는데…", "후...\n아까 거실에 두셨어요.",
        "내가…?\n그래...그렇구나...내가...", "아버지..후...\n지긋지긋해요...이제는"],
    3: ["물통을 갈아야겠군.\n읏차...!", "어... 왜? 물이 차 있지?\n...",
        "아...이미 교체를 했다고 노트에 적혀있네...\n뭐지..?", ""],
    4: ["오늘도 힘든 하루가 되겠어\n후...", "발자국? 누구지?\n혹시 누가 다녀갔습니까?",
        "아까 어르신이 다녀오셨어요.\n네?", "또 내가...?\n언제...?"],
    5: ["", "오늘은… 뭘 했더라.\n요즘 자꾸 기억이 안 나네...",
        "생각이 날때\n조금이라도 남겨 두자.", "오늘의...일지......"],
}
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/"
MODE = sys.argv[2] if len(sys.argv) > 2 else "all"
SCREENSHOTS = os.environ.get("RT_SCREENSHOTS")


def stage(page):
    return page.locator("#stage")


def scene(page, id, timeout=5000):
    expect(stage(page)).to_have_attribute("data-scene", id, timeout=timeout)
    expect(page.locator("#world")).not_to_have_attribute("inert", "")


def click(page, id):
    target = page.locator(f'[data-action="{id}"]')
    target.click(timeout=12000)


def point(page, x, y):
    bounds = stage(page).bounding_box()
    page.mouse.click(bounds["x"] + x * bounds["width"] / 1920, bounds["y"] + y * bounds["height"] / 1080)


def say(page, value):
    expect(page.locator("#subtitle")).to_contain_text(value, timeout=10000)


def label(page, name):
    return page.get_by_role("button", name=name, exact=True)


def archive(page, name):
    if SCREENSHOTS:
        path = Path(SCREENSHOTS) / f"{name}.png"
        path.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=path, animations="disabled")


def live_art(page, name, area="#pictures"):
    image = page.locator(f'{area} img[src$="/{name}"]').first
    expect(image).to_be_visible(timeout=18000)
    assert image.evaluate("(node) => node.complete && node.naturalWidth > 0") or image.evaluate(
        "(node) => node.decode().then(() => node.naturalWidth > 0)"
    )


def opening(page, check=False):
    label(page, "게임 시작").click(timeout=18000)
    scene(page, "home")
    if check:
        expect(page.locator("#hud button")).to_have_count(1)
        click(page, "home_door")
        say(page, "아직 챙기실 물건이")
        point(page, 310, 210)
        say(page, "이제 슬슬 나갈 시간이군.")
        # Sample the feet of the actual sprite while crossing from bedroom to the entry.
        page.evaluate("""async () => {
          const {walkable} = await import('./js/opening.js');
          const {WALK_MAPS} = await import('./js/hotspots.js');
          window.routeValid = true;
          window.routeSamples = 0;
          const sample = () => {
            if (document.querySelector('.physical-notebook')) {
              const actor = document.querySelector('.actor');
              if (actor && actor.style.left) {
                const point = [parseFloat(actor.style.left), parseFloat(actor.style.top)];
                window.routeValid &&= walkable(WALK_MAPS.home, point);
                window.routeSamples++;
              }
              requestAnimationFrame(sample);
            }
          };
          sample();
        }""")
    click(page, "home_notebook")
    say(page, "순찰 수첩을 챙겼습니다.")
    expect(page.locator(".physical-notebook")).to_have_count(0)
    if check:
        assert page.evaluate("window.routeValid && window.routeSamples > 25")
        archive(page, "home-after-pickup")
        label(page, "순찰 수첩").click()
        expect(page.get_by_text("아직 기록이 없습니다.", exact=True)).to_have_count(2)
        label(page, "수첩 닫기").click()
    click(page, "home_door")
    scene(page, "guardTop")
    say(page, "의자에 앉아 주세요.")
    click(page, "guard_chair")
    scene(page, "guard", timeout=10000)
    expect(page.locator(".monitor")).to_have_count(20)
    expect(page.locator(".monitor.active")).to_have_count(1)


def enter(page, number):
    expect(page.locator(".monitor.active")).to_have_attribute("data-camera", str(CAM[number]))
    page.locator(".monitor.active").click()
    expect(page.get_by_role("dialog", name="CCTV 상세 화면")).to_be_visible()
    label(page, "순찰 시작").click()
    for connection in ROUTE[number]:
        click(page, connection)
    scene(page, f"r{number:02d}")


def leave(page, number, to_guard=True):
    for connection in RETURN[number]:
        click(page, connection)
    click(page, "arrow-h06")
    scene(page, "h06")
    if to_guard:
        click(page, "door-guard")
        scene(page, "guard")


def compare(page, expected=None):
    label(page, "CCTV 비교").click()
    expect(page.get_by_role("dialog", name="CCTV 비교 화면")).to_be_visible()
    expect(page.get_by_role("button", name="순찰 시작")).to_have_count(0)
    if expected:
        live_art(page, expected, "#modal")
    label(page, "닫기").click()


def recall(page, number, check=False):
    started = time.monotonic()
    point(page, *CORE[number])
    expect(page.locator("#world")).to_have_attribute("inert", "")
    expect(page.locator("#hud button")).to_have_count(0)
    for cut, caption in enumerate(CAPTIONS[number], start=1):
        path = CUT.format(number=number, cut=cut)
        live_art(page, path)
        page.wait_for_function("""([path, line]) => {
          const frame = document.querySelector('.memory-cut:last-child');
          const art = frame?.querySelector('img');
          const subtitle = document.querySelector('#subtitle');
          return art?.src.endsWith(path) && Number(getComputedStyle(frame).opacity) >= .55 &&
            subtitle.textContent === line && subtitle.classList.contains('on') === Boolean(line);
        }""", arg=[path, caption], timeout=7000)
        if check and number == 1 and cut == 1:
            point(page, *CORE[number])
            page.keyboard.press("Escape")
    expect(page.locator("#world")).not_to_have_attribute("inert", "", timeout=12000)
    duration = time.monotonic() - started
    assert 14.9 <= duration < 16.0, duration
    caption = page.locator("#subtitle").text_content()
    assert caption == "순찰을 완료하셨습니다. 수첩에 기록해 주세요.", caption
    return duration


def record(page, mode, check=False, room=None):
    label(page, "순찰 수첩").click()
    if room in (3, 5):
        expect(page.get_by_role("dialog", name="순찰 수첩")).to_be_visible()
        archive(page, f"notebook-r{room:02d}")
    if mode == "save":
        label(page, "기록하기").click()
    else:
        replace = label(page, "기록 교체")
        expect(replace).to_be_disabled()
        if check:
            label(page, "기존 기록 유지").click()
            expect(page.get_by_role("alertdialog")).to_be_visible()
            label(page, "취소").click()
            expect(replace).to_be_disabled()
            label(page, "수첩 닫기").click()
            click(page, "arrow-" + RETURN[3][0].removeprefix("arrow-"))
            say(page, "먼저 기록해 주세요.")
            label(page, "순찰 수첩").click()
        if mode == "replace":
            page.locator(".book-slot[data-slot='1']").click()
            expect(replace).to_be_enabled()
            replace.click()
        else:
            label(page, "기존 기록 유지").click()
        expect(page.get_by_role("alertdialog")).to_be_visible()
        label(page, "확인").click()
    expect(page.get_by_text("새로운 기록이 없습니다.", exact=True)).to_be_visible()
    expect(page.get_by_role("dialog", name="순찰 수첩")).to_be_visible()
    expect(page.locator("#world")).to_have_attribute("inert", "")
    expect(page.locator("#modal")).not_to_have_attribute("inert", "")
    page.keyboard.press("Escape")
    point(page, 80, 320)
    expect(page.get_by_role("dialog", name="순찰 수첩")).to_be_visible()
    label(page, "수첩 닫기").click()
    expect(page.locator("#modal")).not_to_be_visible()
    say(page, "기록을 마치셨습니다.")


def room_one(page, detailed=True):
    opening(page, check=detailed)
    if detailed:
        archive(page, "cctv-main")
        point(page, 420, 212)  # inactive CAM01
        expect(page.locator("#modal")).not_to_be_visible()
        page.locator(".monitor.active").click()
        live_art(page, "beer-can.png", "#modal")
        archive(page, "r01-detail")
        label(page, "닫기").click()
    enter(page, 1)
    live_art(page, "cctv-room-01.png")
    if detailed:
        point(page, 1796, 954)  # decorative ring on the cart in B
        click(page, "r01_cabinet")
        say(page, "보관할 물건이")
        compare(page, "beer-can.png")
        leave(page, 1)
        enter(page, 1)
        click(page, "r01_cabinet")
        say(page, "이런 물건도 있었군.")
        click(page, "r01_ladder")
        say(page, "제자리에")
    duration = recall(page, 1, check=detailed)
    click(page, "arrow-h05")
    say(page, "먼저 기록해 주세요.")
    record(page, "save")
    leave(page, 1)
    expect(page.locator(".monitor.done")).to_have_count(1)
    return duration


def test_bad(page):
    label(page, "설정").click()
    volume = page.get_by_role("slider", name="BGM 음량")
    volume.fill("27")
    label(page, "닫기").click()
    opening(page)
    enter(page, 1)
    click(page, "r01_cabinet")
    say(page, "보관할 물건이")
    leave(page, 1)
    enter(page, 1)
    click(page, "r01_cabinet")
    say(page, "이런 물건도 있었군.")
    page.set_viewport_size({"width": 1200, "height": 900})
    bounds = stage(page).bounding_box()
    assert abs(bounds["width"] / bounds["height"] - 16/9) < 0.001
    assert bounds["y"] > 100
    point(page, 1530, 933)
    say(page, "아무 문제도 없군.")
    start = time.monotonic()
    point(page, 1533, 935)
    expect(page.locator("#world")).to_have_attribute("inert", "")
    expect(page.locator("#subtitle")).not_to_contain_text("아무 문제도 없군.")
    expect(page.get_by_text("BAD ENDING", exact=True)).to_be_visible(timeout=20000)
    archive(page, "bad-card")
    expect(stage(page)).to_have_attribute("data-scene", "start", timeout=20000)
    scene(page, "start")
    elapsed = time.monotonic() - start
    assert 20 <= elapsed <= 26, elapsed
    label(page, "설정").click()
    expect(page.get_by_role("slider", name="BGM 음량")).to_have_value("27")
    label(page, "닫기").click()
    assert not page.locator('img[src*="hospital"]').count()
    return elapsed


def complete(page, detailed):
    durs = [room_one(page, detailed=detailed)]
    for room in (2, 3, 4, 5):
        if room == 3:
            expect(page.locator(".clock-face")).to_have_attribute("aria-label", "10시 0분")
        if room == 2 and detailed:
            page.locator(".monitor.active").click()
            label(page, "순찰 시작").click()
            click(page, "arrow-h03")
            click(page, "door-r03")
            say(page, "순찰하실 장소를 다시")
            click(page, "arrow-h01")
            click(page, "arrow-h06")
            click(page, "door-guard")
            scene(page, "guard")
        enter(page, room)
        if room == 2 and detailed:
            # An open, its interior, and its close produce a single investigation.
            click(page, "r02_calendar")
            expect(page.get_by_role("dialog", name="벽 체크리스트")).to_be_visible()
            point(page, 960, 500)
            label(page, "닫기").click()
            click(page, "r02_calendar")
            expect(page.get_by_role("dialog", name="벽 체크리스트")).to_contain_text("이런 물건도 있었군.")
            label(page, "닫기").click()
            click(page, "r02_mug")
        if room == 3:
            expect(page.locator(".clock-face")).to_have_attribute("aria-label", "11시 30분")
            compare(page, "cctv-room-03.png")
        if room == 4 and detailed:
            for footprint in [(405, 996), (893, 797), (1028, 757)]:
                point(page, *footprint)
                say(page, "아무 문제도 없군.")
                expect(page.locator(".memory-cut")).to_have_count(0)
        durs.append(recall(page, room))
        if room == 3:
            compare(page, "cctv-room-03-updated.png")
        record(page, "save" if room == 2 else "replace" if room == 4 else "keep",
               check=room == 3 and detailed, room=room)
        if room < 5:
            leave(page, room)
            expect(page.locator(".monitor.done")).to_have_count(room)
    leave(page, 5, False)
    assert not page.locator('img[src*="hospital"]').count()
    start = time.monotonic()
    click(page, "door-guard")
    expect(page.locator(".monitor.done")).to_have_count(5)
    expect(page.locator(".monitor.active")).to_have_count(0)
    live_art(page, "hospital-patient-eyes-closed.png")
    archive(page, "hospital-closed")
    live_art(page, "hospital-patient-eyes-open.png")
    expect(page.locator("#subtitle")).to_contain_text("가족들과 이야기를 나누고 싶으셨군요.", timeout=26000)
    expect(page.locator("#subtitle")).to_contain_text("자신이 남긴 흔적인데도 낯설게 느껴지셨군요.", timeout=6500)
    archive(page, "true-dialogue")
    expect(page.get_by_text("TRUE ENDING", exact=True)).to_be_visible(timeout=15000)
    expect(page.get_by_text("본 게임은 치매로 인한", exact=False)).to_be_visible(timeout=10000)
    expect(page.get_by_text("기획 • 이미지 • C346176_황민지_jesmin2442-pixel", exact=True)).to_be_visible()
    expect(page.get_by_text("BGM 제공 • C346176_황민지_jesmin2442-pixel (Suno)", exact=True)).to_be_visible()
    archive(page, "true-card")
    expect(stage(page)).to_have_attribute("data-scene", "start", timeout=18000)
    scene(page, "start")
    elapsed = time.monotonic() - start
    assert 46 <= elapsed <= 56, elapsed
    return durs, elapsed


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"),
            args=["--no-sandbox"],
        )
        context = browser.new_context(viewport={"width": 1366, "height": 768}, device_scale_factor=1)
        # Only this isolated browser receives a deterministic random stream.
        context.add_init_script("Math.random = () => 0.9999;")
        if MODE == "silent":
            context.add_init_script("""localStorage.setItem('reminiscence-therapy-audio',
                JSON.stringify({bgm:0, sfx:0, bgmMuted:true, sfxMuted:true}));""")
            context.route("**/audio/bgm/*.mp3", lambda route: route.abort())
        page = context.new_page()
        errors, failures, outside, cues, console_errors = [], [], [], [], []
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("response", lambda response: failures.append((response.status, response.url)) if response.status >= 400 else None)
        page.on("request", lambda request: outside.append(request.url) if not request.url.startswith(URL.split("/Reminiscence-Therapy/")[0]) else None)
        page.on("request", lambda request: cues.append(request.url.rsplit("/", 1)[-1]) if "/audio/bgm/" in request.url else None)
        page.set_default_timeout(10000)
        page.goto(URL, wait_until="domcontentloaded")
        live_art(page, "start-screen-background.png")
        archive(page, "start")
        if MODE == "r01":
            print("R01, recall seconds:", round(room_one(page), 2))
        else:
            print("Full run, recall and True seconds:", complete(page, detailed=MODE != "silent"))
            if MODE != "silent":
                print("Bad seconds:", round(test_bad(page), 2))
        assert not errors, errors
        assert not failures, failures
        assert not outside, outside
        if MODE != "silent":
            assert not console_errors, console_errors
        if MODE == "all":
            assert {"main-theme.mp3", "memory-theme.mp3", "ending-theme.mp3"} <= set(cues)
        print("JavaScript exceptions, HTTP errors, external requests:", len(errors), len(failures), len(outside))
        browser.close()


if __name__ == "__main__":
    main()
