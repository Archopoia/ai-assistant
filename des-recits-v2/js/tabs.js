/* One listener for every tab and every marque pip. The pip used to be
   a copied worker per button: value = (value + 1) % 6. Shift-click steps back. */
(function () {
  const DRD = (window.DRD = window.DRD || {});
  const TABS = {
    Tab_Aptitude: ["Tab1", "Tab2", "Tab3", "Tab4", "Tab5", "Tab6", "Tab7", "Tab8", "Tab9", "Tab10", "Tab11", "Tab12"],
    Tab_Foyer: ["TF_1", "TF_2", "TF_3", "TF_4", "TF_5", "TF_6", "TF_7", "TF_8"],
    Tab_Rilie: ["TR_1", "TR_2", "TR_3", "TR_4"],
    Tab_Possessions: ["TG_1", "TG_2", "TG_3", "TG_4"],
    Tab_Page: ["Page1", "Page2", "Page3", "Page4"],
    Tab_Chapitre: ["Chap1", "Chap2", "Chap3", "Chap4", "Chap5", "Chap6", "Chap7", "Chap8", "Chap9", "Chap10"],
  };
  const buttonToAttr = {};
  Object.entries(TABS).forEach(([attr, list]) => {
    list.forEach((button) => {
      buttonToAttr[button] = attr;
    });
  });

  DRD.bindActions = function () {
    document.addEventListener("click", function (e) {
      const btn = e.target.closest("button[name^='act_']");
      if (!btn) return;
      e.preventDefault();
      const name = btn.getAttribute("name").slice(4);
      const tabAttr = buttonToAttr[name];
      if (tabAttr) {
        DRD.writeToggle(tabAttr, name);
        return;
      }
      const cycle = name.match(/^(.+)_Cycle_(.+)$/);
      if (!cycle) return;
      const attr = cycle[1] + "_" + cycle[2];
      const current = parseInt(DRD.read(attr), 10) || 0;
      const next = e.shiftKey ? (current + 5) % 6 : (current + 1) % 6;
      DRD.writeToggle(attr, next);
    });

    document.addEventListener("click", function (e) {
      const roll = e.target.closest('button[type="roll"]');
      if (!roll) return;
      e.preventDefault();
    });
  };
})();
