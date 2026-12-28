// Shared helpers: safe element building, and the MIST tower drawing.
window.Watt = (() => {
  // Builds elements with text nodes only, so file names can never inject markup.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    node.append(...children);
    return node;
  }

  const rect = (cls, x, y, w, h) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;

  // One wall: stepped glass at the top, then ten floors of three windows between two pillars.
  function wall(side) {
    let out = rect(`wall-${side}`, 0, 0, 58, 200) + rect("glass", 8, 14, 42, 18) + rect("glass", 12, 32, 34, 8);
    for (let floor = 0; floor < 10; floor++) {
      const y = 45 + floor * 15;
      for (const [x, w] of [[8, 12], [23, 12], [38, 12]]) out += rect("win", x, y, w, 9);
    }
    return out;
  }
  const base = side => rect(`wall-${side}`, 0, 0, 100, 42) + [10, 32, 54, 76].map(x => rect("glass", x, 13, 14, 16)).join("");

  // Seen from above one corner, like the campus photo. The 60 .win windows run floor by floor from the top.
  function tower(sign, trees = []) {
    const holder = document.createElement("div");
    const t = 0.364; // slope of the walls
    holder.innerHTML = `<svg class="tower" viewBox="0 0 240 316" aria-hidden="true">
      <path class="roof" d="M120 197.2L220 233.6L120 270L20 233.6Z"/>
      <g transform="matrix(1 ${t} 0 1 20 233.6)">${base("left")}</g>
      <g transform="matrix(1 ${-t} 0 1 120 270)">${base("right")}</g>
      <path class="roof" d="M120 11.8L178 32.9L120 54L62 32.9Z"/><path class="roof-top" d="M120 19L150 30L120 41L90 30Z"/>
      <g transform="matrix(1 ${t} 0 1 62 32.9)">${wall("left")}</g>
      <g transform="matrix(1 ${-t} 0 1 120 54)">${wall("right")}${sign ? '<text class="sign" x="5" y="10.5">MIST</text>' : ""}</g>
      ${trees.map(([x, y, r]) => `<path class="trunk" d="M${x} ${y}v${-r * 1.6}"/><circle class="tree" cx="${x}" cy="${y - r * 2}" r="${r}"/>`).join("")}
    </svg>`;
    const svg = holder.firstElementChild;
    const wins = [...svg.querySelectorAll(".win")];
    // Left and right walls are drawn one after the other; put matching floors together.
    svg.windows = wins.slice(0, 30).flatMap((_, i) => (i % 3 ? [] : [...wins.slice(i, i + 3), ...wins.slice(i + 30, i + 33)]));
    return svg;
  }

  return { el, tower };
})();
