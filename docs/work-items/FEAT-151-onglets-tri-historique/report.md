# Bilan : FEAT-151 Onglets, tri et historique par chantier dans la vue d'ensemble

## 1. Résumé
La page de `/atelier:overview` se lit par onglets, sous un bandeau toujours visible. Ses tableaux se filtrent par pastilles à choix multiple et par des champs dans les en-têtes, et l'historique d'un chantier s'ouvre depuis sa ligne.
L'état d'une suite devient celui du chantier qui la reprend, dans la page comme dans `atelier follow-ups`.
Les 57 critères sont livrés, en trois tranches puis neuf séries d'ajustements demandées par l'utilisateur à la revue du chantier. Rupture annoncée sur le site : `schemaVersion` passe à 4 et l'état des suites change de sens dans les deux JSON.

## 2. Livré vs spécifié
Les tests sont dans `plugins/atelier/test/` et portent l'étiquette du critère.

| Critère | Statut | Test |
|---|---|---|
| AC-1, onglets au clic et au clavier | Livré | `overview-page-tabs` |
| AC-2, bandeau toujours visible | Livré | aucun test : vérifié dans Chromium |
| AC-3, lien vers la ligne d'un autre onglet | Livré | `overview-page-favorites`, `overview-page-follow-link` |
| AC-4, onglet gardé au rechargement | Livré | `overview-page-tabs` |
| AC-5, section non disponible | Livré | `overview-page-tabs` |
| AC-6, colonne et bouton « Historique » | Livré | `overview-page-history-panel` |
| AC-7, panneau « Historique » | Livré | `overview-page-history-panel`, `overview-page-history` |
| AC-8, débrayages et commits sans chantier | Livré | `overview-contract`, `overview-page-history`, `overview-page-unattached` |
| AC-9, historique incomplet ou sans fusions | Livré | `overview-page-history` |
| AC-10, tri par numéro ou par ID | Livré | `overview-page-follow-ups-sort`, `overview-page-problems`, `overview-page-relations`, `overview-page-work-items-sort` |
| AC-11, tri par EPIC et par lot | Livré | `overview-page-follow-ups-sort`, `overview-page-work-items-sort` |
| AC-12, tri par état | Livré | `overview-page-follow-ups-sort` |
| AC-13, état d'une suite, dans les deux commandes | Livré | `follow-ups-command`, `follow-ups`, `overview-contract`, `overview-follow-ups` |
| AC-14, suite reprise par un chantier fini, avant et après sa fusion | Livré | `follow-ups-command` |
| AC-15, suite dont le chantier est abandonné, fermeture à la main | Livré | `follow-ups-close-command`, `follow-ups-close`, `follow-ups-command`, `follow-ups` |
| AC-16, suite depuis une branche en retard | Livré | `follow-ups-command` |
| AC-17, « État » et « Traitée par » des suites | Livré | `overview-page-follow-ups-filters`, `overview-page-follow-ups-table` |
| AC-18, colonne « Créée le » | Livré | `overview-page-follow-ups-sort` |
| AC-19, majuscules de la popup | Livré | `overview-page-popup` |
| AC-20, recherche par chantier d'origine | Livré | `overview-page-follow-ups-filters` |
| AC-21, centrages | Livré | `overview-page-history-panel`, `overview-page-table` ; rendu vérifié dans Chromium |
| AC-22, page sans JavaScript | Livré | `overview-page-tabs` |
| AC-23, textes piégés | Livré | `overview-page-follow-ups-filters`, `overview-page-follow-ups-table`, `overview-page-history-panel`, `overview-page-relations`, `overview-page-unattached` |
| AC-24, onglet « À propos » | Livré | `overview-page-tabs` |
| AC-25, couleur des lignes des suites | Livré | `overview-page-follow-ups-table` ; rendu vérifié dans Chromium |
| AC-26, lien sur l'origine d'une suite | Livré | `overview-page-popup-opening` |
| AC-27, tableau des relations | Livré | `overview-page-relations` |
| AC-28, types des commits sans chantier | Livré | `history-command`, `overview-contract`, `overview-page-unattached` |
| AC-29, réservation rattachée à son chantier | Livré | `history-command` |
| AC-30, liste des champs | Livré | `overview-page-choices` ; rendu vérifié dans Chromium |
| AC-31, commits hors de `commitFormat` | Livré | `history-command` |
| AC-32, pastilles à choix multiple | Livré | `overview-page-open-counter`, `overview-page-table` |
| AC-33, nombres des pastilles | Livré | `overview-page-open-counter`, `overview-page-table` |
| AC-34, champ « Chantier » du tableau des chantiers | Livré | `overview-page-choices`, `overview-page-follow-link`, `overview-page-open-counter`, `overview-page-work-items-filters` |
| AC-35, « Travaux en cours » si `wipLimit` | Livré | `overview-page-work-items` |
| AC-36, pastille « Ouverts » | Livré | `overview-page-follow-link`, `overview-page-open-counter`, `overview-page-table`, `overview-page-work-items-filters` |
| AC-37, tri de « Traitée par » et de « Causes » | Livré | `overview-page-follow-ups-sort`, `overview-page-work-items-sort` |
| AC-38, champ « EPIC » | Livré | `overview-page-choices`, `overview-page-epic-field` |
| AC-39, filtres dans les en-têtes | Livré | `overview-page-column-filters`, `overview-page-problems` |
| AC-40, liens « Revue » et « Bilan » | Livré | `overview-documents-command` |
| AC-41, provenance d'une branche au survol | Livré | `overview-page-work-items-branch` |
| AC-42, période réglable, `historyDays` | Livré | `history-command`, `overview-page-history` |
| AC-43, favoris conservés | Livré | `overview-page-favorites` |
| AC-44, pastille « Favoris » | Livré | `overview-page-favorites` |
| AC-45, tri par favoris | Livré | `overview-page-favorites` |
| AC-46, croix qui vide un champ | Livré | `overview-page-choices` |
| AC-47, « Effacer les filtres » | Livré | `overview-page-open-counter`, `overview-page-table` |
| AC-48, badge du nombre | Livré | `overview-page-table` ; rendu vérifié dans Chromium |
| AC-49, sous-onglets d'« Incohérences » | Livré | `overview-page-problems`, `overview-page-tabs` |
| AC-50, chantiers à l'arrêt | Livré | `overview-page-problems` |
| AC-51, « Effacer les tris » | Livré | `overview-page-column-filters`, `overview-page-table` |
| AC-52, couleur des relations | Livré | `overview-graph`, `overview-page-relations` |
| AC-53, en-têtes, entonnoirs et liens alignés | Livré | aucun test : vérifié dans Chromium |
| AC-54, une cause par ligne | Livré | `overview-page-popup`, `overview-page-work-items-causes` |
| AC-55, filtres de « Causes » et de « Traitée par » | Livré | `overview-page-cited-fields` |
| AC-56, cadre d'« Ouverts » | Livré | `overview-page-open-counter` ; rendu vérifié dans Chromium |
| AC-57, tri et filtre de « Sans chantier » | Livré | `overview-page-unattached` |

