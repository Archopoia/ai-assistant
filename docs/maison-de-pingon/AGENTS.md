# Agents — Maison de Pingon

Lire et appliquer **`REGLE-ARCHIVES.md`** avant toute contribution au site.

- **Toujours** archiver dans `recherche.html` : citation + URL/cote + fichier local (PDF, crop, extrait OCR).
- Nouvelle section = `<section class="archive-block" data-cat="…">` (cats : `methode` `vivante` `agnatique` `titres` `pignone` `pistes` `log` `famille`) + entrée dans le **Log**.
- Manuscrit / OCR difficile → image **et** transcription.
- Mettre à jour `pieces/sources/README.md` et le log daté (Europe/Paris) dans le même commit.
- « Always merge » : fusionner les digs dans le dossier ; ne pas laisser de trouvaille seulement dans le chat.
- **Cartes personnes** (`data/family.json`) : quand une source parle d’un membre (wiki, portrait, presse, maison, entreprise, PDF), l’ajouter sur **sa carte** — `sources` (string ou `{label,url,kind}`), `media`, `links`, `possessions`, `companies`. Le tiroir `assets/tree.js` les affiche. Archiver aussi le média sous `pieces/media/` ou `pieces/sources/`.
- UX : search + chips déjà câblés (`assets/archive-search.js`) — ne pas casser `data-cat` / `#archive-q`.
