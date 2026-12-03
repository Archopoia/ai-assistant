/**
 * Archive UX for recherche.html (Journal mode of unified Archive).
 * Patterns: skills.sh research-compendium (archive everything) +
 * auto-research-repo public TOC + newsletter/journal archive search+category chips.
 */
(function () {
  "use strict";

  var q = document.getElementById("archive-q");
  var status = document.getElementById("archive-status");
  var clearBtn = document.getElementById("archive-clear");
  var empty = document.getElementById("archive-empty");
  var showAll = document.getElementById("archive-show-all");
  var chips = Array.prototype.slice.call(
    document.querySelectorAll(".archive-filters .chip[data-filter]")
  );
  var blocks = Array.prototype.slice.call(
    document.querySelectorAll(".archive-block")
  );
  var tocItems = Array.prototype.slice.call(
    document.querySelectorAll(".archive-toc-list li")
  );

  if (!q || !blocks.length) return;

  var activeCat = "all";

  function normalize(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function setChip(cat) {
    activeCat = cat;
    chips.forEach(function (c) {
      var on = c.getAttribute("data-filter") === cat;
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function apply() {
    var query = normalize(q.value.trim());
    var shown = 0;

    blocks.forEach(function (block) {
      var cat = block.getAttribute("data-cat") || "";
      var catOk = activeCat === "all" || cat === activeCat;
      var textOk =
        !query || normalize(block.textContent).indexOf(query) !== -1;
      var show = catOk && textOk;
      block.hidden = !show;
      if (show) shown += 1;
    });

    tocItems.forEach(function (li) {
      var cat = li.getAttribute("data-cat") || "";
      var href = li.querySelector("a");
      var id = href && href.getAttribute("href");
      var block = id ? document.querySelector(id) : null;
      var show = block && !block.hidden;
      if (!block) {
        show = activeCat === "all" || cat === activeCat;
      }
      li.hidden = !show;
    });

    if (clearBtn) clearBtn.hidden = !(query || activeCat !== "all");
    if (empty) empty.hidden = shown !== 0;

    if (status) {
      if (query && activeCat !== "all") {
        status.textContent =
          shown +
          " section" +
          (shown === 1 ? "" : "s") +
          " · « " +
          q.value.trim() +
          " » · filtre " +
          activeCat;
      } else if (query) {
        status.textContent =
          shown +
          " section" +
          (shown === 1 ? "" : "s") +
          " pour « " +
          q.value.trim() +
          " »";
      } else if (activeCat !== "all") {
        status.textContent =
          shown + " section" + (shown === 1 ? "" : "s") + " dans ce filtre";
      } else {
        status.textContent = shown + " sections dans l’archive";
      }
    }
  }

  function reset() {
    q.value = "";
    setChip("all");
    apply();
    q.focus();
  }

  q.addEventListener("input", apply);
  q.addEventListener("search", apply);

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      setChip(chip.getAttribute("data-filter") || "all");
      apply();
    });
  });

  if (clearBtn) clearBtn.addEventListener("click", reset);
  if (showAll) showAll.addEventListener("click", reset);

  // Deep-link: open category from ?cat=
  try {
    var params = new URLSearchParams(window.location.search);
    var cat = params.get("cat");
    if (cat && chips.some(function (c) { return c.getAttribute("data-filter") === cat; })) {
      setChip(cat);
    }
    var qq = params.get("q");
    if (qq) q.value = qq;
  } catch (e) {}

  apply();

  // Keyboard: "/" focuses search when not in an input
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
      var t = ev.target;
      var tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) {
        return;
      }
      ev.preventDefault();
      q.focus();
      q.select();
    }
  });
})();
