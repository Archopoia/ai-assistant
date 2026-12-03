# Maison de Pingon — brief for agents

Read this before editing anything under `docs/maison-de-pingon/`. The rest of the repository is a wellness app. Leave it alone.

Published at <https://archopoia.github.io/ai-assistant/docs/maison-de-pingon/> (for example `monographie.html#aranc`). Static files, no Jekyll (`.nojekyll`). French. `noindex`. Private family site: do not add a public call to share it.

## Intent

This site honors and promotes the Maison de Pingon and its members, including the living ones who already appear. It is a family récit, not a brief against the family and not a place to manufacture a noble descent.

The reading the pieces support is one Bugey house: Aranc in the titles, Pierre the ducal secretary, Cusy and Prangin, a cadet line at Dôle, and the Pigoz who stayed in the village. Say that warmly. The father-to-son act between Antoine, heir in 1424, and Jean-Antoine, married in 1644, has not been read in the reading room. Say that too, in the same voice: the act is still to be read; the récit can already be read. Do not write “meilleur cas”, “le pont n’est pas fait”, or “contre-argument à battre”.

Geneanet (lucile1950, faust3, dubreuil) is a lead, not an act. Noticia’s “famille homonyme non noble” is one reading to set beside the acts. It is not the voice of the site.

## How to write

Site-facing prose is French, as a skilled person would write it: intelligent, factual, warm, pleasant. No filler, no clichés, no stiff briefing tone, no stack of bullets where a paragraph can carry the same facts.

A récit (the monograph, the narrative sections of the journal, the ANF dossier’s story, person summaries) is flowing prose with an arc. Vivid and grounded. Not a summary and not a list of facts. Tie people, places (Aranc first, then Poncin, Cusy, Prangin, Dôle, Belley, and the others already on the site), events, titles, alliances, and periods together, and cross-link them.

Voice to match:

> Aranc, dans le Bugey, est le lieu que la maison se donne à elle-même. […] Chaque fait, ci-dessous, reste attaché à sa pièce.

After each fact, cite it inline: URL, archive cote, portrait or image, charter, or book with page when the page is known. Keep the existing `figure.cite` blocks (image, `blockquote`, `figcaption` with links). Add `<a>` citations in the prose. Do not drop a source that is already on the site.

Cross-links, wherever the structure allows:

- `personnes.html#<id>` and `arbre.html#<id>` for a person
- `monographie.html#<anchor>` for a section of the récit
- `preuves.html#<tab>` for a gallery tab

Living members stay where they already are: Marius and Édouard at Aranc, Pierre-Joseph (cranes Pingon, Transcâble, Mécalac), Pierre the historian, Jean, Hugues. Do not invent relatives, careers, or feelings. A family letter (Hugues, 27 January 2022) is tradition, not an act. Phrase it that way.

Do not claim a biological link the act does not state. “Autour de Pierre le secrétaire se forme une maison de service” is the right strength. “De Pierre naît une maison” is not.

## What stays a list

Some pages are apparatus. Do not melt them into vague prose.

- `recherche.html`: the consulted / found / still-in-the-room inventory, the numbered method, the reading-room queue, and the dated log. Stories on that page are prose. Cotes stay scannable.
- `pieces/sources/*.md`: working extracts. Keep quotations and cotes. You may warm a framing sentence. Do not paraphrase a quote into a softer “fact”.
- `data/family.json` → `dateAudit.siblingNotes`, `uncertain`, `conflicts`, `claimedGroups`: date-integrity notes shown in the tree. Record the conflict. Do not collapse two dates into one.
- The notes list in `preuves.html` and the source table in `pieces/sources/README.md`.

## Facts you must not harden

If a claim cannot be sourced, soften it in the prose and name it in the PR. Do not invent a fact, a date, a page, or a URL.

