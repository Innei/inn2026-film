// Render short stereo effects once per shell. Offsets are relative to launch,
// including travel time from the shell to the viewer on shore.
const rate = 24000, tau = 2 * Math.PI;
const rand = (a, b) => a + Math.random() * (b - a);
const noise = () => Math.random() * 2 - 1;

export function renderShell(ctx, shot) {
  const { flight, distance, kind, radius, delay } = shot;
  const impact = flight + delay;
  const buf = ctx.createBuffer(2, Math.ceil((impact + 2.3) * rate), rate);
  const mono = new Float32Array(buf.length);
  const strength = (0.76 + radius) * (1 - distance * 0.27);
  // Low thump, whistling air, then a moment of quiet at the top of the arc.
  const pitch = rand(830, 1550), whistle = Math.random() < 0.38 ? 0 : rand(0.002, 0.008);
  const airLevel = rand(0.006, 0.015), slide = rand(0.22, 0.78);
  let hiss = 0, phase = 0;
  for (let i = 0; i < flight * rate; i++) {
    const t = i / rate, u = t / flight;
    hiss += (noise() - hiss) * 0.35;
    phase += tau * pitch * (1.19 - u * slide + 0.018 * Math.sin(t * 37)) / rate;
    mono[i] = (airLevel * hiss + whistle * Math.sin(phase)) * Math.sin(Math.PI * u) ** 2;
  }

  // A sharp pressure front, resonant low end and turbulent rumble decay at
  // different rates. Small secondary reports are shorter and brighter.
  function report(at, level, tone, decay) {
    const start = Math.round(at * rate);
    let low = 0, mid = 0, wave = 0;
    const spark = tone > 200;
    const brightness = (spark ? 0.9 : rand(0.36, 0.56)) * (1 - distance * 0.55);
    const fall = Math.exp(-1 / (rate * decay));
    const attack = spark ? 0.0002 : rand(0.002, 0.006);
    const sweepFall = Math.exp(-65 / rate), bodyFall = fall ** 3.8, snapFall = fall ** 12;
    let sweep = 1.9, body = 0.16, snap = 1;
    for (let i = start, a = level; i < mono.length && a > level * 0.002; i++, a *= fall) {
      const t = (i - start) / rate;
      mid += (noise() - mid) * brightness;
      low += (mid - low) * (tone * 5 / rate);
      if (spark) {
        mono[i] += a * Math.min(1, t / attack) * (mid - low * 0.88);
        continue;
      }
      wave += tau * tone / rate * (0.76 + sweep);
      mono[i] += a * Math.min(1, t / attack) * (2.2 * low + body * Math.sin(wave) + mid * (0.24 + snap));
      sweep *= sweepFall; body *= bodyFall; snap *= snapFall;
    }
  }
  report(delay * 0.57, 0.043, rand(105, 147), 0.054);
  const heavy = kind === "willow" || kind === "chrysanthemum";
  const tone = rand(0.85, 1.18) * (heavy ? 61 : 95);
  report(impact, heavy ? 0.24 : 0.15, tone, heavy ? rand(0.22, 0.31) : rand(0.1, 0.19));
  if (heavy) report(impact + rand(0.036, 0.078), 0.108, tone * 0.72, 0.33);
  for (let i = 0; i < 8; i++) {
    const t = rand(0.035, 0.44);
    report(impact + t, 0.058 * Math.exp(-t * 5), rand(50, 135), rand(0.08, 0.24));
  }
  for (const b of shot.breaks) {
    report(impact + b.time, rand(0.034, 0.085), rand(230, 480), rand(0.012, 0.038));
  }
  if (kind === "willow" || kind === "bouquet") {
    const count = kind === "willow" ? 64 : 38;
    for (let i = 0; i < count; i++) {
      const t = rand(0.56, kind === "willow" ? 1.86 : 1.27);
      report(impact + t, rand(0.009, 0.048) * (1.4 - t * 0.49), rand(440, 920), rand(0.003, 0.015));
    }
  }

  // Across the bay, soften the initial sound with distance. Diffuse echoes
  // arrive from both shores even when the launch is far off to one side.
  const pan = (shot.x - 0.5) * 1.36;
  const echoes = Array.from({ length: 6 }, (_, i) => rand(0.07, 0.15) + 0.073 * i);
  for (let channel = 0; channel < 2; channel++) {
    const data = buf.getChannelData(channel);
    const direct = Math.sqrt(0.5 + (channel - 0.5) * pan);
    let air = 0;
    for (let i = 0; i < data.length; i++) {
      air += (mono[i] - air) * (0.86 - 0.64 * distance);
      data[i] = direct * air;
    }
    for (const echo of echoes) {
      const offset = Math.round((echo + rand(0, 0.017)) * rate);
      const gain = rand(0.1, 0.23) * Math.exp(-echo * 3.5);
      let reflected = 0;
      for (let i = offset; i < data.length; i++) {
        reflected += 0.082 * (mono[i - offset] - reflected);
        data[i] += reflected * gain;
      }
    }
    for (let i = 0; i < data.length; i++) data[i] = 0.215 * Math.tanh(data[i] * strength / 0.215);
  }
  return buf;
}

export class FireworkSound {
  buffers = new WeakMap();
  playing = new Map();
  sync(ctx, scene) {
    for (const [shot, voice] of this.playing) {
      if (scene?.shots.includes(shot) && scene.elapsed - shot.start <= voice.buffer.duration) continue;
      voice.stop();
      this.playing.delete(shot);
    }
    if (!scene || ctx?.state !== "running") return;
    for (const shot of scene.shots) {
      const age = scene.elapsed - shot.start;
      if (age < 0 || age > shot.flight + shot.delay + 2.3 || this.playing.has(shot)) continue;
      if (!this.buffers.has(shot)) this.buffers.set(shot, renderShell(ctx, shot));
      const source = ctx.createBufferSource();
      source.buffer = this.buffers.get(shot);
      const gain = ctx.createGain();
      const nearby = scene.shots.filter(s => Math.abs(s.at - shot.at) < 0.42).length;
      gain.gain.value = 0.82 / Math.sqrt(nearby);
      source.connect(gain).connect(ctx.destination);
      source.start(0, age);
      this.playing.set(shot, source);
    }
  }
}
