# 7. Clôture : bilan et verdict

**Objectif** : vérifier que le code clôturé est celui qui a été relu, garder la trace de ce qui a été fait, et rendre un verdict.

La clôture ne relit pas et ne corrige pas le code : c’est le rôle de la [revue](./revue).

## Avec atelier

```text
/atelier:close
```

## 1. Préalable : une revue à jour

`/atelier:close` commence par `atelier use <ID>` pour rattacher le chantier à la branche courante (pour un EPIC, après être passé sur sa branche `epic/<ID>-<slug>`), et commite et pousse la spec si `branch:` a changé.

La revue doit être enregistrée et à jour (`/atelier:status` le dit). Pour un chantier à plusieurs tranches, c’est la **revue du chantier**, après la dernière tranche : une tranche encore en cours, ou ajoutée au plan après la dernière revue de tranche, bloque la clôture. Sinon, retour à `/atelier:review`. Exceptions : un `SPIKE` sans TDD, dont le code n’est jamais fusionné, et un EPIC sans l’option de branche d’intégration, qui n’a pas de code. Un [EPIC à branche d’intégration](../fondations/types#epic-a-branche-d-integration) exige sa **revue d’ensemble** à jour, et que les revues de ses enfants soient encore dans l’historique de la branche d’intégration (aucun squash, aucun rebase) ; la clôture nomme l’enfant fautif.

## 2. Bilan

`report.md` se lit seul. Il contient :

1. **Résumé** en trois lignes.
2. **Livré vs spécifié** : chaque AC, son statut, le test qui le couvre.
3. **Choix techniques** structurants.
4. **Éléments de code principaux** : ce qu’un nouveau venu doit lire en premier.
5. **Pistes écartées**, et pourquoi. C’est ce qui évite de refaire le chemin.
6. **Dette assumée** : limites et raccourcis acceptés, rien à faire. Le ménage ponctuel (branche à supprimer, montée de version) se fait avant la clôture : ni dette ni suite.
7. **Suites** : le travail ou la vérification à faire plus tard, une puce `- F1 : …` par suite (`F1`, `F2`… sans trou ; « Aucune. » s’il n’y en a pas). Une suite se cite depuis un autre chantier par `<ID>/Fn` (`FIX-22/F1`). Elle se ferme par un sous-élément `faite le AAAA-MM-JJ : …` ou `écartée le AAAA-MM-JJ : …`, ou automatiquement quand un chantier `done` la déclare dans `rel_origin: <ID>/Fn`. Après la clôture, une suite n’est ni renumérotée ni supprimée : on la ferme par un sous-élément daté, dans un commit de documents au nom du chantier d’origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l’on travaille. `atelier follow-ups` (ou `/atelier:follow-ups`) liste les suites ouvertes et en cours. Ce commit porte l’identifiant du chantier d’origine : `atelier check-commits` ne le signale pas sur la branche d’un autre chantier.
8. **Verdict de revue**, repris de `review.md` : un point par identifiant (`RB1`, `RD1`…) avec son traitement final.

Pour un `FIX`, s’y ajoute la cause réelle (confirmée ou non) et les autres endroits où le même schéma existe. Pour un `SPIKE`, la réponse à la question.

## 3. Verdict

Vous rendez le verdict : **accepté**, **accepté avec exceptions** (lesquelles), ou **refusé** (que reprendre). Il est inscrit dans le bilan avec votre nom et la date.

## 4. Vérifications déterministes

Après votre verdict, juste avant de passer le chantier en `done`, `atelier close-check` vérifie :

- la spec est signée ;
- `reviewed_commit` est renseigné et est un ancêtre de `HEAD` (sinon, après un rebase par exemple : nouvelle revue) ;
- **aucun commit de code** depuis le commit revu : tests, `.claude/` et fusions compris ; seuls les autres chemins libres, le dossier du chantier et `.atelier/` ne comptent pas ;
- **aucun amendement** de la spec depuis la revue ;
- aucun changement de code non commité ;
- en TDD, les tests sont figés ;
- chaque point de `review.md` a un traitement, aucun n’est encore `reporté (tranche N)`, aucun n’est mal formé (mêmes contrôles qu’à la [revue](./revue#_4-consigner-valider-passer-a-la-suite)), et `review.md` est commité ;
- les dépendances (`rel_depends_on`) sont `done` dans la branche courante : pour l’enfant d’un EPIC à branche d’intégration, le message dit de fusionner la branche d’intégration ; un chantier hors de l’EPIC qui dépend d’un enfant livré seulement dans la branche d’intégration attend la clôture de l’EPIC ;
- le bilan (`report.md`) est valable : présent, avec une section « Suites » (l’ancienne section unique des versions précédentes est refusée), des suites `F1`, `F2`… sans trou, sans doublon ni `F0` ou `F01`, des lignes de fermeture bien formées, sans commentaire ni bloc de code non refermé, et « Aucune. » seul quand il n’y a pas de suite ;
- aucun ADR du chantier n’est resté proposé : chacun est accepté ou rejeté par `/atelier:adr`, chaque ligne `- Portée : projet, ADR NNNN` de `decisions.md` cite un ADR accepté, remplacé ou rejeté, et aucun numéro n’est porté par deux fichiers ;
- les contrôles de `.claude/atelier.json` sont verts.

Un `SPIKE` ignore tout ce qui touche à la revue ; le reste s’applique. En cas d’échec : la liste des problèmes, et retour à `/atelier:review` ; si seul le bilan est fautif, corrigez-le et relancez `atelier close-check` ; si seuls des ADR bloquent, traitez-les par `/atelier:adr` (ou corrigez `decisions.md`) et relancez `atelier close-check`, sans nouvelle revue.

`atelier set-status done` refait les mêmes vérifications et refuse si l’une échoue. La clôture peut donc prendre le temps de la suite de tests.

Un chantier clos rebloque le code sur sa branche : toute modification ultérieure est un nouveau chantier.

## 5. PR

atelier propose la PR : titre `[<ID>] <titre>` avec la convention de commit par défaut ; avec un `commitFormat` déclaré, le sujet construit selon lui avec le titre pour description (une fusion par squash en fait le sujet du commit livré) ; avec `null`, le titre seul. Puis le résumé du bilan, liens vers la spec, la revue et le bilan. Il ne la crée que si vous le demandez.

Sa cible est la base du chantier (`baseBranch`). L’enfant d’un EPIC à branche d’intégration vise la branche d’intégration, et sa PR se fusionne par un **commit de fusion**, ni squash ni rebase : ils effaceraient le commit revu. L’EPIC à branche d’intégration se termine par une seule PR qui fusionne la branche d’intégration dans sa base (en général la branche par défaut ; la branche d’intégration du parent pour un sous-EPIC).

Pendant l’EPIC, la branche par défaut avance : on la fusionne dans la branche d’intégration (`git merge --no-edit`, message par défaut de git), **jamais de rebase**. Une fusion sans conflit sur du code laisse la revue d’ensemble à jour ; ses résolutions de conflits la périment, puisque c’est elle qui doit les relire. Elles se font sous [débrayage](./debrayage), levé aussitôt le commit de fusion fait : la branche de l’EPIC reste fermée au code.
