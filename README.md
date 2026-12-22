# 2D stress and strain rosette analyser (EMT 5203)

Static web app, no build step. Open `index.html`; run the checks with `node test.js`.
Files: `analysis.js` (equations), `app.js` (graphics and input), `test.js` (validation).

## Sign conventions
- Tension and extension are positive. Positive τxy acts in +y on the +x face.
- Angles are CCW from +x. θ locates the outward normal n of the plane; t is 90° CCW from n.
- Mohr's circle plots τ (or γ/2) positive downward, with X = (σx, τxy) and Y = (σy, −τxy). A CCW rotation θ is then a CCW rotation 2θ on the circle.

## Equations
Stress transformation:
- σn = (σx+σy)/2 + (σx−σy)/2 cos2θ + τxy sin2θ
- τnt = −(σx−σy)/2 sin2θ + τxy cos2θ
- σ1,2 = C ± R, where C = (σx+σy)/2 and R = √[((σx−σy)/2)² + τxy²]
- θp1 = ½ atan2(2τxy, σx−σy); θp2 = θp1 ± 90°
- τmax in-plane = R, positive on the plane θp1 − 45°
- Absolute maximum shear = max(|σ1−σ2|, |σ1|, |σ2|)/2, with σ3 = 0

Rosettes, from ε(θ) = εx cos²θ + εy sin²θ + γxy sinθ cosθ:
- Rectangular: εx = εa, εy = εc, γxy = 2εb − εa − εc
- Delta: εx = εa, εy = (2εb + 2εc − εa)/3, γxy = 2(εb − εc)/√3
- Principal strains use the circle equations with γxy/2 in place of τxy

Plane stress Hooke's law:
- σ1 = E(ε1 + νε2)/(1−ν²); σ2 = E(ε2 + νε1)/(1−ν²)
- τxy = Gγxy, G = E/[2(1+ν)]; ε3 = −ν(εx+εy)/(1−ν)

## Assumptions
Homogeneous, isotropic, linear elastic material; small strains; σz = τxz = τyz = 0; gauges measure at one point. No correction for transverse sensitivity, temperature or misalignment.

## Validation
Compare hand calculations with the app; `node test.js` repeats the check (tolerance 0.002). Stresses in MPa, strains in µε, angles in degrees.

| Case | Inputs | Expected |
|---|---|---|
| S1 | σx 120, σy −40, τ 60, θ 30 | σ1 140, σ2 −60, θp1 18.435, τmax 100, σn 131.962, τnt −39.282 |
| S2 | σx 30, σy 90, τ −40, θ 45 | σ1 110, σ2 10, θp1 −63.435, τmax 50, σn 20, τnt 30 |
| Rectangular | 800, 200, 200; E 200 GPa, ν 0.3 | γ −600, ε1 924.264, ε2 75.736, θp1 −22.5, σ1 208.129, σ2 77.586 |
| Delta | 600, 300, 0; E 70 GPa, ν 0.33 | εy 0, γ 346.410, ε1 646.410, ε2 −46.410, θp1 15, σ1 49.575, σ2 13.111 |

Worked example (S1): C = (120−40)/2 = 40; R = √(80² + 60²) = 100, so σ1 = 140 and σ2 = −60.
θp1 = ½ atan2(60, 80) = 18.435°. At θ = 30°: σn = 40 + 80(0.5) + 60(0.8660) = 131.962;
τnt = −80(0.8660) + 60(0.5) = −39.282.

## Website features
`features.js` adds a rosette orientation diagram, inputs remembered in the browser and shareable by link, batch CSV processing (`label,ea,eb,ec`) and a printable report.
