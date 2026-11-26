"""Local browser acceptance flow. Requires Playwright and Chromium."""
import os
from time import monotonic

from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("GAME_URL", "http://127.0.0.1:8000/")
CAMERAS = {"4": 1, "6": 2, "13": 3, "17": 4, "20": 5}
ROUTES = {
    1: ("좌측 복도", "공용 사무실", "물품 보관실"),
    2: ("좌측 복도", "직원실"),
    3: ("우측 복도", "직원 휴게실"),
    4: ("정면 복도", "건물 관리실"),
    5: ("좌측 복도", "공용 사무실", "서류 기록실"),
}
CORES = {1: "ring", 2: "key", 3: "bottle", 4: "footprints", 5: "memo"}

AUDIO_PROBE = """
window.soundLog = [];
window.bufferUrls = new WeakMap();
const fetchFile = window.fetch;
window.fetch = async (...args) => {
  const response = await fetchFile(...args);
  const read = response.arrayBuffer.bind(response);
  response.arrayBuffer = async () => {
    const bytes = await read();
    bufferUrls.set(bytes, response.url.split('/').pop());
    return bytes;
  };
  return response;
};
const decode = AudioContext.prototype.decodeAudioData;
AudioContext.prototype.decodeAudioData = async function(bytes) {
  const name = bufferUrls.get(bytes);
  const buffer = await decode.call(this, bytes);
  bufferUrls.set(buffer, name);
  return buffer;
};
const startSample = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function(...args) {
  soundLog.push(['sample', bufferUrls.get(this.buffer)]);
  return startSample.apply(this, args);
};
const playMusic = HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play = async function(...args) {
  await playMusic.apply(this, args);
  soundLog.push(['music', this.currentSrc.split('/').pop()]);
};
const pauseMusic = HTMLMediaElement.prototype.pause;
HTMLMediaElement.prototype.pause = function(...args) {
  soundLog.push(['pause', this.currentSrc.split('/').pop(), this.currentTime]);
  return pauseMusic.apply(this, args);
};
"""


def button(page, name, scope=None):
    return (page.locator(scope) if scope else page).get_by_role("button", name=name, exact=True)


def item(page, name):
    return page.locator(f'[data-item="{name}"]')


def at(page, scene):
    expect(page.locator(f'#game[data-scene="{scene}"]:not(.locked)')).to_be_visible(timeout=8500)


def active(page):
    monitors = page.locator("#scene .monitor")
    expect(monitors).to_have_count(20)
    active_monitor = page.locator("#scene .monitor.active")
    expect(active_monitor).to_have_count(1)
    return CAMERAS[active_monitor.get_attribute("data-camera")]


def begin(page, check_opening=False):
    page.goto(BASE)
    expect(page.get_by_role("heading", name="Reminiscence Therapy")).to_be_visible()
    button(page, "게임 시작").click()
    at(page, "home")
    expect(page.locator("#hud button")).to_have_count(1)
    if check_opening:
        item(page, "door").click()
        expect(page.locator("#caption")).to_have_text("아직 챙기실 물건이 남아 있지 않나요?")
        for _ in range(4):
            item(page, "bed").click()
            expect(page.locator("#caption")).to_have_text("이제 슬슬 나갈 시간이군.")
        item(page, "door").click()
        expect(page.locator("#caption")).to_have_text("아직 챙기실 물건이 남아 있지 않나요?")
        expect(page.locator("#game")).to_have_attribute("data-scene", "home")
        item(page, "photo").click()
        button(page, "설정", "#hud").click()
        actor = page.locator(".actor")
        position = actor.evaluate("(el) => [el.style.left, el.style.top]")
        page.wait_for_timeout(350)
        assert actor.evaluate("(el) => [el.style.left, el.style.top]") == position
        button(page, "계속하기").click()
        expect(page.locator("#caption")).to_have_text("이때는 다들 모여 있었는데.")
        expect(page.locator("#caption")).to_have_text("출근 준비를 해 주세요.", timeout=4200)
    item(page, "pickup").click()
    button(page, "순찰 수첩", "#hud").wait_for()
    expect(item(page, "pickup")).to_have_count(0)
    if check_opening:
        button(page, "순찰 수첩", "#hud").click()
        expect(page.locator(".empty-record")).to_have_count(3)
        expect(button(page, "기록하기")).to_be_disabled()
        button(page, "닫기").click()
        item(page, "clock").click()
        expect(page.locator("#caption")).to_have_text("늦지 않게 출근해야지.")
    item(page, "door").click()
    at(page, "guard-top")
    item(page, "sit").click()
    at(page, "guard")
    expect(button(page, "CCTV 비교")).to_have_count(0)


