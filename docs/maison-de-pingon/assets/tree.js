(() => {
  const stage = document.getElementById("tree-canvas");
  const drawer = document.getElementById("tree-drawer");
  const searchInput = document.getElementById("tree-search");
  const branchChips = document.getElementById("branch-chips");
  const statusEl = document.getElementById("tree-status");

  if (!stage || !drawer) return;

  /** @type {any} */
  let data = null;
  /** @type {Record<string, any>} */
  let byId = {};
  /** @type {Set<string>} */
  let activeBranches = new Set(["aranc", "collateral", "aranc-medieval"]);
  let selectedId = null;

  const years = (p) => {
    const b = (p.birth || "").slice(0, 4);
    const d = (p.death || "").slice(0, 4);
    if (b && d) return `${b}–${d}`;
    if (b) return `° ${b}`;
    if (d) return `† ${d}`;
    return "";
  };

  const displayName = (p) => {
    const part = p.particle ? `${p.particle} ` : "";
    return `${p.given} ${part}${p.family}`.replace(/\s+/g, " ").trim();
  };

  const visible = (p) => activeBranches.has(p.branch);

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function renderChips() {
    if (!branchChips || !data) return;
    branchChips.innerHTML = "";
    data.branches.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = b.label;
      btn.setAttribute("aria-pressed", String(activeBranches.has(b.id)));
      btn.addEventListener("click", () => {
        if (activeBranches.has(b.id)) {
          if (activeBranches.size === 1) return;
          activeBranches.delete(b.id);
        } else {
          activeBranches.add(b.id);
        }
        renderChips();
        renderTree();
      });
      branchChips.appendChild(btn);
    });
  }

  function personButton(p) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "person-card";
    btn.dataset.id = p.id;
    btn.dataset.branch = p.branch;
    btn.setAttribute("aria-selected", String(p.id === selectedId));
    btn.innerHTML = `
      <p class="name">${escapeHtml(displayName(p))}</p>
      <p class="meta">${escapeHtml([years(p), p.place].filter(Boolean).join(" · "))}</p>
      <span class="tag">${escapeHtml(branchLabel(p.branch))}</span>
    `;
    btn.addEventListener("click", () => selectPerson(p.id, true));
    return btn;
  }

  function branchLabel(id) {
    return (data.branches.find((b) => b.id === id) || {}).label || id;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function generationsFromFocus() {
    const focus = (data.focusLine || []).map((id) => byId[id]).filter(Boolean);
    const gens = [];
    focus.forEach((p, i) => {
      const nodes = [p];
      // attach spouse(s) when relevant for storytelling
      (p.spouses || []).forEach((sid) => {
        const s = byId[sid];
        if (s && visible(s)) nodes.push(s);
      });
      // special: show Jean Julien next to Jean Aimé
      if (p.id === "jean-aime") {
        const jj = byId["jean-julien"];
        if (jj && visible(jj)) nodes.push(jj);
      }
      gens.push({ index: i, people: nodes.filter(visible) });
    });
    return gens.filter((g) => g.people.length);
  }

  function collateralStrip() {
    const extras = [
      "francois-1424",
      "pierre-secretaire",
      "benoit-aranc",
      "etienne-pingon",
      "alexis-1702",
      "chanoine-lagnieu",
      "antoine-vicaire-1736",
      "emmanuel-philibert",
      "aime-vincent",
      "gaspard-chanoine-lyon",
      "marius-maire",
    ]
      .map((id) => byId[id])
      .filter((p) => p && visible(p));
    return extras;
  }

  function renderTree() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    stage.innerHTML = "";

    const gens = generationsFromFocus();
    gens.forEach((g) => {
      const row = document.createElement("div");
      row.className = "gen-row";
      row.innerHTML = `<span class="gen-label">Génération ${g.index + 1}</span>`;

      // group couples: first is stem, next may be spouse
      const stem = g.people[0];
      const rest = g.people.slice(1);
      const wrap = document.createElement("div");
      wrap.className = "couple";
      wrap.appendChild(personButton(stem));
      rest.forEach((p) => {
        const link = document.createElement("span");
        link.className = "link";
        link.setAttribute("aria-hidden", "true");
        wrap.appendChild(link);
        wrap.appendChild(personButton(p));
      });
      row.appendChild(wrap);
      stage.appendChild(row);
    });

    const extras = collateralStrip().filter((p) => {
      if (!q) return true;
      return `${displayName(p)} ${p.summary || ""}`.toLowerCase().includes(q);
    });
    if (extras.length) {
      const row = document.createElement("div");
      row.className = "gen-row";
      row.innerHTML = `<span class="gen-label">Repères (hors focus)</span>`;
      const wrap = document.createElement("div");
      wrap.className = "couple";
      wrap.style.flexWrap = "wrap";
      wrap.style.justifyContent = "center";
      extras.forEach((p) => wrap.appendChild(personButton(p)));
      row.appendChild(wrap);
      stage.appendChild(row);
    }

    if (q) {
      // highlight / filter cards
      stage.querySelectorAll(".person-card").forEach((card) => {
        const id = card.dataset.id;
        const p = byId[id];
        const hit = `${displayName(p)} ${p.summary || ""} ${p.occupation || ""}`
          .toLowerCase()
          .includes(q);
        card.style.opacity = hit ? "1" : "0.28";
        if (hit && !selectedId) selectPerson(id, false);
      });
    }

    const count = stage.querySelectorAll(".person-card").length;
    setStatus(`${count} personnes affichées`);
    if (selectedId) selectPerson(selectedId, false);
  }

  function selectPerson(id, scrollDrawer) {
    const p = byId[id];
    if (!p) return;
    selectedId = id;
    history.replaceState(null, "", `#${id}`);
    stage.querySelectorAll(".person-card").forEach((card) => {
      card.setAttribute("aria-selected", String(card.dataset.id === id));
    });

    const parents = (p.parents || []).map((x) => byId[x]).filter(Boolean);
    const spouses = (p.spouses || []).map((x) => byId[x]).filter(Boolean);
    const children = (p.children || []).map((x) => byId[x]).filter(Boolean);
    const sources = p.sources || [];

    drawer.innerHTML = `
      <h2>${escapeHtml(displayName(p))}</h2>
      <p class="dates">${escapeHtml([years(p), p.place, p.occupation].filter(Boolean).join(" · "))}</p>
      <div class="pill-list">
        <span class="pill">${escapeHtml(branchLabel(p.branch))}</span>
        ${(p.tags || []).map((t) => `<span class="pill">${escapeHtml(t)}</span>`).join("")}
      </div>
      <p class="section-title">Notice</p>
      <p>${escapeHtml(p.summary || "Pas encore de notice.")}</p>
      ${parents.length ? `<p class="section-title">Parents</p><ul class="rel-list">${parents
        .map(
          (x) =>
            `<li><button type="button" data-goto="${x.id}">${escapeHtml(displayName(x))}</button></li>`
        )
        .join("")}</ul>` : ""}
      ${spouses.length ? `<p class="section-title">Union</p><ul class="rel-list">${spouses
        .map(
          (x) =>
            `<li><button type="button" data-goto="${x.id}">${escapeHtml(displayName(x))}</button></li>`
        )
        .join("")}</ul>` : ""}
      ${children.length ? `<p class="section-title">Enfants</p><ul class="rel-list">${children
        .map(
          (x) =>
            `<li><button type="button" data-goto="${x.id}">${escapeHtml(displayName(x))}</button></li>`
        )
        .join("")}</ul>` : ""}
      ${sources.length ? `<p class="section-title">Sources</p><p>${escapeHtml(sources.join(" · "))}</p>` : ""}
      <div class="btn-row">
        <a class="btn btn-ghost" href="preuves.html">Voir les pièces</a>
        <a class="btn btn-ghost" href="monographie.html">Lire la monographie</a>
      </div>
    `;
    drawer.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.getAttribute("data-goto");
        const target = byId[gid];
        if (target && !activeBranches.has(target.branch)) {
          activeBranches.add(target.branch);
          renderChips();
          renderTree();
        }
        selectPerson(gid, true);
        const card = stage.querySelector(`[data-id="${gid}"]`);
        card?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      });
    });
    if (scrollDrawer) drawer.focus?.();
  }

  async function init() {
    try {
      const res = await fetch("data/family.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
      byId = Object.fromEntries(data.people.map((p) => [p.id, p]));
      renderChips();
      renderTree();
      const hash = location.hash.replace(/^#/, "");
      if (hash && byId[hash]) {
        if (!activeBranches.has(byId[hash].branch)) {
          activeBranches.add(byId[hash].branch);
          renderChips();
          renderTree();
        }
        selectPerson(hash, false);
        stage.querySelector(`[data-id="${hash}"]`)?.scrollIntoView({ block: "center", inline: "center" });
      } else {
        selectPerson("augustin-1761", false);
      }
    } catch (err) {
      drawer.innerHTML = `<p class="empty">Impossible de charger l’arbre (${escapeHtml(err.message)}).</p>`;
      setStatus("Erreur de chargement");
    }
  }

  searchInput?.addEventListener("input", () => renderTree());
  document.getElementById("btn-focus-aranc")?.addEventListener("click", () => {
    activeBranches = new Set(["aranc", "collateral"]);
    renderChips();
    renderTree();
    selectPerson("augustin-1761", false);
  });
  document.getElementById("btn-focus-savoy")?.addEventListener("click", () => {
    activeBranches = new Set(["savoy"]);
    renderChips();
    renderTree();
    selectPerson("emmanuel-philibert", false);
  });
  document.getElementById("btn-all")?.addEventListener("click", () => {
    activeBranches = new Set(data.branches.map((b) => b.id));
    renderChips();
    renderTree();
  });

  init();
})();
