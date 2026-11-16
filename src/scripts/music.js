const button = document.querySelector("#music-toggle");
const volumeRing = document.querySelector("#volume-ring");
const volumeHit = volumeRing.querySelector(".volume-hit");

if (document.documentElement.dataset.dragGuard !== "true") {
  document.documentElement.dataset.dragGuard = "true";
  document.addEventListener("dragstart", (event) => {
    if (event.target instanceof Element && event.target.closest("img")) {
      event.preventDefault();
    }
  });
}

const notes = [220, 261.63, 293.66, 329.63, 392, 329.63, 293.66, 261.63];
const fullGain = 0.08;
const beat = 720;

function generatedPlayer(audioContext) {
  const master = audioContext.createGain();
  master.gain.value = fullGain;
  master.connect(audioContext.destination);

  let step = 0;
  let timer = 0;
  let playing = false;
  let remaining = 0;
  let mark = 0;
  const active = [];

  function tone(frequency, time, duration, level) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.05);
    active.push(oscillator);
    oscillator.onended = () => {
      const index = active.indexOf(oscillator);
      if (index >= 0) {
        active.splice(index, 1);
      }
    };
  }

  function silence() {
    const now = audioContext.currentTime;
    for (const oscillator of active) {
      try {
        oscillator.stop(now);
      } catch (error) {}
    }
    active.length = 0;
  }

  function tick() {
    if (!playing) {
      return;
    }

    const now = audioContext.currentTime;
    tone(notes[step % notes.length], now, 1.15, 0.18);

    if (step % 4 === 0) {
      tone(110, now, 2.2, 0.08);
    }

    step += 1;
    remaining = beat;
    mark = performance.now();
    timer = window.setTimeout(tick, beat);
  }

  return {
    async prepare() {},
    setVolume(amount) {
      master.gain.setTargetAtTime(fullGain * amount, audioContext.currentTime, 0.02);
    },
    async start() {
      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

      playing = true;
      mark = performance.now();
      timer = window.setTimeout(tick, remaining);
    },
    stop() {
      if (!playing) {
        return;
      }

      playing = false;
      window.clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - mark));
      silence();
    },
  };
}

function loopRegion(buffer) {
  const channel = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  const win = Math.floor(rate * 0.25);
  const levels = [];

  for (let index = 0; index < channel.length; index += win) {
    let sum = 0;
    let count = 0;
    const end = Math.min(channel.length, index + win);

    for (let sample = index; sample < end; sample += 32) {
      const value = channel[sample];
      sum += value * value;
      count += 1;
    }

    levels.push(Math.sqrt(sum / count));
  }

  const loud = Math.max(...levels);
  let cut = levels.length - 1;

  while (cut > 1 && levels[cut] < loud * 0.08) {
    cut -= 1;
  }

  while (cut > 1 && levels[cut] < loud * 0.35 && levels[cut] <= levels[cut - 1] * 1.15) {
    cut -= 1;
  }

  let entry = 0;

  for (let index = 0; index < cut; index += 1) {
    if (levels[index] > loud * 0.45) {
      entry = index;
      break;
    }
  }

  const loopStart = (entry * win) / rate;
  const loopEnd = Math.min(buffer.duration, ((cut + 1) * win) / rate);
  const span = loopEnd - loopStart;

  if (span < 2) {
    return { loopStart: 0, loopEnd: buffer.duration, fade: Math.min(0.4, buffer.duration / 4) };
  }

  return { loopStart, loopEnd, fade: Math.min(1.25, span / 4) };
}

