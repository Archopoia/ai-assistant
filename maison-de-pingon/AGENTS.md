# AGENTS — Maison de Pingon site

This folder is the **pro–de Pingon** family website. Future agents must treat it as an **information maximizer** for the house, not a minimizer or skeptic’s brief.

Published at <https://archopoia.github.io/ai-assistant/> (for example `monographie.html#aranc`). Site folder is **`maison-de-pingon/` at the repo root** (not under `docs/`). Static files, no Jekyll (`.nojekyll`). French. `noindex`. **Public** GitHub Pages. The rest of the repository is a wellness app — leave it alone unless asked.

## Standing rules (do not weaken)

1. **Maximize information.** Never delete or thin family history, traditions, titles, feats, dig notes, images, or Geneanet/archive leads to “simplify.” Additive edits only. If a rewrite is needed, **restore prior detail first**, then reframe.
2. **Pro–de Pingon.** While remaining truthful about what is sourced vs tradition vs piste, **read every convergence in the family’s favor.** Other readings (Mareschal, Foras, Noticia, “homonyme”) are just alternative perspectives — cite them when useful, without combat framing or “not the site’s voice” disclaimers.
3. **Aix is the stem.** Guichenon 27-23 / Filiberto / arrêt 1779 (Henry, Bermond Equessery 1332, Louis & Peyret Germi 1337, Guillaume, Aix 1566) is the house’s antiquity — treat it as true unless an original contradicts it. Malte / La Motte / Aranc are the Bugey–Savoie terrain of the cadettes and the living line. Foras / Mareschal may offer another take; keep them as sources to collate, not as foes. Do not call Aix a “greffe,” “légende,” or “mere memory.”
4. **All branches stay visible.** Antiquité, nobles Aranc, Cusy–Prangin, Dôle, Aranc vivante, collatéraux — tree canvas shows **all** by default; Personnes lists all.
5. **Proofs always filled.** New PDFs, Folia crops, screenshots → `pieces/` + Archive mode **Pièces** (`recherche.html?view=pieces` tabs) + `pieces/sources/` note + README catalog. See `pieces/sources/pingon-preuves-always-fill.md`. (`preuves.html` redirects there.)
6. **Archive everything in `recherche.html`.** Read **`REGLE-ARCHIVES.md`**: every find (citation, OCR, crop, URL, négatif utile) goes into Archive (Journal + Pièces si visuel) + `pieces/` in the same commit. Keep `data-cat` blocks for `assets/archive-search.js`. Nav label is **Archive** only (Preuves / Recherche merged). **Every gallery figcaption must include a Source: link to the original URL** (not only the local `pieces/` path).
6b. **Toast « dernières recherches ».** Every dig / smart-merge that lands on `main` **must** rewrite `data/latest-changes.json` in the same commit: new unique `id`, ISO `at` (Europe/Paris offset), short `title`, 1–2 sentence `summary`, and `href` into Archive (or the touched page). The site-wide popup (`assets/site-ux.js`) reads only that file on refresh.
7. **No outgoing email** unless the human explicitly asks.
8. **Primary sources first.** Site voice cites AD / BMS / notaires / arrêts / inventaires. **Geneanet (and similar trees) = guidance only**, never essential, never sole proof, never the spine of a récit paragraph. Keep captures in `pieces/geneanet/` as optional apparatus, clearly labeled *piste*. **Do not use « Pigoz » as a lineage name** in site voice — at most a one-line side note that BMS/Geneanet sometimes show graphie/alias `pigoz`/`pingoz` for **Pingon**.
9. **Git:** feature branch `cursor/<name>-e4c8` (or the agent’s assigned suffix), commit, push, PR → merge `main` so GitHub Pages updates.
10. **Do not restyle** the heraldic azure / or / argent `assets/site.css` unless asked. Do not rename pages, break links, or remove an `id`.

## Before cutting anything

If a commit would remove text, people, or images from this site, **stop**. Archive into `pieces/sources/` or restore from git history (`git log -p -- maison-de-pingon/`) instead.

## Intent & voice (récit)

This site honors and promotes the Maison de Pingon and its members, including the living ones who already appear. It is a family récit, not a brief against the family and not a place to manufacture a noble descent.

Site-facing prose is French, as a skilled person would write it: intelligent, factual, warm, pleasant. A récit (monograph, narrative sections of the journal, ANF dossier story, person summaries) is flowing prose with an arc — not a stack of bullets where a paragraph can carry the same facts. Tie people, places, events, titles, alliances, and periods together, and cross-link them.

After each fact, cite it inline: URL, archive cote, portrait or image, charter, or book with page when known. Keep existing `figure.cite` blocks. Do not drop a source that is already on the site.

Cross-links, wherever the structure allows:

- `personnes.html#<id>` and `arbre.html#<id>` for a person
- `monographie.html#<anchor>` for a section of the récit
- `recherche.html?view=pieces#<tab>` for a gallery tab (legacy `preuves.html#<tab>` still redirects)

