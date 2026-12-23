# Bilan : {{ID}} {{TITLE}}

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
<!-- 3 lignes : ce qui a été fait, pour qui, état final. -->

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|

<!-- Écarts par rapport à la spec, et pourquoi. -->
<!-- Chantier qui a eu une preuve ponctuelle (rien à écrire sinon) : une ligne par preuve retirée, d'après la trace de decisions.md : `fichier › nom`, ce qu'elle prouvait, commit où elle figurait, résultat du dernier lancement. Puis la PR qui garde ce commit (`PR : <lien>` ; en compagnon, la ligne `PR du client` sous le titre) ; sans PR, écrire « pas de PR à la clôture » : rien ne garantit que le commit survive. -->

## 3. Choix techniques
<!-- Les choix propres au chantier, une ligne chacun. Une décision de portée projet n'est pas écrite ici : renvoie à son ADR par son numéro (« ADR NNNN : titre »). -->

## 4. Éléments de code principaux
<!-- Points d'entrée, modules / composants / fonctions créés ou modifiés, avec leur rôle. Ce qu'un nouveau venu doit lire en premier. -->

## 5. Pistes écartées
<!-- Ce qui a été envisagé ou essayé puis abandonné, et pourquoi. -->

## 6. Dette assumée
<!-- Limites et raccourcis acceptés : rien à faire. Le ménage ponctuel (branche à supprimer) se fait avant la clôture et la montée de version est faite par la clôture elle-même : ni dette ni suite. -->

## 7. Suites
<!-- Travail ou vérification à faire plus tard : une puce `- F1 : …` par suite, numérotées F1, F2… sans trou. « Aucune. » s'il n'y en a pas.
- F1 : description de la suite.
- F2 : une suite déjà traitée.
  - faite le AAAA-MM-JJ : par quoi (chantier, commit).
- F3 : une suite écartée.
  - écartée le AAAA-MM-JJ : pourquoi.
Une suite se ferme par un sous-élément `faite le` ou `écartée le`, ou automatiquement quand un chantier done déclare `rel_origin: <ID>/Fn`. Après la clôture, une suite n'est ni renumérotée ni supprimée : on la ferme depuis `/atelier:follow-ups`, par un sous-élément daté, dans un commit de documents au nom du chantier d'origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l'on travaille. -->

## 8. Verdict de revue
<!-- Repris de review.md : revues de tranche et du chantier, puis un point par identifiant (RB1, RD1…) avec son traitement final, exceptions acceptées comprises. -->
| Point | Traitement |
|---|---|

- Verdict :
- Validé par :
- Date :