function filePlayer(audioContext, url) {
  const master = audioContext.createGain();
  master.gain.value = 1;
  master.connect(audioContext.destination);

  let buffer = null;
  let source = null;
  let outgoing = null;
  let gain = null;
  let playing = false;
  let offset = 0;
  let startedAt = 0;
  let timer = 0;
  let loopStart = 0;
  let loopEnd = 0;
  let fade = 1.25;

  async function ready() {
    if (buffer) {
      return;
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("missing");
    }

    const data = await response.arrayBuffer();
    buffer = await audioContext.decodeAudioData(data);
    const region = loopRegion(buffer);
    loopStart = region.loopStart;
    loopEnd = region.loopEnd;
    fade = region.fade;
  }

  function place() {
    if (!playing) {
      return offset;
    }

    return offset + (audioContext.currentTime - startedAt);
  }

  function stopSource(node, when) {
    if (!node) {
      return;
    }

    try {
      node.stop(when);
    } catch (error) {}
  }

  function ramp(param, values, when, duration) {
    param.cancelScheduledValues(when);
    param.setValueAtTime(values[0], when);

    for (let index = 1; index < values.length; index += 1) {
      param.linearRampToValueAtTime(values[index], when + duration * (index / (values.length - 1)));
    }
  }

  function fadeCurve(kind, from) {
    const steps = 12;
    const values = [];

    for (let step = 0; step <= steps; step += 1) {
      const amount = from + (1 - from) * (step / steps);
      values.push(kind === "in" ? Math.sin((amount * Math.PI) / 2) : Math.cos((amount * Math.PI) / 2));
    }

    return values;
  }

  function spawn(when, from, level) {
    const node = audioContext.createBufferSource();
    const amp = audioContext.createGain();
    node.buffer = buffer;
    node.connect(amp);
    amp.connect(master);
    amp.gain.setValueAtTime(level, when);
    node.start(when, from);
    return { node, amp };
  }

  function watch() {
    if (!playing) {
      return;
    }

    if (place() >= loopEnd - fade) {
      join();
      return;
    }

    timer = window.setTimeout(watch, 100);
  }

  function join() {
    if (!playing || !gain) {
      return;
    }

    const now = audioContext.currentTime;
    const position = Math.min(place(), loopEnd);
    const started = Math.max(0, position - (loopEnd - fade));
    const remain = Math.max(0.05, fade - started);
    const from = Math.min(loopStart + started, loopEnd - 0.05);
    const next = spawn(now, from, 0);
    ramp(next.amp.gain, fadeCurve("in", started / fade), now, remain);
    ramp(gain.gain, fadeCurve("out", started / fade), now, remain);
    stopSource(outgoing, now);
    outgoing = source;
    stopSource(outgoing, now + remain + 0.03);
    source = next.node;
    gain = next.amp;
    startedAt = now;
    offset = from;
    timer = window.setTimeout(watch, 100);
  }

  return {
    prepare: ready,
    setVolume(amount) {
      master.gain.setTargetAtTime(amount, audioContext.currentTime, 0.02);
    },
    async start() {
      await ready();

      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

      if (offset >= loopEnd - 0.05) {
        offset = loopStart;
      }

      playing = true;
      const now = audioContext.currentTime;
      const next = spawn(now, offset, 1);
      source = next.node;
      gain = next.amp;
      startedAt = now;
      watch();
    },
    stop() {
      if (!playing) {
        return;
      }

      offset = Math.min(place(), loopEnd);
      playing = false;
      window.clearTimeout(timer);
      stopSource(source, audioContext.currentTime);
      stopSource(outgoing, audioContext.currentTime);
      source = null;
      outgoing = null;
      gain = null;
    },
  };
}

const audioContext = new AudioContext();

const playerReady = (async () => {
  try {
    const player = filePlayer(audioContext, "/music.mp3");
    await player.prepare();
    return player;
  } catch (error) {
    return generatedPlayer(audioContext);
  }
})();

const disc = button.querySelector(".spinning-record");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const spinDegPerMs = 360 / 2600;
const discStartMs = 900;
let discAngle = 0;
let discMode = "idle";
let discRaf = 0;
let discLastTs = 0;
let discSpeed = 0;
let discFinishFrom = 0;
let discFinishTravel = 0;
let discFinishStart = 0;
let discFinishMs = 800;
let discStartBegin = 0;

function paintDisc() {
  if (!disc) return;
  disc.style.transform = `rotate(${discAngle}deg)`;
}

function stopDiscLoop() {
  window.cancelAnimationFrame(discRaf);
  discRaf = 0;
}

function discFrame(ts) {
  if (!disc) return;

  if (discMode === "starting" || discMode === "spinning") {
    if (!discLastTs) discLastTs = ts;
    const dt = ts - discLastTs;
    discLastTs = ts;

    if (discMode === "starting") {
      const progress = Math.min(1, (ts - discStartBegin) / discStartMs);
      // Ease-in to full speed, then settle into steady spin.
      discSpeed = spinDegPerMs * progress * progress;
      if (progress >= 1) {
        discSpeed = spinDegPerMs;
        discMode = "spinning";
      }
    } else {
      discSpeed = spinDegPerMs;
    }

    discAngle = (discAngle + dt * discSpeed) % 360;
    paintDisc();
    discRaf = window.requestAnimationFrame(discFrame);
    return;
  }

  if (discMode === "finishing") {
    const progress = Math.min(1, (ts - discFinishStart) / discFinishMs);
    // Quadratic ease-out ~= constant deceleration from current spin speed.
    const eased = 1 - (1 - progress) ** 2;
    discAngle = discFinishFrom + discFinishTravel * eased;
    // Keep live speed so an immediate restart can continue from it.
    discSpeed = ((2 * discFinishTravel) / discFinishMs) * (1 - progress);
    paintDisc();

    if (progress < 1) {
      discRaf = window.requestAnimationFrame(discFrame);
      return;
    }

    discAngle = 0;
    discSpeed = 0;
    discMode = "idle";
    paintDisc();
    stopDiscLoop();
  }
}

function startDiscSpin() {
  if (!disc || prefersReducedMotion.matches) return;
  stopDiscLoop();

  const resumeSpeed = Math.max(0, discSpeed);
  discLastTs = 0;
  paintDisc();

  if (resumeSpeed >= spinDegPerMs * 0.98) {
    discSpeed = spinDegPerMs;
    discMode = "spinning";
  } else if (resumeSpeed > spinDegPerMs * 0.02) {
    // Continue from current coast/startup speed instead of resetting to static.
    const startProgress = Math.sqrt(resumeSpeed / spinDegPerMs);
    discSpeed = resumeSpeed;
    discMode = "starting";
    discStartBegin = performance.now() - startProgress * discStartMs;
  } else {
    discSpeed = 0;
    discMode = "starting";
    discStartBegin = performance.now();
  }

  discRaf = window.requestAnimationFrame(discFrame);
}

