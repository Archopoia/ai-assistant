// Minimal Roll20 sheet-worker stand-in so tabs and action buttons work off-platform.
(function () {
  const handlers = [];
  function attrName(el) {
    const n = el.getAttribute("name") || "";
    return n.startsWith("attr_") ? n.slice(5) : n;
  }
  function readAttr(name) {
    const el = document.querySelector('[name="attr_' + CSS.escape(name) + '"]');
    if (!el) return "";
    if (el.type === "checkbox" || el.type === "radio") {
      const checked = document.querySelector('[name="attr_' + CSS.escape(name) + '"]:checked');
      return checked ? checked.value : "0";
    }
    return el.value;
  }
  function writeAttr(name, value) {
    const nodes = document.querySelectorAll('[name="attr_' + CSS.escape(name) + '"]');
    nodes.forEach((el) => {
      if (el.type === "radio") {
        el.checked = el.value === String(value);
      } else if (el.type === "checkbox") {
        el.checked = String(value) === el.value || value === true || value === "on";
      } else {
        el.value = value;
        el.setAttribute("value", value);
      }
    });
  }
  window.on = function (event, fn) {
    handlers.push({ event, fn });
  };
  window.getAttrs = function (names, cb) {
    const out = {};
    names.forEach((n) => { out[n] = readAttr(n); });
    cb(out);
  };
  window.setAttrs = function (obj, cb) {
    Object.entries(obj).forEach(([k, v]) => writeAttr(k, v));
    if (cb) cb();
  };
  window.getSectionIDs = function (_sec, cb) { cb([]); };
  // Register the same tab workers the sheet declares.
  const tabs = {
    Tab_Aptitude: ["Tab1","Tab2","Tab3","Tab4","Tab5","Tab6","Tab7","Tab8","Tab9","Tab10","Tab11","Tab12"],
    Tab_Foyer: ["TF_1","TF_2","TF_3","TF_4","TF_5","TF_6","TF_7","TF_8"],
    Tab_Rilie: ["TR_1","TR_2","TR_3","TR_4"],
    Tab_Possessions: ["TG_1","TG_2","TG_3","TG_4"],
    Tab_Page: ["Page1","Page2","Page3","Page4"],
    Tab_Chapitre: ["Chap1","Chap2","Chap3","Chap4","Chap5","Chap6","Chap7","Chap8","Chap9","Chap10"],
  };
  Object.entries(tabs).forEach(([attr, list]) => {
    list.forEach((button) => {
      on("clicked:" + button, function () {
        const patch = {};
        patch[attr] = button;
        setAttrs(patch);
      });
    });
  });
  document.addEventListener("click", function (e) {
    const btn = e.target.closest("button[name^='act_']");
    if (!btn) return;
    e.preventDefault();
    const name = btn.getAttribute("name").replace(/^act_/, "");
    handlers.forEach((h) => {
      if (h.event === "clicked:" + name) h.fn();
    });
  });
  // Roll buttons stay on the sheet.
  document.addEventListener("click", function (e) {
    const roll = e.target.closest('button[type="roll"]');
    if (!roll) return;
    e.preventDefault();
  });

  // Roll20 auto-calc: a disabled/readonly input whose value is "@{A}/2"
  // displays the number, and other formulas read that number. Missing
  // attributes are 0. [label] annotations are not part of the math.
  const byName = new Map();
  document.querySelectorAll("[name^='attr_']").forEach((el) => {
    const key = el.getAttribute("name").slice(5).toLowerCase();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(el);
  });

  const formulas = [];
  document.querySelectorAll("input, textarea").forEach((el) => {
    const raw = el.getAttribute("value") || "";
    if (!raw.includes("@{")) return;
    const locked = el.disabled || el.readOnly || el.type === "hidden";
    if (!locked) return;
    el.dataset.formula = raw;
    formulas.push(el);
  });

  function current(name) {
    const list = byName.get(String(name).toLowerCase()) || [];
    for (const el of list) {
      if (el.dataset.computed != null) return el.dataset.computed;
    }
    for (const el of list) {
      if (el.type === "radio") {
        if (el.checked) return el.value || "0";
        continue;
      }
      if (el.type === "checkbox") return el.checked ? (el.value || "1") : "0";
      if (el.dataset.formula) continue;
      if (el.value !== "") return el.value;
    }
    return "0";
  }

  function evalFormula(expr) {
    let s = expr.replace(/\[[^\]]*\]/g, " ");
    s = s.replace(/@\{([^}]+)\}/g, (_, n) => {
      const v = parseFloat(current(n));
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
      return Number.isInteger(rounded) ? String(rounded) : String(rounded);
    } catch (e) {
      return null;
    }
  }

  function recompute() {
    for (let pass = 0; pass < 8; pass++) {
      for (const el of formulas) {
        const shown = evalFormula(el.dataset.formula);
        if (shown == null) continue;
        el.dataset.computed = shown;
        el.value = shown;
      }
    }
  }

  document.addEventListener("input", function (e) {
    const el = e.target;
    if (!el.name || el.name.indexOf("attr_") !== 0 || el.dataset.formula) return;
    const list = byName.get(el.name.slice(5).toLowerCase()) || [];
    list.forEach((other) => {
      if (other === el || other.dataset.formula) return;
      if (other.type === "checkbox" || other.type === "radio") return;
      other.value = el.value;
    });
    recompute();
  });
  document.addEventListener("change", recompute);
  recompute();

  // Current Chrome does not give an element an intrinsic box for `content: url()`.
  // Roll20's sheet was tuned against that box (negative margins cancel the image
  // height; the Maux icons are scaled from it). Restore the intrinsic size and
  // paint the image as a background, which does not need CORS.
  const imageBox = {
    "https://i.imgur.com/laIOsZ4.png": [338, 426],
    "https://i.imgur.com/72roKsP.png": [994, 239],
    "https://i.imgur.com/iFsY6fR.png": [1004, 247],
    "https://i.imgur.com/1wVColb.png": [837, 306],
    "https://i.imgur.com/xmKIycp.png": [131, 51],
    "https://i.imgur.com/7fqpCJo.jpg": [843, 466],
    "https://i.imgur.com/XjYB1BV.jpg": [594, 523],
    "https://i.imgur.com/ZBH0Pml.jpg": [1481, 593],
    "https://i.imgur.com/OMjobYy.jpg": [1483, 434],
    "https://i.imgur.com/B6GxWYV.jpg": [1483, 346],
    "https://i.imgur.com/GPhZwQx.png": [150, 150],
    "https://i.imgur.com/A9wwcxm.png": [150, 150],
    "https://i.imgur.com/KnmdinA.png": [150, 150],
    "https://i.imgur.com/Be9Hhf7.png": [150, 150],
    "https://i.imgur.com/zqtIeNC.png": [150, 150],
    "https://i.imgur.com/3GxusAx.png": [150, 150],
    "https://i.imgur.com/McgpXkT.png": [150, 150],
    "https://i.imgur.com/VfRyHmi.png": [150, 150],
    "https://i.imgur.com/MxvvTWw.png": [607, 607],
  };
  document.querySelectorAll("*").forEach((el) => {
    const declared = el.getAttribute("style") || "";
    let url = null;
    const inline = declared.match(/content:\s*url\(\s*['"]?([^"')]+)['"]?\s*\)/i);
    if (inline) url = inline[1];
    else {
      const computed = getComputedStyle(el).content || "";
      const m = computed.match(/^url\(["']?([^"')]+)["']?\)$/);
      if (m) url = m[1];
    }
    if (!url || !imageBox[url]) return;
    const cs = getComputedStyle(el);
    // display:none still reports a stylesheet width. "auto" / "0px" means
    // Chrome dropped the intrinsic size of content:url().
    const unsized = cs.width === "auto" || cs.width === "0px";
    if (unsized) {
      const [w, h] = imageBox[url];
      el.style.width = w + "px";
      el.style.height = h + "px";
      if (cs.display === "inline") el.style.display = "inline-block";
    }
    el.style.content = "none";
    const file = url.split("/").pop();
    el.style.backgroundImage = 'url("img/' + file + '")';
    el.style.backgroundRepeat = "no-repeat";
    el.style.backgroundSize = "100% 100%";
    el.style.backgroundPosition = "center";
  });
})();
