# Bilan : FEAT-74 Niveau de supervision

## 1. Résumé
Lot 1 d'EPIC-68 : le niveau de supervision (`full`, `light`, `minimal`) se déclare par chantier ou par projet, se résout par une seule règle de la CLI (spec, sinon `.claude/atelier.json`, sinon `full`), s'affiche partout et se fige à la signature. Il agit à un seul endroit : en `light` et `minimal`, un sous-agent `test-reviewer` relit les tests avant leur gel à la place de l'utilisateur. `atelier status --json` expose aussi `nextCommand` pour l'autopilot du lot 3. Le défaut, d'abord `light`, est passé à `full` pendant la revue du chantier (RD42) : la mise à jour ne change rien, l'allègement se choisit. Version 0.22.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : résolution spec, configuration, défaut `full` | livré | `spec-supervision.test.mjs`, `next-step-supervision.test.mjs` « … sinon full [FEAT-74 AC-1] » |
| AC-2 : valeur de spec invalide signalée, sans repli, `status` répond sans niveau | livré | `spec-supervision`, `next-step-supervision`, `band` [FEAT-74 AC-2] |
| AC-3 : configuration invalide signalée ; une spec valide garde son niveau | livré | `spec-supervision`, `next-step-supervision` (dont trois tests d'OD8), `band` [FEAT-74 AC-3] |
| AC-4 : EPIC sans niveau, enfant sans héritage, sans chantier actif | livré | `spec-supervision`, `next-step-supervision`, `band` [FEAT-74 AC-4] ; le cas « chantier actif sans spec » n'existe pas par la CLI (RD37) |
| AC-5 : niveau affiché dans `status`, le bandeau et le démarrage de session | livré | `next-step-supervision`, `band` [FEAT-74 AC-5] |
| AC-6 : `nextCommand` au premier niveau, même logique que `nextStep` | livré | `next-step-command.test.mjs` [FEAT-74 AC-6] |
| AC-7 : champ figé sans amendement, configuration non inscriptible par l'agent | livré | `write-guard.test.mjs` [FEAT-74 AC-7] |
| AC-8 : champ dans les templates (sauf EPIC), écrit par `/atelier:new` | livré | `spec-supervision` [FEAT-74 AC-8] ; skill `new` par revue |
| AC-9 : `/atelier:sign` annonce le niveau | livré | revue de la skill `sign` |
| AC-10 : relecteur de tests en `light` / `minimal` | livré | `agent-settings`, `agent-settings-docs` [FEAT-74 AC-10] (lecture seule, appel sans `--args`) ; brief et skill `write-tests` par revue |
| AC-11 : ADR et site | livré | revue : ADR 0019 (accepté, réaccepté deux fois), ADR 0006 marqué, page `fondations/supervision.md` et pages liées |
| AC-12 : arrêts sur `null` avec recommandation et conséquence | livré | revue des skills `new`, `sign`, `write-tests` |
| AC-13 : `sign` écrit le niveau résolu dans un champ vide | livré | `spec-supervision` [FEAT-74 AC-13] |
| AC-14 : `agent-settings test-reviewer`, opus / high par défaut | livré | `agent-settings` [FEAT-74 AC-14] |

Écarts par rapport à la spec signée : le défaut `full` (amendements du 2026-12-07 et du 2026-12-08, RD42 et RB2, EPIC-68 amendé de même). Le relecteur de tests n'est donc lancé que par choix explicite.

## 3. Choix techniques
- Une seule règle pure, `resolveSupervision` (`lib/spec.mjs`), partagée par `status`, `sign` et `check-spec` ; jamais de repli sur une valeur invalide.
- Le niveau est écrit dans la spec à l'ouverture et figé à la signature : un changement de configuration ou de défaut ne rejoue pas la supervision d'un chantier en cours.
- `nextAction` rend le couple `{ step, command }` : libellé et commande viennent de la même branche de la logique, sans analyse du texte (SD4).
- Le problème de configuration est signalé à part (`supervisionProblem`), jamais mêlé aux manques de la spec (`specProblems`).
- Le relecteur de tests est en lecture seule, sans bloquant ni identifiant, lancé une fois ; la skill fait les corrections directes et ne sollicite l'utilisateur que pour les décisions.
- Défaut `full` : le niveau qui met le plus l'humain dans la boucle (ADR 0019).

## 4. Éléments de code principaux
- `plugins/atelier/lib/spec.mjs` : `SUPERVISION_LEVELS`, `DEFAULT_SUPERVISION`, `resolveSupervision`, `supervisionLabel`, `checkSpecParts`.
- `plugins/atelier/lib/next-step.mjs` : `nextAction`, `STEP_COMMANDS`.
- `plugins/atelier/lib/cli/next-step.mjs` : `supervisionFacts`, `status` (JSON, texte, bandeau), démarrage de session.
- `plugins/atelier/lib/cli/spec.mjs` : `check-spec` et `sign` (écriture du niveau résolu).
- `plugins/atelier/lib/band.mjs` et `lib/vocabulary.mjs` (`VOCABULARY.supervision`) : segment du bandeau.
- `plugins/atelier/agents/test-reviewer.md` et `skills/write-tests/SKILL.md` §3 : le relecteur de tests et son appel.
- `docs/decisions/0019-…` : la décision ; `site/fondations/supervision.md` : la page de la méthode.

## 5. Pistes écartées
- Défaut `light` : il retirait la relecture humaine des tests à tous les projets dès la mise à jour (RD42).
- Un repli sur le défaut pour une valeur invalide : une faute de frappe changerait le niveau sans bruit.
- Un niveau qui suit la configuration après signature, ou hérité de l'EPIC parent.
- Une fonction `nextCommand` parallèle à `nextStep`, ou la commande tirée du libellé par analyse du texte.
- Un relecteur de tests qui bloque, numérote ses points ou se relance.
- Des tests sur le texte des skills (le lot 4 d'EPIC-55 les retire) : AC-9 à AC-12 se vérifient par revue.
- Un test de bout en bout pour un chantier actif sans spec, état impossible par la CLI (RD37).

## 6. Dette assumée
- RD8 : `checkSpec` sans libellé de fichier, sans conséquence tant qu'il ne sert qu'aux tests (exception acceptée).
- La liste des tests nouveaux transmise au relecteur est une recette git en prose dans `write-tests`, contraire à l'ADR 0002, avec ses cas limites (RD18, RD25) : reprise par TEC-95 (F2).
- Le niveau et la table ne s'appliquent que par des consignes de skills ; seuls le champ figé et la configuration sont tenus par la garde (ADR 0004).
- Le test d'OD8 « une seule ligne contient “supervision” » cassera, bruyamment, si un libellé de `nextStep` contient ce mot.
- `findWorkItemDirectory` prend le premier dossier au même préfixe : deux dossiers dont l'un sans `spec.md` donneraient un chantier actif sans spec (cas pathologique).

## 7. Suites
- F1 : RD12, un projet non initialisé (`installed: false`) n'expose ni `nextStep` ni `nextCommand` : le lot 3 d'EPIC-68 (autopilot) décide s'il le traite lui-même ou si `status` y répond.
- F2 : RD18 et RD25, calculer la liste des tests nouveaux par la CLI (`workItem.testsStart`) au lieu de la recette en prose de `write-tests` : pris en charge par TEC-95.
- F3 : éprouver le relecteur de tests sur un chantier réel mené en `light` après la fusion (ADR 0008 : ce chantier ne pouvait pas s'éprouver lui-même).
- F4 : ouvrir un FIX pour le dépassement de délai intermittent (`spawnSync … ETIMEDOUT`) des tests lancés par `spawnSync` sous Windows chargé, vu trois fois pendant la revue du chantier.

## 8. Verdict de revue
Revues : tranche 1 (1 revue), tranche 2 (2), tranche 3 (2), tranche 4 (4), tranche 5 (5), tranche 6 (3), chantier (4, la dernière sans point, commit revu d928fde).

| Point | Traitement |
|---|---|
| RB1 | corrigé (e0adfb8) |
| RB2 | spec amendée (83c3d56, a9112e4) |
| RD1 | test ajouté (c5c249a), reporté de la tranche 2 |
| RD2 | corrigé (d83ca5d) |
| RD3 | corrigé (a9ef58d), reporté de la tranche 2 |
| RD4 | corrigé (d83ca5d) |
| RD5 | corrigé (d83ca5d) |
| RD6 | corrigé (8d69829) |
| RD7 | exception acceptée (utilisateur, 2026-12-06), puis soldé dans e2109bb (test déplacé) |
| RD8 | exception acceptée (utilisateur, 2026-12-06) |
| RD9 | corrigé (d50de7d) |
| RD10 | corrigé (bbe70e4) |
| RD11 | corrigé (3ed60d3) |
| RD12 | reporté : suite F1 (EPIC-68, lot 3) |
| RD13 | corrigé (2f343d6) |
| RD14 | corrigé (2f343d6) |
| RD15 | corrigé (2f343d6) |
| RD16 | corrigé (dea7bcf) |
| RD17 | corrigé (8c5e212) |
| RD18 | reporté : suite F2 (TEC-95) ; palliatif e0adfb8 |
| RD19 | corrigé (e0adfb8) |
| RD20 | corrigé (e0adfb8) |
| RD21 | corrigé (e0adfb8) |
| RD22 | corrigé (e0adfb8) |
| RD23 | corrigé (8ba595a) |
| RD24 | corrigé (8ba595a) |
| RD25 | corrigé (ea2abb8) : limite documentée, versée dans la suite F2 |
| RD26 | corrigé (db705ec) |
| RD27 | corrigé (db705ec) |
| RD28 | corrigé (db705ec) |
| RD29 | corrigé (dc89029) |
| RD30 | corrigé (662cc51, eaac2c9) |
| RD31 | corrigé (eaac2c9) |
| RD32 | corrigé (662cc51) |
| RD33 | corrigé (662cc51) |
| RD34 | corrigé (662cc51) |
| RD35 | corrigé (662cc51) |
| RD36 | corrigé (2e5cd97) |
| RD37 | écarté : un chantier actif a toujours un `spec.md` (FEAT-46 AC-6) |
| RD38 | corrigé (e2109bb) |
| RD39 | corrigé (e2109bb) |
| RD40 | corrigé (3a27093, 23e28a9) : fusion de `main`, version 0.22.0 |
| RD41 | reporté : suites F1 et F2 ; RD7 et OD8 soldés dans e2109bb |
| RD42 | spec amendée (f378f48, 8534724) : défaut `full` ; code e2109bb, site 4e6dfca, ADR 16bdc83 |
| RD43 | corrigé (8d01eff) |
| RD44 | corrigé (a9112e4) |
| RD45 | spec amendée (bee8427) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-08
