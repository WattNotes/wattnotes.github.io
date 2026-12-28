// Shows total visits and how many people have the site open, in the footer.
// GitHub Pages can't count, so the numbers are kept by Abacus (abacus.jasoncameron.dev), which needs no account.
// Nothing about the visitor is sent, only "add one". If the counter is down, the line stays hidden.
(() => {
  const live = location.hostname === "wattnotes.github.io";
  const space = `https://abacus.jasoncameron.dev/%/wattnotes-${live ? "mist" : "local"}`;
  const ask = async (action, key) => {
    const reply = await fetch(`${space.replace("%", action)}/${key}`);
    if (!reply.ok) throw new Error(reply.status);
    return (await reply.json()).value;
  };
  const show = (id, text) => {
    const part = document.getElementById(id);
    part.textContent = text;
    part.hidden = document.getElementById("visits").hidden = false;
  };

  // One visit for each browser tab, however many pages it opens.
  let counted = false;
  try { counted = Boolean(sessionStorage.counted); } catch { /* private window */ }
  ask(counted ? "get" : "hit", "visits").then(n => {
    try { sessionStorage.counted = "yes"; } catch { /* private window */ }
    show("visit-total", `${n.toLocaleString("en")} ${n === 1 ? "visit" : "visits"}`);
  }).catch(() => {});

  // Every open page adds one to the same number every 30 seconds,
  // so the amount it grows by in 30 seconds is the number of people here.
  const BEAT = 30000;
  let last = null;
  async function beat() {
    if (document.hidden) { last = null; return; }
    try {
      const value = await ask("hit", "beats"), now = Date.now();
      if (last) show("visit-live", `${Math.max(1, Math.round((value - last.value) * BEAT / (now - last.now)))} online now`);
      last = { value, now };
    } catch { last = null; }
  }
  beat();
  setInterval(beat, BEAT);
})();
