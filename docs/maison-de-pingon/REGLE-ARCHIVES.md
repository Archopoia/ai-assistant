# Règle d’archives — Maison de Pingon (site)

**Règle permanente (3 déc. 2026, Europe/Paris).**  
`recherche.html` est l’**archive vivante de TOUT** ce qui est trouvé, partout : digs agents, salles d’archives, nobiliaires, OCR, captures d’écran, crops de livres, PDF locaux, URL, mails, inventaires.

## Obligation à chaque trouvaille

1. **Verser dans `recherche.html`** (section thématique + entrée de log datée Europe/Paris).  
2. **Citer la source** : titre, auteur/éditeur, année, page/folio, cote d’archives, URL stable (Gallica ark, IA identifier, Wikisource, AD ark…).  
3. **Conserver le support** sous `pieces/` :
   - PDF → `pieces/pdfs/` (+ cover si utile)
   - Crop / screenshot de page → `pieces/sources/…` ou `pieces/method/` ou `pieces/geneanet/`
   - Extrait OCR / transcription → `pieces/sources/extraits/` (toujours avec l’en-tête de citation)
   - Note de dig → `pieces/sources/*.md` + ligne dans `pieces/sources/README.md`
4. **Si le texte est manuscrit ou OCR douteux** : garder **image + transcription** (les deux).  
5. **Ne jamais résumer à la place d’archiver** : le plaidoyer / monographie peuvent synthétiser ; `recherche` doit garder le détail et le lien vers le fichier.

## Ce qui ne doit jamais se perdre

- Citations verbatim (même partielles) avec page  
- Crops Google Books / Gallica / Mirador  
- Identifiants IA / Gallica / AD même si le dump shell est ensuite bloqué (Cloudflare)  
- Négatifs utiles (« aucun Pingon dans B 1356–1361 ») — ce sont aussi des archives  

## UX de `recherche.html` (Archive)

Inspiré de [research-compendium](https://www.skills.sh/praxstack/skills-and-personas/research-compendium) (archive everything) et [auto-research-repo](https://www.skills.sh/jwd83/skills/auto-research-repo) (TOC public + evidence browser) :

- **Recherche** live (noms, cotes, dates) — touche `/` pour focus
- **Filtres** par catégorie (chips) + compteur `role="status"`
- **Sommaire** collapsible + ancres `#…`
- Chaque section = bloc `data-cat` + libellé de catégorie
- Deep-link : `?cat=pignone` ou `?q=1566`

## Pages du site

| Page | Rôle |
|------|------|
| **`recherche.html`** (nav **Archive**) | Archive complète + journal searchable |
| `preuves.html` | Galerie visuelle des pièces fortes |
| `pieces/sources/` | Notes et extraits cités |
| `monographie.html` | Récit synthétique (renvoie aux archives) |

Tout agent / tout contributeur qui ajoute une trouvaille **met à jour `recherche.html` dans le même commit** (nouvelle `<section class="archive-block" data-cat="…">` + entrée de log).