def enter(page, room, wrong_door=False):
    if room == 3:
        expect(page.locator('.guard-view .clock[data-time="10:00"] .clock-label')).to_be_visible()
    page.locator("div.monitor").first.click()
    expect(page.locator(".camera-overlay")).to_have_count(0)
    page.locator(".monitor.active").click()
    expect(button(page, "순찰 시작")).to_be_visible()
    if room == 3:
        expect(page.locator('.camera-overlay [data-time="11:30"]')).to_be_visible()
        expect(page.locator(".camera-overlay .room-art")).to_have_attribute(
            "data-layer", "images/objects/room-03/water-bottle-low.png"
        )
    button(page, "닫기").click()
    page.locator(".monitor.active").click()
    button(page, "순찰 시작").click()
    for index, name in enumerate(ROUTES[room]):
        if wrong_door and index == 1:
            button(page, "직원실").click()
            expect(page.locator("#caption")).to_have_text("순찰하실 장소를 다시 확인해 볼까요?")
        button(page, name).click()
    at(page, f"r{room:02d}")


def compare(page, room, updated=False):
    button(page, "CCTV 비교").click()
    expect(button(page, "순찰 시작")).to_have_count(0)
    if room == 3:
        water = "full" if updated else "low"
        expect(page.locator('.camera-overlay [data-time="11:30"]')).to_be_visible()
        expect(page.locator(".camera-overlay .room-art")).to_have_attribute(
            "data-layer", f"images/objects/room-03/water-bottle-{water}.png"
        )
    button(page, "닫기").click()


def patrol(page, room, visit):
    compare(page, room)
    if room == 3:
        expect(page.locator('.room-view [data-time="11:30"]')).to_be_visible()
    if room == 1:
        item(page, "notice").click()
        expect(page.locator(".closeup-panel")).to_be_visible()
        button(page, "닫기").click()
        item(page, "notice").click()
        expect(page.locator("#caption")).to_have_text("이런 물건도 있었군.")
        button(page, "닫기").click()
        button(page, "뒤로").click()
        button(page, ROUTES[1][-1]).click()
        compare(page, room)
        item(page, "box").click()
        expect(page.locator("#caption")).to_have_text("아직 정리하지 않았나 보군.")
    start = monotonic()
    item(page, CORES[room]).click()
    expect(page.locator("#game")).to_have_class("locked")
    expect(page.locator("#hud")).not_to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator(".memory-view")).to_be_visible()
    for cut in range(1, 5):
        expect(page.locator(".memory-view img")).to_have_attribute("src", f"images/memories/memory-{room:02d}/cut0{cut}.webp")
    at(page, f"r{room:02d}")
    elapsed = monotonic() - start
    assert 8.8 < elapsed < 12.0, (room, elapsed)
    expect(page.locator(".room-view .hotspot")).to_have_count(0)
    if room == 3:
        compare(page, room, updated=True)
    button(page, "순찰 수첩", "#hud").click()
    button(page, "닫기").click()
    button(page, "뒤로").click()
    expect(page.locator("#caption")).to_have_text("아직 순찰 기록이 남아 있습니다. 먼저 기록해 주세요.")
    button(page, "순찰 수첩", "#hud").click()
    if visit < 2:
        button(page, "기록하기").click()
    elif visit == 2:
        expect(button(page, "선택한 기록 교체")).to_be_disabled()
        button(page, "기존 기록 유지").click()
        button(page, "취소").click()
        expect(page.locator(".book-right .record-copy")).to_have_count(1)
        button(page, "기존 기록 유지").click()
        button(page, "확인").click()
    else:
        page.locator(".book-left button.record-card").nth(visit - 3).click()
        button(page, "선택한 기록 교체").click()
        button(page, "확인").click()
    expect(page.locator(".book-right .empty-record")).to_be_visible()
    button(page, "닫기").click()
    expect(page.locator("#caption")).to_have_text("기록을 마치셨습니다. 이제 경비실로 돌아가 주세요.")
    for _ in range(len(ROUTES[room]) + 1):
        button(page, "뒤로").click()
    print(f"Room {room}: comparison, four cuts in {elapsed:.2f}s, record and reverse route", flush=True)


