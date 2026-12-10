/* One owner for sheet attributes. Names are case-insensitive, as on Roll20. */
(function () {
  const DRD = (window.DRD = window.DRD || {});
  const byName = new Map();

  function keyOf(name) {
    return String(name || "").replace(/^attr_/i, "").toLowerCase();
  }

  DRD.indexAttrs = function () {
    byName.clear();
    document.querySelectorAll("[name^='attr_']").forEach((el) => {
      const key = keyOf(el.getAttribute("name"));
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push(el);
    });
  };

  DRD.fields = function (name) {
    return byName.get(keyOf(name)) || [];
  };

  DRD.read = function (name) {
    const list = DRD.fields(name);
    for (const el of list) {
      if (el.dataset.computed != null && el.dataset.formula) return el.dataset.computed;
    }
    for (const el of list) {
      if (el.type === "radio") {
        if (el.checked) return el.value || "0";
        continue;
      }
      if (el.type === "checkbox") return el.checked ? el.value || "1" : "0";
      if (el.dataset.formula) continue;
      if (el.value !== "") return el.value;
    }
    return "0";
  };

  DRD.write = function (name, value) {
    const shown = value == null ? "" : String(value);
    DRD.fields(name).forEach((el) => {
      if (el.dataset.formula) return;
      if (el.type === "radio") {
        el.checked = el.value === shown;
      } else if (el.type === "checkbox") {
        el.checked = shown === el.value || shown === "on";
      } else {
        el.value = shown;
        if (el.classList.contains("sheet-tabstoggle") || el.classList.contains("sheet-Marques_Cycle")) {
          el.setAttribute("value", shown);
        }
      }
    });
  };

  /* CSS [value=] tabs and marque pips read the attribute, not the property. */
  DRD.writeToggle = function (name, value) {
    const shown = String(value);
    DRD.fields(name).forEach((el) => {
      el.value = shown;
      el.setAttribute("value", shown);
    });
  };
})();
