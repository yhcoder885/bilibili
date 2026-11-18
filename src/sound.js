/* Wind moves through the wire, the shop skin and the buried ventilation shaft. */
(() => {
  "use strict";

  const state = {
    scene: "street",
    wind: 0.28,
    installed: false,
    ending: false,
  };
  let enabled = false;
  let gestureReceived = false;
  let graph;
  let sleepTimer;
  let nextDetail = 0;
  let nextMix = 0;
  const lastCue = new Map();
  let stride = 1;
  let threat = 0;
  const random = (low, high) => low + Math.random() * (high - low);

  function sceneKey(scene) {
    const key = String(scene || "").toLowerCase();
    if (/shaft|under|lower|tunnel|bunker|substation|井|地下/.test(key))
      return "shaft";
    if (/work|shop|garage|shed|repair|shelter|车间|工棚/.test(key))
      return "workshop";
    return "street";
  }

  function windStrength(value) {
    const levels = {
      calm: 0.12,
      low: 0.2,
      rising: 0.5,
      gust: 0.84,
      high: 0.88,
      storm: 1,
    };
    const n = Number(value);
    return Number.isFinite(n)
      ? Math.max(0, Math.min(1, n))
      : (levels[value] ?? 0.28);
  }

  function nodeGain(ctx, value = 1) {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  }

  function filter(ctx, type, frequency, q = 0.7) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  function pan(ctx, value) {
    if (!ctx.createStereoPanner) return nodeGain(ctx);
    const node = ctx.createStereoPanner();
    node.pan.value = value;
    return node;
  }

  function tone(ctx, type, frequency) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    return osc;
  }

  function noiseBuffer(ctx, seconds) {
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * seconds),
      ctx.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random(-1, 1);
    return buffer;
  }

  function roomImpulse(ctx) {
    const duration = 3.6;
    const frames = Math.ceil(duration * ctx.sampleRate);
    const buffer = ctx.createBuffer(2, frames, ctx.sampleRate);
    for (let side = 0; side < 2; side++) {
      const data = buffer.getChannelData(side);
      let diffuse = 0;
      for (
        let i = Math.round(ctx.sampleRate * (0.035 + side * 0.009));
        i < frames;
        i++
      ) {
        const t = i / ctx.sampleRate;
        diffuse = 0.68 * diffuse + 0.32 * random(-1, 1);
        data[i] = diffuse * Math.exp(-1.9 * t) * Math.min(1, t * 10);
      }
      for (const t of [0.056, 0.119, 0.177, 0.274, 0.413]) {
        data[Math.round((t + side * 0.012) * ctx.sampleRate)] +=
          2.1 * Math.exp(-5 * t);
      }
    }
    return buffer;
  }

  function makeGraph() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    const ctx = new Audio();
    const master = nodeGain(ctx, 0);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 10;
    limiter.ratio.value = 4;
    master.connect(limiter).connect(ctx.destination);

    const room = ctx.createConvolver();
    room.buffer = roomImpulse(ctx);
    room.connect(filter(ctx, "lowpass", 2050)).connect(master);

    const noise = noiseBuffer(ctx, 3.71);
    function bed(type, frequency, q, position, rate) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.playbackRate.value = rate;
      const color = filter(ctx, type, frequency, q);
      const level = nodeGain(ctx, 0);
      src
        .connect(color)
        .connect(level)
        .connect(pan(ctx, position))
        .connect(master);
      src.start(0, random(0, noise.duration));
      return { level, color };
    }

    const air = bed("lowpass", 635, 0.6, -0.31, 0.86);
    const sand = bed("bandpass", 1630, 0.82, 0.59, 1.21);
    const vent = bed("bandpass", 124, 1.82, -0.1, 0.94);
    const turbine = nodeGain(ctx, 0);
    const drive = nodeGain(ctx, 0);
    turbine.connect(pan(ctx, -0.1)).connect(master);
    drive.connect(pan(ctx, 0.17)).connect(master);

    // The motor's slow, uneven beat comes from two closely spaced partials.
    const spin = [];
    for (const [hz, weight, bus] of [
      [43.7, 0.44, turbine],
      [87.4, 0.37, turbine],
      [88.05, 0.12, turbine],
      [131.2, 0.2, drive],
      [175.1, 0.11, drive],
      [218.9, 0.055, drive],
    ]) {
      const osc = tone(ctx, "sine", hz);
      osc.connect(nodeGain(ctx, weight)).connect(bus);
      osc.start();
      spin.push({ osc, hz });
    }

    return { ctx, master, room, noise, air, sand, vent, turbine, drive, spin };
  }

  function glide(param, value, t, time = 0.48) {
    param.setTargetAtTime(value, t, time);
  }

  function mix() {
    if (!graph) return;
    const { ctx, air, sand, vent, turbine, drive, spin } = graph;
    const t = ctx.currentTime;
    const street = state.scene === "street";
    const shop = state.scene === "workshop";
    const shaft = state.scene === "shaft";
    const gust = Math.max(
      0,
      Math.sin(t * 0.39) * 0.63 + Math.sin(t * 0.173 + 1.7) * 0.34,
    );
    const exposure = 0.18 + state.wind * (0.55 + gust * 0.46);
    glide(
      air.level.gain,
      (street ? 0.38 : shop ? 0.11 : 0.035) *
        (0.42 + exposure) *
        (1 - 0.24 * threat),
      t,
    );
    glide(
      air.color.frequency,
      (street ? 505 : shop ? 315 : 152) + exposure * (street ? 705 : 114),
      t,
    );
    glide(
      sand.level.gain,
      (street ? 0.089 : shop ? 0.014 : 0.002) * exposure,
      t,
    );
    glide(sand.color.frequency, 1050 + 1390 * exposure, t);
    glide(vent.level.gain, shaft ? 0.31 : shop ? 0.073 : 0.022, t);
    const running = state.installed || state.ending;
    glide(
      turbine.gain,
      shaft ? (running ? 0.165 : 0.093) : shop ? 0.021 : 0.007,
      t,
      0.75,
    );
    glide(
      drive.gain,
      running ? (shaft ? 0.21 : shop ? 0.045 : 0.013) : 0,
      t,
      0.95,
    );
    for (const { osc, hz } of spin) {
      glide(
        osc.frequency,
        hz * (running ? 1.22 : 0.86) + 0.1 * Math.sin(t * 0.29),
        t,
        1.5,
      );
    }
    nextMix = t + 0.19;
  }

  function active() {
    return (
      enabled && graph && !document.hidden && graph.ctx.state === "running"
    );
  }

  // Send the same impact into the shaft and onto its dry stereo bearing.
  function envelope(position, duration, attack, volume, wet, start) {
    const { ctx, master, room } = graph;
    const amp = nodeGain(ctx, 0);
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(volume, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    const place = pan(ctx, position);
    amp.connect(place).connect(master);
    const send = wet > 0 ? nodeGain(ctx, wet) : null;
    if (send) amp.connect(send).connect(room);
    return {
      input: amp,
      release() {
        amp.disconnect();
        place.disconnect();
        if (send) send.disconnect();
      },
    };
  }

  function impact(
    fundamental,
    partials,
    duration,
    amount,
    position,
    wet,
    delay = 0,
    attack = 0.009,
  ) {
    const { ctx } = graph;
    const start = ctx.currentTime + delay;
    let voices = partials.length;
    const env = envelope(position, duration, attack, amount, wet, start);
    for (const [ratio, level] of partials) {
      const osc = tone(ctx, "sine", fundamental * ratio);
      const gain = nodeGain(ctx, level);
      osc.frequency.setTargetAtTime(
        fundamental * ratio * 0.981,
        start + attack,
        duration * 0.45,
      );
      osc.connect(gain).connect(env.input);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
        if (--voices === 0) env.release();
      };
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }
  }

  function scrape(
    frequency,
    q,
    duration,
    amount,
    position,
    wet = 0,
    delay = 0,
  ) {
    const { ctx, noise } = graph;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const color = filter(ctx, "bandpass", frequency, q);
    color.frequency.setTargetAtTime(
      frequency * 0.61,
      start + duration * 0.22,
      duration / 3,
    );
    const env = envelope(
      position,
      duration,
      duration * 0.23,
      amount,
      wet,
      start,
    );
    src.connect(color).connect(env.input);
    src.onended = () => {
      src.disconnect();
      color.disconnect();
      env.release();
    };
    src.start(start, random(0, noise.duration));
    src.stop(start + duration + 0.02);
  }

  const plate = [
    [1, 0.62],
    [1.51, 0.25],
    [2.74, 0.09],
    [4.28, 0.04],
  ];
  const wire = [
    [1, 0.28],
    [2.02, 0.51],
    [3.17, 0.13],
    [4.29, 0.05],
  ];
  const bore = [
    [1, 0.56],
    [2.36, 0.25],
    [3.85, 0.09],
  ];

  function detail(t) {
    const where = random(-0.77, 0.77);
    if (state.scene === "street") {
      if (Math.random() < 0.45 + state.wind * 0.13) {
        impact(
          random(128, 174),
          wire,
          random(1.7, 3.8),
          0.037 + state.wind * 0.019,
          where,
          0.04,
          0,
          0.42,
        );
      } else {
        scrape(
          random(920, 1810),
          1.17,
          random(0.45, 1.32),
          0.1 + state.wind * 0.1,
          where,
        );
      }
      nextDetail = t + random(2.3, 7.2) / (0.83 + state.wind * 0.38);
    } else if (state.scene === "workshop") {
      const hz = random(78, 137);
      impact(hz, plate, 0.85, 0.06, where, 0.12);
      scrape(hz * 3.8, 2.6, 0.37, 0.12, where, 0.1, 0.05);
      if (Math.random() < 0.44)
        impact(hz * 1.02, plate, 0.43, 0.027, where, 0.12, 0.2);
      nextDetail = t + random(3.8, 8.8);
    } else {
      impact(random(405, 526), bore, 0.34, 0.044, where, 0.91);
      nextDetail = t + random(5.2, 10.8);
    }
  }

  function update(scene, wind, installed, ending) {
    const next = sceneKey(scene);
    if (next !== state.scene && graph) {
      nextMix = 0;
      nextDetail = graph.ctx.currentTime + random(0.77, 2.0);
    }
    Object.assign(state, {
      scene: next,
      wind: windStrength(wind),
      installed: !!installed,
      ending: !!ending,
    });
    if (!active()) return;
    const t = graph.ctx.currentTime;
    if (t >= nextMix) mix();
    if (t >= nextDetail) detail(t);
  }

  function servo(from, to, duration, volume, at, wet) {
    const { ctx } = graph;
    const t = ctx.currentTime;
    const osc = tone(ctx, "sawtooth", from);
    const shell = filter(ctx, "bandpass", 690, 1.5);
    const env = envelope(at, duration, duration * 0.25, volume, wet, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration * 0.78);
    shell.frequency.exponentialRampToValueAtTime(1080, t + duration);
    osc.connect(shell).connect(env.input);
    osc.onended = () => {
      osc.disconnect();
      shell.disconnect();
      env.release();
    };
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  const actionSounds = {
    step(at, wet) {
      stride *= -1;
      const side = Math.max(-1, Math.min(1, at + stride * 0.095));
      impact(random(77, 97), bore, 0.115, 0.091, side, wet);
      scrape(random(700, 1040), 0.83, 0.14, 0.2, side, wet, 0.024);
    },
    "hound-step"(at, wet) {
      const hz = random(147, 178);
      impact(hz, plate, 0.15, 0.064 + threat * 0.044, at, wet);
      impact(hz * 2.7, bore, 0.1, 0.035, at, wet, 0.047);
    },
    alert(at, wet) {
      servo(133, 321, 0.34, 0.4, at, wet);
      impact(193, plate, 0.2, 0.11, at, wet, 0.23);
    },
    windup(at, wet) {
      // Increasing spring tension makes the pounce audible before the landing.
      servo(94, 455, 0.48, 0.47, at, wet);
      scrape(1940, 2.0, 0.31, 0.3, at, wet, 0.1);
    },
    pounce(at, wet) {
      scrape(1190, 0.8, 0.24, 0.39, at, wet);
      impact(80, plate, 0.31, 0.26, at, wet, 0.12);
      impact(266, wire, 0.27, 0.105, at, wet, 0.15);
    },
    lure(at, wet) {
      // The clapper hits the tin at progressively shorter intervals as it settles.
      for (const [delay, hz, volume] of [
        [0, 805, 0.16],
        [0.36, 611, 0.13],
        [0.64, 830, 0.105],
        [0.86, 628, 0.088],
        [1.03, 794, 0.06],
      ]) {
        impact(hz, plate, 0.21, volume, at, wet, delay);
      }
    },
    dodge(at, wet) {
      scrape(1520, 0.85, 0.27, 0.34, at, wet);
      impact(102, bore, 0.12, 0.12, at, wet, 0.19);
    },
    hit(at, wet) {
      impact(71, plate, 0.34, 0.31, at, wet);
      scrape(510, 0.82, 0.37, 0.34, at, wet, 0.025);
      impact(345, bore, 0.4, 0.072, at, wet, 0.11);
    },
    hide(at, wet) {
      scrape(640, 1.0, 0.39, 0.27, at, wet);
      impact(106, bore, 0.2, 0.074, at, wet, 0.21);
    },
    safe(at, wet) {
      impact(119, plate, 0.36, 0.12, at, wet);
      scrape(840, 0.7, 0.68, 0.16, at, wet, 0.2);
    },
    gate(at, wet) {
      scrape(414, 1.6, 0.58, 0.38, at, wet);
      impact(88, plate, 0.47, 0.18, at, wet, 0.37);
    },
    use(at, wet) {
      scrape(1120, 1.2, 0.17, 0.18, at, wet);
      impact(214, plate, 0.13, 0.067, at, wet, 0.09);
    },
  };

  function cue(name, position) {
    if (!active()) return;
    const key = String(name || "").toLowerCase();
    const t = graph.ctx.currentTime;
    // A coincident footfall must never mask the attack warning.
    if (t - (lastCue.get(key) ?? -1) < 0.08) return;
    lastCue.set(key, t);
    const wet =
      state.scene === "shaft"
        ? 0.64
        : state.scene === "workshop"
          ? 0.13
          : 0.016;
    if (Object.hasOwn(actionSounds, key)) {
      const at = Number.isFinite(position)
        ? Math.max(-1, Math.min(1, position))
        : 0;
      actionSounds[key](at, wet);
    } else if (/install|repair|drive|finish|ending/.test(key)) {
      scrape(420, 1.7, 0.47, 0.21, -0.16, wet);
      impact(109, plate, 0.66, 0.081, 0.08, wet, 0.18);
      impact(171, plate, 0.32, 0.043, 0.09, wet, 0.33);
    } else if (/door|travel|move|enter|leave|step/.test(key)) {
      scrape(470, 0.9, 0.32, 0.23, -0.24, wet);
      scrape(340, 0.8, 0.27, 0.17, 0.1, wet, 0.23);
    } else if (/water|drink/.test(key)) {
      impact(216, bore, 0.17, 0.032, 0.15, wet);
      scrape(1150, 0.8, 0.41, 0.074, 0.13, wet, 0.1);
    } else {
      scrape(/wrap|cloth/.test(key) ? 1260 : 750, 1.2, 0.24, 0.125, -0.14, wet);
      if (/pickup|take|tin|belt|metal/.test(key))
        impact(241, plate, 0.19, 0.026, -0.05, wet, 0.07);
    }
  }

  function syncOutput() {
    clearTimeout(sleepTimer);
    if (enabled && !document.hidden && gestureReceived) {
      if (!graph) {
        graph = makeGraph();
        if (!graph) return;
        nextDetail = graph.ctx.currentTime + random(1.0, 2.3);
      }
      const { ctx, master } = graph;
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      glide(master.gain, 0.75, ctx.currentTime, 0.1);
      mix();
    } else if (graph) {
      const { ctx, master } = graph;
      glide(master.gain, 0, ctx.currentTime, 0.036);
      sleepTimer = setTimeout(() => {
        if ((!enabled || document.hidden) && ctx.state === "running")
          ctx.suspend().catch(() => {});
      }, 200);
    }
  }

  function onGesture(event) {
    if (!event.isTrusted) return;
    gestureReceived = true;
    if (enabled && (!graph || graph.ctx.state !== "running")) syncOutput();
  }

  window.addEventListener("pointerdown", onGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener("pointerup", onGesture, {
    capture: true,
    passive: true,
  });
  window.addEventListener("click", onGesture, { capture: true, passive: true });
  window.addEventListener("keydown", onGesture, {
    capture: true,
    passive: true,
  });
  document.addEventListener("visibilitychange", syncOutput);
  window.Soundscape = {
    set(on) {
      enabled = !!on;
      syncOutput();
    },
    update,
    cue,
    intensity(level) {
      threat = Math.max(0, Math.min(1, Number(level) || 0));
    },
  };
})();
