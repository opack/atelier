# Plan : FEAT-79 Autopilot

## Approche
La CLI décide, les skills et les agents enchaînent, les hooks ne changent pas (ADR 0026). `atelier autopilot --json` part de `nextAction` (`lib/next-step.mjs`), sans seconde règle de la prochaine étape, et rend `run` pour une liste blanche fermée (`/atelier:plan`, `/atelier:write-tests`, `/atelier:build`, `/atelier:review` d'une tranche ou du chantier), `stop` pour tout le reste, avec une empreinte de l'état. La lecture de l'état est extraite de `commandStatus` (`lib/cli/next-step.mjs`) en une fonction partagée par `status` et `autopilot`, plutôt que capturer la sortie de `status --json` (fragile) ou la dupliquer (seconde règle). L'empreinte est un JSON canonique (ordre des clés fixe) encodé en base64url, qui permet de refuser vraiment une empreinte illisible. `/atelier:autopilot` confie chaque étape à un `step-runner` neuf qui invoque la skill d'étape et rend ses sollicitations (ADR 0043, 0046) ; `write-tests` délègue l'écriture des tests à `test-writer`.

Ordre des arrêts quand plusieurs s'appliquent : `not-installed` > `companion` > `no-work-item` > `no-spec` > `closed` > `epic` > `spike-without-tdd` > `supervision-invalid` > `adr-to-accept` > `reserved-command` > `run` ; `no-progress` ne remplace qu'un `run` dont l'empreinte est identique à celle passée à `--after`.

## Fichiers et couches touchés
- `plugins/atelier/lib/autopilot.mjs` (nouveau, pur) : `autopilotDecision(facts, after)` → `{ action, command, reason, message, fingerprint }`, calcul et lecture de l'empreinte.
- `plugins/atelier/lib/next-step.mjs` : export de `STEP_COMMANDS`.
- `plugins/atelier/lib/agent-settings.mjs` : `AGENT_DEFAULTS` pour `step-runner` et `test-writer` (`opus` / `high`).
- `plugins/atelier/lib/cli/next-step.mjs` : extraction de la lecture de l'état de `commandStatus` en une fonction exportée.
- `plugins/atelier/lib/cli/autopilot.mjs` (nouveau) : commande `autopilot` (lecture de l'état, ADR proposés du dossier `adr/` du chantier par `isAdrFileName`, `--json` obligatoire, `--after`).
- `plugins/atelier/lib/cli.mjs` : entrée `autopilot`.
- `plugins/atelier/.claude-plugin/plugin.json` : options de modèle et d'effort de `step-runner` et `test-writer`.
- `plugins/atelier/agents/test-writer.md`, `plugins/atelier/agents/step-runner.md` (nouveaux).
- `plugins/atelier/skills/autopilot/SKILL.md` (nouveau, `disable-model-invocation: true`).
- `plugins/atelier/skills/{plan,write-tests,build,review}/SKILL.md` : contrat de fin d'étape ; délégation à `test-writer` dans `write-tests`.
- `plugins/atelier/test/autopilot.test.mjs` (scindé en `autopilot-command.test.mjs` au-delà de 400 lignes), tests d'`agent-settings`.
- `site/` : page de l'autopilot et barre latérale (`.vitepress/config.mjs`), `fondations/supervision.md`, `reference/commandes.md`, `reference/configuration.md`, `cycle/tests.md`, `reference/limites.md`, `agent/modes.md` (exigée par `test/agent-settings-docs.test.mjs`).

## Tranches
1. Décision de l'autopilot : `atelier autopilot --json` sans `--after` — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5 — TDD : oui
   - Extraction de la lecture de l'état, `lib/autopilot.mjs` (décision, empreinte rendue dès AC-1), `lib/cli/autopilot.mjs`, entrée de la CLI.
   - Tests en table sur la fonction pure pour l'essentiel ; par `runCli` seulement pour les lectures (dossier `adr/`, y compris en compagnon ; `installed: false` ; compagnon inutilisable ; aucun chantier ; revue du chantier obsolète réelle).
   - Test de propriété : pour chaque cas de `CASES` de `test/next-step-command.test.mjs`, jamais `run` hors de la liste blanche.
2. Empreinte comparée : `--after`, `no-progress`, empreinte illisible en code 2 — AC couverts : AC-6 — TDD : oui
   - Un test par progrès cité dans AC-6 (plan écrit, tests figés, code commité, revue de tranche enregistrée, tranche suivante), changement de chantier actif, empreinte tronquée ou forgée.
3. `test-writer` et délégation dans `write-tests` — AC couverts : AC-10, AC-11, AC-13 — TDD : oui
   - Tests sur AC-11 (`agent-settings test-writer`) ; AC-10 et AC-13 vérifiés par revue.
   - `agents/test-writer.md`, `write-tests` (étapes 1 et 2, corrections après relecture par un `test-writer` neuf), `AGENT_DEFAULTS`, `plugin.json`, `modes.md`, `configuration.md`.
4. Contrat de fin d'étape dans `plan`, `write-tests`, `build`, `review` — AC couverts : AC-9, AC-13 — TDD : non
   - Texte de skill, vérifié par revue. Le contrat dit explicitement : ce qui irait à l'utilisateur est rendu, le reste suit la skill et la supervision.
5. `step-runner` et `/atelier:autopilot` — AC couverts : AC-7, AC-8, AC-11, AC-13 — TDD : oui
   - Préalable : vérifier, et noter la version de Claude Code, qu'un sous-agent invoque une skill, lance ses propres sous-agents et se reprend par son identifiant.
   - Tests sur AC-11 (`agent-settings step-runner`) et sur l'appel exact de `atelier agent-settings step-runner` dans la skill ; AC-7 et AC-8 vérifiés par revue.
   - `agents/step-runner.md` (compte rendu qui commence par `Sollicitation :`, `Étape terminée :` ou `Arrêt :`), `skills/autopilot/SKILL.md`, `AGENT_DEFAULTS`, `plugin.json`, `modes.md`, `configuration.md`.
6. Site — AC couverts : AC-12 — TDD : non
   - Page de l'autopilot et barre latérale, supervision, commandes (`/atelier:autopilot`, `atelier autopilot`), configuration, `cycle/tests.md` (`test-writer`), limites (parade `/clear`, version minimale de Claude Code).
   - Matrice supervision × avec ou sans autopilot : une phrase par case, ce qu'on fait (ce qu'on tape, ce qu'on décide), jamais la liste des commandes. Lignes `full`, `light` et `minimal`, sans note sur le lot 4.
7. Mode direct de l'autopilot (amendement du 2026-12-13) — AC couverts : AC-7, AC-12, AC-14, AC-15 — TDD : oui
   - Préalable : essai cloud du réglage `env` et décision du mode direct consignés dans `decisions.md` (fait avec ce plan).
   - CLI : `mode` calculé dans `autopilotDecision` (`step-runner` ou `direct` pour `run`, `null` pour tout `stop`, `no-progress` compris), à partir du fait `subagentSpawnDepth` (valeur brute de `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, nom distinct du fait `mode` `project`/`companion`) ; `lib/cli/autopilot.mjs` lit `process.env` ; empreinte inchangée. Entier : `/^-?\d+$/` sans espaces ; toute autre valeur compte comme absente (3).
   - Tests (`test/autopilot-mode.test.mjs`) : table pure sur la valeur (absente, vide, non entière, ` 1`, `+1`, `1.0`, 2, 3, grande → `step-runner` ; 1, 0, négative → `direct`) ; `mode: null` sur chaque arrêt, `no-progress` avec profondeur 1 compris ; même empreinte quel que soit le mode ; par `runCli`, la variable toujours posée ou retirée par le test (`'1'` → `direct`, absente → `step-runner`, un arrêt → `null`).
   - Skill `autopilot` : aiguillage par `mode` ; en `direct`, outil `Skill` avec la seule `command` rendue, sollicitations posées par la skill d'étape, `--after` une fois sa « Fin d'étape » atteinte ; une étape qui s'arrête d'elle-même (amendement, échec) arrête l'autopilot comme `Arrêt :` ; le « test à revoir » d'`implementer` est une sollicitation de `build` (RB2 de la revue du chantier) ; pause, amendement, `sign`/`close`/`adr` demandés dans une réponse → arrêt ; jamais `sign`, `close`, `adr`, `amend` ni l'étape suivante hors de la boucle ; mémoire sans identifiant de sous-agent ; `atelier agent-settings step-runner` lancé au premier `run` en mode `step-runner` seulement ; description corrigée.
   - « Fin d'étape » de `plan`, `write-tests`, `build`, `review` : une ligne identique pour l'étape lancée par `/atelier:autopilot` dans sa session (pose ses sollicitations, ne lance ni l'étape suivante ni une commande qui exige l'accord direct, rend la main à l'autopilot).
   - Site : `agent/autopilot.md` (section « Le mode direct » : quand, ce qui reste isolé, ce qui ne l'est plus, contexte) ; `reference/limites.md` (imbrication réécrite, réglage `env` documenté une fois : extrait, valeur en chaîne, session neuve, éprouvé en cloud le 2026-12-13, ramène au mode `step-runner`, en compagnon fichier du client qu'atelier n'écrit pas, ADR 0021) ; `reference/commandes.md` (champ `mode`, distinct de celui de `status`) ; renvois depuis `projet/installation.md` et `agent/modes.md`.

## Risques et points d'attention
- Tranche 7 : un test qui suppose `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` absente échouerait en session cloud (variable à 1) : chaque test la pose ou la retire. La « Fin d'étape » exécutée dans la session principale peut clore l'enchaînement : ligne dédiée dans les quatre skills. Autorisation en mode direct (la skill `autopilot` invoque une skill) relue ligne à ligne. AC-15 vérifié par revue seulement avant fusion : première exécution réelle consignée au bilan.
- Capacités de Claude Code (skill depuis un sous-agent, deux niveaux d'imbrication, reprise par identifiant) : vérifiées avant la tranche 5 ; si l'une manque, `/atelier:amend`, jamais un contournement.
- Autorisation : `run` reste une liste blanche ; relecture ligne à ligne aux tranches 1 et 5. `amend` n'est interdit à `step-runner` que par consigne.
- Fidélité des sollicitations : `step-runner` pourrait trancher lui-même ; le contrat de fin d'étape (tranche 4) le borne.
- Empreinte : un fait qui progresse sans y figurer ferait arrêter à tort ; un test par progrès d'AC-6. `codeCommitted` à `null` sur erreur git donne au pire un arrêt.
- Hook de fin sur la session principale pendant une sollicitation à mi-étape : l'anti-boucle `reportedStuck` existe ; la skill rappelle l'étape et s'arrête.
- Durée des tests (EPIC-55) : l'essentiel en table sur la fonction pure, peu de dépôts jetables.
- Effets mécaniques d'un agent ajouté à `AGENT_DEFAULTS` (option de `plugin.json`, en-tête d'agent, `modes.md`, `configuration.md`) imposés par des tests existants ; la commande `atelier autopilot` doit exister avant d'être citée sur le site (`docs-contracts`).
- Conflits avec FEAT-109 et FEAT-110 sur les quatre skills d'étape : rebaser avant la revue du chantier.
- Version : `npm run version:minor` avant la fusion.