- Belley ordinance of 25 February 1975: not in the 1906 requête or the open inventories.
- Joseph and Alexis as brothers: lucile1950 only. faust3 leaves Joseph’s parents blank.
- Marriage of 18 June 1725 at Vieu-d’Izenave: inside the FranceGenWeb gap 1715–1727. The act has not been seen.
- Jean-Antoine “recteur en 1661”: a Geneanet note, no act, and it does not name Saint-Michel.
- Alexis drowned in 1764, with a canon at the funeral: Faure David-Nillet, no act in the dossier.
- Foras, t. IV, pp. 393–424: not read in the original. Cite Foras only through Wikipedia or Perrillat, and say so.
- Pingon-Cusy extinct in 1819 (Foras via Wikipedia) stands next to Brocard / Rhône Médiéval, Amédée-Gaspard †1823. Do not pick a winner.
- Emmanuel-Philibert’s death day conflicts (18 January, 18 April, Treccani 15 April 1582). Keep 1525–1582 and no day.
- Pierre’s Peter Lang chapter (“Descendance postérieure”, DOI 10.3726/b22895) is paywalled and unread. `Pingon - Colloque.pdf` was not downloaded.
- The 1906 judgment’s dispositif is in AD Ain 3 U, not on the two scanned sheets.
- “Pierre” before Claude, and “Besson” after Barbe, do not fix on the 1789 images.
- The Lagnieu canon in the 1781 allegation and Faure’s 1764 canon may be one man or two. Do not merge them.
- Geneawiki for the mayors and for Jean Julien, curé de Bény, is already in `family.json`. The URL was not re-checked. Cite “Geneawiki, commune 01012”. Do not guess a URL.
- The 1990 Aranc inventory is by Gérard Jacquet. The source writes “E. Grand de Nantua”, not “from Nantua”.
- Cusy: sale 10 March 1560, fief 12 March 1563. The site already has IA74002481. Wikipedia “Château de Cusy” is a public URL for the same dates. Do not add a new inventory URL that search did not return.

Useful public URLs already checked: Archives du Rhône PDF and ark `s1z8qkp2nwrg`, Internet Archive `VEAE082423`, Perrillat `https://hal.science/hal-04916109/document`, Guichenon Gallica `bpt6k1557055w` and Folia `idmanifest=7058`, FranceArchives B 12140, Ain Bugey Histoire on Aranc, Treccani “filiberto-pingone”, Wikipedia Emmanuel-Philibert (Foras IV, p. 403: Pierre, notary of Poncin, secretary in 1448).

## How the site is built

Do not restyle. `assets/site.css` is the heraldic azure / or / argent layout. Do not rename pages, break links, or remove an `id`.

| File | Role |
|------|------|
| `index.html` | Redirects to the récit |
| `monographie.html` | Récit. Tabs: lignée savoyarde, lignée d’Aranc |
| `branches.html` | Old URLs. Redirects hashes into the récit |
| `arbre.html` + `assets/tree.js` | Tree. Drawer shows `summary`, then sources |
| `personnes.html` + `assets/people.js` | Roster from `family.json` |
| `preuves.html` | Gallery tabs |
| `recherche.html` | Research journal |
| `data/family.json` | Graph. `assets/dates.js` formats dates |
| `Dossier-ANF-Pingon.md`, `Monographie-Maison-de-Pingon.md` | Long texts linked from the récit |

`family.json` fields that show on the site: `people[].summary`, `occupation`, `sources`, `tags`; `branches[].note`; `dateAudit.note`. Rewriting prose must not change `id`, dates, `parents`, `children`, `sources` arrays, or `focusLine`. Eighty-six people. `meta.bridgeStatus` stays `geographic_yes_agnatic_unproven`. Dump JSON with indent 2 and a trailing newline.

`#ligne-datee` is filled from `focusLine`. An absent date must render as absent. Do not invent a year to fill a gap.

On Personnes, `#people-detail` stays beside the roster while the page scrolls (`position: sticky` on the aside, `align-items: start` on `.people-app`). Do not put `overflow: hidden` back on `.people-app`: that pins the fiche to the top of the list and hides it once the reader has scrolled.

### Anchors that must keep working

Récit, Savoie tab (`inSavoie`): `#savoie`, `#medieval`, `#savoy`, `#pignone`, `#dole`.

Récit, Aranc tab (`inAranc`): `#aranc`, `#aranc-living`, `#collateral`, `#mariage-1789`, `#belley-1906`, `#ecuyer-1790`, `#anf`.

`#connexions` sits outside the tabs.

`branches.html` maps `medieval`, `savoy`, and `dole` to the Savoie side and `aranc-living` and `collateral` to the Aranc side. Any other hash falls through to `#connexions`. If you add an anchor inside a hidden tab, add it to the matching map in `monographie.html` or the hash opens the wrong tab and the scroll fails. If an old `branches.html#…` URL should survive, add it to that redirect map too.

Preuves tabs, all of them keys of `panels`: `#mariage`, `#requete`, `#pdfs`, `#guichenon`, `#armoiries`, `#geneanet`, `#methode`, `#notes`. A tab missing from `panels` never opens. `geneanet` and `methode` were that bug once.

## When you finish

Check the récit in a browser, including `#aranc` and any new anchor, and check that a Preuves tab you touched actually opens. In the PR, say what changed per page, which sources are new, and which claims you could not verify.
