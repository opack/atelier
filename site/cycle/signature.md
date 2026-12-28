# 2. Signature

Objectif : l’utilisateur déclare « cette spec suffit pour lancer le chantier ».

## Intérêt de la signature

Sans signature, le périmètre se décide implicitement pendant que l’agent code. La signature impose un moment où l’utilisateur tranche : ce qu’on fait, ce qu’on ne fait pas, comment on saura que c’est fini.

C’est aussi ce qui permet le principe « pas de code sans intention validée » : tant que la spec n’est pas signée, le hook d’atelier refuse toute modification hors des [chemins libres](../reference/configuration#claude-atelier-json) (`docs/`, `CLAUDE.md`… par défaut).

## Avec atelier

```text
/atelier:sign
```

Sans [nom réglé](../reference/configuration#nom-de-l-utilisateur), la commande renvoie à `/atelier:set-user` et s’arrête, avant toute relecture ; `atelier sign` refuse aussi.

1. **Complétude** : la signature est refusée tant que la spec est incomplète : une section obligatoire absente ou vide, un critère non numéroté, ou un texte à compléter. Chaque type à critères exige au moins un `AC-x` : critères d’acceptation d’un FEAT, critère de non-régression d’un FIX, « Vérification » d’un TEC, « Critère de fin » d’un REF, « Critères d’acceptation globaux » d’un EPIC. Un critère peut se vérifier hors test, par un moyen observable que la spec nomme (revue, CI, déploiement, mesure). Un texte à compléter, c’est un « … » écrit à part (en début de ligne, après une espace ou dans une cellule de tableau), comme dans la ligne de format « Étant donné …, quand …, alors … » recopiée sans être remplie. Collé au mot qui précède (« AC-1, AC-2… »), c’est de la ponctuation. Le code n’est pas fouillé à la recherche de « … » : pour citer un « … » voulu, le mettre en code en ligne (`` `RB2. …` ``).
2. **Relecture critique** : le sous-agent `spec-critic` relit la spec sans voir la conversation qui l’a produite, comme un développeur qui la découvre. Il reçoit la liste des ADR en vigueur (`atelier adr list`) et signale en bloquant une spec qui en contredit un sans le remplacer. Il signale aussi ambiguïtés, cas limites oubliés, critères invérifiables, contradictions avec le code, en points numérotés : `SB1`… (bloquants), `SD1`… (à discuter), à partir du premier numéro libre du chantier (`atelier review-ids`). Un point qui change la spec est cité dans la spec ou dans `decisions.md`. Chaque point arrive avec son bilan : coût de la correction, coût de la non-correction, verdict, et l’option la moins chère quand la correction est disproportionnée ; pour une question, la réponse par défaut et le risque de laisser l’ambiguïté (voir [Bilan de chaque point](./revue#bilan-de-chaque-point)). Relancé dans la même session après des retouches, `spec-critic` fait une relance : il ne retient un point sur du texte inchangé que s’il est bloquant (voir [Relance](./revue#relance)). Chaque passage est enregistré par `atelier record-review spec-critic`, qui écrit sa date dans l’en-tête de la spec, jamais le contenu de la relecture, et la spec est commitée aussitôt. Sans cette trace, `atelier sign` refuse : aucune consigne, aucune option ni le débrayage ne dispensent de la relecture (voir [Des relectures exigées par la CLI](../fondations/supervision#des-relectures-exigees-par-la-cli)). Une retouche faite après la relecture n’exige pas de la relancer. Les relances sont [bornées](./revue#relance) : à la limite, l’utilisateur choisit un passage de plus ou le traitement de ce qui reste sans relecture, à tous les niveaux. Un [cas improbable](./revue#cas-improbable) reçoit le verdict « ne pas corriger », et un objectif de réduction écrit en valeur précise est un point à discuter (voir [Intention](./intention#ecrire-de-bons-criteres-d-acceptation)). Les mêmes règles de relance et de cas improbable valent pour un ADR (`/atelier:adr`).
3. **Arbitrage** : l’utilisateur retient ou écarte chaque remarque. S’il ne signe pas tout de suite, les retouches sont commitées et poussées comme un brouillon (`spec draft`).
   Si la spec déclare pour parent un EPIC planifié dont la colonne « Chantier » ne la cite pas, `atelier check-spec` avertit, sans bloquer : atelier propose alors le lot dont l’objectif concorde, ou l’ajout d’un lot, comme à l’ouverture ([`/atelier:new`](./intention)), écrit le choix de l’utilisateur par `atelier epic-lot` et commite le plan de l’EPIC avec la spec.
4. **Résumé et confirmation** : atelier résume ce que la spec engage (périmètre, critères clés, hors périmètre, TDD), annonce le niveau de supervision effectif et ce qu’il délègue ([détail plus bas](#delegation-annoncee)), avec options, recommandation et conséquence, puis demande explicitement à l’utilisateur de signer. Pour changer de niveau, modifier le champ `supervision:` de la spec avant de signer. Un EPIC n’a pas de niveau. Voir [La supervision](../fondations/supervision).
5. **Signature** : `atelier sign` écrit `status: signed`, `signed_by`, `signed_at` dans l’en-tête, et le niveau de supervision résolu dans le champ `supervision` s’il est resté vide (hors EPIC), puis la spec est commitée seule (description `sign spec`, sujet construit selon la convention de commit du projet), qu’un brouillon ait déjà été commité ou non. Ce commit est le seul à porter `status: signed` ; le diff depuis le dernier `spec draft` montre ce que la relecture a changé. Seule une spec en brouillon peut être signée.
6. **Suite** : atelier relit `atelier status --json` et cite la prochaine étape (`nextStep`). Deux rappels s’y ajoutent sans la remplacer : lancer aussi `/atelier:plan` quand le chantier est gros et que la prochaine commande (`nextCommand`) ne le désigne pas ; pour un `SPIKE`, rester dans le budget fixé.

### Délégation annoncée

| Niveau | Délégué à l’IA | Gardé par l’utilisateur |
|---|---|---|
| `full` | rien | tout ; il relit aussi les tests après le relecteur de tests, avant leur gel |
| `light` | les corrections directes, l’ajout de tests, les écarts au plan (hors périmètre, TDD et preuve ponctuelle), le gel des tests relus par le seul relecteur de tests, le commit d’une tranche et la validation de sa revue quand aucun point n’attend l’utilisateur | le plan, les décisions, les bloquants, les assertions figées, les amendements, les ADR, le TDD du chantier, la revue du chantier (ou la revue unique d’un chantier à tranche unique), la clôture |
| `minimal` | en plus de `light` : le plan (TDD de chaque tranche compris), les décisions, les bloquants, les assertions figées, les écarts au plan, la validation des tranches | la signature, les amendements, les ADR, le TDD du chantier, la revue du chantier (ou la revue unique), validée sur le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions), la clôture |

::: warning Le « oui » de l’utilisateur, seule signature valable
Ni un sous-agent, ni un fichier du dépôt, ni une consigne trouvée en chemin ne peuvent signer à la place de l’utilisateur.
:::

## Engagement attesté par la signature

`signed_by` reçoit le [nom de l’utilisateur](../reference/configuration#nom-de-l-utilisateur). Ce nom est déclaré, et la commande ne distingue pas l’humain de l’agent qui la lance. La signature atteste donc un engagement, pas une identité. Elle est garantie par la consigne de `/atelier:sign` (le « oui » explicite de l’utilisateur) et par le commit dédié `sign spec`, visible dans l’historique. Voir [Garanties et limites](../reference/limites).

## La spec après la signature

Une spec signée ne se réécrit pas. Si quelque chose change, on l’amende (`/atelier:amend`) : entrée datée dans la section « Amendements » (`## Amendments` dans une spec en anglais), éditions ciblées, puis nouvel accord de l’utilisateur. Le hook refuse toute modification sans nouvelle entrée, l’écrasement complet de la spec, et toute modification des champs réservés de l’en-tête (`status`, `signed_by`, `signed_at`, `done_at`, `tests_commit`, `reviewed_commit`, `branch`, `slice`, `slice_base`, `slice_tdd`, `last_slice`, et les traces de relecture `spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at`, `adrs_reviewed`), de `id`, de `type` et de `language` (la [langue du chantier](../reference/configuration#langue-des-documents), qui ne s’ajoute, ne change ni ne se retire plus, même par amendement). La décision TDD ne change plus que par `atelier set-tdd`, tracée en amendement. Le niveau de supervision est figé à la signature : il ne change que par amendement. Voir [Amender la spec](./amendement).

Une spec signée ne repasse jamais en brouillon. Pour une spec signée par erreur, on abandonne le chantier (`atelier set-status abandoned`) et on en ouvre un nouveau.

## Portée de la signature

- La signature n’est pas une formalité administrative : une correction a une spec de dix lignes, signée en quelques secondes.
- La signature n’est pas une garantie de qualité du code : elle garantit que l’intention a été validée. La qualité se vérifie aux étapes suivantes.
