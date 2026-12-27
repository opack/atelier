# Bilan : FEAT-145 Documents de chantier courts

<!-- Écrit à la clôture. Se comprend seul, sans porter le détail : une information n'est écrite qu'à un endroit, le bilan y renvoie en une ligne qui dit de quoi il s'agit et ce qui a été décidé.
Pour un FIX : sections 1, 2, 4, 6 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->

Lot 2 d'EPIC-131. `atelier commit-docs` avertit, sans rien bloquer, quand un document de chantier dépasse son seuil de mots, 30 % sous la médiane des chantiers clos.
Une information n'est écrite que dans un document : les templates, les skills et le site suivent la répartition de l'ADR 0070, et le bilan est allégé.
`/atelier:close` commite le bilan avant de demander le verdict, pour traiter les dépassements à temps.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : avertissement complet, code 0 | livré | `commit-docs-length.test.mjs` |
| AC-2 : silence jusqu'au seuil, en-tête et commentaires exclus | livré | `commit-docs-length.test.mjs` |
| AC-3 : plusieurs documents, exclusions | livré | `commit-docs-length.test.mjs` |
| AC-4 : même avertissement en compagnon, push fait | livré | `commit-docs-length.test.mjs` |
| AC-5 : aucune consigne de recopie | livré | revue, tableaux de `decisions.md` |
| AC-6 : seuils tirés de la médiane | livré | revue, mesure relancée : mêmes valeurs |
| AC-7 : bilan commité avant le verdict | livré | revue |
| AC-8 : ce que lit la CLI ne change pas | livré | `atelier checks` et revue |
| AC-9 : pages du site | livré | revue et `npm run build` |

<!-- Écarts par rapport à la spec, et pourquoi. Document signalé trop long par `atelier commit-docs`, bilan compris, et qui ne se raccourcit pas : une ligne chacun, « <document> : <mots> mots pour <seuil>, parce que … ». -->
<!-- Preuve ponctuelle retirée (rien à écrire sinon) : une ligne chacune, d'après la trace de decisions.md : `fichier › nom`, ce qu'elle prouvait, commit où elle figurait, résultat du dernier lancement, `PR : <lien>` (en compagnon, la ligne `PR du client` sous le titre) ou « pas de PR à la clôture » : rien ne garantit alors que le commit survive. -->

Écarts à la spec :
- Seuils de `decisions.md` et `review.md` : 1 000 et 800 mots, au lieu des 1 050 et 850 donnés à titre indicatif ; la mesure fait foi.
- En plus de la spec : la liste des fichiers touchés va au plan pour tous les types, décision de l'utilisateur pendant la revue (`decisions.md`, 2026-12-27).

Documents trop longs :
- `spec.md` : 1 723 mots pour 1 350, parce qu'une spec signée ne se coupe pas.
- `decisions.md` : 1 278 mots pour 1 000, parce qu'il porte la commande et le tableau de mesure qu'exige l'AC-6, et les tableaux qu'exige l'AC-5.
- `review.md` : 1 155 mots pour 800, parce qu'il porte huit revues, sans recopie de l'une à l'autre.

## 3. Choix techniques
<!-- Seulement les choix utiles au prochain lecteur, un renvoi d'une ligne chacun : « <ce qui a été choisi> (decisions.md, AAAA-MM-JJ) » ou « ADR NNNN : titre ». Raisons et options écartées restent dans decisions.md. -->

- Une information à un seul endroit, un renvoi qui se comprend seul : ADR 0070.
- Seuils fixes dans le code, tirés d'une mesure datée et rejouable (`decisions.md`, 2026-12-27, seuils mesurés sur `main`).
- « Rien à commiter » n'arrête pas une clôture relancée (`decisions.md`, 2026-12-27, relance d'une clôture).

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->

- `plugins/atelier/lib/document-length.mjs` : `countWords`, `WORD_LIMITS`, `lengthWarnings`. À lire en premier.
- `plugins/atelier/lib/cli/commit-docs.mjs` : `warnLongDocuments`, appelée après le commit.
- `plugins/atelier/skills/close/SKILL.md` §2, « Commiter avant le verdict ».
- `plugins/atelier/templates/report.md` : le bilan en sept sections.
- `site/fondations/trace.md` : la répartition des informations ; `site/reference/commandes.md` : les seuils.

## 5. Dette assumée
<!-- Limites et raccourcis acceptés : rien à faire. Le ménage ponctuel (branche à supprimer) se fait avant la clôture et la montée de version est faite par la clôture elle-même : ni dette ni suite. -->

- L'avertissement revient à chaque commit d'un document trop long, même déjà justifié.
- Jusqu'à la livraison de FEAT-147 (plan obligatoire pour tous les types), un FIX ou un TEC mené sans plan n'a pas de liste de fichiers.
- Les skills et les agents comptent 57 238 mots, contre 57 161 avant la réécriture des textes : la réduction revient au lot 3 d'EPIC-131.

## 6. Suites
<!-- Travail ou vérification à faire plus tard : une puce `- F1 : …` par suite, numérotées F1, F2… sans trou. « Aucune. » s'il n'y en a pas.
- F1 : description de la suite.
- F2 : une suite déjà traitée.
  - faite le AAAA-MM-JJ : par quoi (chantier, commit).
- F3 : une suite écartée.
  - écartée le AAAA-MM-JJ : pourquoi.
Une suite se ferme par un sous-élément `faite le` ou `écartée le`, ou automatiquement quand un chantier done déclare `rel_origin: <ID>/Fn`. Après la clôture, une suite n'est ni renumérotée ni supprimée : on la ferme depuis `/atelier:follow-ups`, par un sous-élément daté, dans un commit de documents au nom du chantier d'origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l'on travaille. -->

- F1 : constater, sur un autre chantier réel clos après la fusion, que ses documents tiennent sous les seuils ou se justifient (AC-5 d'EPIC-131).
- F2 : à l'ouverture du lot 3 (REF-141), retirer de sa branche sa propre version de l'AC-6 d'EPIC-131, qui contredit celle de `main` (réduction de 30 % comptée depuis l'ouverture du lot 3).

## 7. Verdict de revue
<!-- Points et traitements restent dans review.md. Ne citer, en une ligne chacun, que ceux acceptés en exception, écartés ou qui ont amendé la spec : « RDn écarté : ce dont il s'agit, pourquoi ». Un point reporté ne figure que dans « Suites ».
Les trois lignes ci-dessous restent vides jusqu'au verdict de l'utilisateur. -->
Points et traitements : `review.md`. Aucun point accepté en exception, écarté, reporté, ni ayant amendé la spec.

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-27