Écarts :
- La spec signée comptait 23 critères ; les 34 autres viennent des amendements, tous acceptés par l'utilisateur et datés dans la spec.
- EPIC-73, AC-2, demande une « liste texte » des relations : c'est désormais un tableau, qui porte les mêmes informations (source, relation, cible) et se lit sans JavaScript. À dire au bilan de l'EPIC.

Mesures, sur les 148 chantiers de ce dépôt, dans Chromium :
- page de 1,35 Mo, 169 Ko compressée ; écrite en 1,3 s environ ;
- toutes lignes montrées : tri de 28 à 48 ms, recherche 12 ms, changement d'onglet 3 ms au plus.

Documents au-dessus de leur seuil :
- `spec.md` : 9 906 mots pour 1 350, parce que neuf amendements ont porté les critères de 23 à 57, chacun daté et motivé.
- `plan.md` : 1 243 mots pour 500, parce qu'il décrit trois tranches et les neuf séries d'ajustements.
- `decisions.md` : 9 078 mots pour 1 000, parce qu'en supervision minimale chaque choix de l'IA s'y consigne, à chaque série.
- `review.md` : 4 168 mots pour 800, parce qu'il garde trois revues de tranche et dix du chantier, avec le traitement de chaque point.
- `report.md` : environ 2 900 mots pour 800, parce qu'il liste 57 critères et 53 points de revue, une ligne chacun.

