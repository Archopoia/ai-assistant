/* Dates de l'arbre Pingon.
   Affiche la forme enregistrée. Ne fabrique pas de millésime.
   Tri : naissance connue d'abord ; sans naissance = non intercalée.
   « an III (1er prairial) » est converti seulement pour le tri (20 V 1795). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PingonDates = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const ROMAN = {
    I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6,
    VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12,
  };
  const ROMAN_BY_MONTH = [null, "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const FR_MONTH = [
    null, "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
  ];

  function formatDate(raw) {
    if (raw == null) return "";
    const s = String(raw).trim();
    if (!s) return "";
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) {
      const month = ROMAN_BY_MONTH[Number(iso[2])];
      if (!month) return s;
      return `${Number(iso[3])} ${month} ${iso[1]}`;
    }
    const ym = s.match(/^(\d{4})-(\d{2})$/);
    if (ym) {
      const name = FR_MONTH[Number(ym[2])];
      return name ? `${name} ${ym[1]}` : s;
    }
    return s;
  }

  /** Clé de tri. prec: day | month | year | range | approx | bound | republic. */
  function birthKey(raw) {
    if (raw == null) return null;
    const s = String(raw).trim();
    if (!s) return null;
    if (/an\s+III/i.test(s) && /prairial/i.test(s)) {
      return { y: 1795, m: 5, d: 20, prec: "republic" };
    }
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3], prec: "day" };
    m = s.match(/^(\d{4})-(\d{2})$/);
    if (m) return { y: +m[1], m: +m[2], d: 0, prec: "month" };
    m = s.match(/^(\d{4})$/);
    if (m) return { y: +m[1], m: 0, d: 0, prec: "year" };
    m = s.match(/^(\d{4})\s*\/\s*(\d{4})$/);
    if (m) return { y: +m[1], y2: +m[2], m: 0, d: 0, prec: "range" };
    if (/\bavant\b|\baprès\b|\bapres\b/i.test(s)) {
      const y = s.match(/(\d{4})/);
      if (y) return { y: +y[1], m: 0, d: 0, prec: "bound" };
    }
    if (/^vers\b|\benviron\b|°~/i.test(s) || /(^|[^0-9])~\s*\d{4}/.test(s)) {
      const y = s.match(/(\d{4})/);
      if (y) return { y: +y[1], m: 0, d: 0, prec: "approx" };
    }
    m = s.match(/(\d{1,2})\s+(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\s+(\d{4})/i);
    if (m) {
      return { y: +m[3], m: ROMAN[m[2].toUpperCase()], d: +m[1], prec: "day" };
    }
    m = s.match(/(\d{4})/);
    if (m) return { y: +m[1], m: 0, d: 0, prec: "year" };
    return null;
  }

  function yearFlag(person, marriages) {
    const k = birthKey(person.birth);
    if (k && k.prec === "republic") return "an III";
    if (k && k.prec === "range") return `${k.y}/${String(k.y2).slice(2)}`;
    if (k && k.prec === "approx") return `v. ${k.y}`;
    if (k && k.prec !== "bound") return String(k.y);
    const mk = (marriages || []).map((item) => birthKey(item.date)).find(Boolean);
    if (mk && mk.prec !== "bound") return `× ${mk.y}`;
    const dk = birthKey(person.death);
    if (dk) return `† ${dk.y}`;
    return "s.d.";
  }

  /**
   * @param {{p: any, i: number}[]} entries  i = ordre de la fiche parent
   * Les sans naissance restent après les datés, non intercalés.
   * Même mois sans jour commun : on garde l'ordre de la fiche et on signale.
   */
  function orderSiblings(entries) {
    const dated = [];
    const undated = [];
    entries.forEach((entry) => {
      const k = birthKey(entry.p.birth);
      if (!k || k.prec === "bound") undated.push({ ...entry, k: null });
      else dated.push({ ...entry, k });
    });
    dated.sort((a, b) => a.k.y - b.k.y || a.k.m - b.k.m || a.k.d - b.k.d || a.i - b.i);

    const uncertain = new Set();
    const groups = new Map();
    dated.forEach((entry) => {
      if (!entry.k.m) return;
      const key = `${entry.k.y}-${entry.k.m}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(entry);
    });
    groups.forEach((group) => {
      const days = new Set(group.map((entry) => entry.k.prec));
      const incomplete = group.some((entry) => entry.k.prec !== "day");
      if (group.length > 1 && incomplete && (days.size > 1 || group.every((entry) => entry.k.prec !== "day"))) {
        group.sort((a, b) => a.i - b.i);
        group.forEach((entry) => uncertain.add(entry.p.id));
      }
    });

    const datedIds = new Map(dated.map((entry, index) => [entry.p.id, index]));
    const resorted = dated.slice().sort((a, b) => {
      if (uncertain.has(a.p.id) && uncertain.has(b.p.id) && a.k.y === b.k.y && a.k.m === b.k.m) {
        return a.i - b.i;
      }
      return datedIds.get(a.p.id) - datedIds.get(b.p.id);
    });

    return {
      people: [...resorted.map((entry) => entry.p), ...undated.map((entry) => entry.p)],
      undated: new Set(undated.map((entry) => entry.p.id)),
      uncertain,
    };
  }

  return { formatDate, birthKey, yearFlag, orderSiblings, ROMAN };
});
