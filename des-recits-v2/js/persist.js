/* The sheet keeps what you type in this browser. Formulas are not stored. */
(function () {
  const DRD = (window.DRD = window.DRD || {});
  const KEY = "drd-feuille-v2";

  function editable(el) {
    if (!el.name || el.name.indexOf("attr_") !== 0) return false;
    if (el.dataset.formula) return false;
    if (el.classList.contains("sheet-tabstoggle")) return false;
    if (el.type === "hidden" && !el.classList.contains("sheet-Marques_Cycle")) return false;
    return true;
  }

  DRD.restore = function () {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      saved = {};
    }
    Object.entries(saved).forEach(([name, value]) => {
      const fields = DRD.fields(name);
      fields.forEach((el) => {
        if (!editable(el)) return;
        if (el.type === "checkbox") el.checked = value === el.value || value === true;
        else if (el.type === "radio") el.checked = el.value === String(value);
        else if (el.classList.contains("sheet-Marques_Cycle")) DRD.writeToggle(name, value);
        else el.value = value;
      });
    });
  };

  function snapshot() {
    const out = {};
    document.querySelectorAll("[name^='attr_']").forEach((el) => {
      if (!editable(el)) return;
      const name = el.getAttribute("name").slice(5);
      if (el.type === "checkbox") out[name] = el.checked ? el.value : "0";
      else if (el.type === "radio") {
        if (el.checked) out[name] = el.value;
      } else out[name] = el.value;
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(out));
    } catch (e) {
      /* A full sheet can exceed the quota. The page still works. */
    }
  }

  DRD.bindPersist = function () {
    let timer = 0;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(snapshot, 150);
    }
    document.addEventListener("input", function (e) {
      const el = e.target;
      if (!el.name || el.name.indexOf("attr_") !== 0 || el.dataset.formula) return;
      DRD.fields(el.name).forEach((other) => {
        if (other === el || other.dataset.formula) return;
        if (other.type === "checkbox" || other.type === "radio") return;
        other.value = el.value;
      });
      DRD.recompute();
      schedule();
    });
    document.addEventListener("change", function () {
      DRD.recompute();
      schedule();
    });
  };
})();