def combinations_check(page):
    assert page.evaluate("""
      async () => {
        const {newSession, inspect, finishMemory, record, arriveAtGuard} = await import('./js/game-state.js');
        const {closingDialogue} = await import('./js/ending.js');
        const {memories, memoryIds} = await import('./js/game-data.js');
        const layoutsValid = (await import('./js/game-data.js')).rooms;
        const overlaps = (a, b) => a[0] < b[0]+b[2] && b[0] < a[0]+a[2] && a[1] < b[1]+b[3] && b[1] < a[1]+a[3];
        for (const room of Object.values(layoutsValid)) {
          const items = [...room.objects, room.core];
          if (items.some((a, i) => items.slice(i+1).some(b => overlaps(a.rect, b.rect)))) return false;
        }
        let seed = 51;
        const random = () => {
          seed = (1664525 * seed + 1013904223) >>> 0;
          return seed / 2 ** 32;
        };
        const orders = Array.from({length: 30}, () => newSession(random).order);
        if (orders.some(order => new Set(order).size !== 5) ||
            new Set(orders.map(order => order.join())).size < 5) return false;
        for (let i = 0; i < memoryIds.length; i++) {
          for (let j = i + 1; j < memoryIds.length; j++) {
            const a = memoryIds[i], b = memoryIds[j];
            for (const order of [[a,b],[b,a]]) {
              const lines = closingDialogue(order);
              if (!lines[3].endsWith(memories[order[0]].doctor) ||
                  !lines[4].endsWith(memories[order[1]].doctor) || lines.length !== 6) return false;
            }
          }
        }
        const session = newSession();
        const room = session.order[0];
        session.scene = room;
        session.rooms[room].phase = 'searching';
        if (inspect(session, {core: true}) !== 'memory') return false;
        finishMemory(session);
        if (!record(session, 'save') || record(session, 'save') || session.completed.size !== 1) return false;
        if (arriveAtGuard(session) || session.index !== 1 || session.ending) return false;
        return memoryIds.reduce((n, id) => n + layoutsValid[id].objects.length, 0) === 32;
      }
    """)


