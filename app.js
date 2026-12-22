const $ = id => document.getElementById(id);
const num = id => $(id).value.trim() === "" ? NaN : Number($(id).value);
const f = v => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);
const line = (x1, y1, x2, y2, col = "var(--line)", extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2" ${extra}/>`;
const text = (x, y, s, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
const rows = list => list.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");
let geo; // circle geometry, used for dragging

// Shear axis is positive DOWNWARD, so 2θ on the circle turns the same way as θ on the element.
function circle(svg, p, x, y, s, names, theta) {
  const k = 130 / (p.R || Math.max(Math.abs(p.avg), 1));
  const X = v => 200 + (v - p.avg) * k, Y = v => 200 + v * k;
  let h = line(20, 200, 380, 200) + text(380, 192, names[0] + " →", "end");
  const zero = X(0);
  if (zero >= 20 && zero <= 380) h += line(zero, 30, zero, 370);
  h += text(200, 390, names[1] + " (positive downward)");
  h += `<circle cx="200" cy="200" r="${p.R * k}" fill="none" stroke="var(--n)" stroke-width="2"/>`;
  h += line(X(x), Y(s), X(y), Y(-s), "var(--ink)", 'stroke-dasharray="4"');
  h += text(X(x), Y(s) + (s >= 0 ? 16 : -8), "X") + text(X(y), Y(-s) + (s > 0 ? -8 : 16), "Y");
  h += text(200, 20, `C = ${f(p.avg)}, R = ${f(p.R)}`);
  h += text(X(p.p1) + 4, 216, "1", "start") + text(X(p.p2) - 4, 216, "2", "end");
  if (theta !== undefined) {
    const t = transform(x, y, s, theta), px = X(t.sn), py = Y(t.tnt);
    h += line(200, 200, px, py, "var(--s)") + `<circle cx="${px}" cy="${py}" r="7" fill="var(--s)"/>`;
    h += text(200, 40, `Radius to plane n is 2θ = ${f(2 * theta)}° CCW from radius CX`);
  }
  svg.innerHTML = h;
}

function arrow(x1, y1, x2, y2, col) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const w = d => `${x2 - 10 * Math.cos(a + d)},${y2 - 10 * Math.sin(a + d)}`;
  return line(x1, y1, x2, y2, col) + `<polygon points="${x2},${y2} ${w(.4)} ${w(-.4)}" fill="${col}"/>`;
}

function element(t, theta) {
  // Drawn in the rotated n-t frame; SVG y points down.
  let faces = `<rect x="-60" y="-60" width="120" height="120" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  const normal = (v, rot) => Math.abs(v) < 5e-4 ? "" : `<g transform="rotate(${rot})">${v > 0 ? arrow(64, 0, 120, 0, "var(--n)") : arrow(120, 0, 64, 0, "var(--n)")}</g>`;
  faces += normal(t.sn, 0) + normal(t.sn, 180) + normal(t.st, -90) + normal(t.st, 90);
  if (Math.abs(t.tnt) >= 5e-4) {
    const q = Math.sign(t.tnt) * 42;
    faces += arrow(70, q, 70, -q, "var(--s)") + arrow(-70, -q, -70, q, "var(--s)");
    faces += arrow(-q, -70, q, -70, "var(--s)") + arrow(q, 70, -q, 70, "var(--s)");
  }
  faces += text(138, 4, "n") + text(0, -132, "t");
  $("elem").innerHTML = line(200, 200, 390, 200, "var(--line)", 'stroke-dasharray="4"') + text(388, 215, "x", "end")
    + `<g transform="translate(200 200) rotate(${-theta})">${faces}</g>`
    + text(200, 20, `Element at θ = ${f(theta)}° (CCW)`)
    + text(200, 372, `σn = ${f(t.sn)}, σt = ${f(t.st)} MPa`)
    + text(200, 390, `τnt = ${f(t.tnt)} MPa`);
}

function stress() {
  const [x, y, s, th] = ["sx", "sy", "txy", "th"].map(num);
  if (![x, y, s, th].every(Number.isFinite)) {
    $("out").innerHTML = rows([["Input needed", "Enter a number in all four stress fields."]]);
    $("mohr").innerHTML = $("elem").innerHTML = ""; geo = null; return;
  }
  const p = principal(x, y, s), t = transform(x, y, s, th);
  geo = p;
  circle($("mohr"), p, x, y, s, ["σ (MPa)", "τ (MPa)"], th);
  element(t, th);
  const any = "any direction";
  $("out").innerHTML = rows([
    ["Principal stress σ1", `${f(p.p1)} MPa at ${p.isotropic ? any : f(p.tp1) + "°"}`],
    ["Principal stress σ2", `${f(p.p2)} MPa at ${p.isotropic ? any : f(p.tp2) + "°"}`],
    ["Maximum in-plane shear", `${f(p.R)} MPa (+ on the plane at ${p.isotropic ? any : f(p.tp1 - 45) + "°"})`],
    ["Normal stress on those planes", `${f(p.avg)} MPa`],
    ["Absolute maximum shear (σz = 0)", `${f(Math.max(2 * p.R, Math.abs(p.p1), Math.abs(p.p2)) / 2)} MPa`],
    ["Selected plane σn, τnt", `${f(t.sn)}, ${f(t.tnt)} MPa`]
  ]);
}

function strain() {
  const v = ["a", "b", "c", "E", "nu"].map(num), [a, b, c, E, nu] = v;
  if (!v.every(Number.isFinite) || E <= 0 || nu <= -1 || nu > 0.5) {
    $("rout").innerHTML = rows([["Check inputs", "All fields need numbers, E > 0 and −1 < ν ≤ 0.5."]]);
    $("smohr").innerHTML = ""; return;
  }
  const r = rosette($("type").value, a, b, c, E, nu);
  const dir = t => r.isotropic ? "any direction" : f(t) + "°";
  $("rout").innerHTML = rows([
    ["εx, εy", `${f(r.ex)}, ${f(r.ey)} µε`], ["γxy (engineering)", `${f(r.gxy)} µrad`],
    ["ε1", `${f(r.p1)} µε at ${dir(r.tp1)}`], ["ε2", `${f(r.p2)} µε at ${dir(r.tp2)}`],
    ["ε3 (out of plane)", `${f(r.e3)} µε`], ["Maximum in-plane γ", `${f(2 * r.R)} µrad`],
    ["σ1, σ2", `${f(r.s1)}, ${f(r.s2)} MPa`], ["σx, σy, τxy", `${f(r.sx)}, ${f(r.sy)}, ${f(r.txy)} MPa`]
  ]);
  circle($("smohr"), r, r.ex, r.ey, r.gxy / 2, ["ε (µε)", "γ/2 (µrad)"]);
}

["sx", "sy", "txy"].forEach(id => $(id).oninput = stress);
$("th").oninput = () => { $("slide").value = $("th").value; stress(); };
$("slide").oninput = () => { $("th").value = $("slide").value; stress(); };
function drag(e) {
  if (!e.buttons || !geo || geo.isotropic) return;
  const b = $("mohr").getBoundingClientRect();
  const phi = Math.atan2(b.top + b.height / 2 - e.clientY, e.clientX - b.left - b.width / 2) * 180 / Math.PI;
  let th = geo.tp1 + phi / 2;
  th = ((th + 90) % 180 + 180) % 180 - 90;
  $("th").value = $("slide").value = th.toFixed(1); stress();
}
$("mohr").onpointerdown = $("mohr").onpointermove = drag;
["type", "a", "b", "c", "E", "nu"].forEach(id => $(id).oninput = strain);
stress(); strain();