function stopDiscSpin() {
  if (!disc) return;
  stopDiscLoop();

  if (prefersReducedMotion.matches) {
    discMode = "idle";
    discAngle = 0;
    paintDisc();
    return;
  }

  // Remaining distance forward to upright only (never more than one turn).
  const remaining = (360 - (discAngle % 360)) % 360;
  if (remaining < 0.5) {
    discMode = "idle";
    discAngle = 0;
    paintDisc();
    return;
  }

  discFinishFrom = discAngle % 360;
  discFinishTravel = remaining;
  // Coast from the current speed (including mid-startup) down to upright.
  const coastSpeed = Math.max(discSpeed, spinDegPerMs * 0.2);
  discFinishMs = Math.max(500, (2 * remaining) / coastSpeed);
  discFinishStart = performance.now();
  discMode = "finishing";
  discRaf = window.requestAnimationFrame(discFrame);
}

function paint(playing) {
  button.setAttribute("aria-pressed", playing ? "true" : "false");
  button.setAttribute("aria-label", playing ? "Music is on. Press to stop" : "Music is off. Press to play");
  if (playing) startDiscSpin();
  else stopDiscSpin();
}

const arcStart = (120 * Math.PI) / 180;
const arcSweep = (300 * Math.PI) / 180;

function showVolume(amount) {
  const percent = Math.round(amount * 100);
  volumeRing.hidden = false;
  volumeRing.style.setProperty("--volume-length", String(amount * 300));
  volumeRing.setAttribute("aria-valuenow", String(percent));
  volumeRing.setAttribute("aria-label", `Volume ${percent} percent. Drag around the record to change`);
}

function hideVolume() {
  volumeRing.hidden = true;
}

function volumeDelta(event) {
  const rect = volumeRing.getBoundingClientRect();
  const angle = Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));
  const normalized = (angle + Math.PI * 2) % (Math.PI * 2);
  return (normalized - arcStart + Math.PI * 2) % (Math.PI * 2);
}

function volumeFromEvent(event, current, allowSnap) {
  const delta = volumeDelta(event);

  if (delta > arcSweep) {
    if (!allowSnap) {
      return current;
    }

    const gap = Math.PI * 2 - arcSweep;
    return delta - arcSweep < gap / 2 ? 1 : 0;
  }

  const next = Math.min(1, Math.max(0, delta / arcSweep));

  if (!allowSnap && Math.abs(next - current) > 0.45) {
    return current;
  }

  return next;
}

if (button.dataset.bound !== "true") {
  button.dataset.bound = "true";

  let player = null;
  let playing = false;
  let startToken = 0;
  let volume = 1;

  playerReady.then((readyPlayer) => {
    player = readyPlayer;
    player.setVolume(volume);
  });

  button.addEventListener("click", async () => {
    if (playing) {
      startToken += 1;
      playing = false;
      hideVolume();
      paint(false);
      const current = player || (await playerReady);
      player = current;
      current.stop();
      return;
    }

    const token = (startToken += 1);
    const resumed = audioContext.resume();
    playing = true;
    paint(true);
    showVolume(volume);

    try {
      const current = player || (await playerReady);
      if (token !== startToken) {
        return;
      }

      player = current;
      await resumed;
      current.setVolume(volume);
      await current.start();

      if (token !== startToken) {
        current.stop();
      }
    } catch (error) {
      if (token === startToken) {
        playing = false;
        hideVolume();
        paint(false);
      }
    }
  });

  let dragging = false;

  function updateFromPointer(event, allowSnap) {
    if (!dragging || !playing) {
      return;
    }

    volume = volumeFromEvent(event, volume, allowSnap);
    showVolume(volume);

    if (player) {
      player.setVolume(volume);
    }
  }

  function endDrag() {
    dragging = false;
    window.removeEventListener("pointermove", updateFromPointer);
    window.removeEventListener("pointerup", endDrag);
  }

  volumeRing.addEventListener("pointerdown", (event) => {
    if (!playing || event.button > 0) {
      return;
    }

    event.preventDefault();
    dragging = true;

    try {
      volumeHit.setPointerCapture(event.pointerId);
    } catch (error) {}

    updateFromPointer(event, true);
  });

  volumeRing.addEventListener("pointermove", updateFromPointer);

  volumeRing.addEventListener("pointerup", (event) => {
    if (volumeHit.hasPointerCapture(event.pointerId)) {
      volumeHit.releasePointerCapture(event.pointerId);
    }

    endDrag();
  });

  volumeRing.addEventListener("pointercancel", endDrag);

  volumeRing.addEventListener("keydown", (event) => {
    if (!playing || !player) {
      return;
    }

    let next = volume;

    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      next = Math.min(1, volume + 0.05);
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      next = Math.max(0, volume - 0.05);
    } else {
      return;
    }

    event.preventDefault();
    volume = next;
    showVolume(volume);

    if (player) {
      player.setVolume(volume);
    }
  });
}
