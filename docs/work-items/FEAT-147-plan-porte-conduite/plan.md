# Plan : FEAT-147 Le plan porte la conduite du chantier : plan obligatoire, TDD et supervision par tranche

## Approche
Un seul champ nouveau, `slice_supervision`, jumeau de `slice_tdd` : écrit par la CLI seule, il porte le niveau en vigueur et, non vide, prouve que le plan est accepté.

- **Plan obligatoire** : `needsPlan` lit l'en-tête. Hors EPIC, le plan manque tant que `slice_supervision` est vide ; pour un EPIC, tant que `plan.md` est absent. La même fonction sert à la prochaine étape, à `list`, au bandeau et au nouveau refus de `decideWrite`.
- **`check-plan`** écrit le TDD et le niveau de la tranche en cours quand ils manquent. S'ils diffèrent du plan, il affiche l'écart et la commande qui l'aligne, sans rien écrire.
- **Revue du chantier** : `slice_supervision` y porte le niveau le plus strict déclaré au plan.
- **`status --json`** garde les clés `supervision` et `supervisionProblem`, qui désignent le niveau en vigueur. Le défaut de projet invalide passe dans `supervisionDefaultProblem` ; l'autopilot ne s'arrête dessus que si le plan reste à faire.
- **Traces** : un seul utilitaire d'ajout à `decisions.md`, tiré de `writeTrace` (`lib/cli/adr.mjs`) et partagé avec `atelier move`. Rien à ajouter pour « ni revue périmée, ni tranche reprise » : ces règles ne lisent que les amendements de la spec.
- **Clés d'en-tête** : liste blanche, clés inconnues signalées par `check-spec`, `sign` et `status`. Ne pas passer par `headerProblem`, qui bloquerait aussi le retrait de la clé. `tdd` sort de `FROZEN_AFTER_SIGNATURE_FIELDS`.
- **Niveau souhaité** : `atelier agent-settings planner` accepte aussi `full|light|minimal` et un effort recommandé (`--recommended-effort low`) ; un seul analyseur pour l'argument, la priorité existante.

Code supprimé : `resolveSupervision` et le `configProblem` de `checkSpecParts`, `TDD_RECOMMENDATION`, le repli `data.tdd` d'`effectiveTdd`, l'amendement écrit par `setTddUpdate`, `isSpikeWithoutTdd`, le modèle `none` de `sliceState`, l'arrêt `spike-without-tdd`, la branche SPIKE d'`isReviewExempt`, `signedWithoutTdd`, la lecture des preuves ponctuelles dans la spec.

Le plugin actif est celui de `main` (ADR 0008) : ce plan suit l'ancien format, sans segment « Supervision ».

## Fichiers et couches touchés
Chemins sous `plugins/atelier/` sauf mention contraire.

- Logique (`lib/`) : `slices`, `tdd`, `spec`, `next-step`, `band`, `list`, `write-guard`, `review`, `review-points-validation`, `close`, `autopilot`, `decisions*`, `agent-settings`, `pointer-move`, `vocabulary`.
- `lib/supervision.mjs` (nouveau, pur, à partir de la tranche 3) : niveaux, plus strict, libellés, niveau souhaité, règles de `set-supervision`. En tranche 1, niveaux et plus strict restent dans `lib/spec.mjs`. `lib/cli/supervision.mjs` (nouveau) : la commande.
- `lib/slices-delivered.mjs` (nouveau) : ce que livre une tranche, sorti de `lib/slices.mjs` pour rester sous 400 lignes.
- Entrées et sorties (`lib/cli/`) : `slices`, `tdd`, `spec`, `next-step`, `review`, `review-points`, `close`, `autopilot`, `decisions`, `agent-settings`, `adr`, `pointer-move` ; table des commandes `lib/cli.mjs`.
- Contrat : `types/index.d.ts`.
- Textes : templates de spec et de plan (`fr` et `en`) ; skills `new`, `sign`, `plan`, `write-tests`, `build`, `review`, `amend`, `close`, `autopilot` ; agents `planner`, `implementer`, `test-writer`, `test-reviewer`, `reviewer`.
- Tests : `test/helpers.mjs` et les suites liées au TDD, à la supervision et au `SPIKE`.
- `site/` : une trentaine de pages ; schéma du cycle dans `guide/vue-ensemble.md`.

