# Plan : FEAT-74 Niveau de supervision

## Approche
Une règle pure dans `lib/spec.mjs` : `SUPERVISION_LEVELS`, `DEFAULT_SUPERVISION = 'full'` (`light` avant l'amendement du 2026-12-07), `configSupervisionProblem`, `specSupervisionProblem` et `resolveSupervision(data, config, configLabel)` → `{ supervision, problem }`. Cette règle ne se replie jamais quand une source est invalide et ne lève jamais d'exception. `checkSpec(text, config)` ajoute les deux problèmes, ce qui fait refuser `sign` sans code de plus. Le champ de configuration se teste avec `Object.hasOwn`, pour que `"supervision": null` soit une erreur et non une absence ; `supervision` n'entre pas dans `DEFAULT_CONFIG`.

La CLI se contente d'exposer la règle. `status` (JSON, texte, `--band`) et le démarrage de session portent `workItem.supervision` et `workItem.supervisionProblem`. Les libellés viennent de `VOCABULARY.supervision`.

`nextCommand` vient de `nextAction(...)` → `{ step, command }` dans `lib/next-step.mjs`, et `nextStep(...)` devient `nextAction(...).step`. Les libellés se construisent à partir de constantes de commande (`STEP_COMMANDS`) : libellé et commande ne peuvent pas diverger, et rien n'analyse le libellé.

Le relecteur de tests est un sous-agent en lecture seule (`agents/test-reviewer.md`), réglable comme les autres. `/atelier:write-tests` le lance en `light` / `minimal` à la place de la relecture humaine.

## Fichiers et couches touchés
- `plugins/atelier/lib/spec.mjs` : constantes, contrôles et résolution de la supervision, `checkSpec(text, config)`.
- `plugins/atelier/lib/next-step.mjs` : `nextAction`, `STEP_COMMANDS`, `phaseStep` rend le couple.
- `plugins/atelier/lib/band.mjs` : segment de supervision (ton `normal`, `warning` si invalide ou si la configuration a un problème).
- `plugins/atelier/lib/vocabulary.mjs` : `VOCABULARY.supervision` (`full`, `light`, `minimal`, `invalid`).
- `plugins/atelier/lib/agent-settings.mjs` : `test-reviewer` dans `AGENT_DEFAULTS` (opus / high).
- `plugins/atelier/lib/cli/spec.mjs` : `check-spec` et `specProblems` passent la configuration ; `sign` écrit le niveau résolu dans un champ vide ou absent, hors EPIC.
- `plugins/atelier/lib/cli/next-step.mjs` : `status` (JSON, texte, bandeau), `hookSessionStart`, `nextCommand`, `printCompanionProblem` (`nextCommand: '/atelier:init'`).
- `plugins/atelier/.claude-plugin/plugin.json` : options `test_reviewer_model`, `test_reviewer_effort`.
- `plugins/atelier/agents/test-reviewer.md` (nouveau) : brief tiré de SB7 et SD5.
- `plugins/atelier/skills/new`, `skills/sign`, `skills/write-tests` : écriture du champ, annonce à la signature, relecteur de tests, arrêt sur `null`.
- `plugins/atelier/templates/spec-{feat,fix,ref,tec,spike}.md` : champ `supervision:` (pas `spec-epic.md`).
- `plugins/atelier/test/` : nouveau `spec-supervision.test.mjs` ; `next-step.test.mjs` (scindé en `next-step-command.test.mjs` s'il dépasse 400 lignes), `band.test.mjs`, `write-guard.test.mjs`, `agent-settings.test.mjs`, `vocabulary.test.mjs`.
- `docs/decisions/` : nouvel ADR de la supervision (numéro suivant le dernier pris sur toutes les branches, 0019 a priori) ; `0006-…` signale la portée modifiée.
- `site/` : `reference/configuration.md`, `cycle/tests.md`, `cycle/signature.md`, `agent/modes.md`, `reference/commandes.md`, une page ou section sur la supervision.

## Tranches
1. Règle de résolution et validation, `sign` qui fige le niveau : fonctions pures, `checkSpec(text, config)`, refus de `check-spec` et `sign`, écriture du niveau résolu par `sign`, champ dans les templates, test de garde — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-7, AC-8, AC-13 — TDD : oui
2. Exposition et affichage : `workItem.supervision` et `workItem.supervisionProblem` dans `status --json`, texte de `status` avec la ligne dédiée, démarrage de session, bandeau, `VOCABULARY.supervision` — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5 — TDD : oui
3. `nextCommand` : `nextAction`, `STEP_COMMANDS`, réponse d'un compagnon inutilisable, table de cohérence sur chaque branche — AC couverts : AC-6 — TDD : oui
4. Sous-agent `test-reviewer` : agent, `AGENT_DEFAULTS`, options dans `plugin.json` et leur déclaration — AC couverts : AC-14, AC-10 — TDD : oui
5. Skills `new`, `sign`, `write-tests` : champ écrit à l'ouverture, niveau annoncé à la signature, relecteur de tests en `light` / `minimal` (lancé sans `--args`, test FEAT-27 AC-11 étendu à `test-reviewer` : OD14 ; liste des seuls tests écrits depuis le dernier gel transmise au relecteur : RD13, RD16), arrêt sur `null` — AC couverts : AC-8, AC-9, AC-10, AC-12 — TDD : non
6. ADR de la supervision, mise à jour de l'ADR 0006, site — AC couverts : AC-11 — TDD : non

## Risques et points d'attention
- Deux tests figés d'autres chantiers cassent à la tranche 2 : `vocabulary.test.mjs` [REF-34 AC-3] (`deepEqual` sur les clés de `VOCABULARY`) et `band.test.mjs:55` [FEAT-44 AC-1] (`deepEqual` des segments). Parade : modification ciblée, décidée (voir `decisions.md`). Le segment n'apparaît que pour un niveau non nul, ce qui laisse verts les autres tests du bandeau.
- `"supervision": null` dans la configuration confondu avec « non déclaré » : `Object.hasOwn`, cas testé explicitement.
- `hookSessionStart` construit son propre résumé : y ajouter les champs, avec un test de bout en bout (AC-5).
- `status` ne doit jamais sortir en erreur : la résolution rend un problème et ne lève jamais d'exception.
- Compagnon : le message nomme `configFile(atelierRoot)`, pas `.claude/atelier.json` en dur.
- Tests d'AC-7 : ils passent dès l'écriture, puisque la garde existante couvre déjà le cas (§3 de la spec). À dire lors de la vérification « échoue pour la bonne raison ».
- Collision avec EPIC-55 (lots 4 à 6) sur `skills/write-tests` et `test/` : `git diff main...` au début des tranches 2 et 5.
- ADR 0008 : ce chantier ne profite pas lui-même du relecteur de tests ; sa relecture des tests reste humaine.
- À relire ligne à ligne : l'absence de repli (tranche 1), l'écriture par `sign` (tranche 1), le brief de `test-reviewer` et le §3 de `write-tests` (tranches 4 et 5). La skill ne doit jamais abaisser un classement ni relancer le relecteur.
