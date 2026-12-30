# Plan : FEAT-151 Onglets, tri et historique par chantier dans la vue d'ensemble

## Approche
<!-- 2 à 5 lignes : la solution retenue. Options écartées et raisons vont dans decisions.md. -->
- **État des suites** : une règle, dans `followUpState` ; les états viennent de `readyOfIndex`, pour la page, `atelier follow-ups` et `atelier close-follow-up`.
- **Tri** : par clé, plus par colonne ; les rangs restent calculés à la génération.
- **Onglets** : des liens vers les sections, l'onglet ouvert se déduisant de l'adresse ; même HTML avec et sans JavaScript.
- **Panneau « Historique »** : un seul élément non modal, avec un bloc par chantier écrit d'avance et masqué.
- **Découpage** : la règle d'état d'abord, seule, car elle touche aussi la CLI ; puis les tableaux ; puis la navigation, l'historique avant les onglets.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
Dans `plugins/atelier/` :
- `lib/follow-ups.mjs`, `lib/relations.mjs`, `lib/overview.mjs`, `types/overview.d.ts` : état des suites, `state` de chaque chantier de `by`, `schemaVersion` 4.
- `lib/cli/follow-ups.mjs` : les deux commandes appellent `readyOfIndex`.
- `lib/overview-page.mjs` et `lib/overview-page-*.mjs` (`table`, `work-items`, `work-items-filters`, `follow-ups`, `history`, `problems`, `popup`, `texts`) : rendu.
- `lib/overview-table-script.mjs` : tri par clé, départage, champ d'origine.
- `lib/overview-tabs-script.mjs`, `lib/overview-history-script.mjs` (nouveaux) : onglets, panneau (ADR 0034).
- Skills `follow-ups`, `overview`, `new`.

Dans `site/` : `reference/commandes.md`, `reference/limites.md`, `reference/mises-a-jour.md`, `fondations/chantier.md`, `cycle/cloture.md`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
En supervision minimal, une tranche sans TDD d'un chantier « tdd: yes » porte sa raison : « TDD : non (raison) ».
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->
1. État des suites dans `follow-ups`, `close-follow-up` et le modèle ; `schemaVersion` 4, annonce, skills `follow-ups` et `new` ; la page n'en reprend que les libellés, avec un filtre limité aux états présents — AC couverts : AC-13, AC-14, AC-15, AC-16, AC-17 — TDD : oui
2. Tableaux : tri par clé (N° et ID, EPIC puis lot), centrage, majuscules de la popup ; suites avec pastilles, chantier sans branche, « clos le » sous l'origine et champ « Chantier d'origine » — AC couverts : AC-10, AC-11, AC-12, AC-17, AC-18, AC-19, AC-20, AC-21, AC-23, AC-25, AC-26, AC-27, AC-30 — TDD : oui
3. Navigation : colonne et panneau « Historique » à la place de la section, période au-dessus du tableau, « Sans chantier » dans « Incohérences », onglets et bandeau — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-22, AC-23, AC-24, AC-28, AC-29, AC-31, AC-32, AC-33, AC-34, AC-35, AC-36, AC-37, AC-38, AC-39, AC-40, AC-41, AC-42, AC-43, AC-44, AC-45, AC-46, AC-47, AC-48, AC-49, AC-50, AC-51, AC-52, AC-53, AC-54, AC-55, AC-56, AC-57 — TDD : oui

