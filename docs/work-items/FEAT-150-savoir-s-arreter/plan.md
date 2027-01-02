# Plan : FEAT-150 Savoir s'arrêter : relectures bornées et objectifs en ratio

## Approche
<!-- 2 à 5 lignes : la solution retenue. Options écartées et raisons vont dans decisions.md. -->
La clé `maxReviewPasses: 2` entre dans `DEFAULT_CONFIG` ; une fonction pure la valide et `atelier review-ids --json` rend `maxReviewPasses` (l'entier, ou `null`) et `maxReviewPassesProblem` (`null`, ou le message), avec le code de sortie 0.
`review`, `build`, `sign` et `adr` lisent cette limite, s'arrêtent si elle est invalide et suivent la règle « à la limite » de la spec ; seul `review` compte par `reviewCount`.
Le cas improbable prolonge « Verdict » dans les relecteurs (dans « Classer chaque point » pour `test-reviewer`), avec ses trois exceptions.
Le ratio tient en une puce dans `new` et une dans `spec-critic`.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/common.mjs` : la clé et son défaut.
- `plugins/atelier/lib/review-points.mjs` : validation de la limite (fonction pure).
- `plugins/atelier/lib/cli/review-points.mjs` : les deux champs dans la sortie `--json`.
- `plugins/atelier/test/review-points-validation-command.test.mjs` : défaut, valeurs déclarées (dont 1), valeurs invalides (0, -1, 1.5, "2", `null`).
- `plugins/atelier/skills/{review,build,sign,adr}/SKILL.md` : la limite lue et la règle « à la limite ». Dans `review`, toutes les mentions de deux revues en dur disparaissent (en-tête compris), les deux exceptions restent.
- `plugins/atelier/skills/write-tests/SKILL.md` : nuance sur le nouveau passage d'`overfit-checker` après une réouverture.
- `plugins/atelier/agents/{reviewer,overfit-checker,spec-critic,test-reviewer}.md` : le cas improbable.
- `plugins/atelier/skills/new/SKILL.md` et `plugins/atelier/agents/spec-critic.md` : l'objectif en ratio.
- `site/guide/demarrage-rapide.md` : la limite de passages, à la place de « autant de revues que nécessaire » (RD1).
- `site/reference/{configuration,commandes}.md`, `site/cycle/{intention,signature,tests,implementation,revue}.md`, `site/fondations/supervision.md` : les trois règles, chacune là où elle s'applique.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC. -->
1. Limite de passages réglable, verdict du cas improbable, objectif en ratio — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7 — TDD : non

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier, retirés de la suite avant la revue de la dernière tranche qui livre du code. « Aucune. » s'il n'y en a pas. -->
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Règle du cas improbable trop large, un vrai défaut serait déconseillé : les trois exceptions du §2 dans chaque agent, et « Continue de chercher et de signaler tout ce que tu trouves » reste. Dans `spec-critic`, l'exception vise ce que la spec exige déjà, pas tout cas limite qu'il proposerait d'ajouter.
- Réouverture des tests à la limite, dans `build` : elle efface la trace d'`overfit-checker`, que `set-reviewed` exige. Elle n'impose pas de nouveau passage ; la trace s'enregistre à la fin de l'étape 3, comme d'habitude.
- `maxReviewPasses: 1` interdit toute relance automatique, même après la correction d'un bloquant : le dire dans la page de configuration.
- `common.mjs` (397 lignes) et `review-points.mjs` (371) approchent le seuil de 400 : ajouts minimaux.
- Aucun test sur la formulation d'une skill ou d'un agent (ADR 0058) : ces textes se vérifient en revue, dont une recherche de « deux revues », « au plus deux » et « plafond ».
