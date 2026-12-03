(() => {
  const D = window.PingonDates;
  const stage = document.getElementById("tree-canvas");
  const drawer = document.getElementById("tree-drawer");
  const searchInput = document.getElementById("tree-search");
  const branchChips = document.getElementById("branch-chips");
  const statusEl = document.getElementById("tree-status");
  const conflictBox = document.getElementById("date-conflicts");
  const zoomLabel = document.getElementById("zoom-label");

  if (!stage || !drawer || !D) return;

  /** @type {any} */
  let data = null;
  /** @type {Record<string, any>} */
  let byId = {};
  /** @type {Record<string, any[]>} */
  let kidsOf = {};
  /** @type {Set<string>} */
  let activeBranches = new Set(["aranc", "collateral", "aranc-medieval"]);
  /** @type {Set<string>} */
  let focusSet = new Set();
  let selectedId = null;
  let showPossible = true;
  let dimExceptFocus = false;
  /** @type {Record<string, {x:number,y:number,w:number,h:number}>} */
  let layoutPos = {};
  /** @type {ReturnType<typeof createPanZoom> | null} */
  let panzoom = null;

  const BRANCH_ORDER = ["aranc-medieval", "savoy", "aranc", "dole", "collateral"];
  const CARD_W = 188;
  const CARD_H = 118;
  const H_GAP = 22;
  const V_GAP = 72;
  const SPOUSE_GAP = 14;
  const BRANCH_GAP = 80;
  const PAD = 56;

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
    if (own) years.push(own.y);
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

  function createPanZoom(viewportEl, sceneEl) {
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let originTx = 0;
    let originTy = 0;
    const minScale = 0.12;
    const maxScale = 2.6;

    function apply() {
      sceneEl.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      if (zoomLabel) zoomLabel.textContent = `${Math.round(scale * 100)} %`;
    }

    function zoomAt(clientX, clientY, nextScale) {
      const rect = viewportEl.getBoundingClientRect();
      const cx = clientX - rect.left;
      const cy = clientY - rect.top;
      const clamped = Math.min(maxScale, Math.max(minScale, nextScale));
      const worldX = (cx - tx) / scale;
      const worldY = (cy - ty) / scale;
      scale = clamped;
      tx = cx - worldX * scale;
      ty = cy - worldY * scale;
      apply();
    }

    function fit(bounds, animate) {
      if (!bounds || bounds.w <= 0 || bounds.h <= 0) return;
      const rect = viewportEl.getBoundingClientRect();
      const pad = 36;
      const sx = (rect.width - pad * 2) / bounds.w;
      const sy = (rect.height - pad * 2) / bounds.h;
      scale = Math.min(maxScale, Math.max(minScale, Math.min(sx, sy)));
      tx = pad + (rect.width - pad * 2 - bounds.w * scale) / 2 - bounds.x * scale;
      ty = pad + (rect.height - pad * 2 - bounds.h * scale) / 2 - bounds.y * scale;
      if (animate) sceneEl.style.transition = "transform .28s ease";
      apply();
      if (animate) {
        window.setTimeout(() => {
          sceneEl.style.transition = "";
        }, 300);
      }
    }

    function centerOn(worldX, worldY, preferScale) {
      const rect = viewportEl.getBoundingClientRect();
      if (preferScale) scale = Math.min(maxScale, Math.max(scale, preferScale));
      tx = rect.width / 2 - worldX * scale;
      ty = rect.height / 2 - worldY * scale;
      sceneEl.style.transition = "transform .28s ease";
      apply();
      window.setTimeout(() => {
        sceneEl.style.transition = "";
      }, 300);
    }

    viewportEl.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
        zoomAt(event.clientX, event.clientY, scale * factor);
      },
      { passive: false }
    );

    viewportEl.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      if (event.target.closest(".person-card, .branch-label, .edge-label, button, a, input")) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      originTx = tx;
      originTy = ty;
      viewportEl.classList.add("is-panning");
      viewportEl.setPointerCapture?.(event.pointerId);
    });

    viewportEl.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      tx = originTx + dx;
      ty = originTy + dy;
      apply();
    });

    const endPan = (event) => {
      if (!dragging) return;
      dragging = false;
      viewportEl.classList.remove("is-panning");
      try {
        viewportEl.releasePointerCapture?.(event.pointerId);
      } catch (_) {
        /* ignore */
      }
    };
    viewportEl.addEventListener("pointerup", endPan);
    viewportEl.addEventListener("pointercancel", endPan);

    viewportEl.addEventListener("dblclick", (event) => {
      if (event.target.closest(".person-card, button, a, input")) return;
      zoomAt(event.clientX, event.clientY, scale * 1.35);
    });

    apply();
    return {
      zoomIn: () => {
        const rect = viewportEl.getBoundingClientRect();
        zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, scale * 1.2);
      },
      zoomOut: () => {
        const rect = viewportEl.getBoundingClientRect();
        zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, scale / 1.2);
      },
      fit,
      centerOn,
      getScale: () => scale,
      didPan: () => moved,
    };
  }

  function coupleWidth(p) {
    const spouses = spouseIds(p).filter((id) => visible(byId[id]));
    return CARD_W + spouses.length * (SPOUSE_GAP + CARD_W);
  }

  function measureTree(p, seen) {
    const guard = seen || new Set();
    if (guard.has(p.id)) return { width: CARD_W, node: p, kids: [], undated: new Set(), uncertain: new Set() };
    guard.add(p.id);
    const ordered = orderedChildren(p.id);
    const kids = ordered.people.filter(visible);
    const selfW = coupleWidth(p);
    if (!kids.length) {
      return { width: selfW, node: p, kids: [], undated: ordered.undated, uncertain: ordered.uncertain };
    }
    const measuredKids = kids.map((child) => measureTree(child, guard));
    const kidsW =
      measuredKids.reduce((sum, item) => sum + item.width, 0) + H_GAP * Math.max(0, measuredKids.length - 1);
    return {
      width: Math.max(selfW, kidsW),
      node: p,
      kids: measuredKids,
      undated: ordered.undated,
      uncertain: ordered.uncertain,
    };
  }

  function placeTree(measured, left, top, positions, edges) {
    const p = measured.node;
    const selfW = coupleWidth(p);
    const spouses = spouseIds(p).filter((id) => visible(byId[id]));
    let kidsLeft = left;
    if (measured.kids.length) {
      const kidsW =
        measured.kids.reduce((sum, item) => sum + item.width, 0) +
        H_GAP * Math.max(0, measured.kids.length - 1);
      kidsLeft = left + Math.max(0, (measured.width - kidsW) / 2);
    }
    const selfLeft = left + Math.max(0, (measured.width - selfW) / 2);
    positions[p.id] = { x: selfLeft, y: top, w: CARD_W, h: CARD_H, role: "primary" };

    let spouseX = selfLeft + CARD_W + SPOUSE_GAP;
    spouses.forEach((sid) => {
      positions[`${p.id}::spouse::${sid}`] = {
        x: spouseX,
        y: top,
        w: CARD_W,
        h: CARD_H,
        role: "spouse",
        personId: sid,
        beside: p.id,
      };
      edges.push({
        type: "union",
        fromKey: p.id,
        toKey: `${p.id}::spouse::${sid}`,
        label: (marriagesOf(p).find((u) => u.otherId === sid) || {}).date || "",
      });
      spouseX += CARD_W + SPOUSE_GAP;
    });

    let cursor = kidsLeft;
    measured.kids.forEach((childMeas) => {
      placeTree(childMeas, cursor, top + CARD_H + V_GAP, positions, edges);
      const childId = childMeas.node.id;
      edges.push({
        type: "filiation",
        fromKey: p.id,
        toKey: childId,
        undated: measured.undated.has(childId),
        uncertain: measured.uncertain.has(childId),
      });
      // second parent links when visible
      (childMeas.node.parents || []).forEach((pid) => {
        if (pid === p.id || !visible(byId[pid])) return;
        edges.push({
          type: "filiation-secondary",
          fromKey: pid,
          toKey: childId,
        });
      });
      cursor += childMeas.width + H_GAP;
    });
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

  function anchor(pos, where) {
    if (where === "bottom") return { x: pos.x + pos.w / 2, y: pos.y + pos.h };
    if (where === "top") return { x: pos.x + pos.w / 2, y: pos.y };
    if (where === "left") return { x: pos.x, y: pos.y + pos.h / 2 };
    if (where === "right") return { x: pos.x + pos.w, y: pos.y + pos.h / 2 };
    return { x: pos.x + pos.w / 2, y: pos.y + pos.h / 2 };
  }

  function resolvePos(key, positions) {
    if (positions[key]) return positions[key];
    // spouse plaque keyed by person id alone: find first
    for (const [k, pos] of Object.entries(positions)) {
      if (pos.personId === key) return pos;
      if (k === key) return pos;
    }
    return null;
  }

  function buildLayout() {
    const positions = {};
    const edges = [];
    const labels = [];
    const groups = (audit().claimedGroups || []).filter((group) =>
      group.memberIds.some((id) => byId[id] && visible(byId[id]))
    );
    let laneY = PAD;
    let maxX = PAD;
    let maxY = PAD;

    BRANCH_ORDER.forEach((branchId) => {
      if (!activeBranches.has(branchId)) return;
      const { roots, reperes } = collectForest();
      const branchRoots = roots.filter((p) => p.branch === branchId);
      const branchReperes = reperes.filter((p) => p.branch === branchId);
      const branchGroups = groups.filter((group) => group.branch === branchId);
      if (!branchRoots.length && !branchReperes.length && !branchGroups.length) return;

      const meta = branchMeta(branchId);
      const laneX = PAD;
      let localX = laneX;
      let laneBottom = laneY + 48;
      const contentTop = laneY + 40;

      labels.push({
        type: "branch",
        branchId,
        x: laneX,
        y: laneY,
        text: meta.label,
        note: meta.note || "",
        color: meta.color,
        span: yearSpan([
          ...branchRoots,
          ...branchReperes,
          ...branchGroups.flatMap((g) => g.memberIds.map((id) => byId[id]).filter(Boolean)),
        ]),
      });

      branchGroups.forEach((group) => {
        const members = group.memberIds.map((id) => byId[id]).filter((p) => p && visible(p));
        const ordered = D.orderSiblings(members.map((person, index) => ({ p: person, i: index })));
        let gx = localX;
        const gy = contentTop;
        labels.push({
          type: "group",
          x: localX,
          y: gy - 18,
          text: `${group.title} — ${group.note}`,
        });
        ordered.people.forEach((person) => {
          const measured = measureTree(person);
          placeTree(measured, gx, gy, positions, edges);
          gx += measured.width + H_GAP;
        });
        if (ordered.people.length > 1) {
          edges.push({
            type: "claimed",
            keys: ordered.people.map((p) => p.id),
            label: group.title,
          });
        }
        localX = gx + 48;
      });

      branchRoots.forEach((root) => {
        const measured = measureTree(root);
        placeTree(measured, localX, contentTop, positions, edges);
        localX += measured.width + H_GAP + 20;
      });

      if (branchReperes.length) {
        // place unreconnected people in a compact wrap row under the trees
        const occupied = Object.values(positions);
        const treeBottom = occupied.length
          ? Math.max(...occupied.map((pos) => pos.y + pos.h), contentTop)
          : contentTop;
        const ry = Math.max(contentTop, treeBottom + 56);
        labels.push({
          type: "group",
          x: laneX,
          y: ry - 20,
          text: "Non raccordés — par date connue",
        });
        let rx = laneX;
        let rowY = ry;
        const rowMax = Math.max(localX, laneX + 980);
        branchReperes.forEach((person) => {
          if (rx + CARD_W > rowMax && rx > laneX) {
            rx = laneX;
            rowY += CARD_H + 28;
          }
          positions[person.id] = { x: rx, y: rowY, w: CARD_W, h: CARD_H, role: "primary" };
          rx += CARD_W + H_GAP;
        });
        localX = Math.max(localX, rx);
        laneBottom = Math.max(laneBottom, rowY + CARD_H);
      }

      Object.values(positions).forEach((pos) => {
        if (pos.y >= laneY - 1) {
          laneBottom = Math.max(laneBottom, pos.y + pos.h);
          maxX = Math.max(maxX, pos.x + pos.w);
        }
      });
      maxX = Math.max(maxX, localX);
      maxY = Math.max(maxY, laneBottom);
      laneY = laneBottom + BRANCH_GAP;
    });

    const possibles = showPossible ? audit().possibleConnections || [] : [];
    possibles.forEach((link) => {
      if (link.members && link.members.length > 1) {
        const keys = link.members.filter((id) => resolvePos(id, positions));
        if (keys.length > 1) {
          edges.push({
            type: "possible",
            kind: link.kind,
            keys,
            label: link.label,
            note: link.note || "",
            certainty: link.certainty || "",
          });
        }
        return;
      }
      if (!link.from || !link.to) return;
      if (!resolvePos(link.from, positions) || !resolvePos(link.to, positions)) return;
      edges.push({
        type: "possible",
        kind: link.kind,
        fromKey: link.from,
        toKey: link.to,
        label: link.label,
        note: link.note || "",
        certainty: link.certainty || "",
      });
    });

    // tight bounds from placed cards
    const placed = Object.values(positions);
    if (placed.length) {
      const minX = Math.min(...placed.map((p) => p.x));
      const minY = Math.min(...placed.map((p) => p.y));
      const maxXp = Math.max(...placed.map((p) => p.x + p.w));
      const maxYp = Math.max(...placed.map((p) => p.y + p.h));
      return {
        positions,
        edges,
        labels,
        bounds: {
          x: Math.max(0, minX - PAD),
          y: Math.max(0, minY - PAD),
          w: maxXp - Math.max(0, minX - PAD) + PAD,
          h: maxYp - Math.max(0, minY - PAD) + PAD,
        },
      };
    }

    return {
      positions,
      edges,
      labels,
      bounds: { x: 0, y: 0, w: maxX + PAD, h: maxY + PAD },
    };
  }

  function edgePath(from, to, kind) {
    if (kind === "union") {
      const a = anchor(from, "right");
      const b = anchor(to, "left");
      const mid = (a.x + b.x) / 2;
      return `M ${a.x} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`;
    }
    const a = anchor(from, "bottom");
    const b = anchor(to, "top");
    const midY = (a.y + b.y) / 2;
    return `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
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
        renderTree({ fit: true });
      });
      branchChips.appendChild(btn);
    });
  }

  function eventLine(mark, value, extra) {
    if (!value && !extra) return "";
    return `<p class="evt"><b>${mark}</b> ${escapeHtml([value, extra].filter(Boolean).join(" · "))}</p>`;
  }

  function personButton(p, role, opts = {}) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "person-card";
    btn.dataset.id = p.id;
    btn.dataset.role = role;
    btn.dataset.branch = p.branch;
    btn.setAttribute("aria-selected", String(p.id === selectedId));
    if (focusSet.has(p.id)) btn.classList.add("is-focus");
    if (opts.undated) btn.classList.add("is-undated");
    if (opts.uncertain) btn.classList.add("is-order-uncertain");
    if (role === "spouse") btn.classList.add("is-spouse");

    const places = placesOf(p);
    const birth = birthText(p);
    const death = deathText(p);
    const marriages = marriagesOf(p);
    const conflicts = conflictFor(p.id);
    const events = ((audit().cardEvents || {})[p.id] || []).slice(0, 1);
    const flag = D.yearFlag(p, marriages);

    const marriageHtml = marriages
      .slice(0, 1)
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

    btn.innerHTML = `
      <span class="year-flag" title="Repère chronologique, pas un numéro de génération">${escapeHtml(flag)}</span>
      <p class="name">${escapeHtml(displayName(p))}</p>
      ${eventLine("°", birth || "date absente", birthExtra)}
      ${marriageHtml}
      ${eventLine("†", death || "date absente", deathExtra)}
      ${eventHtml}
      <span class="tag">${escapeHtml(branchOf(p.branch))}</span>
      ${conflicts.length ? `<span class="conflict-badge">conflit</span>` : ""}
    `;
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      selectPerson(p.id, true);
    });
    return btn;
  }

  function renderConflicts() {
    if (!conflictBox) return;
    const conflicts = audit().conflicts || [];
    const uncertain = audit().uncertain || [];
    const possibles = audit().possibleConnections || [];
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
    const poss = possibles
      .map(
        (link) =>
          `<li><strong>${escapeHtml(link.label)}</strong> — ${escapeHtml(link.note || "")} <em>(${escapeHtml(link.certainty || "")})</em></li>`
      )
      .join("");
    conflictBox.innerHTML = `
      <details>
        <summary>Conflits, incertitudes et liaisons possibles (${conflicts.length} conflits, ${uncertain.length} incertitudes, ${possibles.length} liaisons)</summary>
        <div class="conflict-grid">${rows}</div>
        <h3>Liaisons possibles sur le canvas</h3>
        <ul>${poss}</ul>
        <h3>Incertain, absent, ou non classé</h3>
        <ul>${unsure}</ul>
      </details>
    `;
  }

  function renderTree(opts = {}) {
    const query = (searchInput?.value || "").trim().toLowerCase();
    const layout = buildLayout();
    layoutPos = layout.positions;

    const viewport = document.createElement("div");
    viewport.className = "tree-viewport";
    viewport.tabIndex = 0;
    viewport.setAttribute("aria-label", "Canvas de l’arbre — glisser pour déplacer, molette pour zoomer");

    const scene = document.createElement("div");
    scene.className = "tree-scene";
    scene.style.width = `${layout.bounds.w}px`;
    scene.style.height = `${layout.bounds.h}px`;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "tree-edges");
    svg.setAttribute("width", String(layout.bounds.w));
    svg.setAttribute("height", String(layout.bounds.h));
    svg.style.width = `${layout.bounds.w}px`;
    svg.style.height = `${layout.bounds.h}px`;

    const edgeLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    edgeLayer.setAttribute("class", "edges-solid");
    const possibleLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    possibleLayer.setAttribute("class", "edges-possible");

    layout.edges.forEach((edge) => {
      if (edge.type === "claimed" || (edge.type === "possible" && edge.keys)) {
        const keys = edge.keys || [];
        const pts = keys.map((k) => resolvePos(k, layout.positions)).filter(Boolean);
        if (pts.length < 2) return;
        for (let i = 0; i < pts.length - 1; i += 1) {
          const a = anchor(pts[i], "center");
          const b = anchor(pts[i + 1], "center");
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("d", `M ${a.x} ${a.y} L ${b.x} ${b.y}`);
          path.setAttribute("class", edge.type === "possible" ? `edge possible kind-${edge.kind || "hypothesis"}` : "edge claimed");
          possibleLayer.appendChild(path);
        }
        const mid = pts[Math.floor(pts.length / 2)];
        if (edge.label && mid) {
          const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
          label.setAttribute("x", String(mid.x + mid.w / 2));
          label.setAttribute("y", String(mid.y - 10));
          label.setAttribute("class", "edge-label");
          label.textContent = edge.label;
          possibleLayer.appendChild(label);
        }
        return;
      }

      const from = resolvePos(edge.fromKey, layout.positions);
      const to = resolvePos(edge.toKey, layout.positions);
      if (!from || !to) return;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const kind = edge.type === "union" ? "union" : "filiation";
      path.setAttribute("d", edgePath(from, to, kind));
      if (edge.type === "possible") {
        path.setAttribute("class", `edge possible kind-${edge.kind || "hypothesis"}`);
        if (edge.label) path.setAttribute("data-label", edge.label);
        possibleLayer.appendChild(path);
        const a = anchor(from, "center");
        const b = anchor(to, "center");
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", String((a.x + b.x) / 2));
        label.setAttribute("y", String((a.y + b.y) / 2 - 6));
        label.setAttribute("class", "edge-label possible-label");
        label.textContent = edge.label || "liaison possible";
        possibleLayer.appendChild(label);
      } else if (edge.type === "filiation-secondary") {
        path.setAttribute("class", "edge filiation secondary");
        edgeLayer.appendChild(path);
      } else if (edge.type === "union") {
        path.setAttribute("class", "edge union");
        edgeLayer.appendChild(path);
      } else {
        path.setAttribute(
          "class",
          `edge filiation${edge.undated ? " undated" : ""}${edge.uncertain ? " uncertain" : ""}`
        );
        edgeLayer.appendChild(path);
      }
    });

    svg.appendChild(edgeLayer);
    svg.appendChild(possibleLayer);
    scene.appendChild(svg);

    layout.labels.forEach((item) => {
      const el = document.createElement("div");
      el.className = item.type === "branch" ? "branch-label" : "group-label";
      el.style.left = `${item.x}px`;
      el.style.top = `${item.y}px`;
      if (item.color) el.style.setProperty("--branch", item.color);
      if (item.type === "branch") {
        el.innerHTML = `<strong>${escapeHtml(item.text)}</strong><span>${escapeHtml(item.span || "")}</span>`;
        el.title = item.note || "";
      } else {
        el.textContent = item.text;
      }
      scene.appendChild(el);
    });

    const placedPeople = new Set();
    Object.entries(layout.positions).forEach(([key, pos]) => {
      const personId = pos.personId || key;
      const person = byId[personId];
      if (!person) return;
      const card = personButton(person, pos.role || "primary", {});
      card.style.left = `${pos.x}px`;
      card.style.top = `${pos.y}px`;
      card.dataset.layoutKey = key;
      if (query) {
        const hay = `${displayName(person)} ${person.summary || ""} ${person.birth || ""} ${person.death || ""} ${person.place || ""} ${person.occupation || ""}`.toLowerCase();
        card.classList.toggle("is-dim", !hay.includes(query));
      }
      if (dimExceptFocus && !focusSet.has(person.id)) card.classList.add("is-dim");
      scene.appendChild(card);
      placedPeople.add(person.id);
    });

    stage.innerHTML = "";
    const hint = document.createElement("div");
    hint.className = "canvas-hint";
    hint.innerHTML =
      "<span>Glisser pour naviguer</span><span>Molette / pincer pour zoomer</span><span>Double-clic : zoom</span>";
    viewport.appendChild(scene);
    stage.appendChild(viewport);
    stage.appendChild(hint);

    panzoom = createPanZoom(viewport, scene);
    if (opts.fit !== false) panzoom.fit(layout.bounds, false);
    if (opts.centerId && layout.positions[opts.centerId]) {
      const pos = layout.positions[opts.centerId];
      panzoom.centerOn(pos.x + pos.w / 2, pos.y + pos.h / 2, 1.05);
    }

    setStatus(`${placedPeople.size} personnes · canvas`);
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

  function selectPerson(id, panTo) {
    const p = byId[id];
    if (!p) return;
    selectedId = id;
    if (location.hash.replace(/^#/, "") !== id) {
      history.replaceState(null, "", `#${id}`);
    }
    stage.querySelectorAll(".person-card").forEach((card) => {
      card.setAttribute("aria-selected", String(card.dataset.id === id));
    });

    if (panTo && panzoom) {
      const pos =
        layoutPos[id] ||
        Object.entries(layoutPos).find(([, value]) => value.personId === id)?.[1];
      if (pos) panzoom.centerOn(pos.x + pos.w / 2, pos.y + pos.h / 2, Math.max(panzoom.getScale(), 0.9));
    }

    const parents = (p.parents || []).map((x) => byId[x]).filter(Boolean);
    const spouses = spouseIds(p).map((x) => byId[x]).filter(Boolean);
    const children = (kidsOf[p.id] || []).slice();
    data.people.forEach((person) => {
      if ((person.parents || []).includes(p.id) && !children.some((child) => child.id === person.id)) {
        children.push(person);
      }
    });
    const conflicts = conflictFor(p.id);
    const relatedPossible = (audit().possibleConnections || []).filter((link) => {
      if (link.members) return link.members.includes(p.id);
      return link.from === p.id || link.to === p.id;
    });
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
    const possibleHtml = relatedPossible.length
      ? `<p class="section-title">Liaisons possibles</p><ul class="rel-list">${relatedPossible
          .map(
            (link) =>
              `<li><strong>${escapeHtml(link.label)}</strong> — ${escapeHtml(link.note || "")}</li>`
          )
          .join("")}</ul>`
      : "";

    const rel = (list, title) =>
      list.length
        ? `<p class="section-title">${title}</p><ul class="rel-list">${list
            .map(
              (x) =>
                `<li><button type="button" data-goto="${x.id}">${escapeHtml(displayName(x))}</button></li>`
            )
            .join("")}</ul>`
        : "";

    drawer.innerHTML = `
      <h2>${escapeHtml(displayName(p))}</h2>
      <div class="pill-list">
        <span class="pill">${escapeHtml(branchOf(p.branch))}</span>
        ${(p.tags || []).map((tag) => `<span class="pill">${escapeHtml(tag)}</span>`).join("")}
        ${conflicts.length ? `<span class="pill conflict-pill">conflit</span>` : ""}
      </div>
      <p class="section-title">Faits datés</p>
      <table class="facts"><thead><tr><th>Fait</th><th>Date</th><th>Lieu</th><th>Source</th></tr></thead><tbody>${facts}</tbody></table>
      ${conflictHtml}
      ${possibleHtml}
      <p class="section-title">Notice</p>
      <p>${escapeHtml(p.summary || "Pas encore de notice.")}</p>
      ${rel(parents, "Parents")}
      ${rel(spouses, "Union")}
      ${rel(children, "Enfants")}
      ${(p.sources || []).length ? `<p class="section-title">Sources</p><p>${escapeHtml(p.sources.join(" · "))}</p>` : ""}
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
          renderTree({ fit: false, centerId: gid });
        } else {
          selectPerson(gid, true);
        }
      });
    });
  }

  function setBranches(ids, select) {
    activeBranches = new Set(ids);
    dimExceptFocus = false;
    renderChips();
    renderTree({ fit: true });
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
      renderChips();
      renderConflicts();
      renderTree({ fit: true });
      const hash = location.hash.replace(/^#/, "");
      if (hash && byId[hash]) {
        if (!activeBranches.has(byId[hash].branch)) activeBranches.add(byId[hash].branch);
        renderChips();
        renderTree({ fit: false, centerId: hash });
        selectPerson(hash, true);
      } else {
        selectPerson("augustin-1761", true);
      }
    } catch (err) {
      drawer.innerHTML = `<p class="empty">Impossible de charger l’arbre (${escapeHtml(err.message)}).</p>`;
      setStatus("Erreur de chargement");
    }
  }

  searchInput?.addEventListener("input", () => renderTree({ fit: false }));
  document.getElementById("btn-focus-aranc")?.addEventListener("click", () => {
    setBranches(["aranc", "collateral"], "augustin-1761");
  });
  document.getElementById("btn-focus-savoy")?.addEventListener("click", () => {
    setBranches(["savoy"], "emmanuel-philibert");
  });
  document.getElementById("btn-all")?.addEventListener("click", () => {
    setBranches(
      data.branches.map((b) => b.id),
      selectedId
    );
  });
  document.getElementById("btn-line")?.addEventListener("click", () => {
    dimExceptFocus = true;
    activeBranches = new Set(["aranc", "collateral", "aranc-medieval"]);
    renderChips();
    renderTree({ fit: false, centerId: "jean-antoine-pingon" });
    selectPerson("jean-antoine-pingon", true);
  });
  document.getElementById("btn-possible")?.addEventListener("click", () => {
    showPossible = !showPossible;
    const btn = document.getElementById("btn-possible");
    btn?.setAttribute("aria-pressed", String(showPossible));
    renderTree({ fit: false });
  });
  document.getElementById("btn-zoom-in")?.addEventListener("click", () => panzoom?.zoomIn());
  document.getElementById("btn-zoom-out")?.addEventListener("click", () => panzoom?.zoomOut());
  document.getElementById("btn-fit")?.addEventListener("click", () => {
    const layout = buildLayout();
    panzoom?.fit(layout.bounds, true);
  });

  init();
})();
