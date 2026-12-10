/* The sheet worker's calculations, once each, instead of a pasted handler per button.
   Autocalc fields are left alone: Roll20 ignores worker writes to those. */
(function () {
  const DRD = (window.DRD = window.DRD || {});

  function n(name) {
    const v = parseFloat(DRD.read(name));
    return Number.isFinite(v) ? v : 0;
  }

  function sum(names) {
    return names.reduce((t, name) => t + n(name), 0);
  }

  /* Degré from a pile of dice: floor(0.5 * (-1 + sqrt(8d+1))). */
  function degree(dice) {
    return Math.max(0, Math.floor(0.5 * (-1 + Math.sqrt(8 * dice + 1))));
  }

  function fixed(v, digits) {
    const n = Number(Number(v).toFixed(digits));
    return String(n);
  }

  const HONOR = ["Voix", "Gestuelle", "Mouvement", "Étendue", "Distance", "Durée", "Quantité", "Taille"];
  const ATTRS = ["for", "dex", "agi", "con", "vol", "cré", "per", "emp"];
  const MAUX = ["fatigues", "blessures", "inconforts", "disettes", "Insanités", "addictions", "Maladies", "mutismes"];
  const FOYER = ["finance", "politique", "instruction", "nature", "propriété", "sûreté", "collectivité", "société"];

  function pair(a, b) {
    return Math.round((n(a) + n(b)) / 2);
  }

  function marked(stat) {
    return n(stat + "_marquée_1") + n(stat + "_marquée_2") + n(stat + "_ori");
  }

  function halfPair(a, b) {
    return fixed((marked(a) + marked(b)) / 2, 1);
  }

  DRD.applyRules = function () {
    const honor = HONOR.reduce((t, part) => t + n("Honoration_Facteur_" + part), n("Cercle_Initial"));
    DRD.write("Honoration_Cercle", honor);

    DRD.write("Maux_Calc_MOD", n("Besoins") + n("Fatigues") + n("Malaises") + n("Crises"));

    const maux = sum(MAUX);
    function save(mastery, stat) {
      return fixed(
        Math.max(0, Math.floor(0.334 * 2 * (n(mastery) - maux) + 0.999 + n("Vitalité_mod") + n("taille") + n("Vitalité_autre") + n(stat))),
        2
      );
    }
    DRD.write("sauvegarde_1", save("Vitalité_Maitrise_01", "for"));
    DRD.write("sauvegarde_2", save("Vitalité_Maitrise_01", "dex"));
    DRD.write("satiété_1", save("Vitalité_Maitrise_04", "agi"));
    DRD.write("satiété_2", save("Vitalité_Maitrise_04", "con"));
    DRD.write("Rectitude_1", save("Vitalité_Maitrise_05", "vol"));
    DRD.write("Rectitude_2", save("Vitalité_Maitrise_05", "cré"));
    /* The worker listed mastery 05 twice and never read 06, so Immunité was NaN. */
    DRD.write("Immunité_1", save("Vitalité_Maitrise_06", "per"));
    DRD.write("Immunité_2", save("Vitalité_Maitrise_06", "emp"));

    const degreeNames = ["fatigues", "blessures", "inconforts", "disettes", "addictions", "insanités", "maladies", "mutismes"];
    degreeNames.forEach((name) => {
      const src = name === "insanités" ? "Insanités" : name === "maladies" ? "Maladies" : name;
      DRD.write("degré_" + name, fixed(degree(n(src)), 2));
    });

    const honneur = sum(Array.from({ length: 20 }, (_, i) => "Réputation_Honneur_" + (i + 1)));
    const honte = sum(Array.from({ length: 20 }, (_, i) => "Réputation_Honte_" + (i + 1)));
    DRD.write("Réputation_MOD", fixed((honneur + honte) / 100, 3));

    const carried = sum(
      [1, 2, 3, 4].map((i) => "Encombrement_Arme_" + i)
        .concat([1, 2, 3].map((i) => "Encombrement_Armure_" + i))
        .concat(Array.from({ length: 20 }, (_, i) => "Encombrement_Havresac_" + (i + 1)))
    );
    function carryMod(apt, mastery) {
      return n(apt + "_mod") + n(apt + "_Autre") + degree(n(apt + "_Maitrise_02")) + degree(n(apt + "_Maitrise_Faculté_02_5"));
    }
    const mobility = carryMod("Mobilité", 2);
    const ease = carryMod("Aisance", 2);
    const capacity = Math.round(5 + mobility / 2 + ease / 2);
    DRD.write("Encombrement_MOD", fixed(capacity ? Math.max(0, Math.floor(carried / capacity)) : 0, 2));
    DRD.write("Encombrement_Maitrise_MOD", fixed(Math.floor(mobility / 2), 2));

    function slot(score) {
      return -1 * Math.min(-1, Number((score - 1).toFixed(1)));
    }
    function slotSacs(score) {
      return -1 * Math.min(-1, Number((-1 * (score + 1)).toFixed(1)));
    }
    const encMod = n("Encombrement_Maitrise_MOD");
    DRD.write("Encombrement_Maitrise_Dés_1", slot(encMod));
    DRD.write("Encombrement_Maitrise_Sacs_1", slotSacs(encMod));
    DRD.write("Encombrement_Maitrise_Dés_2", slot(n("Encombrement_Tiré")));
    DRD.write("Encombrement_Maitrise_Sacs_2", slotSacs(n("Encombrement_Tiré")));
    DRD.write("Encombrement_Maitrise_Dés_3", slot(n("Encombrement_Charretté")));
    DRD.write("Encombrement_Maitrise_Sacs_3", slotSacs(n("Encombrement_Charretté")));

    DRD.write("guerre_mod", pair("politique", "sûreté"));
    DRD.write("ruse_mod", pair("politique", "finance"));
    DRD.write("tradition_mod", pair("instruction", "nature"));
    DRD.write("formation_mod", pair("instruction", "société"));
    DRD.write("exploitation_mod", pair("finance", "nature"));
    DRD.write("agriculture_mod", pair("nature", "collectivité"));
    DRD.write("artisanat_mod", pair("instruction", "collectivité"));
    DRD.write("construction_mod", pair("société", "propriété"));
    DRD.write("échange_mod", pair("finance", "propriété"));
    DRD.write("festivité_mod", pair("politique", "collectivité"));
    DRD.write("intendance_mod", pair("société", "sûreté"));
    DRD.write("ordre_mod", fixed(sum(FOYER) / 8, 1));

    ATTRS.forEach((stat) => {
      DRD.write(stat + "_APT", fixed(marked(stat), 1));
      DRD.write(stat, fixed(Math.floor(marked(stat)), 2));
    });

    const mods = {
      Combat_mod: ["for", "dex"],
      Habileté_mod: ["agi", "cré"],
      Vitalité_mod: ["con", "vol"],
      Vigilance_mod: ["per", "emp"],
      Aisance_mod: ["dex", "agi"],
      Mobilité_mod: ["for", "con"],
      Sagacité_mod: ["per", "cré"],
      Charisme_mod: ["vol", "emp"],
      Syn_mod: ["for", "vol"],
      Kin_mod: ["dex", "cré"],
      Him_mod: ["agi", "per"],
      Chym_mod: ["con", "emp"],
    };
    Object.entries(mods).forEach(([name, pairStats]) => DRD.write(name, halfPair(pairStats[0], pairStats[1])));
  };
})();
