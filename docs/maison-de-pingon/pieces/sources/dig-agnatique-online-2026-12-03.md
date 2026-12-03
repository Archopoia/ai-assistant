# Dig agnatique en ligne — 3 déc. 2026 (Europe/Paris)

Cycle lancé pour tenter de **prouver** la chaîne père→fils François d’Aranc (1424) → Jean-Antoine Pigoz (1644). **Aucun email sortant.** Automatisation : timer **horaire** `pingon-agnatic-dig` (3600 s ; ramené de 15 min le 3 déc. ~16h Europe/Paris).

## Verdict de ce cycle

**Pont non prouvé.** Aucun acte de père à fils nouveau entre 1424 et 1644. Les sources en ligne confirment l’état du 2 décembre. Les leviers qui pourraient encore fermer le trou sont **hors ligne** (salle AD Ain / AD Rhône / AD Jura / Turin / Foras papier / Peter Lang paywall).

### Cycle méthode (~13h30 Europe/Paris)

Geneanet traité comme **piste seulement**. Guides / forums colligés (GeneFede, Les racines du temps, passerelles, homonymie). Carte alternative pour Aranc : notaires 3E, visite Neuville 1654–56, châtellenies, reconnaissances Savoie, Malte 48H. Note : [`methode-pont-agnatique.md`](methode-pont-agnatique.md). Captures : `../method/`.

### Cycle catalogues (~14h Europe/Paris)

FranceArchives + inventaire IA série B Côte-d’Or. **Aranc = Saint-Germain / Saint-Rambert / Rougemont** (`B 9627`, `B 9811–9834`), pas Lompnès. Barbier `3 E 42141` 1583–1589. Visite Neuville : Sofa Ain `24.1 CAT`, pas de PDF. Aucun mâle Pingon 1437–1644 nouveau. Note : [`catalogues-hors-geneanet-2026-12-03.md`](catalogues-hors-geneanet-2026-12-03.md).

### Cycle B 12140 / Saint-Rambert OCR (~15h Europe/Paris)

- **B 12140** : homologation testament 1767 abbé Pingon → école à Arrens-en-Bugey. Note : [`abbe-pingon-arrens-1767-note.md`](abbe-pingon-arrens-1767-note.md).
- Sommaires Saint-Rambert `B 9811–9834` : Arans/Arant, **pas de Pingon** nommé (OCR inventaire).
- Poncin `B 8984` (1490) : « Étienne Pinjon » — lecture douteuse, hors Aranc.
- Gmail : rien de nouveau sur le pont (Gorse AD13 déjà colligé). Pas d’email sortant.

## Crédits outils

| Outil | État |
|-------|------|
| Firecrawl | Crédits épuisés — refresh ~13h51 UTC (14h51 Europe/Paris) |
| Context.dev | 0 crédit — refill annoncé 13 déc. 2026 |
| Curl / WebFetch / Gmail lecture / Drive | Utilisés |

## Trouvés / confirmés

### AD Rhône — réponses Emmanuelle Giry (27 XI 2026, Gmail INBOX)

- **1E2328, 1E2339, 1E2377** communicables **en salle**. Pas d’outil inventaire supplémentaire hors site.
- Malte **48H96/9** (François Hyacinthe Marie de Pingon) numérisé : [ark lgc4jb7s3fmx](https://archives.rhone.fr/ark:/28729/lgc4jb7s3fmx).
- **Pas de dossier de preuves pour Antoine de Pingon** (1548) dans les inventaires Malte consultés par le service.
- Quartier Pingon dans l’arbre d’**Hyacinthe de Chivron de Vilette** : [ark 9tbq7zjn3wm4](https://archives.rhone.fr/ark:/28729/9tbq7zjn3wm4). Utile pour la maison titrée, **pas** pour les Pigoz.

### Arrêt 1779 (OCR IA, re-téléchargé)

Confirme : Antoine fils de François × Lyobard 1437 ; Michel chapelain 1457 non dit fils d’Antoine ; branche François **« subsiste encore à Dôle »**. Aucun Pigoz / Boyeux / Benoît.

### Inventaire PDF 1E2328 (re-extrait pypdf)

Identique à la note déjà colligée. La « généalogie … Dôle … fondatrice de la chapelle d’Aranc » reste une **pièce physique** dans le carton.

### Peter Lang DOI 10.3726/b22895 — table des matières (HTML public)

Chapitre d’ouverture de **Pierre de Pingon** :

- *Emmanuel-Philibert de Pingon : Généalogie familiale et carrière professionnelle*
- sous-sections : **Fin de vie et descendance** → **Descendance directe : ses enfants** → **Descendance postérieure**

C’est la cible littéraire n°1 pour un claim de ligne après Emmanuel-Philibert. **Texte derrière paywall.** Le PDF colloque `Pingon - Colloque.pdf` (117 Ko) est en pièce jointe Gmail Sent 31 VIII 2022 ; **pas d’API download** ici ; absent de Drive sous ce nom.

### REGAIN liste globale (confirmée)

Priorités inchangées : `012-B1643`, `012-M1652`, `056a-M1643`, `441-M1665`.

### Bloqués ce cycle

- Geneanet (`gw.geneanet.org`) : Cloudflare challenge
- Gallica / AD Ain viewer : 403 / Cloudflare
- Foras t. IV : pas de PDF libre sur IA/OpenLibrary
- Devos Revue savoisienne : pas de hit IA utile
- Images Malte ark : viewer HTML, pas de JPEG brut sans session

## Ce que l’online ne peut pas faire

Fermer 1424→1644. Les minutes Rivat `3 E 1774/1775`, la généalogie Dôle du carton 1E2328, l’arbre annexé Turin 1779, Foras IV papier, et le chapitre Pierre restent les seuls candidats sérieux.

## Suite automatisée

1. Au refresh Firecrawl : scrape Geneanet + Foras + viewer AD Ain.
2. Timer **horaire** (3600 s) : retester sources libres, colliger, commit, merge main.
3. Jamais d’email sortant (drafts AD Ain du 1er déc. laissés intacts).

### Cycle bilan page (~16h Europe/Paris)

Bilan « consulté / trouvé / salle » ajouté en tête de `recherche.html`. Timer 15 min → horaire.
