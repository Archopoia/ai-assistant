/* Roll20 autocalc. Disabled inputs whose value is "@{A}/2" show the number. */
(function () {
  const DRD = (window.DRD = window.DRD || {});
  let formulas = [];

  DRD.indexFormulas = function () {
    formulas = [];
    document.querySelectorAll("input, textarea").forEach((el) => {
      const raw = el.getAttribute("value") || "";
      if (!raw.includes("@{")) return;
      if (!(el.disabled || el.readOnly || el.type === "hidden")) return;
      el.dataset.formula = raw;
      formulas.push(el);
    });
  };

  function evalFormula(expr) {
    let s = expr.replace(/\[[^\]]*\]/g, " ");
    s = s.replace(/@\{([^}]+)\}/g, (_, n) => {
      const v = parseFloat(DRD.read(n));
      return Number.isFinite(v) ? String(v) : "0";
    });
    s = s
      .replace(/\bceil\s*\(/gi, "Math.ceil(")
      .replace(/\bfloor\s*\(/gi, "Math.floor(")
      .replace(/\bround\s*\(/gi, "Math.round(")
      .replace(/\babs\s*\(/gi, "Math.abs(");
    if (!/^[\d\s+\-*/().,]*$/.test(s.replace(/Math\.(ceil|floor|round|abs)/g, ""))) return null;
    try {
      const n = Function('"use strict"; return (' + s + ")")();
      if (!Number.isFinite(n)) return null;
      const rounded = Math.round(n * 1000) / 1000;
      return String(rounded);
    } catch (e) {
      return null;
    }
  }

  DRD.recompute = function () {
    for (let pass = 0; pass < 6; pass++) {
      if (DRD.applyRules) DRD.applyRules();
      for (const el of formulas) {
        const shown = evalFormula(el.dataset.formula);
        if (shown == null) continue;
        el.dataset.computed = shown;
        el.value = shown;
      }
    }
  };
})();
