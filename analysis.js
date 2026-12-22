// Pure analysis functions. Angles in degrees, counter-clockwise (CCW) positive.
const D = Math.PI / 180;

// Principal values of a plane state. s = shear component in the circle
// (tau_xy for stress, gamma_xy/2 for strain).
function principal(x, y, s) {
  const avg = (x + y) / 2, d = (x - y) / 2, R = Math.hypot(d, s);
  const isotropic = R <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));
  const tp = isotropic ? 0 : Math.atan2(s, d) / 2 / D;
  return { avg, d, R, p1: avg + R, p2: avg - R, tp1: tp, tp2: tp > 0 ? tp - 90 : tp + 90, isotropic };
}

// Stress on the plane whose outward normal is at theta from +x.
function transform(sx, sy, txy, theta) {
  const c = Math.cos(2 * theta * D), s = Math.sin(2 * theta * D);
  const avg = (sx + sy) / 2, d = (sx - sy) / 2;
  return { sn: avg + d * c + txy * s, st: avg - d * c - txy * s, tnt: -d * s + txy * c };
}

// type: "rect" (0,45,90) or "delta" (0,60,120). Strains in microstrain, E in GPa.
function rosette(type, a, b, c, E, nu) {
  const ex = a;
  const ey = type === "rect" ? c : (2 * b + 2 * c - a) / 3;
  const gxy = type === "rect" ? 2 * b - a - c : 2 * (b - c) / Math.sqrt(3);
  const p = principal(ex, ey, gxy / 2);
  const k = E / (1 - nu * nu) / 1000; // MPa per microstrain
  return {
    ex, ey, gxy, ...p,
    e3: -nu / (1 - nu) * (ex + ey),
    s1: k * (p.p1 + nu * p.p2), s2: k * (p.p2 + nu * p.p1),
    sx: k * (ex + nu * ey), sy: k * (ey + nu * ex),
    txy: E / (2 * (1 + nu)) * gxy / 1000
  };
}
if (typeof module !== "undefined") module.exports = { principal, transform, rosette };
