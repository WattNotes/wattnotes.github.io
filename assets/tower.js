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

  const t = 0.364; // slope of the walls
  const greens = trees => trees.map(([x, y, r]) => `<path class="trunk" d="M${x} ${y}v${-r * 1.6}"/><circle class="tree" cx="${x}" cy="${y - r * 2}" r="${r}"/>`).join("");
  // Seen from above one corner, like the campus photo.
  const building = sign => `
      <path class="roof" d="M120 197.2L220 233.6L120 270L20 233.6Z"/>
      <g transform="matrix(1 ${t} 0 1 20 233.6)">${base("left")}</g>
      <g transform="matrix(1 ${-t} 0 1 120 270)">${base("right")}</g>
      <path class="roof" d="M120 11.8L178 32.9L120 54L62 32.9Z"/><path class="roof-top" d="M120 19L150 30L120 41L90 30Z"/>
      <g transform="matrix(1 ${t} 0 1 62 32.9)">${wall("left")}</g>
      <g transform="matrix(1 ${-t} 0 1 120 54)">${wall("right")}${sign ? '<text class="sign" x="5" y="10.5">MIST</text>' : ""}</g>`;

  function draw(cls, box, inside) {
    const holder = document.createElement("div");
    holder.innerHTML = `<svg class="tower ${cls}" viewBox="${box}" aria-hidden="true">${inside}</svg>`;
    return holder.firstElementChild;
  }
  const tower = (sign, trees = []) => draw("", "0 0 240 316", building(sign) + greens(trees));

  // The home page drawing, traced from a photo of the campus. Corners are in the photo's own units.
  function campus() {
    // A wall is drawn between its left and right edges; inside() places glass by the photo's x and y.
    function wall(cls, [ax, ay], [bx, by], [cx, cy], [dx, dy], inside = () => "") {
      const on = (x, v) => {
        const u = (x - ax) / (bx - ax), top = ay + (by - ay) * u, foot = dy + (cy - dy) * u;
        return `${x.toFixed(1)} ${(top + (foot - top) * v).toFixed(1)}`;
      };
      const pane = (x0, x1, v0, v1) => `<path class="pane" d="M${on(x0, v0)}L${on(x1, v0)}L${on(x1, v1)}L${on(x0, v1)}Z"/>`;
      return `<path class="${cls}" d="M${ax} ${ay}L${bx} ${by}L${cx} ${cy}L${dx} ${dy}Z"/>${inside(pane)}`;
    }
    const rows = (n, from, step, tall, draw) => Array.from({ length: n }, (_, i) => draw(from + i * step, from + i * step + tall)).join("");
    // Stepped glass at the top, then floors on both sides of the middle pillars.
    const glass = (p, l, r, w, thin) => p(l + w * .12, r - w * .12, .11, .235) + p(l + w * .06, r - w * .06, .25, .325)
      + p(l, r, .345, .425) + p(l, r, .445, .52)
      + rows(5, .555, .088, .05, (a, b) => p(l, l + w * .34, a, b) + p(r - w * .3, r, a, b) + (thin ? p(l + w * .46, l + w * .55, a, b) : ""));
    const flat = (cls, d) => `<path class="${cls}" d="${d}Z"/>`;
    const tree = (x, y, r) => `<path class="leaf" d="M${x - r} ${y + r}a${r * .62} ${r * .62} 0 0 1 ${r * .1} ${-r * 1.1}a${r * .7} ${r * .7} 0 0 1 ${r * .9} ${-r * .75}a${r * .7} ${r * .7} 0 0 1 ${r * .9} ${r * .75}a${r * .62} ${r * .62} 0 0 1 ${r * .1} ${r * 1.1}Z"/>`;
    return draw("skyline", "8 82 508 244", [
      // Far buildings on the right
      wall("face-side", [474, 122], [483, 123], [483, 200], [474, 200]),
      wall("face-front", [483, 123], [513, 122], [513, 200], [483, 200], p => rows(6, .06, .095, .055, (a, b) => p(486, 510, a, b))),
      wall("face-front", [411, 166], [474, 163], [474, 212], [411, 212], p => rows(3, .16, .24, .12, (a, b) => p(415, 440, a, b) + p(446, 470, a, b))),
      // Left tower
      wall("face-side", [83, 109], [115, 105], [115, 205], [83, 205], p => glass(p, 88, 110, 22)),
      wall("face-front", [115, 100], [162, 101], [162, 246], [115, 246], p => rows(11, .09, .078, .048, (a, b) => p(146, 154, a, b))),
      // Right tower
      wall("face-side", [329, 111], [366, 106], [366, 250], [329, 250], p => rows(9, .17, .085, .055, (a, b) => p(346, 357, a, b))),
      wall("face-front", [366, 106], [411, 112], [411, 240], [366, 250], p => glass(p, 371, 407, 36, true)),
      // Low block on the left
      flat("roof-line", "M15 192L54 200L115 198L83 189"),
      wall("face-side", [15, 192], [54, 200], [54, 264], [15, 240], p => p(18, 51, .12, .42) + p(26, 31, .52, .9) + p(40, 47, .52, .92)),
      wall("face-front", [54, 200], [115, 198], [115, 246], [54, 264], p => p(66, 112, .1, .42) + p(66, 74, .55, .85) + p(80, 112, .55, .72)),
      flat("roof-line", "M62 266L115 241L200 238L114 262L114 292"),
      // Podium roof, main tower, then the podium walls in front
      flat("roof-line", "M114 250L180 239L300 243L350 259L238 300"),
      wall("face-side", [162, 102], [180, 99], [180, 241], [162, 243]),
      wall("face-side", [180, 101], [243, 90], [243, 260], [180, 241], p => glass(p, 185, 235, 50, true)),
      wall("face-front", [243, 90], [329, 101], [329, 253], [243, 260], p => glass(p, 253, 322, 69, true)),
      '<text class="sign" transform="translate(248 102.500) rotate(7)">MIST</text>',
      wall("face-side", [114, 250], [238, 300], [236, 365], [118, 297], p => p(126, 152, .1, .24) + p(159, 167, .1, .95) + p(180, 224, .1, .24) + p(133, 141, .4, .72) + p(147, 152, .42, .78) + p(181, 189, .4, .68) + p(197, 208, .4, .7) + p(218, 226, .3, .9)),
      wall("face-front", [238, 300], [350, 259], [350, 307], [236, 365], p => p(251, 344, .1, .25) + p(251, 260, .3, .86) + p(272, 284, .42, .74) + p(293, 304, .42, .74) + p(313, 322, .42, .74) + p(330, 338, .42, .74)),
      // Trees
      tree(394, 262, 22), tree(424, 246, 24), tree(462, 232, 26), tree(500, 238, 28), tree(368, 292, 20), tree(438, 280, 32), tree(486, 288, 36), tree(396, 304, 26),
      tree(330, 318, 20), tree(290, 330, 22), tree(360, 326, 22), tree(424, 326, 28), tree(466, 330, 26), tree(508, 326, 26),
      tree(72, 300, 16), tree(96, 296, 18), tree(30, 316, 14), tree(52, 324, 18), tree(200, 330, 16), tree(222, 326, 20), tree(124, 322, 13),
    ].join(""));
  }

  return { el, tower, campus };
})();
