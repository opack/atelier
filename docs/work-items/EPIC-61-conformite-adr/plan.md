# Plan : EPIC-61 Conformité aux ADR

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
<!-- 2 à 5 lignes : comment la vision se découpe et dans quel ordre on la réalise, et pourquoi. -->
Sept lots, un par enfant déjà ouvert. TEC-95 d'abord : il pose la définition de « déduire une valeur de git », l'ADR « Remplace : 0002 » et l'inventaire, sans lesquels TEC-96 n'a pas de liste de travail. Puis les lots de la CLI, dans l'ordre de ce qu'ils réutilisent : TEC-96 fixe le remote et la branche par défaut, TEC-101 crée le calcul des points reportés vers une tranche, TEC-102 réutilise les deux. FEAT-103, FIX-104 et TEC-105 avancent en parallèle dès leur signature. Chaque enfant part de `main`, y est fusionné et monte la version du plugin ; un lot qui modifie un hook est jugé par l'ancienne garde jusqu'à sa fusion (ADR 0008).

## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-61), livrable seul.
| Ordre | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|
| 1 | <lot> | FEAT | — | AC-1 |
| 2 | <lot> | TEC | lot 1 | AC-2 | -->
| Ordre | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|
| 1 | TEC-95 : commande `new-tests` et recette de `write-tests`, inventaire des recettes git, nouvel ADR « Remplace : 0002 » | TEC | FEAT-74 (fusionné) | AC-1 |
| 2 | TEC-96 : valeurs git rendues par la CLI (remote, branche par défaut, base de la revue, EPIC à branche d'intégration ouverts, nature d'un diff de spec, mesures du reviewer) ; recettes de `new`, `use`, `review`, `follow-ups`, `close`, `plan`, `list`, du reviewer et des entrées non attribuées | TEC | lot 1 (inventaire ; ADR accepté avant sa signature) | AC-1, AC-7 (part de F2) |
| 3 | TEC-101 : calculs rendus (`sign` lit `nextStep`, `review-ids` et les points reportés vers la tranche en cours, `status --json` et les AC de la tranche, prochaine tranche d'un SPIKE sans TDD) | TEC | lot 1 (`skills/write-tests/SKILL.md`) | AC-1 (`sign`), AC-2, AC-7 (F4) |
| 4 | TEC-102 : préalables refusés (`check-plan`, préalable de `/atelier:amend`, `set-reviewed` et les points reportés) et refus d'une branche d'intégration divergée quelle que soit la portée | TEC | lot 3 (points reportés vers une tranche) ; lot 2 pour la branche divergée (règle du remote) | AC-1 (`amend`), AC-3, AC-7 (F3, part de F2) |
| 5 | FEAT-103 : spec signée modifiée hors amendement signalée au hook de fin de tour, limite dans `site/reference/limites.md` | FEAT | — | AC-4, AC-7 (F5) |
| 6 | FIX-104 : signataire juste en session cloud (signature, acceptation d'un ADR), refus si le nom est introuvable | FIX | — (coordonner avec le lot 3 sur `skills/sign/SKILL.md`) | AC-5, AC-7 (F6) |
| 7 | TEC-105 : version du plugin signalée au démarrage, script d'installation réel au site et dans `/atelier:init` | TEC | lot 2, souple (remote et branche par défaut lus) | AC-6, AC-7 (F7) |

## Risques et points d'attention
<!-- - risque : parade -->
- Recouvrement TEC-96 / TEC-102 : `baseRefOf` et `integrationRefs` (`lib/cli/integration.mjs`) portent `origin` en dur, que les deux touchent ; parade : le refus de TEC-102 nomme le remote de la règle de TEC-96, donc sa partie « branche divergée » après TEC-96 (ses tranches `check-plan` et `amend` peuvent partir avant). Le motif `integration-diverged` de TEC-95 suit.
- Recouvrement TEC-101 / TEC-102 : « points reportés vers la tranche en cours » sert `review-ids` et le refus de `set-reviewed` (`lib/review.mjs`) ; parade : une seule fonction pure dans `lib/review-points.mjs`, créée par TEC-101.
- `lib/cli/next-step.mjs` (306 lignes) est touché par TEC-96, TEC-101 et TEC-105 (`hookSessionStart`) ; parade : TEC-96 rend ses valeurs par une commande dédiée (ou `atelier base`) plutôt que par `status`, et scission du module si le seuil de 400 lignes approche.
- FEAT-103 risque de recoder la garde : la règle « corps modifié sans nouvelle entrée » existe dans `amendmentRefusal` (`lib/write-guard.mjs`) avec `COMMAND_SPEC_FIELDS`, et `decideStop` (`lib/stop-hook.mjs`) signale déjà une fois par état ; parade : les réutiliser. Fausses alertes possibles pendant `/atelier:amend` et après les écritures de la CLI (`sign`, `set-tdd`, `reopen-tests`, `use`) : à relire ligne à ligne. En compagnon, comparer au `HEAD` du compagnon.
- FIX-104 : `gitUserName` (`lib/cli/common.mjs`) se rabat sur « inconnu » ; c'est une règle d'autorisation (ADR 0013) qui ne doit jamais retomber sur le nom de l'agent ; la source du nom se tranche dans le chantier, sans question à chaque signature (une skill ne pose de questions que sur ce qui manque).
- TEC-105 : `defaultBaseRef` se rabat sur `main` ou `master` en local, ce que l'AC-6 n'admet pas ; parade : attendre la règle de TEC-96 ou consigner l'écart. La conséquence de l'ADR 0008 « sans que rien ne le signale » deviendra inexacte : la décision ne change pas, pas de nouvel ADR.
- TEC-96 : son brouillon cite encore `rel_origin: TEC-51/F2, TEC-51/F4` et « ADR 0002 (amendé par TEC-95) » ; à corriger avant sa signature. Changement de comportement possible sur un dépôt sans `origin` : tests avec un autre remote.
- Recettes git ajoutées pendant l'EPIC (TEC-105 dans `init`, FEAT-103 dans un hook, chantiers hors EPIC) : chaque enfant applique la règle à ses ajouts ; le `grep` de clôture (AC-1) les rattrape.
- ADR candidats, à décider dans leurs enfants : la règle du remote (TEC-96), la source du signataire (FIX-104).
