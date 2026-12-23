# Plan : FIX-123 atelier use récupère le remote quand le chantier est introuvable

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
La décision pure demande la récupération : appelées avec `fetched: null`, `decideUse` et `decideMove` rendent `{ fetch: { branch } }` sur un chemin introuvable au lieu de refuser ; la CLI récupère alors le remote une fois, relit les faits de git, vide le cache de la ref de base et rappelle la décision avec l'issue (`done`, `failed`, `timeout`, `no-remote`, `remote-unchosen`), qui ne redemande jamais de récupération. La règle « avant tout refus introuvable » se garantit ainsi au même endroit que les refus, testée en fonctions pures. Écarté : un prédicat `needsFetch` appelé avant la décision, qui recopierait ses conditions.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/remote.mjs` : `fetchPlan` (arguments `fetch --quiet --no-prune <remote>` et délai, ou refus de la règle du remote), `fetchFailure` (délai dépassé ou erreur de git, identifiants masqués), `FETCH_LIMIT_MS` (60 s).
- `plugins/atelier/lib/pointer-fetch.mjs` (nouveau ; `pointer.mjs` est à 399 lignes) : refus introuvables après récupération, conseil `--unshallow` (`shallowAdvice`, texte propre aux refus de `use` et `move`, RD3).
- `plugins/atelier/lib/pointer.mjs`, `lib/pointer-move.mjs`, `lib/pointer-companion.mjs` : demande de récupération, paramètre `shallow` (lu par la CLI) des refus fondés sur un test d'ancêtre, conseil ajouté par les appelants de `companionDivergedRefusal` (OD3).
- `plugins/atelier/lib/cli/remote.mjs` : `fetchRemote(root, remote)` par `runGit` et `remoteEnv` (sans invite, délai).
- `plugins/atelier/lib/cli/pointer-fetch.mjs` (nouveau) : boucle décider, récupérer, relire, redécider, commune à `use` et `move`.
- `plugins/atelier/lib/cli/pointer-use.mjs`, `lib/cli/pointer-move.mjs` : relecture des faits après récupération.
- `plugins/atelier/skills/use/SKILL.md`, `skills/move/SKILL.md` : la commande peut récupérer le remote, jusqu'à 60 s.
- `site/reference/commandes.md`, `site/reference/limites.md`, `site/projet/compagnon.md` : récupération sur le chemin introuvable, clone `--single-branch`, clone superficiel.
- Tests : `test/pointer-use-fetch.test.mjs`, `test/pointer-move-fetch.test.mjs`, `test/pointer-companion-fetch.test.mjs` (nouveaux), `test/remote.test.mjs` ; `test/pointer-use-guards.test.mjs` (`[FEAT-119 AC-12]`, rouvert).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Socle de la récupération et `use` (X inconnu, branche officielle introuvable, `--here`, sans remote ou plusieurs remotes, compagnon), réouverture de `[FEAT-119 AC-12]` — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10 — TDD : oui
2. `move` (chemin introuvable, cible absente), conseil `--unshallow` sur un clone superficiel, skills et site — AC couverts : AC-11, AC-12, AC-13, AC-14 — TDD : oui

## Risques et points d'attention
<!-- - risque : parade -->
- `repositoryWithOrigin()` (`test/helpers-pointer.mjs`) fait de `origin` le dépôt lui-même : les tests de FEAT-119 qui passent par un chemin introuvable vont récupérer depuis lui-même et peuvent changer de scénario sans le dire. Parade : toute la suite `pointer-*` lancée dès la tranche 1, chaque test touché rouvert explicitement et noté dans `decisions.md` ; au besoin, une variante de l'aide avec un `origin` nu distinct.
- Identifiants dans l'erreur de git citée (jeton dans l'URL en cloud) : passer le message par `maskedAddress`. Relu ligne à ligne.
- Cache de la ref de base pour tout l'appel (`cli/identifiers.mjs`) : `clearBaseRefCache()` après la récupération, testé sur `use --here`.
- Double récupération ou boucle : un seul rappel de la décision ; un test pur garde qu'une décision avec `fetched` rempli ne redemande jamais de récupération.
- Aucune récupération du compagnon (ADR 0018) : relu ligne à ligne.
- Durée de la suite (CI Windows) : chaque test du chemin introuvable ajoute un fetch local ; à surveiller avec `npm run measure:tests`.
- Tests « aucune récupération » (AC-7, AC-10) : un dépôt nu `origin` porte une branche témoin non récupérée ; on vérifie que sa ref distante n'existe toujours pas, sans espion.
