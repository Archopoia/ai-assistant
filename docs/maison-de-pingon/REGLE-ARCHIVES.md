# Règle d’archives — Maison de Pingon (site)

**Règle permanente (3 déc. 2026, Europe/Paris).**  
`recherche.html` (nav **Archive** ; alias `archive.html`) est l’**archive vivante de TOUT** : journal searchable **et** galerie des pièces (ex-`preuves.html`). Digs, salles, nobiliaires, OCR, captures, crops, PDF, URL, mails, inventaires.

## Obligation à chaque trouvaille

1. **Verser dans `recherche.html`** — mode **Journal** (section thématique + entrée de log datée Europe/Paris).  
2. **Citer la source** : titre, auteur/éditeur, année, page/folio, cote d’archives, URL stable (Gallica ark, IA identifier, Wikisource, AD ark…).  
3. **Conserver le support** sous `pieces/` :
   - PDF → `pieces/pdfs/` (+ cover si utile)
   - Crop / screenshot de page → `pieces/sources/…` ou `pieces/method/` ou `pieces/geneanet/`
   - Extrait OCR / transcription → `pieces/sources/extraits/` (toujours avec l’en-tête de citation)
   - Note de dig → `pieces/sources/*.md` + ligne dans `pieces/sources/README.md`
4. **Si image / PDF / Folia** : remplir aussi le mode **Pièces** (`?view=pieces`, onglets Mariage / PDF / Guichenon / …).  
5. **Figcaption = source trouvable.** Toute image en galerie Pièces (et figures Journal similaires) porte dans la légende un lien **Source :** vers l’URL d’origine (Commons, Blasonario / planche JPG, badigit, AD ark, Gallica, Google Books, Geneanet tree, FranceArchives, Mirador…). Pas seulement le fichier local.  
6. **Si le texte est manuscrit ou OCR douteux** : garder **image + transcription** (les deux).  
7. **Ne jamais résumer à la place d’archiver** : le plaidoyer / monographie peuvent synthétiser ; l’Archive doit garder le détail et le lien vers le fichier.

## Ce qui ne doit jamais se perdre

- Citations verbatim (même partielles) avec page  
- Crops Google Books / Gallica / Mirador  
- Identifiants IA / Gallica / AD même si le dump shell est ensuite bloqué (Cloudflare)  
- Négatifs utiles (« aucun Pingon dans B 1356–1361 ») — ce sont aussi des archives  

## UX de `recherche.html` (Archive unifiée)

Inspiré de [research-compendium](https://www.skills.sh/praxstack/skills-and-personas/research-compendium) (archive everything) et [auto-research-repo](https://www.skills.sh/jwd83/skills/auto-research-repo) (TOC public + evidence browser) :

- Modes **Pièces** / **Journal** (chips en tête)
- **Recherche** live (noms, cotes, dates) — touche `/` pour focus
- **Filtres** par catégorie (chips) + compteur `role="status"`
- **Sommaire** collapsible + ancres `#…`
- Chaque section journal = bloc `data-cat` + libellé de catégorie
- Deep-link journal : `?cat=pignone` ou `?q=1566`
- Deep-link pièces : `?view=pieces#mariage` (etc.) — `preuves.html` redirige ici

## Pages du site

| Page | Rôle |
|------|------|
| **`recherche.html`** (nav **Archive**) | Archive unifiée : pièces + journal |
| `archive.html` | Alias → `recherche.html` |
| `preuves.html` | Redirige vers `recherche.html?view=pieces` (liens anciens) |
| `pieces/sources/` | Notes et extraits cités |
| `monographie.html` | Récit synthétique (renvoie aux archives) |
| `chapitres.html` | Récits complémentaires (Aix, lieux, village) — la lecture suivie de l’archive |

Tout agent / tout contributeur qui ajoute une trouvaille **met à jour `recherche.html` dans le même commit** (nouvelle `<section class="archive-block" data-cat="…">` + entrée de log ; onglet Pièces si fichier visuel).

## Toast site-wide (dig / merge)

À **chaque** push/merge de dig automatisé (timer horaire ou smart merge), réécrire `data/latest-changes.json` :

```json
{
  "id": "2026-12-03-16h-exemple",
  "at": "2026-12-03T16:00:00+01:00",
  "title": "Dernière dig horaire",
  "summary": "Une ou deux phrases sur ce qui a changé. Pont 1424–1644 …",
  "href": "recherche.html#log",
  "hrefLabel": "Voir dans l’Archive"
}
```

- `id` unique à chaque cycle (sinon le toast déjà fermé ne réapparaît pas).
- `summary` = résumé seulement ; le détail reste dans le Journal / la note `pieces/sources/`.
- Affiché bas-droite au refresh (`assets/site-ux.js`), fermable ; ne reste pas collé à l’écran.
