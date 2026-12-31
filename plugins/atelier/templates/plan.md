# Plan : {{ID}} {{TITLE}}

## Approche
<!-- 2 à 5 lignes : la solution retenue. Options écartées et raisons vont dans decisions.md. -->

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

## Tranches
<!-- Une sous-section « ### N. <titre> » par tranche, dans l'ordre, un tableau de configuration juste sous son titre, puis un texte libre.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Champs : « AC couverts » (si la tranche en couvre), « TDD » (oui ou non, toujours), « Supervision » (full, light ou minimal, en minuscules, toujours), « Livrable » (sans code), « Agent `<nom>` » (facultatif : `<modèle>` / `<effort>`, ou l'un des deux ; sous-agents : implementer, overfit-checker, reviewer, test-writer, test-reviewer).
« Détail » est libre ; il porte la raison d'une tranche qui livre du code sans TDD (ligne « TDD ») et celle d'un niveau qui s'écarte du niveau souhaité (ligne « Supervision »).
Une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) porte « Livrable : sans code » (forcément « TDD : non »).
La sous-section facultative « Revue du chantier » règle la revue finale et n'admet que des champs « Agent ».

### 1. <tranche>

| Champ            | Valeur          | Détail               |
|------------------|-----------------|----------------------|
| AC couverts      | AC-1, AC-2      |                      |
| TDD              | oui             |                      |
| Supervision      | full            |                      |
| Agent `reviewer` | `opus` / `high` | <pourquoi ce choix>  |

<texte libre>

### 2. <tranche>

| Champ       | Valeur    | Détail               |
|-------------|-----------|----------------------|
| AC couverts | AC-3      |                      |
| TDD         | non       | <raison>             |
| Supervision | light     | <raison de l'écart>  |
| Livrable    | sans code |                      |

### Revue du chantier

| Champ            | Valeur  | Détail              |
|------------------|---------|---------------------|
| Agent `reviewer` | `fable` | <pourquoi ce choix> |
-->

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier (migration, renommage, forme retirée, valeurs d'avant un REF) et qui ne se réécrivent pas en invariant durable : retirés de la suite avant la revue de la dernière tranche qui livre du code. « Aucune. » s'il n'y en a pas. Une preuve nomme un test, jamais un groupe (describe).
- <ce qu'elle prouve> : `fichier › nom` — écrite en tranche N, retirée en tranche M -->

## Risques et points d'attention
<!-- - risque : parade -->