## Ajustements de la revue du chantier
Menés pendant cette revue (RD9 à RD13), sans tranche de plus : atelier ne sait pas en rouvrir une après la dernière. Tests rouverts, code, puis revue 2 du chantier. Leurs critères (AC-24 à AC-57) sont inscrits aux tranches 2 et 3, dont ils retouchent le livrable, car `check-plan` exige une tranche pour chacun.
- Onglet « À propos » ; avertissement d'une page incomplète au-dessus de chaque section : AC-1, AC-22, AC-24.
- Suites : couleur des lignes, lien et popup sur la partie chantier de l'identifiant, colonne « Créée le » : AC-10, AC-18, AC-25, AC-26.
- Commits sans chantier, listés par jour : `lib/history.mjs`, `types/overview.d.ts` et le rendu : AC-8, AC-23.
- Relations en tableau : nouveau module `lib/overview-page-relations.mjs` : AC-10, AC-27.
- Seconde série (RD15 à RD19) : titres d'onglet visibles sans JavaScript seulement ; panneau fermé au clic en dehors ; tableaux « Sans chantier » (type par ligne) et « Chantiers signés » ; réservation d'un chantier connu dans son historique ; liste déroulante propre à la page pour le champ de chantier, dans un nouveau module `lib/overview-choices-script.mjs` : AC-1, AC-7, AC-8, AC-20, AC-22, AC-24, AC-27 à AC-30.
- Troisième série (RD23 à RD25) : une couleur par type ; saisie en forme d'identifiant exacte dans le tableau, la liste du champ proposant toujours ce qui commence ainsi ; rattachement par `[<ID>]` en tête de message après `commitFormat` : AC-20, AC-27, AC-28, AC-31.
- Quatrième série (RD27 à RD32) : pastilles à choix multiple, au nombre calculé par le script, à la place des listes « État », « Type » et « Relation » ; champ « Chantier » du tableau des chantiers ; retrait de « Travaux en cours » sans limite et de « Montrer les clos » ; autres commits du panneau en tableau déplié ; flèche dans le champ ; colonnes centrées : AC-7, AC-17, AC-21, AC-27, AC-28, AC-30, AC-32 à AC-36.
- Cinquième série (RD35 à RD41) : colonne « Traitée par » des suites ; champ « EPIC » sur le modèle du champ de chantier, `·` dans les listes ; champs dans l'en-tête, sous un bouton de filtre ; colonne « Documents » (clé `documents` des chantiers du modèle, chemins relatifs à la page) ; provenance d'une branche au survol ; période de 90 jours, `historyDays`, lue dans l'en-tête ; favoris du tableau des chantiers, dans le stockage du navigateur : AC-8, AC-9, AC-17, AC-21, AC-37 à AC-44.
- Sixième série (RD48 à RD53) : colonne « Favoris » triable ; croix des champs ; lien « Effacer les critères ci-dessus » ; marque d'un filtre actif ; badge des pastilles ; sous-onglets d'« Incohérences », dont le tableau des chantiers à l'arrêt passe par la brique commune des tableaux : AC-8, AC-20, AC-28, AC-32, AC-39, AC-42 à AC-50.
- Septième série (RD56 à RD65) : badges, centrages et fond des en-têtes ; ordre « ID », « N° » et bouton de filtre sous le titre ; sous-titres des sous-onglets ; tri par favoris suivi aussitôt ; « À propos » en tableau ; couleurs des relations, graphe compris ; lien « Effacer les tris » ; colonnes « Historique » et « Causes » : AC-10, AC-21, AC-24, AC-32, AC-39, AC-42, AC-44, AC-45, AC-47 à AC-49, AC-51 à AC-54.
- Huitième série (RD67 à RD69) : pastille « Ouverts » choisie à l'ouverture ; boutons de filtre de « Causes » et « Traitée par » ; en-têtes et « Documents » centrés : AC-21, AC-32, AC-34, AC-36, AC-38, AC-39, AC-44, AC-47, AC-55.
- Neuvième série (RD70 à RD74) : « Ouverts » cumulable avec les états clos, dans un cadre avec les états qu'elle réunit ; tri de « Causes » par ID et numéro ; filtres d'en-tête des relations ; tri de « Type » et d'« Auteur », filtre d'« Auteur » : AC-27, AC-32, AC-36, AC-37, AC-39, AC-56, AC-57.
- Documentation : skill `overview`, `site/reference/` (commandes, limites, mises à jour).

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier (migration, renommage, forme retirée, valeurs d'avant un REF) et qui ne se réécrivent pas en invariant durable : retirés de la suite avant la revue de la dernière tranche qui livre du code. « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` — écrite en tranche N, retirée en tranche M -->
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Une suite fermée à tort sort de la liste : relire `followUpState` et `closeRefusal` ligne à ligne.
- Chantier citeur sans version montrée (supprimé du disque) : il ne reprend rien ; ni plantage, ni `state` absent.
- Texte placé dans un attribut (`aria-label`, `option`) : par `e`, jamais par `link`.
- Tests figés de FEAT-143 et des suites à adapter (un bouton par en-tête, `schemaVersion`, modèles sans états) : chaque assertion changée est inscrite au journal.
- Style global `button[aria-pressed=true]` : l'exclure des en-têtes.
- Ordre des écouteurs : les onglets avant les tableaux, sinon la ligne est amenée à l'écran dans une section masquée ; le panneau lit l'état de la popup avant qu'Échap ne la ferme. Un test chacun.
- `atelier-relations` est déjà un `id` : préfixe `atelier-section-` pour les sections.
- `helpers-overview-dom.mjs` et `overview-page-work-items.test.mjs` frôlent 400 lignes : scinder.
- Affichage des suggestions selon les navigateurs ; AC-2 et AC-21 : à regarder dans un navigateur à la revue.
- Conflits de fusion possibles avec FEAT-117 et FEAT-92.
