# Bilan : TEC-51 Rattraper les ADR

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
Lot 1 d'EPIC-50 : douze ADR de rattrapage (0002 à 0013, décisions A à J du §4 d'EPIC-50), acceptés par Didier le 2026-12-02, et `CLAUDE.md` qui renvoie vers eux. Documentation seule, aucun changement de comportement du plugin. En chemin, la doctrine des ADR a été précisée : un ADR énonce la règle voulue ; les écarts du code sont des suites, pas un contenu de l'ADR (spec amendée, §4 d'EPIC-50 aussi).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : un ADR par décision A à J, numérotés 0002 à 0013, atomiques | livré | revue (revues 1 à 6) |
| AC-2 : en-tête au format du §4 d'EPIC-50, « Décision prise le » = `done_at` du dernier chantier qui a fixé la règle | livré | revue (RD3, RD11) |
| AC-3 : sections, < 1 500 mots (360 à 545), ≥ 2 alternatives dont statu quo, ≥ 1 conséquence négative, décision en « doit / ne doit jamais » | livré | revue, `wc -w` |
| AC-4 : chaque « doit » appliqué ou écart connu, écart en suite et jamais dans l'ADR | livré | revue 6 (inventaire des écarts : suites F2 à F8) |
| AC-5 : acceptation explicite, tracée dans `decisions.md` dans le même commit que le statut | livré | `decisions.md`, commit d586c52 |
| AC-6 : les lignes de `CLAUDE.md` qui reprennent un ADR le citent | livré | revue (RD7, RD13, RD17) |
| AC-7 : périmètre du diff, ADR 0001 intact, `npm test` vert, pas de collision de numéros | livré | `git diff --stat`, `git ls-tree` sur toutes les branches distantes le 2026-12-02, `npm test` (796 tests) |

Écarts : AC-4 amendé en cours de revue (règle voulue, écarts en suites) ; §3 et AC-7 amendés pour permettre l'amendement du §4 d'EPIC-50.

## 3. Choix techniques
- Numérotation dans l'ordre du tableau d'EPIC-50 (0002 = A … 0013 = J), poussée dès le brouillon.
- Un ADR énonce la règle voulue ; un écart du code n'en est pas retiré et n'y est pas écrit : il devient une suite (`decisions.md`, 2026-12-02).
- Alternatives reconstituées au rattrapage, signalées dans chaque Contexte.
- Les règles de conduite sans contrôle (H, première règle de G1) sont portées par `CLAUDE.md`, avec renvoi.

## 4. Éléments de code principaux
- `docs/decisions/0002-…md` à `docs/decisions/0013-…md` : les douze ADR.
- `CLAUDE.md` : renvois vers 0002, 0008, 0009, 0010, et nouvelle ligne de 0011.

## 5. Pistes écartées
- Rétrécir un ADR pour coller au code (revues 1 à 5 sur 0002) : fige la dette comme si c'était la règle (Didier).
- Lister les écarts dans l'ADR : « l'ADR n'est pas un chantier » (Didier).
- Tracer les points de relecture de spec (SB, SD) dans `decisions.md` : la relecture de spec n'est pas archivée (RD27).

## 6. Dette assumée
- Écarts aux ADR déjà couverts par des chantiers prévus, donc sans suite : `[<ID>]` dans les commits (FEAT-47, `check-commits`) ; deux langues (EPIC-14, lots 4 à 6) ; acceptation d'un ADR par commande et garde (FEAT de détection d'EPIC-50).
- La branche est partie de `epic/EPIC-50-ne-plus-rater-adr` avant la fusion squash de #47 : ses cinq commits `[EPIC-50]` restent dans l'historique de la branche, sans différence de contenu avec `main`.
- Le commit 17bcdaa n'a pas de scope (`docs:`), exception acceptée (RD10).
- Le template `templates/adr.md` et l'ADR 0001 restent à l'ancien format jusqu'au FEAT de détection d'EPIC-50.