## 3. Choix techniques
- État d'une suite jugé dans la version montrée de chaque chantier, fermeture à la main comprise : ADR 0077.
- Onglet ouvert déduit de l'adresse, par des liens vers les sections : la page reste lisible sans JavaScript (`decisions.md`, 2026-12-28).
- Panneau « Historique » unique, dont tout le contenu est écrit à la génération : l'échappement ne se fait qu'à un endroit (`decisions.md`, 2026-12-28).
- Une seule brique de pastilles et une seule brique de champ pour tous les tableaux (`decisions.md`, 2026-12-30, quatrième et cinquième séries).
- « Ouverts » est une pastille visible, exclusive des seuls états qu'elle réunit : aucun filtre n'agit sans se montrer (`decisions.md`, 2026-12-30, huitième et neuvième séries).
- Favoris gardés dans le navigateur, une clé par emplacement de page (`decisions.md`, 2026-12-30, forme des favoris).
- L'historique rattache aussi un commit par son seul `[<ID>]` de tête, sans toucher à la règle des contrôles de commit (`decisions.md`, 2026-12-30, troisième série).

## 4. Éléments de code principaux
Dans `plugins/atelier/lib/`, à lire dans cet ordre :
- `follow-ups.mjs` : `followUpState`, l'état d'une suite ; `history.mjs` : les commits par chantier et sans chantier ;
- `overview.mjs` : le modèle ; contrat dans `types/overview.d.ts` ;
- `overview-page.mjs` : le bandeau, les onglets et l'assemblage des sections ;
- `overview-page-table.mjs` : pastilles, champs, tris et en-têtes, communs à tous les tableaux ;
- `overview-page-work-items.mjs`, `overview-page-work-items-filters.mjs`, `overview-page-follow-ups.mjs`, `overview-page-halted.mjs`, `overview-page-unattached.mjs`, `overview-page-relations.mjs` : un tableau chacun ;
- dans la page : `overview-rows-script.mjs` (filtrage et tri, fonctions pures), `overview-table-script.mjs` (tableau vivant), `overview-tabs-script.mjs`, `overview-choices-script.mjs` (listes des champs), `overview-column-filters-script.mjs`, `overview-favorites-script.mjs`, `overview-history-script.mjs` (panneau).

## 5. Dette assumée
- Page vérifiée dans Chromium seulement : Firefox, Safari et le navigateur intégré à Claude Code ne l'ont pas été, conservation des favoris comprise. L'essai est déjà une suite ouverte, FEAT-143/F4.
- Les favoris vivent dans le navigateur : ils ne suivent ni un autre poste, ni une page déplacée, limite acceptée par l'utilisateur.
- L'onglet « Relations » déborde en largeur à cause du graphe, jusqu'à FEAT-117 ; sous 1280 px environ, le tableau des chantiers défile aussi, et à 360 px des listes dépassent.
- Au clavier, le focus revient au corps de la page après un lien d'effacement, et un cadre de filtre reste ouvert si l'on en sort par Tab.
- Sous le tri par favoris, une ligne replacée peut quitter l'écran.
- La provenance d'une branche ne se lit qu'au survol, pas au clavier.
- En couleurs forcées, la flèche de tri est un carré plein, et le cadre d'« Ouverts » n'est pas plus marqué quand elle est choisie.
- Une page copiée ailleurs perd ses liens « Revue » et « Bilan » ; écrite hors du dépôt par `--html`, elle y porte le chemin du dossier personnel.
- `overview-page-table.test.mjs` est à 400 lignes juste : le prochain chantier qui le complète le scinde.

