// Ash Tide soundscape. All sounds are synthesized locally with the Web Audio API.
(() => {
  'use strict';

  const doc = globalThis.document;
  const AudioEngine = globalThis.AudioContext || globalThis.webkitAudioContext;
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const voices = new Set();
  let enabled = false, paused = false, volume = 0.65;
  let ctx, output, noise, wind, mist, timer, nextCall, nextRadio;
  let lastStep = -1, stepSide = 0;
  let conditions = { weather: '', clock: 500, eco: {}, siteId: '' };

  function wanted() {
    return enabled && !paused && !doc?.hidden;
  }

  function makeNoise() {
    const length = Math.round(ctx.sampleRate * 4.73);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = random(-1, 1);
    return buffer;
  }

  // Each source owns its processing chain. Ended and interrupted voices share cleanup.
  function voice(source, nodes, start, end, offset = 0) {
    const chain = [source, ...nodes];
    chain.forEach((node, i) => node.connect(chain[i + 1] || output));
    function release() {
      if (!voices.delete(stop)) return;
      source.onended = null;
      chain.forEach(node => node.disconnect());
    }
    function stop() {
      source.stop();
      release();
    }
    voices.add(stop);
    source.onended = release;
    if (source.buffer) source.start(start, offset);
    else source.start(start);
    if (end !== undefined) source.stop(end);
  }

  function envelope(time, duration, peak, attack) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.00001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, time + duration);
    return gain;
  }

  function tone(time, duration, hz, endHz, amplitude, type = 'sine', attack = 0.012) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + duration);
    voice(osc, [envelope(time, duration, amplitude, attack)], time, time + duration);
  }

  function air(time, duration, hz, q, amplitude, attack = 0.008) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    voice(source, [filter, envelope(time, duration, amplitude, attack)], time, time + duration, random(0, noise.duration));
  }

  function bed(type, hz, q, rate) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = rate;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    const level = ctx.createGain();
    level.gain.value = 0;
    voice(source, [filter, level], ctx.currentTime, undefined, random(0, noise.duration));
    return { filter, level };
  }

  function metal(time, hz, volume) {
    tone(time, 0.55, hz, hz * 0.99, volume);
    tone(time + 0.006, 0.31, hz * 2.71, hz * 2.68, volume * 0.46);
    tone(time, 0.15, hz * 4.13, hz * 4.08, volume * 0.19);
  }

  function crackle(time) {
    air(time, random(0.026, 0.075), random(900, 2400), 0.6, random(0.025, 0.065), 0.002);
  }

  function radio(time, amplitude) {
    air(time, 0.65, 1550, 3.1, amplitude * 1.7, 0.06);
    tone(time + 0.08, 0.12, 875, 821, amplitude * 0.42, 'triangle');
    tone(time + 0.28, 0.18, 716, 704, amplitude * 0.32, 'triangle');
  }

  function bird(time, night) {
    const pitch = night ? random(490, 670) : random(1550, 2200);
    tone(time, 0.24, pitch, pitch * (night ? 0.82 : 1.22), 0.014, 'sine', 0.06);
    tone(time + random(0.22, 0.33), 0.22, pitch * 1.12, pitch * 0.94, 0.011, 'sine', 0.05);
  }

  function drift() {
    if (!wind || !wanted()) return;
    const { clock, weather, siteId, eco } = conditions;
    const time = ctx.currentTime;
    const hour = (clock % 1440) / 60;
    const night = hour < 5.5 || hour >= 19;
    const rain = weather.includes('雨');
    const gust = /风|尘/.test(weather);
    const fog = weather.includes('雾');
    const wildlife = clamp(Number(eco?.wildlife ?? 55), 0, 100) / 100;
    const dirty = clamp(Number(eco?.pollution ?? 40), 0, 100) / 100;
    wind.filter.frequency.setTargetAtTime(random(160, 335) + (gust ? 220 : 0), time, 1.6);
    wind.level.gain.setTargetAtTime(random(0.045, 0.075) * (gust ? 1.7 : fog ? 0.65 : 1), time, 1.3);
    mist.filter.frequency.setTargetAtTime(rain ? 2050 : 760 + 180 * dirty, time, 1.4);
    mist.level.gain.setTargetAtTime(rain ? 0.047 : 0.008, time, 1.8);
    if (siteId === 'camp' && Math.random() < 0.64) {
      crackle(time);
      if (Math.random() < 0.4) crackle(time + random(0.06, 0.35));
    }
    if (time >= nextCall) {
      const industrial = ['yard', 'relay', 'station', 'sluice'].includes(siteId);
      if (industrial && Math.random() < 0.69) metal(time, random(110, 195), 0.011);
      else if (Math.random() < (0.22 + wildlife * 0.72) * (rain ? 0.45 : 1)) bird(time, night);
      nextCall = time + random(14, 38) * (night ? 1.35 : 1);
    }
    if ((siteId === 'relay' || siteId === 'station') && time >= nextRadio) {
      radio(time + 0.12, 0.012);
      nextRadio = time + random(57, 103);
    }
    timer = setTimeout(drift, random(2300, 5400));
  }

  function effect(name) {
    if (!wanted() || !wind || ctx.state !== 'running' || voices.size >= 48 || volume === 0) return;
    const t = ctx.currentTime;
    switch (name) {
      case 'step': {
        if (t - lastStep < 0.13) return;
        lastStep = t;
        stepSide ^= 1;
        air(t, 0.14, random(155, 255) + stepSide * 35, 0.65, random(0.23, 0.31));
        air(t + 0.027, 0.11, random(690, 1020), 0.8, 0.065);
        break;
      }
      case 'water':
        air(t, 0.26, 920, 0.7, 0.12, 0.021);
        tone(t + 0.047, 0.11, random(440, 520), 205, 0.05);
        tone(t + 0.14, 0.14, 610, 348, 0.033);
        break;
      case 'use':
        air(t, 0.12, 780, 1.1, 0.095);
        metal(t + 0.055, 332, 0.034);
        break;
      case 'craft':
        [0, 0.14, 0.36].forEach((delay, i) => metal(t + delay, random(220, 259) + i * 29, 0.05));
        break;
      case 'open':
      case 'close': {
        const opening = name === 'open';
        air(t, 0.18, opening ? 650 : 460, 1.2, 0.12, 0.029);
        metal(t + (opening ? 0.014 : 0.11), opening ? 335 : 221, 0.032);
        break;
      }
      case 'radio': radio(t, 0.075); break;
      case 'success':
        tone(t, 0.18, 392, 395, 0.061);
        tone(t + 0.13, 0.4, 587, 586, 0.054);
        break;
      case 'fail':
        tone(t, 0.19, 181, 144, 0.056, 'triangle');
        tone(t + 0.15, 0.21, 140, 121, 0.04, 'triangle');
        break;
      case 'click': air(t, 0.049, random(1100, 1310), 1.3, 0.12, 0.002); break;
      case 'fire':
        air(t, 0.71, 550, 0.65, 0.1, 0.09);
        [0.07, 0.14, 0.33, 0.49].forEach(delay => crackle(t + delay));
        break;
    }
  }

  const gestures = ['pointerup', 'keydown', 'click'];
  function listen(shouldListen) {
    for (const type of gestures) {
      if (shouldListen) doc?.addEventListener(type, unlock, true);
      else doc?.removeEventListener(type, unlock, true);
    }
  }

  function begin() {
    if (!wanted() || ctx.state !== 'running') return;
    listen(false);
    if (wind) return;
    const t = ctx.currentTime;
    lastStep = -1;
    wind = bed('lowpass', 185, 0.2, 0.82);
    mist = bed('bandpass', 850, 0.9, 1.03);
    output.gain.setValueAtTime(0, t);
    output.gain.setTargetAtTime(volume, t, 0.03);
    nextCall = t + random(5, 16);
    nextRadio = t + random(19, 38);
    drift();
  }

  function unlock() {
    if (!AudioEngine || !wanted()) return;
    if (!ctx) {
      try { ctx = new AudioEngine(); } catch { return; }
      output = ctx.createGain();
      output.gain.value = 0;
      output.connect(ctx.destination);
      noise = makeNoise();
      ctx.onstatechange = () => {
        if (ctx.state === 'running' && wanted()) begin();
        else if (wanted()) listen(true);
      };
    }
    // Some browsers leave the first resume pending until the next trusted gesture.
    listen(true);
    ctx.resume().then(begin, () => { if (wanted()) listen(true); });
    begin();
  }

  function reconcile() {
    if (wanted()) {
      if (!AudioEngine) return;
      if (!ctx && globalThis.navigator?.userActivation?.hasBeenActive === false) listen(true);
      else unlock();
      return;
    }
    listen(false);
    clearTimeout(timer);
    if (!ctx) return;
    output.gain.cancelScheduledValues(ctx.currentTime);
    output.gain.setValueAtTime(0, ctx.currentTime);
    voices.forEach(stop => stop());
    wind = mist = undefined;
    ctx.suspend().then(() => { if (wanted() && ctx.state === 'suspended') unlock(); }, () => {});
  }

  globalThis.FieldAudio = {
    setEnabled(value) {
      enabled = Boolean(value);
      reconcile();
    },
    setVolume(value) {
      if (!Number.isFinite(Number(value))) return;
      volume = clamp(Number(value), 0, 1);
      if (wind && wanted()) {
        output.gain.cancelScheduledValues(ctx.currentTime);
        if (volume === 0) output.gain.setValueAtTime(0, ctx.currentTime);
        else output.gain.setTargetAtTime(volume, ctx.currentTime, 0.025);
      }
    },
    environment(value) {
      if (!value) return;
      conditions = { ...conditions, ...value };
    },
    effect,
    pause(value) {
      paused = Boolean(value);
      reconcile();
    }
  };
  doc?.addEventListener('visibilitychange', reconcile);
})();
