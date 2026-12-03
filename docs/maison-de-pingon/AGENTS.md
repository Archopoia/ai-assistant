# AGENTS — Maison de Pingon site

This folder is the **pro–de Pingon** family website. Future agents must treat it as an **information maximizer** for the house, not a minimizer or skeptic’s brief.

## Standing rules (do not weaken)

1. **Maximize information.** Never delete or thin family history, traditions, titles, feats, dig notes, images, or Geneanet/archive leads to “simplify.” Additive edits only. If a rewrite is needed, **restore prior detail first**, then reframe.
2. **Pro–de Pingon.** While remaining truthful about what is sourced vs tradition vs piste, **read every convergence in the family’s favor.** Critiques (Mareschal, Noticia, “homonyme”) are adversaries to document and beat — not the site’s voice.
3. **Two writings, both kept.** Malte / La Motte / Aranc / Foras (terrain) **and** Guichenon 27-23 / Filiberto / arrêt 1779 antiquity (Henry, Bermond, Guillaume, Aix 1566). Do not erase Aix tradition as “mere graft.”
4. **All branches stay visible.** Antiquité, nobles Aranc, Cusy–Prangin, Dôle, Aranc vivante, collatéraux — tree canvas shows **all** by default; Personnes lists all.
5. **Proofs always filled.** New PDFs, Folia crops, screenshots → `pieces/` + `preuves.html` tabs + `pieces/sources/` note + README catalog. See `pieces/sources/pingon-preuves-always-fill.md`.
6. **Archive everything in `recherche.html`.** Read **`REGLE-ARCHIVES.md`**: every find (citation, OCR, crop, URL, négatif utile) goes into Archive + `pieces/` in the same commit. Keep `data-cat` blocks for `assets/archive-search.js`.
6bis. **People cards** (`data/family.json`): when a source mentions a member (wiki, portrait, press, house, company, PDF), add it on **their card** — `sources` (string or `{label,url,kind}`), `media`, `links`, `possessions`, `companies`. The tree drawer (`assets/tree.js`) renders them. Archive media under `pieces/media/` or `pieces/sources/`.
7. **No outgoing email** unless the human explicitly asks.
8. **Geneanet = pistes**, never sole proof — but keep and display every useful tree capture.
9. **Git:** feature branch `cursor/<name>-e4c8`, commit, push, PR → merge `main` so GitHub Pages updates.

## Before cutting anything

If a commit would remove text, people, or images from this site, **stop**. Archive into `pieces/sources/` or restore from git history (`git log -p -- docs/maison-de-pingon/`) instead.

## Key entry points

| Path | Role |
|------|------|
| `monographie.html` | Récit (tabs Savoie / Aranc) |
| `arbre.html` | Canvas pan/zoom, all lines |
| `personnes.html` | Annuaire ↔ `arbre.html#id` |
| `preuves.html` | Gallery of pièces |
| `recherche.html` | **Archive** searchable (dig journal + Pignone + OCR) |
| `REGLE-ARCHIVES.md` | Permanent archive rule |
| `branches.html` | Branch map (all ensembles) |
| `data/family.json` | Source of truth for people |
| `Dossier-ANF-Pingon.md` | ANF chemin (best case = branche restée à Aranc) |
| `Monographie-Maison-de-Pingon.md` | Long-form synthesis (keep exhaustive) |

## Audit note (2026-12-03)

Stripped or thinned in past commits and **restored or flagged**:
- Accueil/Branches fold (`1ae8684`) → Branches page restored; Accueil snapshot archived under `pieces/sources/archive-accueil-pre-fold-2026-12-02.html` (old ANF “ne se justifie pas” is **not** site voice)
- `Monographie-Maison-de-Pingon.md` halved (`aefd6f6`) then restored exhaustive
- Aix / Filiberto dismissed as “greffe” → reframed as **mémoire d’antiquité conservée** (Dossier, thèse connective, Guichenon note, Recherche)
- Geneanet captures + OCR dumps → `pieces/geneanet/` + `pieces/sources/geneanet-dumps/`
- Method OCR texts → `pieces/sources/method-dumps/` (37)
- BnF Cabinet des titres → `bnf-cabinet-titres-pingon.md` + Ulysse Robert store copy
- Standing preuves rule → `pieces/sources/pingon-preuves-always-fill.md`

Linked but never committed: `Maison-de-Pingon-texte-integral.md` / Folia full transcriptions — use Folia + `README-store.md` until re-imported. **Before any future thin/fold:** `git log -p -- docs/maison-de-pingon/` and restore first.
