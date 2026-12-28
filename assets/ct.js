// CT room: a class test timer and a seat plan. Everything stays in this browser.
window.CT = (() => {
  const { el, tower } = window.Watt;
  const MAX_SEATS = 240;
  const saved = (() => { try { return JSON.parse(localStorage.ct) || {}; } catch { return {}; } })();
  const s = { minutes: 20, total: 1200, left: 1200, end: 0, title: "", from: 1, to: 60, skip: "", blocks: 3, seats: 2, order: "spread", mix: [], sound: true, ...saved };
  let node, ui, audio, lock, last;

  const save = () => { try { localStorage.ct = JSON.stringify(s); } catch { /* private window */ } };
  const running = () => s.end > 0;
  const left = () => (running() ? Math.max(0, Math.ceil((s.end - Date.now()) / 1000)) : s.left);
  const clock = n => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

  function beep(times) {
    if (!s.sound || !audio) return;
    for (let i = 0; i < times; i++) {
      const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * 0.45;
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
      osc.connect(gain).connect(audio.destination);
      osc.start(at); osc.stop(at + 0.36);
    }
  }

  async function keepAwake(on) {
    try {
      if (on) lock ||= await navigator.wakeLock.request("screen");
      else { await lock?.release(); lock = null; }
    } catch { lock = null; }
  }

  function start() {
    audio ||= window.AudioContext ? new AudioContext() : null;
    audio?.resume();
    if (left() === 0) s.left = s.total;
    s.end = Date.now() + s.left * 1000;
    last = undefined;
    keepAwake(true);
    save(); draw();
  }
  function pause() { s.left = left(); s.end = 0; keepAwake(false); save(); draw(); }
  function reset() { s.end = 0; s.total = s.left = s.minutes * 60; keepAwake(false); save(); draw(); }
  function add(seconds) {
    const now = Math.min(left() + seconds, 180 * 60);
    s.total = Math.max(s.total, now);
    if (running()) s.end = Date.now() + now * 1000; else s.left = now;
    save(); draw();
  }

  function draw() {
    if (!node) return;
    const n = left();
    if (running() && n !== last) {
      if (last > 300 && n <= 300) { beep(1); ui.say.textContent = "Five minutes left."; }
      if (last > 60 && n <= 60) { beep(2); ui.say.textContent = "One minute left."; }
      if (n === 0) { beep(4); s.left = 0; s.end = 0; keepAwake(false); save(); ui.say.textContent = "Time is up. Stop writing."; }
    }
    last = n;
    const lit = Math.ceil(60 * n / s.total);
    ui.tower.windows.forEach((w, i) => w.classList.toggle("lit", i >= 60 - lit));
    ui.time.textContent = clock(n);
    ui.time.classList.toggle("late", n <= 60);
    ui.note.textContent = n === 0 ? "Time is up. Stop writing."
      : running() ? `Ends at ${new Date(s.end).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
        : n < s.total ? "Paused" : "Ready";
    ui.go.textContent = running() ? "Pause" : n === 0 ? "Start again" : n < s.total ? "Resume" : "Start";
    ui.minutes.disabled = running();
  }

  function rolls() {
    const from = Math.max(0, Math.floor(+s.from) || 0), to = Math.floor(+s.to) || 0;
    if (to < from || to - from >= MAX_SEATS) return null;
    const skip = new Set(s.skip.split(/[^0-9]+/).filter(Boolean).map(Number));
    const list = [];
    for (let r = from; r <= to; r++) if (!skip.has(r)) list.push(r);
    if (s.order === "spread") { // 1, 31, 2, 32: neighbours are never next to each other in the roll list
      const half = Math.ceil(list.length / 2);
      return list.slice(0, half).flatMap((r, i) => (i + half < list.length ? [r, list[half + i]] : [r]));
    }
    if (s.order === "shuffle") {
      const at = new Map(s.mix.map((r, i) => [r, i]));
      if (!list.every(r => at.has(r))) { shuffle(list); return rolls(); }
      return list.sort((a, b) => at.get(a) - at.get(b));
    }
    return list;
  }
  function shuffle(list) {
    const mix = [...list];
    for (let i = mix.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mix[i], mix[j]] = [mix[j], mix[i]];
    }
    s.mix = mix;
  }

  function drawSeats() {
    const list = rolls();
    ui.again.hidden = s.order !== "shuffle";
    ui.print.disabled = !list?.length;
    if (!list?.length) {
      ui.plan.replaceChildren(el("p", { class: "empty" }, `Enter a first and last roll, up to ${MAX_SEATS} students.`));
      return;
    }
    // Full MIST rolls are long, so seats show the last three digits and the caption shows the rest.
    const long = String(Math.max(...list)).length > 4 && Math.floor(list[0] / 1000) === Math.floor(Math.max(...list) / 1000)
      && Math.floor(Math.min(...list) / 1000) === Math.floor(Math.max(...list) / 1000);
    const short = r => (long ? String(r % 1000).padStart(3, "0") : String(r).padStart(2, "0"));
    const perRow = s.blocks * s.seats;
    const rows = [];
    for (let i = 0; i < list.length; i += perRow) {
      rows.push(el("div", { class: "seat-row" }, ...Array.from({ length: s.blocks }, (_, b) =>
        el("div", { class: "bench" }, ...Array.from({ length: s.seats }, (_, c) => {
          const r = list[i + b * s.seats + c];
          return el("span", { class: r === undefined ? "seat off" : "seat" }, r === undefined ? "" : short(r));
        })))));
    }
    ui.plan.replaceChildren(
      el("p", { class: "plan-title" }, s.title || "Seat plan"),
      ...(long ? [el("p", { class: "plan-note" }, `All rolls start with ${Math.floor(list[0] / 1000)}`)] : []),
      el("div", { class: "plan-scroll", tabindex: "0", role: "group", "aria-label": "Seat plan" },
        el("div", { class: "room" }, el("div", { class: "board" }, "Board"), ...rows)));
  }

  function button(text, action, cls = "") {
    const b = el("button", { type: "button", class: `btn ${cls}` }, text);
    b.addEventListener("click", action);
    return b;
  }
  function field(text, key, props, onChange) {
    const input = el("input", { id: `ct-${key}`, ...props });
    input.value = s[key];
    input.addEventListener("input", () => { s[key] = input.value; onChange(); save(); });
    return el("div", { class: "field" }, el("label", { for: `ct-${key}` }, text), input);
  }
  function choice(text, key, options, onChange, number) {
    const select = el("select", { id: `ct-${key}` }, ...options.map(([v, t]) => el("option", { value: v }, t)));
    select.value = s[key];
    select.addEventListener("change", () => { s[key] = number ? +select.value : select.value; onChange(); save(); });
    return el("div", { class: "field" }, el("label", { for: `ct-${key}` }, text), select);
  }

  function build() {
    const redraw = () => drawSeats();
    ui = {
      tower: tower(true), time: el("p", { class: "time", role: "timer" }), note: el("p", { class: "time-note" }),
      say: el("p", { class: "sr", "aria-live": "assertive" }), plan: el("div", { class: "plan" }),
    };
    const heading = el("p", { class: "stage-title" }, s.title);
    const minutes = field("Minutes", "minutes", { type: "number", min: "1", max: "180", inputmode: "numeric" }, () => {
      s.minutes = Math.min(180, Math.max(1, Math.floor(+s.minutes) || 1));
      reset();
    });
    ui.minutes = minutes.querySelector("input");
    ui.go = button("Start", () => (running() ? pause() : start()), "main");
    const sound = el("input", { type: "checkbox", id: "ct-sound" });
    sound.checked = s.sound;
    sound.addEventListener("change", () => { s.sound = sound.checked; save(); });
    const stage = el("div", { class: "stage" }, ui.tower, el("div", {}, heading, ui.time, ui.note, ui.say));
    const full = button("Show on projector", () => stage.requestFullscreen().catch(() => {}));
    full.hidden = !document.fullscreenEnabled;
    ui.again = button("Shuffle again", () => { s.mix = []; drawSeats(); save(); });
    ui.print = button("Print", () => window.print());

    node = el("div", { class: "ct" },
      el("section", { class: "ct-timer" }, el("h2", {}, "Timer"), stage,
        el("div", { class: "controls" },
          field("Test name", "title", { type: "text", placeholder: "EECE 201, CT 2", maxlength: "60" }, () => { heading.textContent = s.title; drawSeats(); }),
          minutes),
        el("div", { class: "controls" }, ui.go, button("Reset", reset), button("+1 min", () => add(60)), button("+5 min", () => add(300)), full,
          el("label", { class: "check", for: "ct-sound" }, sound, "Bell at 5 min, 1 min and the end"))),
      el("section", { class: "ct-seats" }, el("h2", {}, "Seat plan"),
        el("div", { class: "controls" },
          field("First roll", "from", { type: "number", min: "0", inputmode: "numeric" }, redraw),
          field("Last roll", "to", { type: "number", min: "0", inputmode: "numeric" }, redraw),
          field("Leave out rolls", "skip", { type: "text", placeholder: "7, 23" }, redraw),
          choice("Order", "order", [["spread", "Spread apart"], ["shuffle", "Shuffled"], ["order", "In order"]], redraw),
          choice("Benches in a row", "blocks", [2, 3, 4, 5].map(n => [n, n]), redraw, true),
          choice("Seats on a bench", "seats", [1, 2, 3, 4].map(n => [n, n]), redraw, true)),
        el("div", { class: "controls" }, ui.print, ui.again), ui.plan));
    drawSeats(); save(); draw();
    setInterval(() => { if (running()) draw(); }, 250);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && running()) { lock = null; keepAwake(true); } });
  }

  return { view() { if (!node) build(); return node; } };
})();
