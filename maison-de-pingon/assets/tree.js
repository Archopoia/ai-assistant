(() => {
  const D = window.PingonDates;
  const stage = document.getElementById("tree-canvas");
  const drawer = document.getElementById("tree-drawer");
  const searchInput = document.getElementById("tree-search");
  const branchChips = document.getElementById("branch-chips");
  const statusEl = document.getElementById("tree-status");
  const conflictBox = document.getElementById("date-conflicts");

  if (!stage || !drawer || !D) return;

  /** @type {any} */
  let data = null;
  /** @type {Record<string, any>} */
  let byId = {};
  /** @type {Record<string, any[]>} */
  let kidsOf = {};
  /** @type {Set<string>} */
  let activeBranches = new Set([
    "savoy-tradition",
    "aranc-medieval",
    "savoy",
    "aranc",
    "dole",
    "collateral",
  ]);
  /** @type {Set<string>} */
  let focusSet = new Set();
  /** @type {Set<string>} */
  let openIds = new Set();
  let selectedId = null;

  const BRANCH_ORDER = [
    "savoy-tradition",
    "aranc-medieval",
    "savoy",
    "aranc",
    "dole",
    "collateral",
  ];

  /* ——— Canvas pan / zoom (all lines at once) ——— */
  const viewport = document.getElementById("tree-viewport");
  let view = { x: 0, y: 0, scale: 1 };
  let dragging = false;
  let dragOrigin = null;

  function applyView() {
    if (!stage) return;
    stage.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
    const label = document.getElementById("zoom-label");
    if (label) label.textContent = `${Math.round(view.scale * 100)} %`;
  }

  function zoomBy(factor, cx, cy) {
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const px = (cx ?? rect.width / 2) - rect.left;
    const py = (cy ?? rect.height / 2) - rect.top;
    const next = Math.min(2.8, Math.max(0.28, view.scale * factor));
    const wx = (px - view.x) / view.scale;
    const wy = (py - view.y) / view.scale;
    view.scale = next;
    view.x = px - wx * view.scale;
    view.y = py - wy * view.scale;
    applyView();
  }

  function resetView() {
    view = { x: 24, y: 16, scale: 0.72 };
    applyView();
  }

  function fitView() {
    if (!viewport || !stage) return;
    const pad = 48;
    const vw = viewport.clientWidth - pad * 2;
    const vh = viewport.clientHeight - pad * 2;
    const sw = Math.max(stage.scrollWidth, stage.offsetWidth, 800);
    const sh = Math.max(stage.scrollHeight, stage.offsetHeight, 600);
    const scale = Math.min(1.2, Math.max(0.28, Math.min(vw / sw, vh / sh)));
    view.scale = scale;
    view.x = pad + (vw - sw * scale) / 2;
    view.y = pad;
    applyView();
  }

  function audit() {
    return data.dateAudit || {};
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function displayName(p) {
    if (!p) return "";
    const part = p.particle ? `${p.particle} ` : "";
    return `${p.given} ${part}${p.family}`.replace(/\s+/g, " ").trim();
  }

  function branchOf(id) {
    return (data.branches.find((b) => b.id === id) || {}).label || id;
  }

  function branchMeta(id) {
    return data.branches.find((b) => b.id === id) || { id, label: id, color: "#5a675f" };
  }

  function visible(p) {
    return !!(p && activeBranches.has(p.branch));
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function marriagesOf(p) {
    const out = [];
    for (const union of audit().unions || []) {
      if (!union.partners.includes(p.id)) continue;
      const otherId = union.partners.find((id) => id !== p.id);
      out.push({
        ...union,
        otherId,
        otherName: otherId && byId[otherId] ? displayName(byId[otherId]) : "",
      });
    }
    for (const item of (audit().marriages || {})[p.id] || []) {
      out.push({
        date: item.date,
        place: item.place || "",
        otherName: item.spouse,
        otherId: null,
        source: item.source,
        note: item.note || "",
        certainty: item.certainty || "",
        mentionedChildren: item.mentionedChildren || [],
      });
    }
    return out;
  }

  function spouseIds(p) {
    const ids = new Set(p.spouses || []);
    for (const union of marriagesOf(p)) {
      if (union.otherId) ids.add(union.otherId);
    }
    for (const other of data.people) {
      if ((other.spouses || []).includes(p.id)) ids.add(other.id);
    }
    return [...ids].filter((id) => byId[id]);
  }

  function primaryParentId(p) {
    const ids = (p.parents || []).filter((id) => byId[id]);
    if (!ids.length) return null;
    if (ids.length === 1) return ids[0];
    const focus = ids.find((id) => focusSet.has(id));
    if (focus) return focus;
    const male = ids.find((id) => {
      const q = byId[id];
      return q.sex === "M" && /pingon/i.test(q.family || "");
    });
    return male || ids[0];
  }

  function rebuildLinks() {
    kidsOf = {};
    for (const person of data.people) {
      const parentId = primaryParentId(person);
      if (!parentId) continue;
      if (!kidsOf[parentId]) kidsOf[parentId] = [];
      kidsOf[parentId].push(person);
    }
    for (const [parentId, list] of Object.entries(kidsOf)) {
      const order = byId[parentId].children || [];
      const rank = new Map(order.map((id, index) => [id, index]));
      list.sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999));
    }
  }

  function orderedChildren(id) {
    const list = kidsOf[id] || [];
    const entries = list.map((person, index) => ({ p: person, i: index }));
    return D.orderSiblings(entries);
  }

  function personYear(p, seen) {
    const guard = seen || new Set();
    if (!p || guard.has(p.id)) return null;
    guard.add(p.id);
    const own =
      D.birthKey(p.birth) ||
      marriagesOf(p).map((item) => D.birthKey(item.date)).find(Boolean) ||
      D.birthKey(p.death);
    const years = [];
    if (own && own.prec !== "bound") years.push(own.y);
    else if (own) years.push(own.y);
    for (const child of kidsOf[p.id] || []) {
      const y = personYear(child, guard);
      if (y) years.push(y);
    }
    return years.length ? Math.min(...years) : null;
  }

  function isSpouseOnly(p) {
    if ((p.parents || []).some((id) => byId[id])) return false;
    if ((kidsOf[p.id] || []).length) return false;
    return spouseIds(p).length > 0;
  }

  function groupedIds() {
    const ids = new Set();
    for (const group of audit().claimedGroups || []) {
      group.memberIds.forEach((id) => ids.add(id));
    }
    return ids;
  }

  function conflictFor(id) {
    return (audit().conflicts || []).filter((item) => item.personId === id);
  }

  function placesOf(p) {
    return (audit().places || {})[p.id] || {};
  }

  function deathText(p) {
    const refined = (audit().refine || {})[p.id];
    if (refined && refined.death) return refined.death;
    return D.formatDate(p.death);
  }

  function birthText(p) {
    const recorded = D.formatDate(p.birth);
    const cal = (audit().calendar || {})[p.id];
    let text = recorded;
    if (cal && recorded) text = `${recorded} [${cal.gregorian}]`;
    const extras = [];
    for (const item of conflictFor(p.id)) {
      if (!/naissance/i.test(item.question)) continue;
      for (const variant of item.variants) {
        if (!variant.value || variant.value === recorded || variant.value === p.birth) continue;
        if (!extras.includes(variant.value)) extras.push(variant.value);
      }
    }
    if (extras.length) text = `${text || "date absente"} · aussi ${extras.join(" · ")}`;
    return text;
  }

  function yearSpan(people) {
    const years = [];
    people.forEach((p) => {
      const y = personYear(p);
      if (y) years.push(y);
    });
    if (!years.length) return "sans millésime";
    const min = Math.min(...years);
    const max = Math.max(...years);
    return min === max ? String(min) : `${min}–${max}`;
  }

  function renderChips() {
    if (!branchChips || !data) return;
    branchChips.innerHTML = "";
    const ordered = BRANCH_ORDER.map((id) => data.branches.find((b) => b.id === id)).filter(Boolean);
    ordered.forEach((b) => {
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

  function eventLine(mark, value, extra) {
    if (!value && !extra) return "";
    return `<p class="evt"><b>${mark}</b> ${escapeHtml([value, extra].filter(Boolean).join(" · "))}</p>`;
  }

  function personButton(p, role) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "person-card";
    btn.dataset.id = p.id;
    btn.dataset.role = role;
    btn.dataset.branch = p.branch;
    btn.setAttribute("aria-selected", String(p.id === selectedId));
    if (focusSet.has(p.id)) btn.classList.add("is-focus");

    const places = placesOf(p);
    const birth = birthText(p);
    const death = deathText(p);
    const marriages = marriagesOf(p);
    const conflicts = conflictFor(p.id);
    const events = ((audit().cardEvents || {})[p.id] || []).slice(0, 3);
    const flag = D.yearFlag(p, marriages);

    const marriageHtml = marriages
      .map((union) => {
        const when = union.date ? union.date : "date absente";
        const who = union.otherName || "conjoint non nommé";
        const place = union.place || "";
        const mark = union.certainty === "fourchette" || union.certainty === "borne" ? "× ?" : "×";
        return eventLine(mark, when, [place, who].filter(Boolean).join(" · "));
      })
      .join("");

    const eventHtml = events
      .map((item) => eventLine(item.label, item.date, item.place || ""))
      .join("");

    const birthExtra = places.birth || "";
    const deathExtra = places.death || "";
    const lieu =
      p.place && p.place !== birthExtra && p.place !== deathExtra
        ? `<p class="evt lieu"><b>Lieu</b> ${escapeHtml(p.place)}</p>`
        : "";

    btn.innerHTML = `
      <span class="year-flag" title="Repère chronologique, pas un numéro de génération">${escapeHtml(flag)}</span>
      <p class="name">${escapeHtml(displayName(p))}</p>
      ${eventLine("°", birth || "date absente", birthExtra)}
      ${marriageHtml}
      ${eventLine("†", death || "date absente", deathExtra)}
      ${lieu}
      ${eventHtml}
      <span class="tag">${escapeHtml(branchOf(p.branch))}</span>
      ${conflicts.length ? `<span class="conflict-badge">conflit</span>` : ""}
    `;
    btn.addEventListener("click", () => selectPerson(p.id, true));
    return btn;
  }

  function unionBridge(union) {
    const el = document.createElement("div");
    el.className = "union-bridge";
    const when = union.date || "s.d.";
    el.innerHTML = `<span>${escapeHtml(when)}</span>${
      union.place ? `<small>${escapeHtml(union.place)}</small>` : ""
    }`;
    return el;
  }

  function citedLine(unions) {
    const cited = [];
    unions.forEach((union) => {
      (union.mentionedChildren || []).forEach((child) => {
        const bits = [child.name];
        if (child.birth) bits.push(`° ${child.birth}`);
        if (child.death) bits.push(`† ${child.death}`);
        cited.push(bits.join(" "));
      });
    });
    if (!cited.length) return null;
    const p = document.createElement("p");
    p.className = "cited";
    p.textContent = `Cités dans la notice, sans fiche : ${cited.join(" · ")}`;
    return p;
  }

  function makeNode(p) {
    const li = document.createElement("li");
    const ordered = orderedChildren(p.id);
    const visibleKids = ordered.people.filter(visible);
    const node = document.createElement("div");
    node.className = "node";

    const couple = document.createElement("div");
    couple.className = "couple";
    couple.appendChild(personButton(p, "primary"));

    const unions = marriagesOf(p).filter((union) => union.otherId && visible(byId[union.otherId]));
    unions.forEach((union) => {
      couple.appendChild(unionBridge(union));
      const plaque = personButton(byId[union.otherId], "spouse");
      plaque.classList.add("is-spouse");
      couple.appendChild(plaque);
    });
    node.appendChild(couple);

    const cited = citedLine(marriagesOf(p));
    if (cited) node.appendChild(cited);

    if (visibleKids.length) {
      const collapsed = !openIds.has(p.id);
      li.classList.toggle("is-collapsed", collapsed);
      const twig = document.createElement("button");
      twig.type = "button";
      twig.className = "twig";
      twig.setAttribute("aria-expanded", String(!collapsed));
      const n = visibleKids.length;
      twig.textContent = collapsed ? `Déplier ${n} enfant${n > 1 ? "s" : ""}` : `Replier ${n}`;
      twig.addEventListener("click", () => {
        if (openIds.has(p.id)) openIds.delete(p.id);
        else openIds.add(p.id);
        renderTree();
      });
      node.appendChild(twig);
    }
    li.appendChild(node);

    if (visibleKids.length) {
      const ul = document.createElement("ul");
      visibleKids.forEach((child) => {
        const childLi = makeNode(child);
        if (ordered.undated.has(child.id)) childLi.classList.add("birth-unknown");
        if (ordered.uncertain.has(child.id)) childLi.classList.add("order-uncertain");
        ul.appendChild(childLi);
      });
      li.appendChild(ul);
      const notes = [];
      if (visibleKids.some((child) => ordered.undated.has(child.id))) {
        notes.push("Cartes en tirets : naissance absente, non intercalées parmi les datés.");
      }
      const note = (audit().siblingNotes || {})[p.id];
      if (note) notes.push(note);
      if ([...ordered.uncertain].some((id) => visibleKids.some((child) => child.id === id))) {
        notes.push("Même mois, jour incomplet : l’ordre suit la fiche, il n’est pas prouvé par le jour.");
      }
      if (notes.length) {
        const caption = document.createElement("p");
        caption.className = "sibling-note";
        caption.textContent = notes.join(" ");
        li.appendChild(caption);
      }
      if (visibleKids.length) li.classList.add("has-kids");
    }
    return li;
  }

  function timeAxis(people) {
    const ticks = [];
    people.forEach((p) => {
      const marriages = marriagesOf(p);
      const label = D.yearFlag(p, marriages);
      if (label === "s.d.") return;
      const key =
        D.birthKey(p.birth) ||
        marriages.map((item) => D.birthKey(item.date)).find(Boolean) ||
        D.birthKey(p.death) ||
        ((audit().cardEvents || {})[p.id] || []).map((item) => D.birthKey(item.date)).find(Boolean);
      if (!key) return;
      ticks.push({ y: key.y, m: key.m || 0, d: key.d || 0, id: p.id, label, name: p.given });
    });
    ticks.sort((a, b) => a.y - b.y || a.m - b.m || a.d - b.d);
    const seen = new Set();
    const unique = ticks.filter((tick) => {
      if (seen.has(tick.id)) return false;
      seen.add(tick.id);
      return true;
    });
    if (!unique.length) return null;
    const nav = document.createElement("div");
    nav.className = "time-axis";
    nav.setAttribute("aria-label", "Axe chronologique");
    unique.forEach((tick) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = `<time>${escapeHtml(tick.label)}</time><span>${escapeHtml(tick.name)}</span>`;
      btn.addEventListener("click", () => {
        const card = stage.querySelector(`.person-card[data-id="${tick.id}"][data-role="primary"]`)
          || stage.querySelector(`.person-card[data-id="${tick.id}"]`);
        card?.scrollIntoView({ block: "center", inline: "nearest" });
        selectPerson(tick.id, false);
      });
      nav.appendChild(btn);
    });
    return nav;
  }

  function section(branchId, roots, reperes, groups) {
    const meta = branchMeta(branchId);
    const block = document.createElement("section");
    block.className = "branch-block";
    block.dataset.branch = branchId;
    block.style.setProperty("--branch", meta.color || "#2f5a96");

    const head = document.createElement("header");
    head.className = "branch-head";
    const span = yearSpan([...roots, ...reperes, ...groups.flatMap((g) => g.memberIds.map((id) => byId[id]).filter(Boolean))]);
    head.innerHTML = `<h2>${escapeHtml(meta.label)}</h2><p class="span">${escapeHtml(span)}</p><p class="branch-note">${escapeHtml(meta.note || "")}</p>`;
    block.appendChild(head);

    const pool = new Set();
    const walk = (person) => {
      if (!person || pool.has(person)) return;
      pool.add(person);
      (kidsOf[person.id] || []).forEach(walk);
      spouseIds(person).forEach((id) => visible(byId[id]) && walk(byId[id]));
    };
    roots.forEach(walk);
    groups.forEach((group) => group.memberIds.forEach((id) => byId[id] && walk(byId[id])));
    reperes.forEach((person) => pool.add(person));
    const axis = timeAxis([...pool]);
    if (axis) block.appendChild(axis);

    if (roots.length || groups.length) {
      const scroll = document.createElement("div");
      scroll.className = "ped-scroll";
      groups.forEach((group) => {
        const wrap = document.createElement("div");
        wrap.className = "claimed-group";
        const title = document.createElement("p");
        title.className = "sibling-note";
        title.textContent = `${group.title}. ${group.note}`;
        wrap.appendChild(title);
        const ul = document.createElement("ul");
        ul.className = "pedigree";
        const members = group.memberIds.map((id) => byId[id]).filter((p) => p && visible(p));
        const ordered = D.orderSiblings(members.map((person, index) => ({ p: person, i: index })));
        ordered.people.forEach((person) => {
          const li = makeNode(person);
          if (ordered.undated.has(person.id)) li.classList.add("birth-unknown");
          ul.appendChild(li);
        });
        wrap.appendChild(ul);
        scroll.appendChild(wrap);
      });
      if (roots.length) {
        const ul = document.createElement("ul");
        ul.className = "pedigree";
        roots.forEach((root) => ul.appendChild(makeNode(root)));
        scroll.appendChild(ul);
      }
      block.appendChild(scroll);
    }

    if (reperes.length) {
      const box = document.createElement("div");
      box.className = "reperes";
      const h = document.createElement("h3");
      h.textContent = "Non raccordés — par date connue";
      box.appendChild(h);
      const row = document.createElement("div");
      row.className = "repere-row";
      reperes.forEach((p) => row.appendChild(personButton(p, "primary")));
      box.appendChild(row);
      block.appendChild(box);
    }
    return block;
  }

  function collectForest() {
    const grouped = groupedIds();
    const roots = [];
    const reperes = [];
    for (const person of data.people) {
      if (!visible(person) || grouped.has(person.id) || isSpouseOnly(person)) continue;
      const parentId = primaryParentId(person);
      const parentVisible = parentId && visible(byId[parentId]);
      if (parentVisible) continue;
      const hasKids = (kidsOf[person.id] || []).some(visible);
      if (hasKids || (person.parents || []).length) roots.push(person);
      else reperes.push(person);
    }
    const byYear = (a, b) => (personYear(a) ?? 9999) - (personYear(b) ?? 9999);
    roots.sort(byYear);
    reperes.sort(byYear);
    return { roots, reperes };
  }

  function renderConflicts() {
    if (!conflictBox) return;
    const conflicts = audit().conflicts || [];
    const uncertain = audit().uncertain || [];
    const rows = conflicts
      .map((item) => {
        const who = byId[item.personId] ? displayName(byId[item.personId]) : item.personId;
        const variants = item.variants
          .map(
            (variant) =>
              `<li><strong>${escapeHtml(variant.value)}</strong> — ${escapeHtml(variant.where)} <em>(${escapeHtml(variant.source)})</em></li>`
          )
          .join("");
        return `<section><h3>${escapeHtml(who)}</h3><p>${escapeHtml(item.question)}</p><ul>${variants}</ul></section>`;
      })
      .join("");
    const unsure = uncertain.map((line) => `<li>${escapeHtml(line)}</li>`).join("");
    conflictBox.innerHTML = `
      <details>
        <summary>Conflits de dates et points à vérifier (${conflicts.length} conflits, ${uncertain.length} incertitudes)</summary>
        <div class="conflict-grid">${rows}</div>
        <h3>Incertain, absent, ou non classé</h3>
        <ul>${unsure}</ul>
      </details>
    `;
  }

  function renderTree() {
    const query = (searchInput?.value || "").trim().toLowerCase();
    if (query) {
      data.people.forEach((person) => {
        const hay = `${displayName(person)} ${person.summary || ""} ${person.birth || ""} ${person.death || ""} ${person.place || ""}`.toLowerCase();
        if (!hay.includes(query)) return;
        let cursor = person;
        const guard = new Set();
        while (cursor && !guard.has(cursor.id)) {
          guard.add(cursor.id);
          openIds.add(cursor.id);
          const parentId = primaryParentId(cursor);
          cursor = parentId ? byId[parentId] : null;
        }
      });
    }

    stage.innerHTML = "";
    const { roots, reperes } = collectForest();
    const groups = (audit().claimedGroups || []).filter((group) =>
      group.memberIds.some((id) => byId[id] && visible(byId[id]))
    );

    const intro = document.createElement("p");
    intro.className = "tree-lead";
    intro.textContent =
      "Générations de haut en bas, aînés à gauche quand la naissance est connue. « s.d. » = sans date. Les fratries sans naissance ne sont pas intercalées. Les enfants ne sont dessinés qu’une fois, sous le parent de la lignée.";
    stage.appendChild(intro);

    BRANCH_ORDER.forEach((branchId) => {
      if (!activeBranches.has(branchId)) return;
      const branchRoots = roots.filter((p) => p.branch === branchId);
      const branchReperes = reperes.filter((p) => p.branch === branchId);
      const branchGroups = groups.filter((group) => group.branch === branchId);
      if (!branchRoots.length && !branchReperes.length && !branchGroups.length) return;
      stage.appendChild(section(branchId, branchRoots, branchReperes, branchGroups));
    });

    if (query) {
      stage.querySelectorAll(".person-card").forEach((card) => {
        const person = byId[card.dataset.id];
        const hay = `${displayName(person)} ${person.summary || ""} ${person.occupation || ""} ${person.birth || ""} ${person.death || ""}`.toLowerCase();
        card.classList.toggle("is-dim", !hay.includes(query));
      });
    }

    const count = new Set(
      [...stage.querySelectorAll(".person-card")].map((card) => card.dataset.id)
    ).size;
    setStatus(`${count} personnes`);
    if (selectedId && byId[selectedId]) selectPerson(selectedId, false);
  }

  function factRows(p) {
    const places = placesOf(p);
    const rows = [];
    rows.push(["Naissance", birthText(p) || "—", places.birth || "", "fiche"]);
    const refined = (audit().refine || {})[p.id];
    rows.push([
      "Décès",
      deathText(p) || "—",
      places.death || "",
      refined ? refined.note : "fiche",
    ]);
    marriagesOf(p).forEach((union) => {
      rows.push([
        "Mariage",
        union.date || "date absente",
        [union.place, union.otherName].filter(Boolean).join(" · "),
        union.source || "",
      ]);
    });
    ((audit().cardEvents || {})[p.id] || []).forEach((item) => {
      rows.push([item.label, item.date, item.place || "", item.source || ""]);
    });
    const cal = (audit().calendar || {})[p.id];
    if (cal) rows.push(["Calendrier", cal.gregorian, "", cal.note]);
    return rows;
  }

  function selectPerson(id, scrollDrawer) {
    const p = byId[id];
    if (!p) return;
    selectedId = id;
    if (location.hash.replace(/^#/, "") !== id) {
      history.replaceState(null, "", `#${id}`);
    }
    stage.querySelectorAll(".person-card").forEach((card) => {
      card.setAttribute("aria-selected", String(card.dataset.id === id));
    });

    const parents = (p.parents || []).map((x) => byId[x]).filter(Boolean);
    const spouses = spouseIds(p).map((x) => byId[x]).filter(Boolean);
    const children = (kidsOf[p.id] || []).slice();
    // aussi les enfants dont l'autre parent est primaire
    data.people.forEach((person) => {
      if ((person.parents || []).includes(p.id) && !children.some((child) => child.id === person.id)) {
        children.push(person);
      }
    });
    const conflicts = conflictFor(p.id);
    const facts = factRows(p)
      .map(
        ([event, date, place, source]) =>
          `<tr><th>${escapeHtml(event)}</th><td>${escapeHtml(date)}</td><td>${escapeHtml(place)}</td><td>${escapeHtml(source)}</td></tr>`
      )
      .join("");
    const conflictHtml = conflicts
      .map(
        (item) =>
          `<p class="section-title">${escapeHtml(item.question)}</p><ul class="rel-list">${item.variants
            .map(
              (variant) =>
                `<li><strong>${escapeHtml(variant.value)}</strong> — ${escapeHtml(variant.where)}</li>`
            )
            .join("")}</ul>`
      )
      .join("");

    const rel = (list, title) =>
      list.length
        ? `<p class="section-title">${title}</p><ul class="rel-list">${list
            .map(
              (x) =>
                `<li><button type="button" data-goto="${x.id}">${escapeHtml(displayName(x))}</button></li>`
            )
            .join("")}</ul>`
        : "";

    const hrefOf = (url) => {
      if (!url) return null;
      if (/^https?:\/\//i.test(url) || url.startsWith("mailto:")) return url;
      return url;
    };

    const sourceHtml = (sources) => {
      if (!sources || !sources.length) return "";
      const items = sources
        .map((s) => {
          if (typeof s === "string") return `<li>${escapeHtml(s)}</li>`;
          const label = escapeHtml(s.label || s.title || "Source");
          const kind = s.kind ? `<span class="src-kind">${escapeHtml(s.kind)}</span>` : "";
          const url = hrefOf(s.url);
          if (url) {
            return `<li>${kind}<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a></li>`;
          }
          return `<li>${kind}${label}</li>`;
        })
        .join("");
      return `<p class="section-title">Sources</p><ul class="source-list">${items}</ul>`;
    };

    const mediaHtml = (media) => {
      if (!media || !media.length) return "";
      const figs = media
        .map((m) => {
          const src = escapeHtml(hrefOf(m.src) || "");
          const cap = escapeHtml(m.caption || "");
          const credit = m.credit ? `<span class="media-credit">${escapeHtml(m.credit)}</span>` : "";
          const link = m.url
            ? `<a href="${escapeHtml(hrefOf(m.url))}" target="_blank" rel="noopener noreferrer">source</a>`
            : "";
          return `<figure class="drawer-media"><img src="${src}" alt="${cap}" loading="lazy" /><figcaption>${cap}${credit ? " · " + credit : ""}${link ? " · " + link : ""}</figcaption></figure>`;
        })
        .join("");
      return `<p class="section-title">Portraits &amp; lieux</p><div class="drawer-media-grid">${figs}</div>`;
    };

    const linkListHtml = (items, title) => {
      if (!items || !items.length) return "";
      const lis = items
        .map((it) => {
          const label = escapeHtml(it.label || it.title || "Lien");
          const kind = it.kind ? `<span class="src-kind">${escapeHtml(it.kind)}</span>` : "";
          const extra = [it.place, it.note].filter(Boolean).map(escapeHtml).join(" — ");
          const url = hrefOf(it.url);
          const head = url
            ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
            : label;
          return `<li>${kind}${head}${extra ? `<span class="link-note"> — ${extra}</span>` : ""}</li>`;
        })
        .join("");
      return `<p class="section-title">${title}</p><ul class="source-list">${lis}</ul>`;
    };

    const occupation = p.occupation
      ? `<p class="drawer-occupation">${escapeHtml(p.occupation)}</p>`
      : "";

    drawer.innerHTML = `
      <h2>${escapeHtml(displayName(p))}</h2>
      ${occupation}
      <div class="pill-list">
        <span class="pill">${escapeHtml(branchOf(p.branch))}</span>
        ${(p.tags || []).map((tag) => `<span class="pill">${escapeHtml(tag)}</span>`).join("")}
        ${conflicts.length ? `<span class="pill conflict-pill">conflit</span>` : ""}
      </div>
      <p class="section-title">Faits datés</p>
      <table class="facts"><thead><tr><th>Fait</th><th>Date</th><th>Lieu</th><th>Source</th></tr></thead><tbody>${facts}</tbody></table>
      ${conflictHtml}
      <p class="section-title">Notice</p>
      <p>${escapeHtml(p.summary || "Pas encore de notice.")}</p>
      ${mediaHtml(p.media)}
      ${rel(parents, "Parents")}
      ${rel(spouses, "Union")}
      ${rel(children, "Enfants")}
      ${linkListHtml(p.possessions, "Maisons &amp; possessions")}
      ${linkListHtml(p.companies, "Entreprises")}
      ${linkListHtml(p.links, "Articles, wikis &amp; PDF")}
      ${sourceHtml(p.sources)}
      <div class="btn-row">
        <a class="btn" href="personnes.html#${escapeHtml(p.id)}">Fiche personnes</a>
        <a class="btn btn-ghost" href="recherche.html?view=pieces">Voir les pièces</a>
        <a class="btn btn-ghost" href="recherche.html#dossiers-membres">Archive dossiers</a>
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
        }
        let cursor = target;
        const guard = new Set();
        while (cursor && !guard.has(cursor.id)) {
          guard.add(cursor.id);
          openIds.add(cursor.id);
          const parentId = primaryParentId(cursor);
          cursor = parentId ? byId[parentId] : null;
        }
        renderTree();
        selectPerson(gid, true);
        const card = stage.querySelector(`.person-card[data-id="${gid}"]`);
        card?.scrollIntoView({ block: "center", inline: "nearest" });
      });
    });
    if (scrollDrawer) drawer.focus?.();
  }

  function openAncestors(id, acc) {
    if (!byId[id] || acc.has(id)) return;
    acc.add(id);
    (byId[id].parents || []).forEach((pid) => openAncestors(pid, acc));
  }

  function setBranches(ids, select) {
    activeBranches = new Set(ids);
    renderChips();
    renderTree();
    if (select) selectPerson(select, false);
  }

  async function init() {
    try {
      const res = await fetch("data/family.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
      byId = Object.fromEntries(data.people.map((p) => [p.id, p]));
      focusSet = new Set(data.focusLine || []);
      rebuildLinks();
      openIds = new Set();
      (data.focusLine || []).forEach((id) => openAncestors(id, openIds));
      ["savoy-tradition", "aranc-medieval", "savoy", "dole"].forEach((branchId) => {
        data.people
          .filter((p) => p.branch === branchId)
          .forEach((p) => openIds.add(p.id));
      });
      // default: every branch visible (canvas of the whole house)
      activeBranches = new Set(data.branches.map((b) => b.id));
      renderChips();
      renderConflicts();
      renderTree();
      requestAnimationFrame(() => {
        fitView();
      });
      const hash = location.hash.replace(/^#/, "");
      if (hash && byId[hash]) {
        if (!activeBranches.has(byId[hash].branch)) activeBranches.add(byId[hash].branch);
        openAncestors(hash, openIds);
        renderChips();
        renderTree();
        selectPerson(hash, false);
        requestAnimationFrame(() => fitView());
      } else {
        selectPerson("emmanuel-philibert", false);
      }
    } catch (err) {
      drawer.innerHTML = `<p class="empty">Impossible de charger l’arbre (${escapeHtml(err.message)}).</p>`;
      setStatus("Erreur de chargement");
    }
  }

  searchInput?.addEventListener("input", () => renderTree());
  document.getElementById("btn-focus-aranc")?.addEventListener("click", () => {
    setBranches(["aranc", "collateral"], "augustin-1761");
    requestAnimationFrame(fitView);
  });
  document.getElementById("btn-focus-savoy")?.addEventListener("click", () => {
    setBranches(["savoy-tradition", "savoy", "aranc-medieval"], "emmanuel-philibert");
    requestAnimationFrame(fitView);
  });
  document.getElementById("btn-all")?.addEventListener("click", () => {
    setBranches(
      data.branches.map((b) => b.id),
      selectedId
    );
    data.people.forEach((p) => openIds.add(p.id));
    renderTree();
    requestAnimationFrame(fitView);
  });
  document.getElementById("btn-expand")?.addEventListener("click", () => {
    data.people.forEach((p) => openIds.add(p.id));
    renderTree();
    requestAnimationFrame(fitView);
  });
  document.getElementById("btn-line")?.addEventListener("click", () => {
    openIds = new Set();
    (data.focusLine || []).forEach((id) => openAncestors(id, openIds));
    renderTree();
    selectPerson("jean-antoine-pingon", false);
    requestAnimationFrame(fitView);
  });
  document.getElementById("btn-zoom-in")?.addEventListener("click", () => zoomBy(1.18));
  document.getElementById("btn-zoom-out")?.addEventListener("click", () => zoomBy(1 / 1.18));
  document.getElementById("btn-zoom-fit")?.addEventListener("click", () => fitView());
  document.getElementById("btn-zoom-reset")?.addEventListener("click", () => resetView());

  if (viewport) {
    viewport.addEventListener(
      "wheel",
      (ev) => {
        if (ev.ctrlKey || ev.metaKey || Math.abs(ev.deltaY) > 0) {
          ev.preventDefault();
          const factor = ev.deltaY < 0 ? 1.1 : 1 / 1.1;
          zoomBy(factor, ev.clientX, ev.clientY);
        }
      },
      { passive: false }
    );
    viewport.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      if (ev.target.closest("button, a, input, .person-card, .twig, .time-axis")) return;
      ev.preventDefault();
      dragging = true;
      dragOrigin = { x: ev.clientX - view.x, y: ev.clientY - view.y };
      viewport.classList.add("is-panning");
      window.getSelection()?.removeAllRanges();
      viewport.setPointerCapture(ev.pointerId);
    });
    viewport.addEventListener("pointermove", (ev) => {
      if (!dragging || !dragOrigin) return;
      ev.preventDefault();
      view.x = ev.clientX - dragOrigin.x;
      view.y = ev.clientY - dragOrigin.y;
      applyView();
    });
    const endPan = (ev) => {
      if (!dragging) return;
      dragging = false;
      dragOrigin = null;
      viewport.classList.remove("is-panning");
      window.getSelection()?.removeAllRanges();
      try {
        viewport.releasePointerCapture(ev.pointerId);
      } catch (_) {}
    };
    viewport.addEventListener("selectstart", (ev) => {
      if (dragging || ev.target.closest(".tree-stage")) ev.preventDefault();
    });
    viewport.addEventListener("dragstart", (ev) => ev.preventDefault());
    viewport.addEventListener("pointerup", endPan);
    viewport.addEventListener("pointercancel", endPan);
  }

  init();
})();