## 6. Suites
- F1 : amender FEAT-117 avant de le reprendre : sa spec garde une « liste texte » inchangée, devenue un tableau, et les traits du graphe ont déjà la couleur de leur relation.
- F2 : `/atelier:overview --watch`, qui régénère la page quand les chantiers changent, retenu par l'utilisateur. Demande d'abord d'amender EPIC-73, qui exclut tout rafraîchissement automatique.
- F3 : choisir la base des liens « Revue » et « Bilan » dans la page publiée (FEAT-93) : ils sont relatifs à l'emplacement du fichier et n'y mèneraient nulle part.

## 7. Verdict de revue
Points et traitements : `review.md`. Ceux qui ont amendé la spec viennent tous de l'utilisateur, sauf RD15, relevé à la revue et accepté par lui.

- RD3 accepté en exception : commit f894812 au nom d'EPIC-73 et non de FEAT-151 (il nomme le document amendé, et le réécrire demanderait un push forcé)
- RD6 écarté : deux protections contre un bandeau ou un panneau absent, jugées sans cas réel (deux tests lancent le script sans ces éléments, voir decisions.md)
- RD9 a amendé la spec (AC-1, AC-22, AC-24) : l'en-tête de la page se répète au-dessus de chaque section
- RD10 a amendé la spec (AC-25) : les lignes des suites n'ont pas la couleur de leur état
- RD11 a amendé la spec (AC-10, AC-18, AC-26) : « Chantier d'origine » répète l'identifiant de la suite
- RD12 a amendé la spec (AC-8, AC-23) : les commits sans chantier sont comptés, pas montrés
- RD13 a amendé la spec (AC-10, AC-27) : la liste à puces des relations est trop longue
- RD15 a amendé la spec (AC-8, AC-28, AC-29) : les réservations de numéros d'atelier noient les commits sans chantier (37 sur 54)
- RD16 a amendé la spec (AC-1, AC-22, AC-24) : titres en double : « Vue d'ensemble » dans « À propos », et celui de chaque onglet
- RD17 a amendé la spec (AC-7) : le panneau « Historique » ne se ferme pas au clic en dehors
- RD18 a amendé la spec (AC-8, AC-28) : « Incohérences » en puces plutôt qu'en tableaux
- RD19 a amendé la spec (AC-20, AC-27, AC-30) : le champ de chantier n'ouvre pas sa liste dans tous les navigateurs, et un identifiant incomplet vide le tableau
- RD23 a amendé la spec (AC-31) : commits qui nomment leur chantier hors de `commitFormat` montrés « Hors chantier » (7 sur 9)
- RD24 a amendé la spec (AC-28) : même couleur pour plusieurs types de « Sans chantier »
- RD25 a amendé la spec (AC-20, AC-27) : « feat-11 » montre aussi FEAT-111 dans le tableau
- RD27 a amendé la spec (AC-17, AC-27, AC-28, AC-32, AC-33) : filtres « État », « Type » et « Relation » en listes à une seule valeur
- RD28 a amendé la spec (AC-34) : pas de champ « Chantier » dans le tableau des chantiers
- RD29 a amendé la spec (AC-35, AC-36) : « Travaux en cours » et « Montrer les clos » font doublon avec les pastilles
- RD30 a amendé la spec (AC-7) : panneau « Historique » : autres commits repliés, en puces
- RD31 a amendé la spec (AC-30) : flèche du champ de chantier à côté du champ
- RD32 a amendé la spec (AC-21) : colonnes courtes à centrer dans les suites, les incohérences et les relations
- RD35 a amendé la spec (AC-17, AC-21, AC-37) : l'état d'une suite et le chantier qui la reprend partagent une colonne
- RD36 a amendé la spec (AC-38) : liste « EPIC » ingérable à terme ; identifiant et titre mal séparés dans la liste d'un champ
- RD37 a amendé la spec (AC-39) : champs « Chantier » et « EPIC » à placer dans l'en-tête de leur colonne
- RD38 a amendé la spec (AC-40) : revue et bilan d'un chantier inaccessibles depuis la page
- RD39 a amendé la spec (AC-41) : la provenance d'une branche encombre sa colonne
- RD40 a amendé la spec (AC-8, AC-9, AC-42 ; EPIC-73 amendé) : période de 30 jours trop courte, non réglable, dite en haut de la page
- RD41 a amendé la spec (AC-43, AC-44) : suivre quelques chantiers demande de les rechercher un par un : favoris
- RD45 accepté en exception : commit 2b3ffb4 au nom d'EPIC-73 et non de FEAT-151 (même cas que RD3)
- RD48 a amendé la spec (AC-43, AC-45) : favoris : pas de tri, étoile trop petite et de couleur terne
- RD49 a amendé la spec (AC-46) : aucun moyen de vider un champ de chantier ou d'EPIC d'un clic
- RD50 a amendé la spec (AC-20, AC-32, AC-39, AC-44, AC-47) : « Réinitialiser » semble ne valoir que pour la recherche, et efface aussi les filtres des colonnes
- RD51 a amendé la spec (AC-39) : bouton d'un filtre actif rempli de noir
- RD52 a amendé la spec (AC-48) : dans une pastille, le nombre se lit comme la suite du libellé
- RD53 a amendé la spec (AC-8, AC-28, AC-42, AC-49, AC-50) : « Incohérences » mêle chantiers à l'arrêt, chantiers qui avancent et commits sans chantier
- RD56 a amendé la spec (AC-48, AC-53) : un badge grisé, décentré, et des entonnoirs décentrés
- RD57 a amendé la spec (AC-10, AC-39) : « N° » précède « ID », et le bouton de filtre d'EPIC est à côté du titre
- RD58 a amendé la spec (AC-49) : la phrase d'un sous-onglet ne se lit pas comme son sous-titre
- RD59 a amendé la spec (AC-45) : sous le tri par favoris, une étoile cliquée ne déplace pas sa ligne
- RD60 a amendé la spec (AC-24) : « À propos » aligne des phrases au lieu d'un tableau
- RD61 a amendé la spec (AC-53) : les en-têtes se confondent avec les lignes blanches
- RD62 a amendé la spec (AC-52) : les relations n'ont pas de couleur
- RD63 a amendé la spec (AC-32, AC-44, AC-47, AC-51) : rien n'efface d'un coup les tris et filtres des colonnes
- RD64 a amendé la spec (AC-21, AC-42) : colonne « Historique » : période peu claire, contenu non centré
- RD65 a amendé la spec (AC-54) : les puces alourdissent la colonne « Causes »
- RD67 a amendé la spec (AC-32, AC-34, AC-36, AC-38, AC-44, AC-47) : à l'ouverture, les chantiers clos sont masqués sans qu'aucune pastille ne le montre
- RD68 a amendé la spec (AC-55) : « Causes » et « Traitée par » citent des chantiers sans pouvoir être filtrées
- RD69 a amendé la spec (AC-21) : en-têtes de colonne et liens de « Documents » non centrés
- RD70 a amendé la spec (AC-32, AC-36) : « Ouverts » et « Livré » ne peuvent pas se choisir ensemble
- RD71 a amendé la spec (AC-56) : rien ne montre quels états « Ouverts » réunit
- RD72 a amendé la spec (AC-37) : « Causes » ne se trie ni par ID ni par numéro
- RD73 a amendé la spec (AC-27, AC-39) : « Chantier » et « Chantier lié » des relations sans filtre d'en-tête
- RD74 a amendé la spec (AC-57) : « Type » et « Auteur » de « Sans chantier » sans tri, « Auteur » sans filtre

- Verdict :
- Validé par :
- Date :
