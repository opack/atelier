# Plan : FEAT-145 Documents de chantier courts

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Un module pur `lib/document-length.mjs` compte les mots d'un document et porte les seuils ; `commit-docs` s'en sert après le commit, avant le push du compagnon, sans jamais échouer à cause de la mesure. Le comptage est partagé avec `checkAdrForm`. Le reste est du texte : le bilan et la clôture d'abord, car ils touchent au verdict de l'utilisateur, puis les autres consignes, puis le site.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/document-length.mjs` (nouveau) : `hideComments` déplacée d'`adr.mjs`, `countWords` (corps sans en-tête ni commentaires), `WORD_LIMITS` par nom de `FIXED_NAMES`, avertissements.
- `plugins/atelier/lib/adr.mjs` : importe le comptage.
- `plugins/atelier/lib/cli/commit-docs.mjs` : mesure les cinq documents du dossier du chantier parmi les chemins nommés. Type et statut lus dans l'en-tête de la spec ; `CLOSED_STATUSES` vient de `lib/relations.mjs`.
- `plugins/atelier/test/commit-docs-length.test.mjs` (nouveau) : `commit-docs.test.mjs` est à 397 lignes sur 400. Les tests lisent `WORD_LIMITS`, sans figer de valeur.
- `plugins/atelier/templates/` et `templates/en/` : `report` (tranche 2) ; `plan`, `plan-epic`, `decisions`, `review` et les six specs (tranche 3).
- `plugins/atelier/skills/` : `close` (tranche 2) ; `plan`, `review`, `sign`, `amend`, `build` (tranche 3). Agents : aucun changement repéré, à confirmer en tranche 3.
- `site/` : `reference/commandes.md` (seule page avec les seuils), `cycle/cloture.md`, `fondations/trace.md`, `reference/glossaire.md`, `guide/pourquoi.md` ; à vérifier : `cycle/conception.md`, `cycle/revue.md`, `projet/compagnon.md`.

**Message** (sortie d'erreur, code 0), une ligne par document puis une seule ligne de conduite :

```
Avertissement : report.md fait 1169 mots, au-dessus de son seuil de 800 (hors en-tête et commentaires).
Conduite à tenir : ne retirer que ce qui recopie un autre document (un renvoi d'une ligne suffit), jamais une décision, un point de relecture, une preuve ou un amendement ; sinon, justifier le dépassement au bilan, une ligne par document. Une spec signée ne se raccourcit pas : elle se justifie.
```

**Bilan** : 1. Résumé ; 2. Livré vs spécifié (tableau, écarts, une ligne par document trop long « <document> : <mots> mots pour <seuil>, parce que … », une ligne par preuve ponctuelle avec les cinq éléments de l'ADR 0058) ; 3. Choix techniques (renvois d'une ligne) ; 4. Éléments de code principaux ; 5. Dette assumée ; 6. Suites ; 7. Verdict de revue (« Points et traitements : `review.md`. », une ligne par exception, point écarté ou point ayant amendé la spec, puis `Verdict`, `Validé par`, `Date`). « Pistes écartées » et le tableau des points disparaissent.

**Clôture**, avant la demande du verdict :
- écrire le bilan, lignes `Verdict`, `Validé par` et `Date` vides, vidées si une clôture précédente les a remplies ;
- le commiter avec les autres documents du chantier qui existent, description `report` ;
- pour chaque document signalé, retirer ses recopies ou écrire la ligne qui justifie, puis recommiter une fois ;
- sur « Rien à commiter », poursuivre ; sur toute autre erreur, la rapporter et s'arrêter ;
- faire relire le bilan. Le §3 de la skill garde son ordre ; son commit `close` est le premier à porter le verdict.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
En supervision minimal, une tranche sans TDD d'un chantier « tdd: yes » porte sa raison : « TDD : non (raison) ».
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->

1. Seuils mesurés et avertissement de `commit-docs` : tests, comptage, mesure des médianes, valeurs finales — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-6 — TDD : oui
2. Bilan allégé et commité avant le verdict (`report`, `close`) — AC couverts : AC-5, AC-7, AC-8 — TDD : non
3. Autres templates et consignes : une information à un seul endroit — AC couverts : AC-5, AC-8 — TDD : non
4. Pages du site — AC couverts : AC-9 — TDD : non

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier (migration, renommage, forme retirée, valeurs d'avant un REF) et qui ne se réécrivent pas en invariant durable : retirés de la suite avant la revue de la dernière tranche qui livre du code. « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` — écrite en tranche N, retirée en tranche M -->

Aucune.

## Risques et points d'attention
<!-- - risque : parade -->

- Verdict commité trop tôt (ADR 0013, 0060) : lignes vides jusqu'à l'accord ; relire `close` ligne à ligne en tranche 2.
- Décision coupée pour passer sous le seuil : interdite par le message ; vérifiée en revue du diff.
- `commit-docs` sert à toutes les étapes : la mesure ne fait jamais échouer la commande, spec absente comprise.
- Avertissement répété à chaque commit : accepté ; `close` ne traite un dépassement qu'une fois.
- Sections du bilan renumérotées : la CLI accepte tout numéro devant « Suites » ; seuls le commentaire de tête du template et `cycle/cloture.md` citent des numéros.
- Plugin actif de `main` (ADR 0008) : essayer l'avertissement par `node plugins/atelier/bin/atelier`, et écrire le bilan de ce chantier à la nouvelle forme, à la main.
- AC-6 de l'EPIC : compter les mots des skills et des agents avant la tranche 2 et après la tranche 3.
