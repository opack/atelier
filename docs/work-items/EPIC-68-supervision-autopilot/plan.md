# Plan : EPIC-68 Supervision ajustable et autopilot

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche

L'autopilot ne change pas qui décide, seulement qui relance : les décisions vivent dans les skills d'étape, l'enchaînement dans l'autopilot. D'où quatre lots, au lieu des trois du découpage proposé par la spec : le niveau existe et agit dès le lot 1 (le relecteur de tests remplace l'humain en `light`), `light` est complet au lot 2 (y compris la validation par l'IA des revues de tranche et du commit de `build`), l'autopilot ne fait qu'enchaîner au lot 3, `minimal` vient en dernier.

Ordre strictement séquentiel : le plugin actif dans ce dépôt est celui de la branche par défaut (ADR 0008), chaque lot est donc fusionné et sa version montée avant que le suivant s'en serve. Les AC « vérifiés sur un chantier réel » le sont sur un lot mené après la fusion de celui qui livre le comportement : AC-3 sur le lot 3 (mené en `light`), AC-5 et AC-6 sur le lot 4 (mené par `/atelier:autopilot` en `light`), AC-10 sur un chantier mené en `minimal` après la fusion du lot 4, avant la clôture de l'EPIC.

## Lots

| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | FEAT-74 | Niveau de supervision : clé `supervision` (spec et `.claude/atelier.json`), résolution unique dans la CLI, erreur sans repli (y compris pour un EPIC qui déclare le champ, et dans les commandes qui résolvent le niveau), `status --json` / texte / bandeau, champ `nextCommand` dans `status --json`, champ posé par `/atelier:new` et annoncé par `/atelier:sign`, supervision vide pour un EPIC, relecteur de tests qui remplace la relecture humaine des tests en `light` et `minimal` (SB5), ADR de la supervision confronté aux ADR 0006 et 0013, note de version, site. TDD pressenti : oui pour la résolution, la validation, l'affichage, `nextCommand` et le test de garde d'AC-2 ; non pour les skills, l'agent, l'ADR et le site. | FEAT | — | AC-1, AC-2, AC-12, AC-9 (niveaux, table), AC-11 |
| 2 | FEAT-77 | `light` complet : classement des points (correction directe, décision, information) par le reviewer, l'overfit-checker et le relecteur de tests ; table appliquée pour `full` et `light` dans `review`, `build` et `write-tests` ; validation de la revue de tranche et du commit de `build` par l'IA quand aucun point n'attend l'humain ; arrêt sur amendement et sur assertion figée ; relance limitée au diff des corrections, plafonnée à deux passages ; `plan.md` tenu à jour ; marqueur `Claude` des entrées de `decisions.md` ; site. TDD pressenti : non (texte de skills et d'agents). | FEAT | lot 1 | AC-3, AC-4 (`light`), AC-9, AC-11 |
| 3 | FEAT-79 | Autopilot : sous-agent `test-writer` utilisé par `write-tests`, skill `/atelier:autopilot` guidée par `nextCommand`, contrat de fin d'étape commun aux skills d'étape, refus d'un EPIC, limite de contexte documentée, site. TDD pressenti : non. | FEAT | lot 2 | AC-5, AC-6, AC-9 (autopilot), AC-11 |
| 4 | FEAT-82 | `minimal` : délégation (plan et TDD des tranches, assertions figées, bloquants, décisions), dossier de décisions présenté avant la validation de la revue du chantier, revue unique comprise ; portée de l'ADR 0006 si le lot 1 ne l'a pas modifiée ; site. TDD pressenti : oui pour le dossier de décisions ; non pour le texte des skills. | FEAT | lots 2 et 3 | AC-4 (`minimal`), AC-7, AC-8, AC-10, AC-9, AC-11 |
| 5 | FEAT-132 | Niveau de supervision réglable par tranche : déclaration au plan, niveau effectif, changement en cours de route | FEAT | — | — |

AC-11 est transversal : chaque lot le vérifie sur les skills qu'il modifie, la clôture de l'EPIC le constate pour l'ensemble.

## Risques et points d'attention

- Relecteur de tests à la place de l'humain en `light` et `minimal` (lot 1 ; le défaut est `full` depuis l'amendement du 2026-12-07), l'affaiblissement le plus fort de l'EPIC : son brief exige, pour chaque AC de la tranche, l'assertion qui le vérifie et ses cas limites, jamais la simple présence d'un test ; dans le doute, il classe le point en décision. À relire ligne à ligne.
- `set-reviewed` lancé sans « oui » humain en `light` (lot 2) : la condition « aucun point n'attend l'humain » se vérifie dans `review.md` (traitements tous `corrigé` ou `test ajouté`), pas sur une impression de la skill ; `sign` et `close` restent en `disable-model-invocation: true` (ADR 0013).
- L'autopilot doit distinguer « étape finie » de « l'étape attend l'humain » (lot 3) : comparer `atelier status --json` avant et après chaque skill d'étape (phase, tranche, état de revue, commit des tests) ; il continue si l'état a avancé sur le disque, sinon il s'arrête et présente la sollicitation ; contrat de fin d'étape explicite dans chaque skill en complément.
- Boucles de relance : le plafond de deux passages (lot 2) est la parade ; le lot 3 l'éprouve en conditions réelles.
- Contexte de session sur un long chantier : `/clear` puis relance, briefs des sous-agents limités à des chemins.
- Dossier de décisions (lot 4) : retrouver les fichiers modifiés par une tranche passée et le commit de consignation d'une ligne réécrite est fragile ; tests sur un dépôt git de fixture, cas de réécriture compris.
- `supervision` ne rejoint ni `COMMAND_SPEC_FIELDS` ni `FROZEN_AFTER_SIGNATURE_FIELDS` : un amendement doit pouvoir le changer (ADR 0012). La garde actuelle (`amendmentRefusal`) couvre déjà AC-2, un test étiqueté suffit.
- Zones à relire ligne à ligne : règle de résolution et erreur sans repli (lot 1) ; validation par l'IA et appel de `set-reviewed` (lots 2 et 4) ; règles d'exception et d'écart des bloquants en `minimal` (lot 4).
