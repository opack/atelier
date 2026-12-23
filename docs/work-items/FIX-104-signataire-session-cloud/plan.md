# Plan : FIX-104 Signataire juste en session cloud

## Approche
Un petit domaine `user` remplace `gitUserName` : `lib/user.mjs` (pur) choisit le nom, met à jour les réglages en gardant le reste et compose les messages ; `lib/cli/user.mjs` porte `userName()` (rend `null`, n'échoue jamais), `requireUserName()` (refuse en citant `/atelier:set-user`) et `commandSetUser`.

- Place du refus (AC-3) : juste après la recherche du chantier actif, avant tout effet. `close-check` et `set-status done` refusent avant `runChecksOnce` (qui écrit `.atelier/gate.json`) ; `adr accept` et `reject`, avant `registerPaths` et les déplacements. `set-status draft` et `abandoned` ne demandent pas de nom.
- `userName` s'ajoute dans `commandStatus`, à l'impression de `--json`, pas dans `readStatus`, que l'autopilot partage. Un dépôt sans atelier répond toujours `{ "installed": false }`.
- Le dossier de Claude (`CLAUDE_CONFIG_DIR`, sinon `~/.claude`) vient d'une fonction extraite de `registryPath()`.
- Les réglages s'écrivent par `writeFileSync` : un renommage remplacerait un `settings.json` qui est un lien.
- Les tests sont isolés de la machine dans `test/helpers.mjs`, au chargement : `CLAUDE_CONFIG_DIR` vers un dossier temporaire vide, `ATELIER_USER` à `Opack`, `CLAUDE_CODE_REMOTE` retirée. Un test qui passe ses propres variables garde la main.

## Fichiers et couches touchés
- `lib/user.mjs` (nouveau) : logique pure du nom
- `lib/cli/user.mjs` (nouveau) : lecture, refus, commande `set-user`
- `lib/cli/common.mjs` : retrait de `gitUserName`
- `lib/cli/companion-roots.mjs` : fonction du dossier de Claude, exportée
- `lib/cli/spec.mjs`, `lib/cli/adr.mjs`, `lib/cli/close.mjs` : nom et refus (`writeTrace` reçoit le nom)
- `lib/cli/next-step.mjs` : `userName` dans `status --json`
- `lib/cli.mjs` : commande `set-user`
- `test/user.test.mjs` (nouveau), `test/helpers.mjs`, `test/helpers-adr.mjs`, `test/adr-companion.test.mjs`, `test/companion-flow.test.mjs`
- `skills/set-user` (nouvelle), `skills/sign`, `skills/adr`, `skills/close`, `skills/init`
- `site/` : `projet/installation.md`, `guide/demarrage-rapide.md`, `cycle/signature.md`, `cycle/cloture.md`, `reference/configuration.md`, `reference/commandes.md`, `reference/limites.md`, `reference/mises-a-jour.md`
- `plugin.json` : version mineure

## Tranches
1. Nom lu dans `ATELIER_USER`, refus sans nom — AC couverts : AC-1, AC-2, AC-3, AC-4 — TDD : oui
   - Isolation des tests, lecture du nom, `userName` dans `status --json`, les six refus, traces de `sign` et `adr`, retrait de `gitUserName`.
   - Toutes les modifications de tests existants sont ici : à partir de la tranche 2, `freeze-tests` refuse une ligne de test retirée. `helpers-adr.mjs` : `user.name` passe à `Claude` ; `adr-companion.test.mjs` : le test qui exige le `user.name` du dépôt du code est réécrit ; `companion-flow.test.mjs` : commentaire devenu faux.
   - AC-3 : un tableau commandes × formes d'absence, qui retire explicitement la variable et compare les fichiers avant et après. Tests par `runCli`.
2. Commande `atelier set-user` — AC couverts : AC-5, AC-6, AC-7 — TDD : oui
   - Uniquement des tests ajoutés.
3. Skills, puis essai en cloud — AC couverts : AC-8, AC-9 — TDD : non
   - `set-user` : `disable-model-invocation: true`, nom entre apostrophes, rien tiré de git. `sign` : lecture de `userName` dans le premier `status --json`. `close` : lecture avant `atelier use`, recopie dans « Validé par ». `adr` : renvoi au rejet et au `--check`. `init` : une phrase.
   - Essai après le push et avant la revue de la tranche, dans une session cloud au plugin de la branche : `/atelier:adr 0065` refusée, `/atelier:set-user`, puis relance ; consigné dans `decisions.md`.
4. Site et version mineure — AC couverts : AC-10 — TDD : non
   - Retirer `git config user.name` des pages ; section « Mise à jour vers 0.44 » en haut de `reference/mises-a-jour.md` ; `npm run build` dans `site/` ; `npm run version:minor`.

## Risques et points d'attention
- Refus placé trop tard (contrôles lancés, index git modifié) : relire ligne à ligne `spec.mjs`, `adr.mjs` et `close.mjs`.
- Écriture dans les réglages personnels, qui peuvent contenir des secrets : relire ligne à ligne ; refuser un JSON invalide avant d'écrire, ne jamais afficher le contenu, ne jamais viser le `.claude/settings.json` du projet.
- Le nom par défaut des tests peut masquer un refus manquant : les tests d'AC-3 retirent la variable.
- `docs-contracts.test.mjs` exige que toute commande citée par une skill ou le site existe dans la CLI : la commande (tranche 2) précède les skills et le site.
- Essai et clôture : l'utilisateur fait pointer le script d'installation cloud sur la branche ; dans un nouveau conteneur, le nom est à régler de nouveau.
- Après la fusion, aucune signature sans nom réglé sur chaque poste et en cloud : voulu, à annoncer (tranche 4).
- Conflits avec d'autres chantiers d'EPIC-61 (`skills/sign`, version) : fusionner `main` avant la tranche 3.
- Non traité, car improbable : des réglages au JSON valide dont la racine ou `env` n'est pas un objet ; un nom avec un retour à la ligne ou ` #`.