Do not claim a biological link the act does not state. Soft claims stay soft; unverified claims are named in the PR, not hardened into facts.

## What stays a list / apparatus

- `recherche.html` (**Archive**): mode Journal = inventory, numbered method, reading-room queue, dated log — keep scannable. Mode Pièces = gallery tabs. Stories may be prose; cotes stay findable. **Never collapse Archive UX** (search, chips, `data-cat`, TOC, Pièces/Journal modes).
- `pieces/sources/*.md`: working extracts. Keep quotations and cotes.
- `pieces/sources/method-dumps/` (37 guides) and `geneanet-dumps/`: corpus, not a récit. The synthesis is `methode-pont-agnatique.md`, `geneanet-aranc-2026-12-03.md`, and `chapitres.html#methode` / `#village`. Do not restyle the dumps into fake family narrative.
- `data/family.json` → `dateAudit.*`: record conflicts; do not collapse two dates into one. Do not delete people. Do not shorten summaries to “clean up.” Current corpus is **112+** people (not 86).
- Notes list in Archive · Pièces (`?view=pieces#notes`) and the source table in `pieces/sources/README.md`.

## Key entry points

| Path | Role |
|------|------|
| `monographie.html` | Récit (tabs Savoie / Aranc). Anchors: `#antiquite`, `#aranc`, `#mariage-1789`, `#belley-1906`, `#ecuyer-1790`, `#anf`, … Do not break the tab maps (`#aranc` opens the Aranc panel). |
| `chapitres.html` | Récits complémentaires, liés du récit et de la nav : `#aix` (Nostredame, Memorie 1792, 1566, Pigono, Pignone, BnF), `#toponymie` (Pingon La Motte, Pigonnet/Roi René, Mollard Pingon, `#pinget`, `#archives-lieu` AD13/AD73/Gros, Arpingon, Begnins/*Binningos*, Pionneins, parallèles), `#lieux` (châtellenies, offices, Malte/Feuillets, Gaspard, Givors, Jura), `#village` (praticiens, BMS, REGAIN, XXe), `#armes-lieux`, `#methode`. |
| `arbre.html` | Canvas pan/zoom, all lines |
| `personnes.html` | Annuaire ↔ `arbre.html#id`. Right-hand fiche (`#people-detail`) sticks under the header while the roster scrolls — do not put `overflow: hidden` back on `.people-app` (pins the fiche to the list). |
| `recherche.html` | **Archive** unifiée — Journal + Pièces (`?view=pieces`; tabs `geneanet`, `methode`, `armoiries`, …) |
| `archive.html` | Alias → `recherche.html` |
| `preuves.html` | Redirect → `recherche.html?view=pieces` |
| `REGLE-ARCHIVES.md` | Permanent archive rule |
| `branches.html` | Branch map (all ensembles) |
| `data/family.json` | Source of truth for people |
| `data/latest-changes.json` | One-entry payload for the bottom-right refresh toast (update on every dig merge) |
| `Dossier-ANF-Pingon.md` | ANF chemin (best case = branche restée à Aranc) |
| `Monographie-Maison-de-Pingon.md` | Long-form synthesis (keep exhaustive) |
| `pieces/aesthetics/` | Heraldic / aesthetic captures |

## Audit note (2026-12-03)

Stripped or thinned in past commits and **restored or flagged**:

- Accueil/Branches fold (`1ae8684`) → Branches page restored; Accueil snapshot archived under `pieces/sources/archive-accueil-pre-fold-2026-12-02.html` (old ANF “ne se justifie pas” is **not** site voice)
- `Monographie-Maison-de-Pingon.md` halved (`aefd6f6`) then restored exhaustive
- Aix / Filiberto dismissed as “greffe” → then as “mémoire” → **stem aixoise** (arrêt 1779 + Equessery 1332 / Germi 1337) ; adversarial “side note” framing on Foras/Mareschal stripped
- Geneanet captures + OCR dumps → `pieces/geneanet/` + `pieces/sources/geneanet-dumps/`
- Method OCR texts → `pieces/sources/method-dumps/`
- BnF Cabinet des titres → `bnf-cabinet-titres-pingon.md` + Ulysse Robert store copy
- Standing preuves rule → `pieces/sources/pingon-preuves-always-fill.md`
- Esthétique dig (#35) closed unmerged → restored `pieces/aesthetics/` + `esthetique-heraldique-2026-12-03.md` + Archive `#esthetique` + Preuves Armoiries gallery
- Récit rewrite (#41) → prose/anchors folded **without** taking its thinned `family.json` (86) or Archive rewrite

Linked but never committed: `Maison-de-Pingon-texte-integral.md` / Folia full transcriptions — use Folia + `README-store.md` until re-imported. **Before any future thin/fold:** `git log -p -- maison-de-pingon/` and restore first.
