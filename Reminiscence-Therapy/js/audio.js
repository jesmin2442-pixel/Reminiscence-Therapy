import { asset } from './assets.js';
import { AMBIENT, BGM, ROOMS, SOUND_GAINS } from './game-data.js';

const STORAGE_KEY = 'reminiscence-therapy-audio';
const UI_SOUNDS = new Set(['ui-click', 'paper-turn', 'pencil-write', 'record-fade']);

function savedSettings() {
  const defaults = { bgm: 0.45, sfx: 0.65, bgmMuted: false, sfxMuted: false };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    for (const key of ['bgm', 'sfx']) {
      if (Number.isFinite(saved?.[key])) defaults[key] = Math.min(1, Math.max(0, saved[key]));
    }
    for (const key of ['bgmMuted', 'sfxMuted']) defaults[key] = saved?.[key] === true;
  } catch {
    // Storage can be disabled on local servers or in a private window.
  }
  return defaults;
}

export class GameAudio {
  settings = savedSettings();
  context = null;
  channels = {};
  musicRequest = { key: 'main', level: 1 };
  mode = 'start';
  paused = false;
  cctv = false;
  #buffers = new Map();
  #tracks = new Set();
  #song = null;
  #beds = new Map();
  #effects = new Set();
  #lastEffect = new Map();
  #time = 0;
  #nextNoise = 17;
  #generation = 0;
  #sceneRevision = 0;
  #prepared = new Map();
  #wanted = new Map();

  unlock() {
    try {
      if (!this.context) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        this.context = new Context();
        for (const name of ['music', 'ambient', 'effects']) {
          const channel = this.context.createGain();
          channel.gain.value = 0;
          channel.connect(this.context.destination);
          this.channels[name] = channel;
        }
        this.applySettings();
        this.setMode(this.mode, this.memoryAmbient);
        this.#startMusic(this.musicRequest, 0.3);
        setInterval(() => this.#tick(), 1000);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => {});
      if (this.#song?.element.paused) void this.#song.element.play().catch(() => {});
    } catch {
      // A missing or unavailable audio device never controls game progress.
    }
  }

  setPreference(key, value) {
    this.settings[key] = value;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // The current session still uses the requested setting.
    }
    this.applySettings();
  }

  applySettings() {
    if (!this.context) return;
    const { bgm, sfx, bgmMuted, sfxMuted } = this.settings;
    this.#level(this.channels.music.gain, bgmMuted ? 0 : bgm * (this.paused ? .65 : 1), .06);
    this.#level(this.channels.ambient.gain, sfxMuted ? 0 : sfx * (this.paused ? .4 : 1), .06);
    this.#level(this.channels.effects.gain, sfxMuted ? 0 : sfx, .06);
  }

  pause(paused) {
    this.paused = paused;
    this.applySettings();
  }

  #level(param, value, duration) {
    const now = this.context.currentTime;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
    else {
      const current = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
    }
    if (duration > 0) param.linearRampToValueAtTime(value, now + duration);
    else param.setValueAtTime(value, now);
  }

  music(key, { level = 1, fade = 0.9, restart = false } = {}) {
    this.musicRequest = { key, level };
    if (this.context) this.#startMusic(this.musicRequest, fade, restart);
  }

  warmMusic(key) {
    if (!this.context || this.#song?.key === key || this.#prepared.has(key)) return;
    const track = new Audio(asset(BGM[key].path));
    track.preload = 'auto';
    this.#prepared.set(key, track);
  }

  #startMusic({ key, level }, fade, restart = false) {
    if (key && this.#song?.key === key && !restart) {
      this.#level(this.#song.gain.gain, BGM[key].gain * level, fade);
      return;
    }
    if (this.#song) {
      const old = this.#song;
      this.#level(old.gain.gain, 0, fade);
      old.stop = setTimeout(() => this.#dropTrack(old), fade * 1000 + 30);
      this.#song = null;
    }
    if (!key) return;
    const entry = BGM[key];
    const element = this.#prepared.get(key) ?? new Audio(asset(entry.path));
    this.#prepared.delete(key);
    element.preload = 'auto';
    element.loop = entry.loop;
    element.currentTime = entry.cue;
    const source = this.context.createMediaElementSource(element);
    const gain = this.context.createGain();
    gain.gain.value = 0;
    const seam = this.context.createGain();
    source.connect(seam).connect(gain).connect(this.channels.music);
    const track = { key, element, source, seam, gain };
    if (entry.loop) {
      track.scheduleSeam = () => {
        const remaining = element.duration - element.currentTime;
        if (!Number.isFinite(remaining) || remaining > 1.2 || track.seamScheduled) return;
        const now = this.context.currentTime;
        const loopAt = now + remaining;
        seam.gain.setValueAtTime(1, Math.max(now, loopAt - .3));
        seam.gain.linearRampToValueAtTime(0, loopAt);
        seam.gain.linearRampToValueAtTime(1, loopAt + .46);
        track.seamScheduled = true;
      };
      track.resetSeam = () => {
        if (element.currentTime < 1 && track.seamScheduled) track.seamScheduled = false;
      };
      element.addEventListener('timeupdate', track.scheduleSeam);
      element.addEventListener('timeupdate', track.resetSeam);
    }
    this.#song = track;
    this.#tracks.add(this.#song);
    this.#level(gain.gain, entry.gain * level, fade);
    void element.play().catch(() => {});
  }

  #dropTrack(track) {
    clearTimeout(track.stop);
    track.element.pause();
    if (track.scheduleSeam) {
      track.element.removeEventListener('timeupdate', track.scheduleSeam);
      track.element.removeEventListener('timeupdate', track.resetSeam);
    }
    track.element.removeAttribute('src');
    track.element.load();
    track.source.disconnect();
    track.seam.disconnect();
    track.gain.disconnect();
    this.#tracks.delete(track);
  }