def run():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_BIN")
        )
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
        page.add_init_script(AUDIO_PROBE + "\nMath.random = () => .9999;")
        begin(page, check_opening=True)
        expect(page.locator(".clock-face").first).to_be_visible()
        button(page, "설정", "#hud").click()
        expect(page.get_by_role("slider", name="BGM 음량", exact=True)).to_have_value("45")
        expect(page.get_by_role("slider", name="효과음 · 환경음 음량")).to_have_value("65")
        button(page, "전체 화면").click()
        page.wait_for_function("Boolean(document.fullscreenElement)")
        button(page, "계속하기").click()
        page.locator(".monitor.active").click()
        expect(button(page, "순찰 시작")).to_be_visible()
        button(page, "닫기").click()
        button(page, "설정", "#hud").click()
        button(page, "전체 화면 종료").click()
        page.wait_for_function("!document.fullscreenElement")
        button(page, "타이틀로 돌아가기").click()
        button(page, "취소").click()
        button(page, "계속하기").click()
        print("Opening, pathfinding, settings pause, subtitles, fullscreen", flush=True)
        page.set_viewport_size({"width": 1100, "height": 950})
        rect = page.locator("#game").bounding_box()
        assert abs(rect["width"] / rect["height"] - 16 / 9) < .001

        order = []
        for visit in range(5):
            at(page, "guard")
            room = active(page)
            order.append(room)
            enter(page, room, wrong_door=visit == 0)
            patrol(page, room, visit)
        assert order == [1, 2, 3, 4, 5]
        start = monotonic()
        expect(page.locator(".monitor.active")).to_have_count(0)
        expect(page.locator(".monitor.done")).to_have_count(5)
        expect(page.locator(".hospital")).to_be_visible()
        expect(page.locator("#caption")).to_contain_text("자신이 남긴 흔적인데도 낯설게 느껴지셨군요.", timeout=20000)
        expect(page.locator("#caption")).to_contain_text("기억을 남기기 위해 노력해 오셨군요.")
        expect(page.get_by_text("TRUE ENDING", exact=True)).to_be_visible(timeout=13000)
        expect(page.locator(".credits")).to_be_visible()
        at(page, "title")
        true_time = monotonic() - start
        assert 25 < true_time < 40.5, true_time
        combinations_check(page)
        log = page.evaluate("soundLog")
        assert {row[1] for row in log if row[0] == "music"} == {
            "main-theme.mp3", "memory-theme.mp3", "ending-theme.mp3",
        }
        assert sum(row[:2] == ["music", "memory-theme.mp3"] for row in log) == 5
        pauses = [row[2] for row in log if row[:2] == ["pause", "memory-theme.mp3"]]
        assert len(pauses) == 5 and all(8.3 <= elapsed <= 9.25 for elapsed in pauses), pauses
        for name in ["notebook-pickup", "door-handle", "door-open", "chair-sit", "footstep-01",
                     "footstep-02", "object-tap", "cctv-select", "memory-transition", "paper-turn",
                     "pencil-write", "record-fade", "medical-beep", "hospital", "guard", "rain"]:
            assert ["sample", name + ".ogg"] in log, name
        assert log.count(["sample", "notebook-pickup.ogg"]) == 1
        assert log.count(["sample", "door-open.ogg"]) == 1
        assert log.count(["sample", "memory-transition.ogg"]) == 10
        print(f"True Ending {true_time:.2f}s, all 10 memory pairs in both slot orders, all MP3 cues", flush=True)

        # Reload to verify saved zero volume and play the failure path with both channels muted.
        button(page, "설정").click()
        for name in ["BGM 음량", "효과음 · 환경음 음량"]:
            slider = page.get_by_role("slider", name=name, exact=True)
            slider.focus()
            slider.press("Home")
            expect(slider).to_have_value("0")
        button(page, "계속하기").click()
        page.reload()
        button(page, "설정").click()
        expect(page.get_by_role("slider", name="BGM 음량", exact=True)).to_have_value("0")
        expect(page.get_by_role("slider", name="효과음 · 환경음 음량")).to_have_value("0")
        button(page, "계속하기").click()
        begin(page)
        room = active(page)
        enter(page, room)
        for count in range(3):
            item(page, "box").click()
            expect(page.locator("#caption")).to_have_text(
                "아직 정리하지 않았나 보군." if count == 0 else "이런 물건도 있었군."
            )
            compare(page, room)
        button(page, "뒤로").click()
        button(page, ROUTES[room][-1]).click()
        at(page, f"r{room:02d}")
        start = monotonic()
        item(page, "box").click()
        expect(page.locator("#game")).to_have_class("locked")
        expect(page.locator("#caption")).to_be_empty()
        expect(page.get_by_text("BAD ENDING", exact=True)).to_be_visible(timeout=9000)
        expect(page.locator(".hospital")).to_have_count(0)
        at(page, "title")
        bad_time = monotonic() - start
        assert 10 <= bad_time <= 15, bad_time
        expect(page.locator(".monitor.active")).to_have_count(0)
        assert ["sample", "bad-fade.ogg"] in page.evaluate("soundLog")
        assert not errors, errors
        print(f"Bad Ending {bad_time:.2f}s, muted playback, volume persistence and reset", flush=True)
        browser.close()


if __name__ == "__main__":
    run()
