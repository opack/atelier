# Bilan : {{ID}} {{TITLE}}

<!-- Écrit à la clôture. Se comprend seul, sans porter le détail : une information n'est écrite qu'à un endroit, le bilan y renvoie en une ligne qui dit de quoi il s'agit et ce qui a été décidé.
Pour un FIX : sections 1, 2, 4, 6 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|

<!-- Écarts par rapport à la spec, et pourquoi. Document signalé trop long par `atelier commit-docs`, bilan compris, et qui ne se raccourcit pas : une ligne chacun, « <document> : <mots> mots pour <seuil>, parce que … ». -->
<!-- Preuve ponctuelle retirée (rien à écrire sinon) : une ligne chacune, d'après la trace de decisions.md : `fichier › nom`, ce qu'elle prouvait, commit où elle figurait, résultat du dernier lancement, `PR : <lien>` (en compagnon, la ligne `PR du client` sous le titre) ou « pas de PR à la clôture » : rien ne garantit alors que le commit survive. -->

## 3. Choix techniques
<!-- Seulement les choix utiles au prochain lecteur, un renvoi d'une ligne chacun : « <ce qui a été choisi> (decisions.md, AAAA-MM-JJ) » ou « ADR NNNN : titre ». Raisons et options écartées restent dans decisions.md. -->

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->

## 5. Dette assumée
<!-- Limites et raccourcis acceptés : rien à faire. Le ménage ponctuel (branche à supprimer) se fait avant la clôture et la montée de version est faite par la clôture elle-même : ni dette ni suite. -->

## 6. Suites
<!-- Travail ou vérification à faire plus tard : une puce `- F1 : …` par suite, numérotées F1, F2… sans trou. « Aucune. » s'il n'y en a pas.
- F1 : description de la suite.
- F2 : une suite déjà traitée.
  - faite le AAAA-MM-JJ : par quoi (chantier, commit).
- F3 : une suite écartée.
  - écartée le AAAA-MM-JJ : pourquoi.
Une suite se ferme par un sous-élément `faite le` ou `écartée le`, ou automatiquement quand un chantier done déclare `rel_origin: <ID>/Fn`. Après la clôture, une suite n'est ni renumérotée ni supprimée : on la ferme depuis `/atelier:follow-ups`, par un sous-élément daté, dans un commit de documents au nom du chantier d'origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l'on travaille. -->

## 7. Verdict de revue
<!-- Points et traitements restent dans review.md. Ne citer, en une ligne chacun, que ceux acceptés en exception, écartés ou qui ont amendé la spec : « RDn écarté : ce dont il s'agit, pourquoi ». Un point reporté ne figure que dans « Suites ».
Les trois lignes ci-dessous restent vides jusqu'au verdict de l'utilisateur. -->
Points et traitements : `review.md`.

- Verdict :
- Validé par :
- Date :