  async #buffer(path) {
    if (!this.#buffers.has(path)) {
      const promise = fetch(asset(path)).then(response => {
        if (!response.ok) throw new Error(path);
        return response.arrayBuffer();
      }).then(data => this.context.decodeAudioData(data)).catch(() => {
        this.#buffers.delete(path);
        return null;
      });
      this.#buffers.set(path, promise);
    }
    return this.#buffers.get(path);
  }

  warm(ids) {
    if (!this.context) return;
    for (const name of ids) void this.#buffer(`audio/sfx/${name}.ogg`);
  }

  async play(name, { level = 1, dull = false } = {}) {
    if (!name || !this.context || this.settings.sfxMuted || this.settings.sfx === 0) return;
    if (this.paused && !UI_SOUNDS.has(name)) return;
    const now = performance.now();
    if (now - (this.#lastEffect.get(name) ?? -1000) < 65) return;
    this.#lastEffect.set(name, now);
    const generation = this.#generation;
    const sceneRevision = this.#sceneRevision;
    const buffer = await this.#buffer(`audio/sfx/${name}.ogg`);
    if (!buffer || this.#effects.size >= 6 || generation !== this.#generation) return;
    if (sceneRevision !== this.#sceneRevision && !UI_SOUNDS.has(name)) return;
    if (this.paused && !UI_SOUNDS.has(name)) return;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    gain.gain.value = (SOUND_GAINS[name] ?? .25) * level;
    if (dull) {
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 410;
      source.connect(filter).connect(gain);
    } else {
      source.connect(gain);
    }
    gain.connect(this.channels.effects);
    this.#effects.add(source);
    source.onended = () => {
      this.#effects.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  }

  setMode(mode, memoryAmbient = null) {
    const changed = this.mode !== mode || this.memoryAmbient !== memoryAmbient;
    this.mode = mode;
    this.memoryAmbient = memoryAmbient;
    if (changed) {
      this.#time = 0;
      this.#sceneRevision++;
    }
    if (!this.context) return;
    const desired = new Map();
    const bed = name => desired.set(name, {
      path: `audio/ambient/${name}.ogg`, level: AMBIENT[name], loop: name !== 'family-room',
    });
    const addHum = () => desired.set('hum', {
      path: 'audio/sfx/fluorescent-hum.ogg', level: SOUND_GAINS['fluorescent-hum'], loop: true,
    });
    if (mode === 'start' || mode === 'guard' || mode === 'guardTop' || mode === 'bridge') bed('guard');
    if (mode === 'home' || mode === 'bad') bed('home');
    if (mode.startsWith('h0')) {
      bed('hallway');
      addHum();
    }
    if (ROOMS[mode]) {
      bed('room-base');
      addHum();
      if (mode === 'r04') bed('rain');
    }
    if (mode === 'memory' && memoryAmbient) bed(memoryAmbient);
    if (mode === 'hospital') bed('hospital');

    this.#wanted = desired;
    for (const [name, existing] of this.#beds) {
      if (desired.has(name)) continue;
      this.#beds.delete(name);
      if (!existing.source) continue;
      this.#level(existing.gain.gain, 0, .48);
      existing.source.stop(this.context.currentTime + .5);
    }
    for (const [name, entry] of desired) {
      if (!this.#beds.has(name)) void this.#enterBed(name, entry);
    }
  }

  async #enterBed(name, entry) {
    const token = {};
    this.#beds.set(name, token);
    const buffer = await this.#buffer(entry.path);
    if (!buffer || !this.#wanted.has(name) || this.#beds.get(name) !== token) return;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = entry.loop;
    gain.gain.value = 0;
    source.connect(gain).connect(this.channels.ambient);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    Object.assign(token, { source, gain });
    source.start();
    this.#level(gain.gain, this.mode === 'start' ? entry.level * .4 : entry.level, .5);
  }

  cameraOpen(active) {
    if (active && !this.cctv) this.#nextNoise = 15 + Math.floor(Math.random() * 16);
    this.cctv = active;
  }

  #tick() {
    if (this.paused) return;
    this.#time++;
    const mode = this.mode;
    if (['home', 'bad', 'guardTop', 'guard', 'r02', 'r03'].includes(mode)) this.play('clock-tick', { level: .55 });
    if (['start', 'home', 'guardTop', 'guard'].includes(mode) && this.#time % 7 === 2) {
      this.play('medical-beep', { level: .27, dull: true });
    }
    if (mode === 'hospital') this.play('medical-beep', { level: .72 });
    if (mode === 'r03' && this.#time % 11 === 6) this.play('water-drop', { level: .49 });
    if (this.cctv && --this.#nextNoise <= 0) {
      this.play('cctv-noise');
      this.#nextNoise = 15 + Math.floor(Math.random() * 16);
    }
  }

  reset() {
    this.#generation++;
    for (const source of this.#effects) source.stop();
    this.#effects.clear();
    this.#lastEffect.clear();
    for (const track of this.#tracks) this.#dropTrack(track);
    for (const element of this.#prepared.values()) {
      element.removeAttribute('src');
      element.load();
    }
    this.#prepared.clear();
    this.#song = null;
    this.paused = false;
    this.cctv = false;
    this.applySettings();
    this.setMode('start');
    this.music('main', { fade: .55 });
  }
}
