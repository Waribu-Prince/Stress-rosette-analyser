// Run with: node test.js
const { principal, transform, rosette } = require("./analysis.js");
let fail = 0;
function check(name, got, want) {
  const ok = Math.abs(got - want) < 0.002;
  if (!ok) fail++;
  console.log(ok ? "PASS" : "FAIL", name, "expected", want, "computed", got.toFixed(3));
}
function stressCase(name, inputs, want) {
  const [sx, sy, txy, th] = inputs;
  const p = principal(sx, sy, txy), t = transform(sx, sy, txy, th);
  [p.p1, p.p2, p.tp1, p.R, t.sn, t.tnt].forEach((got, i) =>
    check(`${name} ${["s1","s2","tp1","tmax","sn","tnt"][i]}`, got, want[i]));
}
function rosetteCase(name, inputs, want) {
  const r = rosette(...inputs);
  [r.ey, r.gxy, r.p1, r.p2, r.tp1, r.s1, r.s2].forEach((got, i) =>
    check(`${name} ${["ey","gxy","e1","e2","tp1","s1","s2"][i]}`, got, want[i]));
}
stressCase("S1", [120, -40, 60, 30], [140, -60, 18.435, 100, 131.962, -39.282]);
stressCase("S2", [30, 90, -40, 45], [110, 10, -63.435, 50, 20, 30]);
rosetteCase("Rect", ["rect", 800, 200, 200, 200, 0.3], [200, -600, 924.264, 75.736, -22.5, 208.129, 77.586]);
rosetteCase("Delta", ["delta", 600, 300, 0, 70, 0.33], [0, 346.410, 646.410, -46.410, 15, 49.575, 13.111]);
console.log(fail ? fail + " FAILED" : "All checks passed");
process.exitCode = fail ? 1 : 0;