## 7. Suites
- F1 : le FEAT de détection d'EPIC-50 ne doit pas exiger l'égalité titre / nom de fichier d'un ADR : les noms sont abrégés, comme 0001 (RD8).
- F2 : base de travail et branches d'intégration tenues par la CLI (écart à ADR 0002) : une commande rend la base résolue, la branche par défaut, le remote retenu et les EPIC à branche d'intégration ouverts ; `set-reviewed` et `close-check` refusent une branche d'intégration divergée quelle que soit la portée (aujourd'hui seulement en tranche 1 d'un chantier en tranches) ; `new`, `review`, `close`, `use` et `plan` appellent la commande au lieu de recoder (RD18).
- F3 : préalables et plans refusés par les commandes (écart à ADR 0002) : `check-plan` refuse une spec non signée, contrôle le plan d'un EPIC et la numérotation des tranches par rapport au plan commité ; préalable de `/atelier:amend` (spec signée et commitée) tenu par une commande ; `set-reviewed` refuse une tranche qui laisse un point reporté vers elle.
- F4 : calculs rendus par la CLI (écart à ADR 0002) : `/atelier:sign` affiche `nextStep` au lieu de recalculer l'étape ; `review-ids` liste les points reportés vers la tranche en cours et numérote les requalifications et relances ; `status --json` donne les AC de la tranche en cours et, pour un SPIKE sans TDD, la prochaine tranche.
- F5 : `hook-gate` signale une spec signée dont le corps a été modifié par le shell sans entrée d'amendement (écart à ADR 0004).
- F6 : identité du signataire : `signed_by` vient de `git config user.name`, nom de l'agent en session cloud ; le rendre juste sans édition à la main (écart à ADR 0003 et 0013).
- F7 : version du plugin en session cloud : documenter le vrai script (`marketplace update`, réinstallation) dans `site/projet/installation.md` et `/atelier:init`, retirer la promesse « dernière version », et faire signaler au démarrage une version installée plus ancienne que celle de la branche par défaut (constaté le 2026-12-02 : 0.13.0 installée, 0.16.1 sur `main`) (écart à ADR 0008).
- F8 : petites conformités : entrées d'amendement de `set-tdd` passées par `VOCABULARY` (ADR 0009) ; `workItemsDir` et `decisionsDir` lus par les skills `new`, `close`, `init` (ADR 0010) ; retrait de la lecture des sections « Tour » des vieux `review.md` si aucune commande n'en a besoin (ADR 0011).

## 8. Verdict de revue
Six revues (tranche unique), base 47e3637, revue enregistrée au commit aae8f32.

| Point | Traitement |
|---|---|
| RB1 | corrigé (6b8f808), puis repris par RB3, RB4 et la doctrine du 2026-12-02 (c864b8f) |
| RB2 | corrigé (6b8f808) |
| RB3 | corrigé (430e87d), puis remplacé par la doctrine du 2026-12-02 (c864b8f) |
| RB4 | corrigé (07a20d7), puis remplacé par la doctrine du 2026-12-02 (c864b8f) |
| RD1 à RD7 | corrigé (6b8f808) |
| RD8 | reporté (suite F1) |
| RD9 | corrigé (6b8f808) |
| RD10 | exception acceptée (Didier) |
| RD11, RD12 | corrigé (6b8f808) |
| RD13 à RD16 | corrigé (430e87d) |
| RD17 | corrigé (07a20d7) |
| RD18, RD19 | corrigé (387e50c), puis remplacé par la doctrine du 2026-12-02 ; écart de code en suite F2 |
| RD20, RD21 | corrigé (aussi remplacés par la doctrine du 2026-12-02) |
| RD22 à RD25 | corrigé (1b4504e) ; écarts en suites F6, F7, F8 |
| RD26 | spec amendée |
| RD27 | écarté (relecture de spec non archivée, décision de Didier du 2026-11-28) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-02
