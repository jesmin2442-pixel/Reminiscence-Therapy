"""Regenerate the game's original synthesized Ogg beds and effects (Python, NumPy, ffmpeg)."""
from pathlib import Path
import subprocess
import wave
from io import BytesIO

import numpy as np

ROOT = Path(__file__).resolve().parent
RATE = 32000
RNG = np.random.default_rng(7612)
TAU = 2 * np.pi

def timeline(seconds):
    return np.arange(round(seconds * RATE)) / RATE

def noise(t, low, high):
    frequencies = np.fft.rfftfreq(t.size, 1 / RATE)
    white = np.fft.rfft(RNG.normal(size=t.size))
    band = (1 - np.exp(-(frequencies / low) ** 2)) * np.exp(-(frequencies / high) ** 2)
    signal = np.fft.irfft(white * band, n=t.size)
    return signal / (signal.std() * 3.2 + 1e-9)

def tone(t, hz, end=None):
    slope = 0 if end is None else (end - hz) / max(t[-1], 1 / RATE)
    return np.sin(TAU * (t * hz + t * t * slope / 2))

def gate(t, length, attack=.015, release=.05):
    return np.minimum(1, t / attack) * np.minimum(1, np.maximum(0, length - t) / release)

def strike(t, low, high, hz, decay, pitch_end=None):
    return (.43 * noise(t, low, high) + .37 * tone(t, hz, pitch_end)) * np.exp(-t / decay)

def taps(t, onsets, pitch, decay):
    y = np.zeros(t.size)
    for index, onset in enumerate(onsets):
        start = round(onset * RATE)
        local = t[:t.size - start]
        y[start:] += ((.24 * tone(local, pitch + 47 * index) + .14 * tone(local, pitch * 1.48))
                      * np.exp(-local / decay) * np.minimum(1, local / .003))
    return y

def save(kind, name, signal):
    pcm = (np.clip(signal, -.92, .92) * 32767).astype("<i2")
    audio = BytesIO()
    with wave.open(audio, "wb") as wav:
        wav.setparams((1, 2, RATE, len(pcm), "NONE", "not compressed"))
        wav.writeframes(pcm.tobytes())
    path = ROOT / kind / f"{name}.ogg"
    path.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "wav", "-i", "pipe:0",
                    "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", "4", str(path)],
                   input=audio.getvalue(), check=True)

def beds():
    t = timeline(24)
    swell = .8 + .16 * tone(t, 3 / 24) + .04 * tone(t, 7 / 24)
    save("ambient", "home", swell * (.30 * noise(t, 34, 240) + .065 * tone(t, 55)))
    save("ambient", "guard", swell * (.32 * noise(t, 65, 425) + .10 * tone(t, 59) + .03 * tone(t, 118)))
    save("ambient", "hallway", swell * (.30 * noise(t, 27, 155) + .13 * noise(t, 140, 470)))
    save("ambient", "room-base", swell * (.19 * noise(t, 33, 260) + .07 * tone(t, 48)))
    save("ambient", "hospital", swell * (.20 * noise(t, 70, 450) + .035 * tone(t, 115)))
    rain = (.44 * noise(t, 255, 3700) + .13 * noise(t, 118, 1150)) * swell
    save("ambient", "rain", rain)
    family = timeline(6)
    movement = .37 + .31 * tone(family, 1.2) ** 2 + .15 * tone(family, 2.1)
    room_tone = .65 * noise(family, 170, 1370) * movement + taps(family, [1.05, 1.66, 3.2, 4.1], 507, .11)
    save("ambient", "family-room", room_tone * gate(family, 6, .36, .6))
    t = timeline(10)
    save("sfx", "fluorescent-hum", (.23 * tone(t, 60) + .08 * tone(t, 120) + .045 * tone(t, 180))
         * (.76 + .18 * tone(t, .3)))