## Tranches
1. Le plan déclare, la CLI écrit : segment « Supervision » lu et contrôlé, `slice_supervision` écrit par `check-plan` et `set-reviewed` et protégé par la garde, écart affiché, niveau le plus strict à la revue du chantier, vocabulaire, template de plan, fixtures partagées — AC couverts : AC-4, AC-5, AC-6, AC-16, AC-23, AC-24 — TDD : oui
2. Un seul cycle : plan obligatoire (prochaine étape, `list`, bandeau, garde), TDD lu dans la seule tranche, `SPIKE` comme les autres types — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
3. Le niveau en vigueur lu partout : `status`, démarrage de session, bandeau, `review-ids`, autopilot ; ancienne résolution retirée — AC couverts : AC-5, AC-6, AC-8, AC-15 — TDD : oui
4. Changer en cours de route et en garder trace : `set-supervision`, `set-tdd [--ai]`, entrées de `decisions.md`, dossier de décisions à présenter ou non — AC couverts : AC-9, AC-10, AC-11, AC-12 — TDD : oui
5. La spec sans réglage, l'intention à `/atelier:plan` : champs retirés des templates et des contrôles, clés inconnues signalées, niveau souhaité, effort recommandé — AC couverts : AC-7, AC-13, AC-14 — TDD : oui
6. Textes jusqu'au plan : skills `new`, `sign`, `plan`, agent `planner`, pages du site sur l'intention, la signature, la conception et les types, vue d'ensemble et schéma, voie rapide, démarrage rapide, accueil et responsabilités — AC couverts : AC-17, AC-18, AC-21 — TDD : non (textes, vérifiés par la revue)
7. Textes après le plan : skills `write-tests`, `build`, `review`, `amend`, `close`, `autopilot`, agents `implementer`, `test-writer`, `test-reviewer`, `reviewer`, pages du site correspondantes, derniers commentaires du code — AC couverts : AC-19, AC-20, AC-21 — TDD : non (textes, vérifiés par la revue)
8. Référence et règles : pages du site sur la supervision, les commandes, la configuration, les limites, le glossaire et les mises à jour ; ADR acceptés, EPIC-68 amendé — AC couverts : AC-21, AC-22 — TDD : non (documentation)

## Preuves ponctuelles
Aucune. Deux invariants durables en tranche 5 : toute clé d'en-tête lue ou écrite par `lib/`, et toute clé d'un template de spec, est dans la liste des clés connues.

