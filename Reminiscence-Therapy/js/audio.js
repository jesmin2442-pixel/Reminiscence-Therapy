import { ambience, effects, music, soundPath } from './game-data.js';

const storageKey = 'reminiscence-therapy-volume';
const defaults = { bgm: .45, sfx: .65 };
const clamp = value => Math.max(0, Math.min(1, value));

function readVolumes() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Object.fromEntries(Object.entries(defaults).map(([key, value]) =>
      [key, Number.isFinite(saved?.[key]) ? clamp(saved[key]) : value]));
  } catch {
    return { ...defaults };
  }
}

export class GameAudio {
  volumes = readVolumes();
  buffers = new Map();
  loops = new Map();
  voices = new Map();
  timers = new Map();
  theme = null;
  paused = false;

  unlock() {
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.musicBus = this.context.createGain();
        this.soundBus = this.context.createGain();
        this.environment = this.context.createGain();
        this.environment.connect(this.soundBus);
        this.musicBus.connect(this.context.destination);
        this.soundBus.connect(this.context.destination);
        this.musicBus.gain.value = this.volumes.bgm;
        this.soundBus.gain.value = this.volumes.sfx;
        for (const name of Object.keys(effects)) this.load(soundPath('sfx', name));
      }
      this.context.resume().catch(() => {});
      if (this.theme?.element.paused && !this.theme.element.ended) this.theme.element.play().catch(() => {});
    } catch {
      // Silent play remains available when Web Audio is unavailable.
    }
  }

  load(src) {
    if (!this.buffers.has(src)) {
      this.buffers.set(src, fetch(src)
        .then(response => {
          if (!response.ok) throw new Error('Audio unavailable');
          return response.arrayBuffer();
        })
        .then(bytes => this.context.decodeAudioData(bytes))
        .catch(() => null));
    }
    return this.buffers.get(src);
  }

  ramp(node, value, seconds) {
    const now = this.context.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(node.gain.value, now);
    if (seconds) node.gain.linearRampToValueAtTime(value, now + seconds);
    else node.gain.setValueAtTime(value, now);
  }

  setVolume(key, value) {
    this.volumes[key] = clamp(value);
    const bus = key === 'bgm' ? this.musicBus : this.soundBus;
    if (bus) this.ramp(bus, this.volumes[key], .045);
    try { localStorage.setItem(storageKey, JSON.stringify(this.volumes)); } catch {}
  }

  setPaused(paused) {
    this.paused = paused;
    if (!this.context) return;
    this.ramp(this.environment, paused ? .25 : 1, .2);
    if (this.theme) this.ramp(this.theme.gain, this.theme.level * (paused ? .45 : 1), .2);
  }

  setMusic(id, scale = 1, fade = .9, restart = false) {
    if (!this.context) return;
    if (this.theme?.id === id && !restart) {
      this.theme.level = music[id].gain * scale;
      this.ramp(this.theme.gain, this.theme.level * (this.paused ? .45 : 1), fade);
      return;
    }

    const previous = this.theme;
    this.theme = null;
    if (previous) {
      clearTimeout(previous.cueTimer);
      this.ramp(previous.gain, 0, fade);
      const stop = () => {
        previous.element.pause();
        previous.source.disconnect();
        previous.gain.disconnect();
      };
      if (fade) setTimeout(stop, fade * 1000);
      else stop();
    }
    if (!id) return;
    const cue = music[id];
    const element = new Audio(cue.src);
    element.loop = cue.loop;
    element.currentTime = cue.start;
    const source = this.context.createMediaElementSource(element);
    const gain = this.context.createGain();
    const level = cue.gain * scale;
    gain.gain.value = 0;
    source.connect(gain).connect(this.musicBus);
    this.theme = { id, element, source, gain, level };
    this.ramp(gain, level * (this.paused ? .45 : 1), fade);
    if (cue.end !== null) {
      const playing = this.theme;
      playing.cueTimer = setTimeout(() => {
        if (this.theme === playing) this.setMusic(null, 1, .9);
      }, (cue.end - cue.start - .9) * 1000);
    }
    element.play().catch(() => {});
  }

  async play(name, { scale = 1, lowpass, group = 'scene' } = {}) {
    if (!name || !this.context || (this.paused && group !== 'ui')) return;
    if (this.voices.size >= 9 || [...this.voices.values()].some(voice => voice.name === name)) return;
    const voice = { name, group };
    this.voices.set(voice, voice);
    const buffer = await this.load(soundPath('sfx', name));
    if (!buffer || !this.voices.has(voice)) {
      this.voices.delete(voice);
      return;
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const gain = this.context.createGain();
    gain.gain.value = effects[name] * scale;
    if (lowpass) {
      const filter = this.context.createBiquadFilter();
      filter.frequency.value = lowpass;
      source.connect(filter).connect(gain);
    } else {
      source.connect(gain);
    }
    gain.connect(this.soundBus);
    voice.source = source;
    source.onended = () => this.voices.delete(voice);
    source.start();
  }

  stopVoices(group) {
    for (const voice of this.voices.values()) {
      if (group && voice.group !== group) continue;
      voice.source?.stop();
      this.voices.delete(voice);
    }
  }

  setAmbience(names, fade = .5) {
    if (!this.context) return;
    for (const [name, entry] of this.loops) {
      if (names.includes(name)) continue;
      this.loops.delete(name);
      if (!entry.source) continue;
      this.ramp(entry.gain, 0, fade);
      entry.source.stop(this.context.currentTime + fade);
    }

    for (const name of names) {
      if (this.loops.has(name)) continue;
      const entry = {};
      this.loops.set(name, entry);
      const isHum = name === 'fluorescent-hum';
      this.load(soundPath(isHum ? 'sfx' : 'ambient', name)).then(buffer => {
        if (!buffer || this.loops.get(name) !== entry) return;
        entry.source = this.context.createBufferSource();
        entry.gain = this.context.createGain();
        entry.source.buffer = buffer;
        entry.source.loop = name !== 'family-room';
        entry.gain.gain.value = 0;
        entry.source.connect(entry.gain).connect(this.environment);
        this.ramp(entry.gain, isHum ? effects[name] : ambience[name], fade);
        entry.source.start();
      });
    }
  }

  syncTimers(desired) {
    if (!this.context) return;
    for (const [name, timer] of this.timers) {
      if (desired[name]) continue;
      clearTimeout(timer);
      this.timers.delete(name);
      this.stopVoices(name);
    }
    for (const [name, options] of Object.entries(desired)) {
      if (this.timers.has(name)) continue;
      const schedule = () => {
        const delay = typeof options.delay === 'function' ? options.delay() : options.delay;
        this.timers.set(name, setTimeout(() => {
          if (!this.paused) this.play(options.sound || name, { ...options, group: name });
          schedule();
        }, delay));
      };
      schedule();
    }
  }

  update(scene, overlay, event) {
    const title = scene === 'title';
    const home = scene === 'home';
    const guard = scene === 'guard' || scene === 'guard-top' || title;
    const hall = scene.startsWith('h0');
    const room = scene.startsWith('r0');
    const timers = {};
    let beds = [];
    if (guard) beds = ['guard'];
    if (home) beds = ['home'];
    if (hall) beds = ['hallway', 'fluorescent-hum'];
    if (room) beds = ['room-base', 'fluorescent-hum', ...(scene === 'r04' ? ['rain'] : [])];
    if (home || (!title && guard) || ['r02', 'r03'].includes(scene)) {
      timers['clock-tick'] = { delay: 1000 };
    }
    if (home || guard) timers.motif = { sound: 'medical-beep', delay: 4100, scale: title ? .13 : .22, lowpass: 410 };
    if (scene === 'r03') timers['water-drop'] = { delay: 6700, scale: .49 };
    if (['detail', 'compare'].includes(overlay)) timers['cctv-noise'] = { delay: () => 15000 + 15000 * Math.random() };

    if (event === 'memory') {
      this.setMusic('memory', 1, .9, true);
      beds = { r01: ['family-room'], r04: ['rain'] }[scene] || [];
      for (const key of Object.keys(timers)) delete timers[key];
    } else if (event === 'bad') {
      this.setMusic('main', .56, .9, true);
      beds = ['home'];
      for (const key of Object.keys(timers)) delete timers[key];
      timers['clock-tick'] = { delay: 1000 };
    } else if (event === 'reveal') {
      this.setMusic('ending', 1, 1.25);
      beds = ['hospital'];
      for (const key of Object.keys(timers)) delete timers[key];
      timers.signal = { sound: 'medical-beep', delay: 1060 };
    } else if (event === 'card') {
      this.setMusic(null);
      beds = [];
      for (const key of Object.keys(timers)) delete timers[key];
    } else {
      this.setMusic(title || home ? 'main' : null, home ? .67 : 1);
    }
    this.setAmbience(beds);
    this.syncTimers(timers);
  }
}
