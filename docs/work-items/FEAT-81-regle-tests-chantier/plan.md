# Plan : FEAT-81 Règle des tests de chantier

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Énoncer la règle dans peu d'endroits, avec les mêmes mots. `test-writer`, `implementer` et `reviewer` la portent, car un agent ne voit que son propre fichier ; `write-tests` et `build` y renvoient (SD7) ; `site/cycle/tests.md` la porte pour le lecteur, les autres pages y renvoient.

La procédure de retrait vit dans une section unique de `skills/build/SKILL.md`, « Retirer une preuve ponctuelle », entre les §1 et §2 ; `write-tests` et `review` y renvoient. Répartie dans les trois skills, elle dériverait. Son contenu :
- Déclencheur : le plan (ou la spec) fait retirer une preuve dans la tranche en cours, ou un `RB` la signale.
- Relever d'abord le commit à citer dans `atelier status --json`, jamais dans git (ADR 0026) : `workItem.testsCommit` en TDD (la réouverture le vide), `head` après le premier commit sans TDD (tout commit de documents le déplace).
- Dernier lancement. En cas d'échec, rien n'est retiré.
- Écrire et commiter la trace dans `decisions.md` avant la réouverture : entre le commit des tests et le gel, elle ferait refuser `freeze-tests`. Sans marqueur `(Claude)`.
- Retirer selon `testDrivenPhase` : `implementing`, par `/atelier:write-tests` avec la raison, qui commite les seuls fichiers de test ; `none`, par une seconde mission d'`implementer` puis un second commit. Ce qui ne servait qu'à la preuve (utilitaire, fixture, fichier vide) part avec elle.
- `atelier checks`, puis la suite normale (`overfit-checker` en TDD, validation, commit). Sans TDD en `full`, une seule question couvre les deux commits.
- Rejouer une preuve retirée : restaurer son fichier depuis le commit cité, lancer, puis le ramener à `HEAD` (ou le supprimer s'il n'y est plus), seulement si ce fichier n'a pas de changement non commité.

Une preuve se nomme dans une section `## Preuves ponctuelles` du plan, une puce par preuve : ce qu'elle prouve, `fichier › nom`, tranche qui l'écrit, tranche qui la retire. Atelier ne la lit pas.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/agents/test-writer.md` : retirer « EPIC-55 » ; dernière tranche qui livre du code ; caractérisation distincte des valeurs figées ; « ne rejoint pas la suite », faux pendant le chantier.
- `plugins/atelier/agents/implementer.md` : la règle, la preuve non nommée rendue comme décision, la mission de retrait ; description et « Interdit » ajustés.
- `plugins/atelier/agents/reviewer.md` : `RD` et `RB` de l'AC-7 et leurs exceptions (test d'une tranche précédente, conformité, point 7, couverture du chantier).
- `plugins/atelier/agents/overfit-checker.md` : exception, et `decisions.md` ajouté à ce qu'il reçoit. `test-reviewer.md` : dernière tranche qui livre du code.
- `plugins/atelier/agents/planner.md` : proposer un invariant ou une preuve ; déplacer le retrait si une reconception change la dernière tranche de code.
- `plugins/atelier/skills/` : `build`, `write-tests`, `review`, `plan`, `close`.
- `plugins/atelier/templates/` : `plan.md`, `spec-ref.md` (§4), `spec-tec.md` (§5), `report.md` (commentaire en section 2, sans section nouvelle).
- `site/` : `cycle/{tests,conception,implementation,revue,cloture}.md`, `fondations/supervision.md`, `reference/glossaire.md` ; et, absentes du §3 de la spec mais contraires à la règle, `reference/commandes.md`, `agent/revue.md`, `projet/compagnon.md`.
- `CLAUDE.md` (une ligne citant l'ADR 0058), version du plugin.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->
1. Les agents énoncent et appliquent la règle : `test-writer`, `implementer`, `reviewer`, `overfit-checker`, `test-reviewer` — AC couverts : AC-1, AC-3, AC-5, AC-7 — TDD : non
2. Nommer et citer une preuve : `planner`, `plan`, `close`, les quatre templates — AC couverts : AC-2, AC-8, AC-9 — TDD : non
3. Retirer une preuve : `build`, `write-tests`, `review`, retouches de `close`, `implementer` et `test-writer` — AC couverts : AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-9 — TDD : non
4. Site, `CLAUDE.md`, montée de version — AC couverts : AC-1, AC-4, AC-9, AC-10, AC-11 — TDD : non

La tranche 3 s'appuie sur la forme du plan fixée en tranche 2. La tranche 4 suppose l'ADR 0058 accepté. Ce chantier n'a aucune preuve ponctuelle.

## Risques et points d'attention
<!-- - risque : parade -->
- Exception trop large (zone critique, à relire ligne à ligne) : écrire partout la même exception fermée, une preuve nommée au plan ou à la spec, dans la tranche qui la retire ou sur un `RB`. Relire surtout `write-tests` (§0, « Tests de la tranche seulement », « Supprimer un test ») et `build` (« Arrêts », « Sans TDD »).
- Double question en `full` : l'accord de réouverture est demandé par `write-tests` seul.
- Preuve inscrite en cours de route : l'AC-3 exige l'inscription au plan avant l'écriture, à dire comme exception à « Écart au plan ».
- Plan nu d'un compagnon (créé pour les seules lignes de lien) : traité comme « sans plan », la preuve est nommée dans la spec.
- `RB` à la revue de la dernière tranche en TDD : la réouverture efface la trace d'`overfit-checker` ; `review` enchaîne `write-tests`, puis `build`, puis la relance.
- Tests de contrat : `docs-test-labels.test.mjs` lit ligne par ligne, toute ligne qui parle d'étiquette mentionne le compagnon ; `docs-slices-no-code.test.mjs` exige que l'exemple de `templates/plan.md` reste dans « Tranches ».
- Dérive entre les énoncés : mêmes phrases, comparées à la revue du chantier.
- Registre du site (ADR 0049) : pas d'impératif, gras limité, aucun titre renommé (ancres).
- Lien de PR en projet : le commit `report pr` suit la clôture, `close` dit de le pousser avant la fusion.
- Version : `version:minor`, à refaire si `main` avance.