## Risques et points d'attention
- Tranche 5 : à la réouverture, retirer de `slices.test.mjs` les imports inutilisés `atelierRun` et `writeReview`.
- Tranche 7 : après `set-tdd`, `write-tests` ne demande plus de corriger `plan.md` ni d'écrire l'entrée de `decisions.md`, que la commande écrit (ADR 0071) ; ajouter `set-supervision` aux commandes interdites d'`implementer` et de `test-writer`.
- Tranche 8 : `site/reference/commandes.md` ne dit plus que `set-tdd` rend la tranche reprise.
- Tranche 8 : la page des mises à jour donne la marche à suivre pour retirer une clé inconnue de l'en-tête (le message de `check-spec` y renvoie) ; `site/reference/commandes.md` cite `--recommended-effort` et le niveau souhaité d'`agent-settings planner`.
- Tranches 6 à 8, textes devenus faux avec la tranche 5 : skills `new` (questions sur le TDD et la supervision), `sign` (niveau fixé à la signature), `plan` (`tdd` du chantier), `build`, `write-tests`, `review`, `close` (`tdd` du chantier, preuves « ou la spec, sans plan ») ; agents `implementer` et `planner` ; site : configuration, limites, supervision, types, chantier et pages du cycle.
- Tranche 6 : en `minimal`, `plan` écrit une entrée `(Claude)` dans `decisions.md` pour toute tranche sans TDD qu'elle décide ; sans elle, une revue en `light` ou `full` ne présente pas ce choix (conséquence de D13).
- Tranche 7 : pages du site à reprendre en plus, `agent/autopilot.md` (arrêt `spike-without-tdd` retiré), `fondations/chantier.md` (en-tête d'exemple, champs protégés) `fondations/trace.md` (plan facultatif, `SPIKE` sans revue) et `agent/modes.md` (effort faible du `planner` pour un changement microscopique).
- Tranche 7 : `review` lit `warning` en plus de `toPresent` : un clone superficiel peut tronquer le dossier.
- Tranches 6 et 7 : textes devenus faux avec la tranche 4 : `new` lance `set-tdd` sur un brouillon, ce qui est refusé (6) ; `amend`, `build` et `write-tests` disent que `set-tdd` trace un amendement dans la spec (7).
- Tranche 5 : retirer aussi le regroupement `signedWithoutTdd` du dossier de décisions, avec le champ `tdd` de la spec (D12) ; tests concernés : `decisions-slices`, `decisions-contested`, `decisions-language`, `decisions-frozen-tests`, `spec`.
- Tranche 4 : la raison de `set-supervision` est facultative ; accorder le message d'un niveau illisible (`lib/supervision.mjs`) et `gapLine` (`lib/cli/slices.mjs`), qui l'écrivent comme obligatoire.
- Tranche 5 : à la réouverture des tests, retirer aussi l'exclusion des EPIC de `supervisionLabel` avec son test de `band.test.mjs`, et fusionner les imports doubles de `./helpers.mjs` (`next-step-supervision.test.mjs`, `review-sections.test.mjs`).
- Tranche 5 : à la réouverture des tests, `band.test.mjs` et `next-step-supervision.test.mjs` importent `SUPERVISION_LABELS` de `lib/supervision.mjs`, et `lib/spec.mjs` ne le réexporte plus (OD9).
- Tranche 3 : écrire aussi le test d'OD7 (`set-reviewed` refuse sans plan accepté, livré en tranche 2 sans test).
- Spec à amender avant la tranche 1 : points a à g, i et j de la conception (fait) ; liste des ADR après le remplacement du 0012 (voir `decisions.md`).
- À relire ligne à ligne : `decideWrite` et ses champs réservés, `setReviewedUpdate`, `setReviewedRefusal`, `testDrivenPhase`, `checkPlanValues`, `reviewValidation`.
- Tranche 1, fixtures : elles gardent leurs options `tdd` et `supervision` mais écrivent aussi les champs de tranche. Aucune réouverture n'est exigée à ce moment ; dès la tranche 2, modifier un test existant en demande une.
- Tranche 1, `check-plan` : écrire le TDD manquant de la tranche en cours, sauf un « non » quand ses tests sont figés, ou rouverts et pas regelés, qui ferait sortir du gel (AD3 de la relecture de l'ADR 0072) ; une revue enregistrée n'empêche rien. Avec un test.
- Tranche 2 avant la 3 : sinon un `FIX` sans plan n'aurait plus de niveau entre les deux. `set-tdd` y écrit déjà `slice_tdd` pour une tranche unique ; sa trace ne passe dans `decisions.md` qu'en tranche 4.
- Tranches 2 et 3 : aucun appel git ajouté à `status`, aux hooks ni au bandeau.
- Tranche 4, la plus dense : si sa relecture dépasse 15 minutes, la couper entre les commandes et le dossier.
- Tranche 5 : `write-guard.mjs` importe `spec.mjs` ; la liste des clés connues vit plus bas, pour éviter un cycle d'imports.
- Skills en retard sur la CLI jusqu'à la tranche 7 : tout fusionner en une seule PR.
- EPIC signés qui portent `tdd: no` (14, 40, 61, 68, 73, 131, 135) : signalés après la fusion ; la page des mises à jour donne la marche à suivre.
- ADR 0071 à 0076 : acceptés le 2026-12-27. Reste à vérifier avant la revue de la tranche 8 que les ADR 0036 et 0043 ne citent pas une règle remplacée.
- Tranches 7 et 8 : mettre à jour les renvois aux ADR 0012, 0045, 0063 et 0064 (`lib/tdd.mjs`, `lib/cli/tdd.mjs`, `lib/review-points-validation.mjs`, `lib/version-bump.mjs`, `site/fondations/supervision.md`).
- Site : présenter la méthode, sans état des lieux ni comparaison à l'état antérieur, hors la page des mises à jour.
