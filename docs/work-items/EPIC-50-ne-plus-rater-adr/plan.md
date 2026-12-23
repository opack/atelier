# Plan : EPIC-50 Ne plus rater les ADR

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
<!-- 2 à 5 lignes : comment la vision se découpe et dans quel ordre on la réalise, et pourquoi. -->
D'abord le rattrapage : écrire et faire accepter les ADR des décisions déjà prises, au format du §4 de la spec, à la main. Il a de la valeur tout de suite (les lots d'EPIC-14 décident en ce moment sur les langues et la rétrocompatibilité) et fixe des cas réels sur lesquels l'outillage s'alignera. Ensuite la détection : l'outillage qui fait écrire, accepter, protéger et contrôler les ADR au fil de chaque chantier.

## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-50), livrable seul. -->
| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | TEC-51 | Rattrapage des ADR : décisions A à J du §4 en ADR 0002 et suivants, chacun accepté par l'utilisateur et tracé dans le `decisions.md` du chantier ; lignes de `CLAUDE.md` concernées renvoyées vers leur ADR ; documentation seule, `tdd: no`, sans montée de version | TEC | — | AC-1, AC-2 |
| 2 | FEAT-53 | Détection des ADR au fil du chantier : commande d'acceptation réservée à l'utilisateur, garde sur les ADR, `close-check` (marqueur de portée, ADR `proposée`, doublons), numéro donné par la CLI, consignes des skills et des agents, template, section Process, site ; son plan produit l'ADR de la règle des ADR | FEAT | lot 1 (`rel_depends_on`) | AC-3 à AC-9 |

## Risques et points d'attention
<!-- - risque : parade -->
- Collision de numéros d'ADR avec un chantier parallèle (lots d'EPIC-14) : le lot 1 vérifie les branches distantes avant de numéroter et pousse ses ADR tôt, même en `proposée`.
- Un ADR qui affirme plus que ce que le code applique (cas de E à la relecture) : la revue du lot 1 confronte chaque « doit / ne doit jamais » au code.
- H réexaminé trop tard : le lot 1 le rédige avec sa condition, et le fil d'EPIC-14 est prévenu dès son acceptation.
- Les contrôles du lot 2 rejettent un ADR du lot 1 : ils s'alignent sur ces ADR sans les réécrire (spec §4) ; un écart de format découvert se règle par amendement de cette spec.
