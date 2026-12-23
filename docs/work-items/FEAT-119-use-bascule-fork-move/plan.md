# Plan : FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Lecture côté CLI, décision pure. Une seule implémentation de la règle de la branche officielle (ADR 0050), dans `lib/pointer-official.mjs`, nourrie par `lib/cli/pointer-official.mjs` (`readWorkItemIndex`, un `git log -1` par version auto-déclarée, un `merge-base --independent`, des `--is-ancestor`, `worktree list`, `uncommittedFiles`). Elle rend `{ kind: found | ambiguous | unfound | diverged, branch, ref, commit, candidates, localBehind }`. `decideUse` (réécrit) et `decideMove` (nouveau) la consomment et rendent un refus, des actions git (`switch`, `merge --ff-only`, par des constructeurs purs partagés) ou un rattachement. Le fork de `status` est un fait pur (`forkOf`) qui ne lit que le pointeur et l'arbre courant. Tout découle de l'ADR 0026 : la CLI calcule, la skill lance git puis relance une fois.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/pointer-official.mjs` (nouveau) : règle pure de la branche officielle (regroupement `b`/`r/b`, auto-déclaration, contenance, divergence, version de la branche courante lue sur le disque).
- `plugins/atelier/lib/cli/pointer-official.mjs` (nouveau) : lecture des faits git pour cette règle.
- `plugins/atelier/lib/pointer.mjs` : `decideUse` réécrit (ordre : HEAD, EPIC sans branche d'intégration, clos ici, inconnu partout, ambiguë / divergente / introuvable, officielle = courante, bascule), constructeurs d'actions, `forkOf`.
- `plugins/atelier/lib/pointer-move.mjs` (nouveau) : `decideMove`, texte de l'entrée de `decisions.md`.
- `plugins/atelier/lib/vocabulary.mjs` : termes de l'entrée écrite par `move`.
- `plugins/atelier/lib/cli/pointer-use.mjs` : `--here`, sortie `{ id, actions }`, affichage des commandes sans `--json`.
- `plugins/atelier/lib/cli/pointer-move.mjs` (nouveau) et `plugins/atelier/lib/cli.mjs` : commande `atelier move`.
- `plugins/atelier/lib/cli/next-step.mjs`, `plugins/atelier/lib/band.mjs` : fork dans `status` (texte, `--json`, `--band`).
- `plugins/atelier/test/` : `pointer-official.test.mjs`, `pointer-use.test.mjs` scindé (`pointer-use-switch`, `pointer-use-here`), `pointer-move.test.mjs`, tests compagnon, `band.test.mjs`, `next-step-command.test.mjs` ; les tests FEAT-46 qui exigent la réécriture de `branch:` sont réécrits sous les étiquettes FEAT-119.
- `plugins/atelier/skills/use/SKILL.md`, `plugins/atelier/skills/move/SKILL.md` (nouvelle), `plugins/atelier/skills/new/SKILL.md` (des actions rendues y sont une erreur), `plugins/atelier/skills/close/SKILL.md` (à vérifier).
- `site/reference/commandes.md`, `site/fondations/chantier.md`, `site/reference/configuration.md`, `site/reference/limites.md` (dépôt superficiel), `site/cycle/intention.md`, `site/cycle/cloture.md`, `site/projet/compagnon.md` (ajoutée à la tranche 9).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Règle de la branche officielle et bascule de `use` vers une branche locale — AC couverts : AC-1, AC-2, AC-4, AC-11, AC-14, AC-15, AC-24, AC-31 — TDD : oui
2. Refus et garde-fous de la bascule — AC couverts : AC-3, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-12, AC-13, AC-32 — TDD : oui
3. `use --here` — AC couverts : AC-16, AC-17, AC-18 — TDD : oui
4. Fork dans `status` et le bandeau — AC couverts : AC-19 — TDD : oui
5. `move` nominal — AC couverts : AC-20, AC-21, AC-22, AC-23 — TDD : oui
6. `move` comme remède d'une branche officielle introuvable — AC couverts : AC-25 — TDD : oui
7. Compagnon : `use`, `--here` et `move` — AC couverts : AC-26, AC-27, AC-28 — TDD : oui
8. Skills `use`, `move` et `new` — AC couverts : AC-29 — TDD : non
9. Site — AC couverts : AC-30 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Règle de la branche officielle et constructeurs d'actions git : zones à relire ligne à ligne ; seules `switch` et `merge --ff-only` sont rendues, après les contrôles d'arbre propre et de worktree, et rien n'est écrit quand une action ou un refus est rendu.
- Coût en appels git : un `git log -1` par version auto-déclarée seulement, borne écrite dans l'ADR 0050 ; `status` et le bandeau ne lisent aucune autre branche.
- Dépôt superficiel (clone cloud avec peu d'historique) : les tests d'ancêtre peuvent mentir ; à signaler dans `site/reference/limites.md`.
- Tests FEAT-46 qui exigent l'ancienne réécriture de `branch:` : réécrits dans le commit des tests de la tranche 1, annoncés à la revue.
- `move` relancé avant son commit : la branche courante est déjà officielle (AC-31), donc AC-23 refuse « déjà la branche officielle » ; le refus invite à commiter la spec et `decisions.md` en cours.
- Orientation vers `/atelier:branches` après un `move` : `judgeBranch` jugera l'ancienne branche « gardée » ; limite connue, suite à noter au bilan.
- Windows : chemins de worktree et pathspec de `git log` écrits avec `/` ; la CI couvre les deux systèmes.
- Tranches 1 à 7 : la CLI rend `{ id, actions }` alors que la skill `use` du plugin actif (celui de `main`, ADR 0008) ne le sait pas encore ; sans effet tant que la branche n'est pas fusionnée.