def effects():
    durations = {
        "ui-click": .075, "object-tap": .135, "scene-transition": .205,
        "footstep-01": .228, "footstep-02": .238, "cloth-rustle": .340,
        "notebook-pickup": .362, "door-handle": .250, "door-open": .610,
        "chair-sit": .430, "clock-tick": .072, "cctv-select": .130,
        "cctv-noise": .202, "metal-cart": .375, "can-lift": .301,
        "key-jingle": .284, "water-drop": .165, "phone-static": .177,
        "pencil-write": .685, "paper-turn": .310, "memory-transition": .840,
        "record-fade": .492, "bad-fade": .865, "medical-beep": .150,
    }
    for name, seconds in durations.items():
        t = timeline(seconds)
        if name == "ui-click":
            signal = strike(t, 170, 1310, 235, .029)
        elif name == "object-tap":
            signal = strike(t, 100, 1110, 170, .048, 123)
        elif name == "scene-transition":
            signal = noise(t, 80, 470) * .42
        elif name.startswith("footstep"):
            hz = 102 if name.endswith("01") else 86
            signal = strike(t, 76, 889, hz, .061, hz * .56) + .27 * noise(t, 320, 1050) * np.exp(-t / .076)
        elif name == "cloth-rustle":
            signal = noise(t, 240, 1620) * (.16 + .25 * tone(t, 4.2)**2)
        elif name == "notebook-pickup":
            signal = .44 * noise(t, 210, 2950) * tone(t, 3.3)**2 + strike(t, 87, 530, 102, .09)
        elif name == "door-handle":
            signal = taps(t, [0, .052, .113], 540, .032) + .27 * strike(t, 200, 1500, 109, .10)
        elif name == "door-open":
            signal = .32 * tone(t, 117, 65) * np.exp(-t / .28) + noise(t, 120, 780) * .32
        elif name == "chair-sit":
            signal = .53 * strike(t, 83, 612, 104, .18, 73) + .32 * noise(t, 210, 1660)
        elif name == "clock-tick":
            signal = .65 * strike(t, 470, 2500, 480, .021)
        elif name == "cctv-select":
            signal = strike(t, 160, 900, 180, .045) + .4 * taps(t, [.024, .069], 360, .025)
        elif name == "cctv-noise":
            signal = .57 * noise(t, 388, 2200) * (.5 + .5 * tone(t, 38)**2)
        elif name == "metal-cart":
            signal = taps(t, [0, .06, .10], 418, .07) + .16 * strike(t, 310, 2540, 210, .15)
        elif name == "can-lift":
            signal = taps(t, [0, .07], 689, .073) + .20 * noise(t, 265, 1630) * np.exp(-t / .12)
        elif name == "key-jingle":
            signal = taps(t, [.012, .074, .129], 963, .052)
        elif name == "water-drop":
            signal = .65 * tone(t, 600, 855) * np.exp(-t / .042) + .15 * noise(t, 440, 1920) * np.exp(-t / .035)
        elif name == "phone-static":
            signal = .51 * noise(t, 410, 2160) * (.2 + .8 * tone(t, 20)**2)
        elif name == "pencil-write":
            signal = .59 * noise(t, 710, 4700) * (.08 + .92 * tone(t, 5.2)**2)
        elif name == "paper-turn":
            signal = .57 * noise(t, 230, 2900) * (.8 + .2 * tone(t, 14))
        elif name == "medical-beep":
            signal = .68 * tone(t, 790)
        else:
            ending = {"memory-transition": 65, "bad-fade": 43, "record-fade": 77}[name]
            signal = .26 * tone(t, 108, ending) + .40 * noise(t, 71 if name != "record-fade" else 190, 820)
        attack = min(.18, seconds * .29) if name in ("memory-transition", "bad-fade", "record-fade") else .008
        release = min(.31, seconds * .48)
        save("sfx", name, signal * gate(t, seconds, attack, release))

if __name__ == "__main__":
    beds()
    effects()
