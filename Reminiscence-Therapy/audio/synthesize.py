"""Regenerate original local OGG cues. Requires NumPy, SciPy and FFmpeg with libvorbis."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

AUDIO_DIR = Path(__file__).resolve().parent
RATE = 24000
rng = np.random.default_rng(2105)
def noise(t, low, high):
    return sosfilt(butter(2, [low, high], fs=RATE, btype='bandpass', output='sos'),
                   rng.normal(size=len(t)))
def tone(t, hz, shape=0):
    phase = 2 * np.pi * (hz * t + shape * t * t / 2)
    return np.sin(phase)
def hit(t, at, decay, hz, shift=0):
    step = t - at
    return (step >= 0) * np.exp(-np.maximum(0, step) * decay) * tone(step, hz, shift)
def pulse(t, at, decay):
    step = t - at
    return (step >= 0) * np.exp(-np.maximum(0, step) * decay)
def taps(t, samples, decay):
    return sum(weight * pulse(t, at, decay) for at, weight in samples)
def output(kind, name, seconds, source, peak=.65, loop=False):
    overlap = RATE // 3 if loop else 0
    t = np.arange(round(seconds * RATE) + overlap) / RATE
    a = source(t)
    if loop:
        n = overlap
        mix = np.linspace(0, 1, n, endpoint=False)
        a[:n] = a[-n:] * (1 - mix) + a[:n] * mix
        a = a[:-n]
    else:
        attack = np.minimum(1, t / .008)
        release = np.minimum(1, (seconds - t) / min(.055, seconds / 3))
        a *= attack * release
    a = a / max(.00001, abs(a).max()) * peak
    dest = AUDIO_DIR / kind / f'{name}.ogg'
    subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y',
                    '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0',
                    '-c:a', 'libvorbis', '-q:a', '4', str(dest)], input=a.astype('<f4').tobytes(), check=True)

beds = {
    'home': (24, lambda t: noise(t, 95, 470) * (.42 + .12 * tone(t, .125)) + .10 * tone(t, 47)),
    'guard': (24, lambda t: .28 * noise(t, 90, 500) + (.28 + .04 * tone(t, .125)) * tone(t, 58) + .071 * tone(t, 116)),
    'hallway': (24, lambda t: noise(t, 83, 400) * (.50 + .10 * tone(t, .25)) + .07 * tone(t, 41)),
    'room-base': (24, lambda t: noise(t, 125, 580) * (.55 + .05 * tone(t, .125)) + .048 * tone(t, 52)),
    'rain': (20, lambda t: noise(t, 295, 3100) * (.54 + .05 * tone(t, .80)) + .24 * noise(t, 100, 300)),
    'family-room': (7, lambda t: noise(t, 195, 1200) * (.28 + .15 * tone(t, 1.7) * tone(t, 3.2)) * np.clip((6.8 - t) / 1.5, 0, 1)
                      + .08 * hit(t, 1.4, 17, 720) + .06 * hit(t, 3.7, 21, 590)),
    'hospital': (24, lambda t: .35 * noise(t, 85, 370) + .08 * tone(t, 53) + .038 * tone(t, 106)),
}
for name, (seconds, source) in beds.items():
    output('ambient', name, seconds, source, .40, name != 'family-room')

sfx = {
    'ui-click': (.075, lambda t: .45 * hit(t, 0, 63, 225) + noise(t, 500, 1550) * pulse(t, 0, 92)),
    'object-tap': (.125, lambda t: hit(t, 0, 43, 164, -300) + .62 * noise(t, 245, 1690) * pulse(t, 0, 37)),
    'scene-transition': (.20, lambda t: noise(t, 160, 760) * np.sin(np.pi*t/.20)**2),
    'footstep-01': (.23, lambda t: .65*hit(t, 0, 22, 103, -140) + noise(t, 145, 910)*taps(t, [(0, .9),(.055,.4)], 24)),
    'footstep-02': (.21, lambda t: .57*hit(t, 0, 24, 115, -160) + noise(t, 158, 970)*taps(t, [(0, .9),(.061,.35)], 25)),
    'cloth-rustle': (.35, lambda t: noise(t, 350, 1830) * taps(t, [(.028,.8),(.14, .3),(.23,.33)], 14)),
    'notebook-pickup': (.41, lambda t: noise(t, 300, 2450)*taps(t, [(.025,.70),(.12,.85),(.23,.32)], 16) + .55*hit(t, .073, 27, 130)),
    'door-handle': (.26, lambda t: .55*noise(t, 520, 2500)*taps(t, [(0,1),(.088,.6),(.155,.7)], 32) + .36*hit(t, .13, 28, 371)),
    'door-open': (.66, lambda t: noise(t, 140, 1140)*np.sin(np.pi*t/.66)**2 + .19*tone(t, 193, -85)*np.sin(np.pi*t/.66)**3 + .5*hit(t, .08, 17, 118)),
    'chair-sit': (.48, lambda t: .57*noise(t, 230, 1320)*taps(t, [(.025,.65),(.16,.8),(.25,.4)], 10) + .55*hit(t, .15, 16, 116)),
    'clock-tick': (.065, lambda t: .44 * hit(t, 0, 84, 286) + noise(t, 550, 1990)*pulse(t, 0, 70)),
    'fluorescent-hum': (12, lambda t: (.72 + .08*tone(t, .25))*tone(t, 60) + .20*tone(t, 120) + .05*tone(t, 180)),
    'cctv-select': (.125, lambda t: .55*hit(t, 0, 42, 179) + noise(t, 450, 1970)*taps(t, [(0,1),(.035,.35)], 43)),
    'cctv-noise': (.23, lambda t: noise(t, 420, 2420)*taps(t, [(.018,.7),(.05,.64),(.12,.45)], 26)),
    'metal-cart': (.36, lambda t: .55*hit(t, 0, 14, 304) + .31*hit(t,.03, 20, 552) + noise(t, 355, 1945)*pulse(t, 0, 21)),
    'can-lift': (.31, lambda t: .72*hit(t, 0, 21, 379) + .21*hit(t,.02, 31, 778) + .56*noise(t, 540, 1770)*pulse(t, 0, 44)),
    'key-jingle': (.28, lambda t: .54*hit(t,.018, 27, 815) + .60*hit(t,.071, 39, 937) + .33*hit(t,.139, 31, 656)),
    'water-drop': (.145, lambda t: hit(t, .01, 23, 450, -1600) + .15*noise(t, 700, 1910)*pulse(t, .01, 52)),
    'phone-static': (.18, lambda t: noise(t, 490, 1440)*taps(t, [(0,.62),(.072,.39)], 23) + .17*hit(t, .012, 23, 248)),
    'pencil-write': (.71, lambda t: noise(t, 650, 2300)*taps(t, [(.02,.67),(.16,.47),(.27,.65),(.40,.48),(.55,.61)], 15)),
    'paper-turn': (.34, lambda t: noise(t, 370, 2190) * taps(t, [(.032,.65),(.10,.56),(.155,.37),(.21,.44)], 16)),
    'memory-transition': (.90, lambda t: (.52*noise(t, 95, 655)+.19*tone(t, 108, -41))*np.sin(np.pi*t/.90)**2),
    'record-fade': (.46, lambda t: (.7*noise(t, 250, 1420)+.20*tone(t, 149,-62))*np.sin(np.pi*t/.46)**1.4),
    'bad-fade': (.89, lambda t: (.37*noise(t, 88, 462)+.23*tone(t, 91,-43))*np.sin(np.pi*t/.89)**2),
    'medical-beep': (.15, lambda t: tone(t, 790) * np.sin(np.pi*t/.15)**1.4),
}
for name, (seconds, source) in sfx.items():
    output('sfx', name, seconds, source, .51, name == 'fluorescent-hum')
