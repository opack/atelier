# Plan : FEAT-77 Supervision light

## Approche
Toute la règle de validation tient dans une fonction pure, exposée par `atelier review-ids --json` (ADR 0026) ; les skills et les agents appliquent la table de l'ADR 0019 pour `full` et `light`, `minimal` se comportant comme `light` jusqu'au lot 4. La fonction rend la portée attendue, le nombre de revues de cette portée, les points qui attendent l'utilisateur (avec leur raison) et qui valide. Règle fermée par défaut : seuls `corrigé` et `test ajouté` libèrent un point à discuter, un bloquant attend toujours, et une validation vide n'est jamais une validation par l'IA. Ordre des règles : hors d'une revue (spec non signée, `reviewed_commit` présent, EPIC sans revue d'ensemble) → vide ; niveau manquant (supervision invalide) → vide, avec le problème, une spec au niveau valide gardant ce niveau avec une configuration invalide, problème cité (ADR 0019) ; aucune revue de la portée → vide, avec la raison, sauf section illisible comme revue → utilisateur ; `full`, EPIC, revue du chantier ou tranche unique → utilisateur ; `light` ou `minimal` → IA si aucun point n'attend, sinon utilisateur.

## Fichiers et couches touchés
- `plugins/atelier/lib/vocabulary.mjs` : titre de revue (`Revue`), portée `chantier` (la portée `tranche` existe déjà). Le marqueur `Claude` des entrées de `decisions.md` n'y entre pas : aucun code ne le lit (amendement du 2026-12-09, RD2).
- `plugins/atelier/lib/review-points-validation.mjs` (nouveau ; `review-points.mjs` fait déjà 278 lignes) : fonction pure de validation, appuyée sur `parseReviewPoints` et `isPostponedToSlice`.
- `plugins/atelier/lib/slices.mjs` : constante `WORK_ITEM_SLICE` (la valeur `chantier` du champ `slice`), qui remplace le littéral dans `lib/band.mjs`, `lib/close.mjs`, `lib/list.mjs`, `lib/next-step.mjs`, `lib/review.mjs`, `lib/tdd.mjs` et `lib/cli/review.mjs` (tranche 1, voir `decisions.md`).
- `plugins/atelier/lib/cli/review-points.mjs` : champs `scope`, `reviewCount`, `waiting`, `validation` (`ai`, `user` ou `null`) et `validationReason` au premier niveau de `review-ids --json`, à côté de `next` et `open`, inchangés ; niveau lu par `resolveSupervision`, la règle de `status`.
- `plugins/atelier/test/review-points-validation.test.mjs` (nouveau) ; `test/review-points-numbering.test.mjs` : le test TEC-15 AC-10 compare tout le JSON de `review-ids` d'un bloc, reformulé en comparant `next` et `open` un à un, sans assertion perdue.
- `plugins/atelier/agents/reviewer.md`, `agents/overfit-checker.md` : classement des points à discuter ; en tranche 3, `reviewer.md` reçoit aussi la règle de relance (bloquants et décisions seulement, RD9).
- `plugins/atelier/skills/review/SKILL.md`, `skills/build/SKILL.md`, `skills/write-tests/SKILL.md` : table appliquée, relances bornées, `plan.md` tenu à jour, sollicitations sous forme de décision.
- `plugins/atelier/templates/review.md` (informations en texte libre), `templates/decisions.md` (marqueur `(Claude)`).
- `site/fondations/supervision.md`, `site/cycle/` (revue, implémentation, tests), `site/reference/commandes.md` (`review-ids --json`), `site/reference/configuration.md`, `site/guide/vue-ensemble.md`, `site/agent/responsabilites.md`, `site/projet/installation.md` (note « Mise à jour vers 0.28 »).
- `plugins/atelier/.claude-plugin/plugin.json` : version mineure, par `npm run version:minor`, en dernière tranche.

## Tranches
1. Validation calculée par la CLI : termes de `VOCABULARY`, fonction pure, champs de `review-ids --json`, reformulation du test TEC-15 AC-10 — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
2. Classement des points par le reviewer et l'overfit-checker (correction directe, décision, information ; information sans identifiant ni place dans les tableaux) — AC couverts : AC-4 — TDD : non
3. Skill `review` et template `review.md` : validation par l'IA seulement si `validation` vaut `ai`, plafond de deux revues lu dans `reviewCount`, relance sur le diff des corrections, `plan.md` et marqueur `Claude`, sollicitations avec options, recommandation et conséquence, « idées » de relance renommées « informations » (§2 et §4), règle de relance ajoutée à `agents/reviewer.md` (RD9) — AC couverts : AC-5, AC-7, AC-8, AC-9, AC-10 — TDD : non
4. Skills `build` et `write-tests`, template `decisions.md` : commit sans question en `light` sous conditions, points de l'overfit-checker traités comme des points de revue, écart au plan commité par `commit-docs` après le commit de code, ajout de test sans accord en `light`, arrêt sur amendement et sur assertion figée, « idées » de relance de l'overfit-checker renommées « informations » — AC couverts : AC-6, AC-7, AC-9, AC-10 — TDD : non
5. Site, note de version et version mineure (en dernier, ADR 0008), dont le classement des points et les « informations » à la place des « idées » de relance (`site/cycle/revue.md`) — AC couverts : AC-11 — TDD : non

## Risques et points d'attention
- `set-reviewed` lancé par l'IA à tort : zone critique, à relire ligne à ligne (fonction de validation et §5 de la skill `review`) ; tests sur chaque traitement, la casse (`Corrigé`), `corrigé (abc), reporté de la tranche 2`, un bloquant corrigé, un report non repris, un titre non reconnu.
- Test figé d'un autre chantier (TEC-15 AC-10) : sa reformulation se fait par une réouverture à l'écriture des tests de la tranche 1 ; le relecteur de tests en est informé.
- Anciens titres de revue (`## Revue : tranche N : …`, `## Tour N`) dans les chantiers clos : seule la `review.md` du chantier actif est lue, et un titre non reconnu y renvoie à l'utilisateur (amendement du 2026-12-09).
- Validation du commit de `build` : faits de session (points de l'overfit-checker, arrêt d'`implementer`), que la CLI ne peut pas calculer ; rien n'est tiré de git (ADR 0026), la condition s'écrit sans ambiguïté dans la skill.
- ADR 0008 : ce chantier tourne avec le plugin de main ; seule la tranche 1 éprouve le relecteur de tests (suite FEAT-74/F3), constat au bilan.
