---
id: FEAT-166
type: FEAT
title: Exporter les tableaux de la vue d'ensemble
status: signed
branch: feat/FEAT-166-export-vue-ensemble
created_at: 2027-01-02
signed_by: Opack
signed_at: 2027-01-02
rel_parent: EPIC-73
rel_origin: FEAT-143
rel_depends_on: FEAT-162
spec_reviewed_at: 2027-01-02
---

# FEAT-166 Exporter les tableaux de la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
La page d'`atelier overview` sait trier, filtrer et chercher, mais rien n'en sort : pour donner une liste de chantiers à Claude, la coller dans une note ou une PR, ou l'ouvrir dans un tableur, il faut recopier les lignes à la main. FEAT-143 avait laissé l'export du tableau hors de son périmètre. `atelier overview --json` donne tout le modèle, sans les filtres ni les choix faits dans la page.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Chaque tableau à lignes de la page peut être exporté : « Chantiers », « Suites ouvertes », « Chantiers à l'arrêt », « Sans chantier » et « Relations ».

**Choisir les lignes.** Une case à cocher ouvre chaque ligne.
- Aucune case cochée : l'export prend les lignes affichées, filtres et recherche appliqués.
- Des cases cochées : il ne prend que ces lignes. Une ligne cochée le reste, et part dans l'export, même si un filtre la masque ensuite : une sélection peut ainsi se composer en plusieurs recherches.
- La case de l'en-tête coche ou décoche toutes les lignes affichées, sans toucher aux lignes masquées ; elle est dans un état intermédiaire quand une partie seulement des lignes affichées est cochée.
- Dans tous les cas, les lignes sortent dans l'ordre du tableau, tri compris.

**Choisir les colonnes.** Un bouton « Exporter », au-dessus du tableau, ouvre un menu qui liste ses colonnes, une case par colonne, toutes décochées à l'ouverture de la page.
- Aucune case cochée : l'export prend les colonnes affichées (celles que FEAT-162 n'a pas masquées).
- Des cases cochées : il ne prend que ces colonnes, y compris une colonne masquée dans le tableau.
- Les colonnes sortent dans l'ordre du tableau. La colonne des cases à cocher n'est jamais listée ni exportée.

