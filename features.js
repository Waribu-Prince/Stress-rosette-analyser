// Website extras. Load after app.js.
const IDS = ["sx","sy","txy","th","type","a","b","c","E","nu"];
const add = (parent, html) => { parent.insertAdjacentHTML("beforeend", html); return parent.lastElementChild; };
const rosetteSection = $("type").closest("section");

add(document.head, `<style>@media print{input[type=range],button,#tools,#batch{display:none}
:root{--bg:#fff;--card:#fff;--ink:#000}section{break-inside:avoid}}</style>`);
const tools = add(document.body, `<p id="tools"><button id="share">Copy link to these inputs</button>
<button id="print">Print or save report as PDF</button> <span id="msg" role="status"></span></p>`);
document.querySelector("h1").after(tools);

// Rosette orientation diagram
const dial = add(rosetteSection, `<svg viewBox="0 0 300 200" style="max-width:420px" role="img" aria-label="Gauge and principal directions"></svg>`);
function drawDial() {
  const type = $("type").value, angles = type === "rect" ? [0,45,90] : [0,60,120];
  const at = (deg, r) => [150 + r * Math.cos(deg * D), 160 - r * Math.sin(deg * D)];
  let h = angles.map((g, i) => line(150, 160, ...at(g, 100), "var(--n)") + text(...at(g, 118), `${"abc"[i]} ${g}°`)).join("");
  const v = ["a","b","c","E","nu"].map(num);
  if (v.every(Number.isFinite)) {
    const r = rosette(type, ...v);
    if (!r.isotropic) {
      const t = (r.tp1 + 180) % 180; // same axis, drawn above the baseline
      h += line(150, 160, ...at(t, 85), "var(--s)", 'stroke-dasharray="6"') + text(...at(t, 66), "ε1");
    }
  }
  dial.innerHTML = h;
}

// Batch processing: one reading per row as label,ea,eb,ec
const batch = add(document.body, `<section id="batch"><h2>Batch rosette readings</h2>
<p>Choose a CSV with columns label, εa, εb, εc (µε). The rosette type, E and ν above apply to every row.</p>
<input type="file" id="file" accept=".csv" style="width:auto"> <p id="bmsg" role="status"></p></section>`);
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file) return;
  const [E, nu] = [num("E"), num("nu")];
  if (!(E > 0 && nu > -1 && nu <= 0.5)) { $("bmsg").textContent = "Enter a valid E and ν first."; return; }
  const out = ["label,e1_ue,e2_ue,theta1_deg,s1_MPa,s2_MPa"]; let skipped = 0;
  for (const row of (await file.text()).split(/\r?\n/).filter(x => x.trim())) {
    const cells = row.split(",").map(x => x.trim().replace(/^"|"$/g, ""));
    const v = cells.slice(1, 4).map(x => x === "" ? NaN : Number(x));
    if (v.length < 3 || !v.every(Number.isFinite)) { skipped++; continue; }
    const r = rosette($("type").value, ...v, E, nu);
    const label = /^[=+\-@]/.test(cells[0]) ? "'" + cells[0] : cells[0];
    out.push([label, f(r.p1), f(r.p2), r.isotropic ? "any" : f(r.tp1), f(r.s1), f(r.s2)].join(","));
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([out.join("\n")], { type: "text/csv" }));
  link.download = "rosette-results.csv"; link.click();
  $("bmsg").textContent = `Processed ${out.length - 1} rows, skipped ${skipped} (including any header).`;
  $("file").value = "";
};

// Remember inputs and share them through the URL
const state = () => new URLSearchParams(IDS.map(id => [id, $(id).value])).toString();
function restore() {
  let saved = location.hash.slice(1);
  if (!saved) try { saved = localStorage.getItem("esa") || ""; } catch {}
  for (const [k, v] of new URLSearchParams(saved)) if (IDS.includes(k)) $(k).value = v;
  $("slide").value = $("th").value;
  stress(); strain(); drawDial();
}
function save() { drawDial(); try { localStorage.setItem("esa", state()); } catch {} }
document.addEventListener("input", save);
$("mohr").addEventListener("pointerup", save);
window.addEventListener("hashchange", restore);
$("share").onclick = async () => {
  history.replaceState(null, "", "#" + state());
  try { await navigator.clipboard.writeText(location.href); $("msg").textContent = "Link copied."; }
  catch { $("msg").textContent = "Copy the link from the address bar."; }
};
$("print").onclick = () => window.print();
restore();
