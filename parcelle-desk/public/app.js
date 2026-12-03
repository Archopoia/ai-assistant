const form = document.getElementById("lookup-form");
const addressEl = document.getElementById("address");
const analyzeEl = document.getElementById("analyze");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const sampleBtn = document.getElementById("sample-btn");

function money(n) {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

function setStatus(msg) {
  statusEl.textContent = msg || "";
}

function dl(el, rows) {
  el.innerHTML = "";
  for (const [k, v] of rows) {
    const wrap = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v == null || v === "" ? "—" : String(v);
    wrap.append(dt, dd);
    el.append(wrap);
  }
}

function render(data) {
  resultsEl.hidden = false;
  document.getElementById("sample-badge").hidden = !data.sample;
  document.getElementById("r-address").textContent =
    data.geocode?.label || data.query?.address || "—";

  const p = data.parcel || {};
  dl(document.getElementById("r-parcel"), [
    ["IDU", p.idu],
    ["Commune", p.commune],
    ["Section / n°", p.section && p.number ? `${p.section} ${p.number}` : null],
    ["Surface", p.area_m2 != null ? `${p.area_m2} m²` : null],
    ["Source", p.source],
  ]);

  const z = data.zoning || {};
  dl(document.getElementById("r-zoning"), [
    ["Zone", z.libelle],
    ["Type", z.typezone],
    ["Libellé", z.libelong],
    ["Document", z.document],
    ["Validité", z.datvalid],
    ["Source", z.source],
  ]);

  const dpe = data.dpe || {};
  const latest = dpe.latest || {};
  dl(document.getElementById("r-dpe"), [
    ["Diagnostics", dpe.count ?? "—"],
    ["Classe énergie", latest.etiquette_dpe],
    ["GES", latest.etiquette_ges],
    ["Surface", latest.surface_habitable_logement != null ? `${latest.surface_habitable_logement} m²` : null],
    ["Date", latest.date_etablissement_dpe],
    ["Source", dpe.source],
  ]);

  const risks = data.risks || {};
  dl(document.getElementById("r-risks"), [
    ["Commune", (risks.commune || []).slice(0, 4).join(" · ") || "—"],
    ["Sismicité", risks.seisme],
    ["Radon", risks.radon],
    ["Argiles", risks.point?.argiles],
    ["Source", risks.source],
  ]);

  const salesEl = document.getElementById("r-sales");
  const sales = data.sales?.items || [];
  if (!sales.length) {
    salesEl.innerHTML = `<p class="empty">${data.sales?.reason || "Aucune vente dans le rayon, ou fichier DVF indisponible."}</p>`;
  } else {
    salesEl.innerHTML = `<table>
      <thead><tr><th>Date</th><th>Type</th><th>Surface</th><th>Prix</th><th>Distance</th></tr></thead>
      <tbody>
        ${sales
          .map(
            (s) => `<tr>
          <td>${s.date || "—"}</td>
          <td>${s.type || "—"}</td>
          <td>${s.surface != null ? `${s.surface} m²` : "—"}</td>
          <td>${money(s.valeur)}</td>
          <td>${s.distance_m != null ? `${s.distance_m} m` : "—"}</td>
        </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
  }

  const note = document.getElementById("r-pluia-note");
  const rulesEl = document.getElementById("r-rules");
  const pluia = data.pluia || {};
  if (!pluia.available && pluia.reason) {
    note.textContent = pluia.reason;
  } else if (pluia.processing) {
    note.textContent = pluia.message || "Analyse en cours…";
  } else if (pluia.notice) {
    note.textContent = pluia.notice;
  } else {
    note.textContent = pluia.available
      ? `Parcelle ${pluia.idu || ""}`
      : "Cochez « Lire le règlement Pluia » et configurez PLUIA_API_KEY.";
  }

  const rules = pluia.key_rules || [];
  if (!rules.length) {
    rulesEl.innerHTML = `<p class="empty">Pas de règles affichées. Open-data zonage ci-dessus ; Pluia ajoute les pages du PDF.</p>`;
  } else {
    rulesEl.innerHTML = rules
      .map((r) => {
        const pillClass = r.is_verified ? "pill ok" : "pill";
        const href = r.proof?.href
          ? `<a href="${r.proof.href}" target="_blank" rel="noopener">PDF p.${r.proof.page ?? "?"}</a>`
          : r.proof?.page
            ? `p. ${r.proof.page}`
            : "";
        return `<div class="rule">
          <div class="rule-top">
            <span class="rule-label">${escapeHtml(r.label || "Règle")}</span>
            <span class="${pillClass}">${escapeHtml(r.assertion_label || "")}</span>
          </div>
          <div class="rule-value">${escapeHtml(String(r.value ?? "—"))}</div>
          <p class="excerpt">${escapeHtml(r.proof?.excerpt || r.condition || "")} ${href}</p>
        </div>`;
      })
      .join("");
  }

  const linksEl = document.getElementById("r-links");
  const L = data.links || {};
  const items = [
    ["Cadastre", L.cadastre],
    ["Géoportail Urbanisme", L.geoportail],
    ["Pluia", L.pluia],
    ["Urbasim (gabarit 3D)", L.urbasim],
  ].filter(([, href]) => href);
  linksEl.innerHTML = items
    .map(([label, href]) => `<li><a href="${href}" target="_blank" rel="noopener">${label}</a></li>`)
    .join("");
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function runLookup({ sample = false } = {}) {
  setStatus(sample ? "Chargement de l'exemple…" : "Interrogation des sources…");
  resultsEl.hidden = true;
  try {
    let data;
    if (sample) {
      const r = await fetch("/api/sample");
      data = await r.json();
    } else {
      const r = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: addressEl.value.trim(),
          analyze: analyzeEl.checked,
        }),
      });
      data = await r.json();
      if (!r.ok || data.ok === false) {
        setStatus(data.error || "Échec de la recherche");
        return;
      }
    }
    render(data);
    const bits = [];
    if (data.sample) bits.push("exemple");
    if (data.pluia_key_configured) bits.push("clé Pluia OK");
    else if (!data.sample) bits.push("sans clé Pluia (open data seul)");
    if (data.pluia?.processing) bits.push("Pluia en cours — relancez");
    setStatus(`OK · ${bits.join(" · ")}`);
  } catch (e) {
    setStatus(String(e.message || e));
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  runLookup();
});

sampleBtn.addEventListener("click", () => runLookup({ sample: true }));