**Exporter.** Le menu dit ce qui va partir, lignes et colonnes (« 12 lignes affichées, 9 colonnes affichées », « 3 lignes cochées, dont 1 masquée, 2 colonnes cochées ») (SD4) et propose trois actions :
- « Copier en Markdown » : un tableau Markdown, avec ses en-têtes, dans le presse-papiers. Le code en ligne des textes (entre accents graves) reste du code ; `|` est échappé partout, `\` et `<` seulement hors du code, et un saut de ligne devient une espace (SB1) ;
- « Copier les identifiants » : les identifiants des lignes, séparés par une virgule et une espace, sans doublon, sans tenir compte du choix des colonnes. Ce sont les chantiers pour « Chantiers » et « Chantiers à l'arrêt », les références (`FEAT-88/F1`) pour « Suites ouvertes », les chantiers des deux côtés pour « Relations », les hash courts des commits pour « Sans chantier » ;
- « Télécharger en CSV » : un fichier `atelier-<tableau>-<AAAA-MM-JJ>.csv`, daté de la génération de la page, puisque ses données sont de ce jour-là. `<tableau>` vaut `chantiers`, `suites-ouvertes`, `chantiers-a-l-arret`, `sans-chantier` ou `relations` (SD2).

« Tout décocher » vide le choix des lignes et celui des colonnes. Une copie réussie est annoncée dans le menu ; une copie refusée par le navigateur aussi, sans laisser croire qu'elle a eu lieu.

**Contenu des cellules.** Le texte montré par la page, avec ces précisions :

| Cellule | Valeur exportée |
|---|---|
| Favoris | « oui », ou vide |
| Historique | la date de la dernière action, ou vide |
| Documents | les chemins de la revue et du bilan, relatifs à la racine du dépôt des documents : les liens de la page ne valent que depuis son emplacement |
| EPIC, Causes, Documents, Traitée par | les valeurs, séparées par un point-virgule et une espace |
| État, avec un détail de livraison | l'état puis son détail, séparés de la même façon (SD3) |

Sans JavaScript, ni les cases ni le bouton ne sont montrés.

Hors périmètre :
- l'export JSON (`atelier overview --json` existe) et le format `.xlsx` ;
- une option d'export dans la CLI ;
- le graphe des relations, les phrases d'« Incohérences », l'onglet « À propos » et le panneau d'historique d'un chantier ;
- la mémorisation des cases d'une ouverture à l'autre ;
- toute action sur les lignes cochées autre que l'export.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- ADR 0034 : la mise en forme (Markdown, CSV, identifiants) et le menu vont dans des modules de `lib/` sans import, embarqués fonction par fonction ; la mise en forme se teste sous node, sans page.
- ADR 0024 : le modèle ne change pas, donc `schemaVersion` non plus. Une cellule dont le texte ne suffit pas porte sa valeur d'export, écrite au rendu depuis le modèle.
- Les cinq tableaux sortent de `tableHtml` (`overview-page-table.mjs`) et sont animés par `startTable` (`overview-table-script.mjs`) : le mécanisme s'y branche une fois, il ne se recopie pas par tableau. `startTable` lit les cellules par leur rang et relit une ligne à chaque `change` qui en vient : la colonne des cases ne doit décaler ni les tris ni les filtres. La popup (`overview-popup-script.mjs`) lit elle aussi les cellules par leur rang (SD1).
- Dépend de FEAT-162 (brouillon), qui ajoute le menu « Colonnes » à « Chantiers » et « Suites ouvertes » : la notion de colonne affichée vient de lui, et la colonne des cases ne doit pas entrer dans son menu. Les deux menus sont voisins et partagent leurs comportements (ouverture, Échap, clic à l'extérieur).
- FEAT-161 ajoute une colonne « Ordre » et FEAT-92 un onglet « ADR » : une colonne ajoutée est exportée sans code propre, hors valeur d'export particulière ; un tableau ajouté déclare seulement ses identifiants et son nom de fichier (SD6).
- Vérifié le 2027-01-02 dans Chromium, page ouverte en `file://` : le presse-papiers y est disponible (contexte sûr) mais l'écriture peut être refusée par une permission ; le téléchargement d'un fichier fabriqué par la page fonctionne.
- CSV : séparateur « ; » et UTF-8 avec BOM, pour qu'Excel en français l'ouvre en colonnes et avec ses accents ; Google Sheets reconnaît ce séparateur.
- Documentation : `site/reference/commandes.md`, `site/reference/limites.md` si besoin, skill `overview`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné une page dont les cinq tableaux ont des lignes, quand elle s'ouvre, alors chacun a une case par ligne, une case dans l'en-tête et un bouton « Exporter », toutes les cases sont décochées, et les tris, filtres, recherche, compteurs, popup et liens vers une ligne donnent les mêmes résultats qu'avant ce chantier. Un tableau sans ligne n'a pas de bouton.
- [ ] AC-2 : Étant donné un tableau filtré et trié sans case cochée, quand l'utilisateur exporte, alors l'export contient exactement les lignes affichées, dans l'ordre affiché.
- [ ] AC-3 : Étant donné des lignes cochées, quand l'utilisateur exporte, alors l'export ne contient qu'elles, dans l'ordre du tableau, y compris celles qu'un filtre masque depuis, et le menu dit combien sont cochées et combien sont masquées.
- [ ] AC-4 : Étant donné un tableau filtré, quand la case de l'en-tête est cochée puis décochée, alors seules les lignes affichées sont cochées puis décochées ; elle est dans l'état intermédiaire quand une partie des lignes affichées est cochée, et cela se remet à jour quand le filtre change.
- [ ] AC-5 : Étant donné aucune colonne cochée dans le menu, quand l'utilisateur exporte en Markdown ou en CSV, alors l'export a les colonnes affichées du tableau, sans celles que FEAT-162 masque ni celle des cases, sous leurs titres et dans leur ordre, et le menu dit combien de colonnes affichées partent.
- [ ] AC-6 : Étant donné des colonnes cochées dans le menu, dont une masquée dans le tableau, quand l'utilisateur exporte en Markdown ou en CSV, alors l'export a ces colonnes seulement, dans l'ordre du tableau, et le menu dit combien sont cochées.
- [ ] AC-7 : Étant donné des cellules qui contiennent `<ID>` et un antislash hors code, `\b` et `|` dans du code en ligne, `|` hors code et un saut de ligne, quand elles sont copiées en Markdown, alors chaque ligne du tableau a le même nombre de colonnes, `<ID>` et l'antislash hors code sont échappés, `\b` reste tel quel dans son code, chaque `|` est échappé et le saut de ligne est une espace.
- [ ] AC-8 : Étant donné des cellules qui contiennent « ; », des guillemets ou un saut de ligne, quand elles sont exportées en CSV, alors un lecteur CSV réglé sur « ; » rend les valeurs d'origine, à l'apostrophe de l'AC-9 près ; le fichier commence par un BOM UTF-8 et se nomme `atelier-<tableau>-<AAAA-MM-JJ>.csv`, à la date de génération de la page, `<tableau>` ayant la valeur que le §2 donne à chacun des cinq.
- [ ] AC-9 : Étant donné une cellule qui commence par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot, quand elle est exportée en CSV, alors elle est précédée d'une apostrophe, pour qu'un tableur ne l'exécute pas comme une formule.
- [ ] AC-10 : Étant donné chacun des cinq tableaux, quand l'utilisateur copie les identifiants, alors le presse-papiers reçoit ceux que le §2 donne pour ce tableau, séparés par une virgule et une espace, sans doublon, dans l'ordre des lignes, quelles que soient les colonnes cochées.
- [ ] AC-11 : Étant donné des chantiers favori ou non, avec ou sans historique, avec plusieurs EPIC et causes, avec revue et bilan, et clos à la livraison non prouvée, et une suite traitée par plusieurs chantiers, quand ils sont exportés, alors les cellules ont les valeurs du tableau « Contenu des cellules » du §2 ; une étoile changée après l'ouverture est prise en compte.
- [ ] AC-12 : Étant donné un navigateur qui refuse l'écriture dans le presse-papiers, quand l'utilisateur copie, alors le menu dit que la copie a échoué et n'annonce pas de réussite ; une copie réussie est annoncée, avec le nombre de lignes, y compris aux lecteurs d'écran.
- [ ] AC-13 : Étant donné aucune ligne affichée ni cochée, quand le menu est ouvert, alors les trois actions sont inactives.
- [ ] AC-14 : Étant donné des lignes cochées, dont des masquées, et des colonnes cochées, quand « Tout décocher » est activé, alors aucune case n'est plus cochée ; il est inactif quand il n'y a rien à décocher. « Effacer les filtres » et « Effacer les tris » ne décochent rien. Des cases déjà cochées quand le script démarre, parce que le navigateur les a restaurées, sont décochées (SD9).
- [ ] AC-15 : Étant donné le clavier seul, quand l'utilisateur coche des lignes, ouvre le menu, coche des colonnes et exporte, alors tout s'atteint et s'active ; chaque case de colonne nomme sa colonne, chaque case de ligne son chantier, sa suite, son commit (hash court) ou sa relation (les deux chantiers et leur lien), celle de l'en-tête se nomme « Cocher les lignes affichées » (SD8), le bouton annonce si le menu est ouvert, et Échap ferme le menu en rendant le focus au bouton ; un clic à l'extérieur le ferme.
- [ ] AC-16 : Étant donné la page sans JavaScript, quand elle s'affiche, alors ni case ni bouton d'export ne sont montrés.
- [ ] AC-17 : Étant donné la page de ce dépôt ouverte en `file://` dans un navigateur à 1280 px, quand une sélection est copiée en Markdown puis téléchargée en CSV, alors le presse-papiers et le fichier ont le contenu attendu, le menu se lit en entier et le tableau des chantiers ne fait pas défiler la page en largeur (SD5) (vérifié dans un navigateur à la revue).
- [ ] AC-18 : Étant donné le site et la skill `overview`, quand le chantier est clos, alors ils décrivent l'export, le choix des lignes et celui des colonnes (vérifié à la revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : tout se passe dans la page, sans réseau ni écriture dans le dépôt ; les textes venus de git et des documents sont neutralisés dans le CSV (AC-9).
- Performance : cocher, ouvrir le menu et exporter restent sans attente perceptible sur les tableaux de ce dépôt (157 chantiers, 177 suites au 2027-01-02) ; vérifié à la revue.
- Accessibilité : AC-12 et AC-15.
- Données personnelles : l'export de « Sans chantier » porte les noms d'auteurs que la page montre déjà ; aucune adresse mail, le modèle n'en a pas.
- Compatibilité : navigateurs à jour, comme la page ; aucun changement de format lu par atelier.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
