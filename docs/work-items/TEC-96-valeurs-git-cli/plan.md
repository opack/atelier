# Plan : TEC-96 Valeurs git des skills et du reviewer rendues par la CLI

## Approche
Une seule règle choisit le remote et la branche par défaut : un nouveau domaine `remote` (`lib/remote.mjs`, pur, qui reprend `pushRemote` : remote suivi, sinon `origin`, sinon l'unique ; `lib/cli/remote.mjs` pour les lectures de git). Tout ce qui lit un remote passe par elle (`REMOTE`, `integrationRefs`, `BASE_REF_CANDIDATES`, `defaultBranchName`, `referenceBranchRef`, `pushCompanion`, messages de `integrationAction` et de `ready.mjs`). Chaque groupe de recettes de l'inventaire devient ensuite une sortie `--json` d'une commande rangée par usage, que la skill ou l'agent lit sans rien déduire de git : `atelier remote --json`, `atelier base` étendu, `atelier review-measures --json`. Écarté : une commande fourre-tout (quatre domaines dans un module, vite au-delà de 400 lignes) et le passage par `status` (`lib/cli/next-step.mjs`, déjà chargé, touché par TEC-101 et TEC-105).

## Fichiers et couches touchés
- `lib/remote.mjs` (nouveau) : règle du remote et de la branche par défaut, pure.
- `lib/cli/remote.mjs` (nouveau) : lectures de git (remotes, suivi, refs) et commande `atelier remote`.
- `lib/integration.mjs`, `lib/commit-docs.mjs` : remote passé aux messages ; `pushRemote` repris par `lib/remote.mjs`.
- `lib/cli/integration.mjs`, `lib/cli/identifiers.mjs`, `lib/cli/ready.mjs`, `lib/cli/commit-docs.mjs`, `lib/cli/companion.mjs` : plus d'`origin` en dur, appel de la règle.
- `lib/cli/integration.mjs` (ou `integration-base.mjs` au-delà de 400 lignes) : `atelier base` étendu (ref retenue, merge-base, divergence, EPIC à branche d'intégration ouverts).
- `lib/spec.mjs` ou `lib/pointer.mjs`, `lib/cli/pointer-use.mjs` : spec comparée à `HEAD`, diff limité à `branch:`.
- `lib/review-measures.mjs`, `lib/cli/review-measures.mjs` (nouveaux) : tailles à la base et dans `HEAD`, renommages, fusions classées.
- `lib/cli.mjs` : table des commandes.
- `skills/new`, `use`, `review`, `close`, `list`, `follow-ups`, `init`, `write-tests` (`SKILL.md`), `agents/reviewer.md` : la prose lit les sorties de la CLI.
- `test/remote*.test.mjs`, `test/review-measures.test.mjs` (nouveaux), ajouts dans les fichiers de tests des commandes qui lisent un remote.
- `site/reference/commandes.md`, `site/projet/compagnon.md`, `site/cycle/cloture.md` ; `plugin.json` (`npm run version:minor`).

## Tranches
1. Relevé des divergences prose / code dans `decisions.md` (première entrée datée) et ADR proposé de la règle du remote, commités avant tout code, puis règle du remote et de la branche par défaut dans la CLI (`lib/remote.mjs`, `lib/cli/remote.mjs`), retrait des `origin` en dur, tests du remote retenu par `list --ready`, `check-commits`, `set-reviewed`, `close-check`, messages qui nomment R (dont `new-tests`) et prose de `write-tests` §3 qui cite ce message (RD4, RD10) — AC couverts : AC-1, AC-2, AC-7 (AC-1 vérifié par la revue, relevé commité en e9e8b15 ; AC-7 par `atelier adr list` à la clôture ; tests pour AC-2 seulement) — TDD : oui
2. Commande `atelier remote --json` (projet et compagnon : remote, présence, remote exploitable, forme du push) et prose du fetch et du push de `new`, `use`, `follow-ups`, `list`, `init` — AC couverts : AC-2, AC-3, AC-5 — TDD : oui
3. Bases et points de départ : `atelier base` étendu, prose de `new`, `review`, `close` — AC couverts : AC-2, AC-3, AC-5 — TDD : oui
4. État du dépôt : spec comparée à `HEAD` et diff limité à `branch:` (`use`), travail commité et dernier commit poussé (`review`), configuration du compagnon (`init`) — AC couverts : AC-3, AC-5 — TDD : oui
5. Mesures du reviewer : `atelier review-measures --json` et `agents/reviewer.md` — AC couverts : AC-4, AC-5 — TDD : oui
6. Site (commandes, compagnon, clôture), `npm run version:minor`, `grep` final des `origin` dans `lib/` — AC couverts : AC-6 — TDD : non

## Risques et points d'attention
- Tests figés d'anciens chantiers qui citent `origin` dans un message (`ready-integration.test.mjs`, `close-spike.test.mjs`) : verts si la règle garde `origin` en repli et le message sa forme ; sinon, réouverture par `/atelier:write-tests` en tranche 1, signalée.
- Règle liée à la branche courante (remote suivi) : `set-reviewed` et `close-check` doivent lire la branche d'intégration sur le même remote quelle que soit la branche courante ; à trancher dans le relevé.
- `git fetch` crée `<remote>/HEAD` depuis git 2.48 : tests avec et sans `<remote>/HEAD`.
- Textes affichés qui citent `origin` (`git remote add origin <url>`, « plusieurs remotes sans origin ») : reformulés à partir de la règle, consigné dans le relevé.
- Repli local `main` / `master` (ADR 0011) : gardé seulement sans remote (dépôt local, tests), tranché dans le relevé.
- Recouvrement TEC-102 (lecture « non commité » pour `amend`, refus d'une branche divergée sur le remote de la règle) et TEC-105 (`init`) : la lecture de la tranche 4 est réutilisable par TEC-102.
- Taille de `lib/cli/integration.mjs` (140 lignes) : scission en `integration-base.mjs` si elle approche 400 lignes.
