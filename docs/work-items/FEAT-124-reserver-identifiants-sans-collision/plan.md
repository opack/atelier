# Plan : FEAT-124 Réserver identifiants et numéros d'ADR sans collision entre développeurs

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Les règles sont fixées par les ADR 0053 et 0054 ; la CLI porte toutes les décisions (ADR 0026), les skills enchaînent fetch, commit, push et suppression avec les valeurs qu'elle rend.
- `atelier reserve <ID>` : commit vide (`git commit --allow-empty --only`, index intact), sujet construit par la CLI (description `reserve`) ; en compagnon, format par défaut et push par la commande. Refus en HEAD détaché et sur la branche par défaut.
- Vérification d'un identifiant : la réservation R doit être `HEAD` (sinon refus, code 1) ; les branches qui contiennent `HEAD` sont écartées (branche courante, sa distante quel que soit son nom, branches qui en partent) ; porteurs = sujets de commit hors ancêtres de `HEAD` et noms de branche, comparés par numéro. Sortie `--json` : verdict, porteurs, délai (`retryDelay(draw)`, 1 à 5 s), étape suivante selon `--attempt` (borne 3) ; codes 0 libre, 2 porté ailleurs, 1 impossible.
- Identifiant fourni : contrôle préalable contre toutes les sources de `next-id`, source nommée.
- Lâcher : plan de suppression rendu seulement si le nom de la branche porte le numéro, qu'elle n'est ni la branche par défaut ni une branche d'intégration, qu'elle ne contient que R et que R est `HEAD` ; retour `@{-1}` ; distante supprimée seulement si elle pointe sur R, avec `--force-with-lease`.
- ADR : `atelier adr check NNNN` réutilise `conflictingAdrPaths` ; `otherBranchesPaths` rend aussi les refs ; en compagnon, « non vérifié ». ADR lâché : suppression commitée par `commit-docs` et poussée avant le délai.
- `check-commits` tolère un commit de réservation lâché (`isReservationSubject`). `ADR_CREATION_RECIPE` décrit la nouvelle recette.


## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- plugins/atelier/lib/identifiers-reservation.mjs (nouveau, pur) : porteurs, `retryDelay`, borne et étape suivante, plan de lâcher, sources d'un identifiant fourni ; module à part pour éviter le cycle `identifiers.mjs` ↔ `conventions.mjs`.
- plugins/atelier/lib/conventions.mjs : description de réservation, `isReservationSubject`.
- plugins/atelier/lib/adr.mjs : `ADR_CREATION_RECIPE`.
- plugins/atelier/lib/cli/identifiers-reservation.mjs (nouveau) : `reserve`, vérification, identifiant fourni.
- plugins/atelier/lib/cli/identifiers.mjs : sources typées de `collectUsedIdentifiers`.
- plugins/atelier/lib/cli/adr.mjs : `adr check`, `otherBranchesPaths` avec refs, factorisation avec `adr accept --check`.
- plugins/atelier/lib/cli/conventions.mjs : tolérance dans `check-commits`.
- plugins/atelier/lib/cli/commit-docs.mjs : export de `pushCompanion`.
- plugins/atelier/lib/cli.mjs : table des commandes.
- plugins/atelier/skills/new, plan (§5 étape 4), adr, review, close, sign ; plugins/atelier/templates/decisions.md.
- site/fondations/chantier.md, site/reference/limites.md, site/reference/commandes.md, site/cycle/conception.md, site/cycle/intention.md, site/projet/pret-pour-ia.md, site/projet/compagnon.md.
- plugins/atelier/test/identifiers-reservation.test.mjs (scindé au-delà de 400 lignes), adr-check.test.mjs, conventions-commits.test.mjs, commit-docs-moved.test.mjs, helpers-adr.mjs, docs-adr.test.mjs.


## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->
1. `atelier reserve` et tolérance de `check-commits` — AC couverts : AC-16, AC-13 — TDD : oui
2. Vérification des porteurs d'un identifiant, délai et borne des tentatives — AC couverts : AC-2, AC-3, AC-4, AC-5, AC-8, AC-17 — TDD : oui
3. Plan de lâcher et contrôle d'un identifiant fourni — AC couverts : AC-7, AC-15 — TDD : oui
4. `atelier adr check`, recette dans `lib/`, suppression d'un ADR par `commit-docs` — AC couverts : AC-6, AC-8 — TDD : oui
5. Skill `/atelier:new` : questions d'abord, réservation, vérification, lâcher, identifiant fourni, cas sans réservation, cloud, compagnon — AC couverts : AC-1, AC-9, AC-10, AC-11, AC-12, AC-13 — TDD : non
6. Recette ADR, skills qui y renvoient, template `decisions.md`, site — AC couverts : AC-9, AC-11, AC-13, AC-14 — TDD : non


## Risques et points d'attention
<!-- - risque : parade -->
- Supprimer la branche d'un autre (même nom, push refusé ; branche de session qui ne contient que R) : les quatre conditions du plan de lâcher, distante seulement si elle pointe sur R, `--force-with-lease` ; tranche 3 relue ligne à ligne.
- Faux « libre » quand `HEAD` n'est pas la réservation : refus, code 1, testé.
- Cycle d'import : nouveau module pur.
- Régression d'`adr accept --check` après la refonte d'`otherBranchesPaths` : `adr-accept.test.mjs` en référence.
- Commit vide qui embarque l'index : `--only`, testé avec un fichier indexé.
- Hooks git de l'utilisateur sur le commit vide : relayer le message de git.
- Fenêtre sans interaction entre `next-id` et la vérification : point de revue explicite des tranches 5 et 6.
- Durée de la suite (deux clones) : un seul montage par fichier de test.
- `sleep` décimal sous Windows : arrondir s'il le faut.

