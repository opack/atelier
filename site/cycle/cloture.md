# 7. Clôture : bilan et verdict

Objectif : vérifier que le code clôturé est celui qui a été relu, garder la trace de ce qui a été fait, et rendre un verdict.

La clôture ne relit pas et ne corrige pas le code : c’est le rôle de la [revue](./revue).

## Avec atelier

```text
/atelier:close [patch|minor|major|none]
```

L’argument, facultatif, choisit la [montée de version](#_5-montee-de-version) du chantier : il remplace la politique du projet, dans les deux sens. Sans argument, la politique s’applique sans question.

## 1. Préalable : une revue à jour

Sans [nom réglé](../reference/configuration#nom-de-l-utilisateur), `/atelier:close` renvoie à `/atelier:set-user` et s’arrête, avant de rien faire.

`/atelier:close` commence par `atelier use <ID>` pour rattacher le chantier à la branche courante (pour un EPIC, après être passé sur sa branche `epic/<ID>-<slug>`), et commite et pousse la spec si `branch:` a changé. Depuis un fork (`use --here`), la clôture s’arrête sans rien changer : elle se fait sur la branche officielle du chantier, après fusion du fork ou par `/atelier:move`.

La revue doit être enregistrée et à jour (`/atelier:status` le dit). Pour un chantier à plusieurs tranches, c’est la revue du chantier, après la dernière tranche : une tranche encore en cours, ou ajoutée au plan après la dernière revue de tranche, bloque la clôture. Si la revue manque ou n’est plus à jour, il faut revenir à `/atelier:review`. Exceptions : un `SPIKE` sans TDD (son code est retiré avant la clôture), et un EPIC sans l’option de branche d’intégration, qui n’a pas de code. Un [EPIC à branche d’intégration](../fondations/types#epic-a-branche-d-integration) exige sa revue d’ensemble à jour, et que les revues de ses enfants soient encore dans l’historique de la branche d’intégration (aucun squash, aucun rebase) ; la clôture nomme l’enfant fautif.

## Clôture d’un SPIKE

Le code n’est jamais fusionné, le chantier l’est : la PR d’un `SPIKE` n’apporte que ses documents (spec, bilan, `decisions.md`, ADR). Le code et les tests sont retirés de la branche avant le bilan. Un `SPIKE` se clôt sur sa propre branche, celle que déclare son `branch:` ; `atelier close-check` refuse si la branche courante n’est pas celle-là, si elle est partagée avec un autre chantier, ou si elle n’a aucun commit propre depuis la base.

1. **Revue d’abord, en TDD** : un `SPIKE` en TDD passe sa revue du chantier avant le retrait ; sans TDD, il n’y a rien à attendre.
2. **Le diff à retirer** : `atelier close-check` cite la base du `SPIKE` (le merge-base avec la branche par défaut distante, ou avec la branche d’intégration de l’EPIC le plus proche) et le diff net depuis cette base. Il distingue le code et les tests des autres fichiers. Il refuse si la base est introuvable ou si la branche d’intégration a divergé. Ignorer à ce stade ses reproches sur le bilan. Un fichier listé que le `SPIKE` n’a pas modifié lui-même ne se retire pas : la base est en retard (branche de base locale non poussée, ou autre branche fusionnée dans le `SPIKE`, par exemple celle d’une dépendance pas encore fusionnée). La branche de base est la branche par défaut, ou la branche d’intégration de l’EPIC le plus proche. Mettre la base à jour : pousser la branche de base, ou attendre que la dépendance soit fusionnée dans la branche de base ; puis lancer `git fetch` sur le remote de la branche de base, fusionner la branche de base dans le `SPIKE` (`git merge --no-edit <ref>`, la ref étant donnée par `atelier base --json` : pour une branche d’intégration la plus avancée entre la locale et la distante, pour la branche par défaut la distante, jamais une locale en retard), ce qui vaut aussi pour une dépendance fusionnée par squash et ne périme pas la revue, sauf conflit résolu sur du code, et relancer `atelier close-check`. Sinon le retrait annulerait le travail d’autrui, et la PR du `SPIKE` l’annulerait sur la branche de base.
3. **Code et tests** : retirés par `git restore --source=<base> --staged --worktree -- <fichiers>`, puis commités aussitôt, dans un commit à part (sujet construit par `atelier conventions commit`, prefix `chore` avec la convention par défaut). En TDD, un retrait non commité bloquerait la session : le Stop hook signale tout test figé modifié et non commité. Pour un `SPIKE` en TDD dont la revue du chantier est enregistrée, ce commit ne rend pas la revue obsolète : seuls comptent les fichiers qui ne reviennent pas à leur état de la base.
4. **Autres fichiers** (documentation, `README.md`, `CLAUDE.md`, bilan d’un autre chantier…) : ce qu’ils apportent devient une suite `Fn` du bilan, puis ils sont ramenés à la base de la même façon.
5. **Relance de `atelier close-check`** avant d’écrire le bilan : il ne doit plus reprocher que le bilan manquant.

Un extrait de code utile à la conclusion se recopie dans le bilan : il n’y a pas d’étiquette git pour garder le code. L’historique le garde ou non selon le mode de fusion de la PR (commit de fusion : atteignable ; squash : disparu). C’est accepté : seul l’arbre compte.

## 2. Bilan

`report.md` se comprend seul sans porter le détail : ce qu’un autre document porte y tient en un renvoi d’une ligne (voir [une information à un seul endroit](../fondations/trace#une-information-a-un-seul-endroit)). Il contient :

1. **Résumé** en trois lignes.
2. **Livré vs spécifié** : chaque AC, son statut, le test qui le couvre ; puis les écarts à la spec et, pour chaque document qui reste au-delà de son [seuil de longueur](../reference/commandes#longueur-des-documents), une ligne qui le justifie.
3. **Choix techniques** : les seuls utiles au prochain lecteur, chacun en une ligne qui renvoie à `decisions.md` ou à un ADR.
4. **Éléments de code principaux** : ce qu’un nouveau venu doit lire en premier.
5. **Dette assumée** : limites et raccourcis acceptés, rien à faire. Le ménage ponctuel (branche à supprimer) se fait avant la clôture et la montée de version est faite par la clôture elle-même : ni dette ni suite. Le bilan ne cite pas la nouvelle version, montée après le verdict.
6. **Suites** : le travail ou la vérification à faire plus tard, une puce `- F1 : …` par suite (`F1`, `F2`… sans trou ; « Aucune. » s’il n’y en a pas). Une suite se cite depuis un autre chantier par `<ID>/Fn` (`FIX-22/F1`). Elle se ferme par un sous-élément `faite le AAAA-MM-JJ : …` ou `écartée le AAAA-MM-JJ : …`, ou automatiquement quand un chantier `done` la déclare dans `rel_origin: <ID>/Fn`. Dans un bilan clos, ce sous-élément est le seul changement prévu à la section « Suites ». Après la clôture, une suite n’est ni renumérotée ni supprimée : on la ferme depuis `/atelier:follow-ups` (« écarte FIX-22/F1 : raison »), qui écrit un sous-élément daté et le commite, un commit par suite, au nom du chantier d’origine, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` avec la convention par défaut), sur la branche où l’on travaille (jamais la branche par défaut) ; une suite [reprise par un chantier](../fondations/chantier#etat-d-une-suite) ne se ferme pas ainsi ; la fermeture ne vaut ailleurs qu’une fois cette branche fusionnée. Sur la branche d’un `SPIKE`, une suite d’un autre chantier ne se ferme pas par un sous-élément (le bilan de l’autre chantier est hors du dossier du `SPIKE`, la clôture le refuse) : la citer dans le `rel_origin: <ID>/Fn` du `SPIKE`, qui la ferme quand il est `done`, ou la fermer sur une autre branche. `atelier follow-ups` (ou `/atelier:follow-ups`) liste les suites non fermées, avec leur état. Ce commit porte l’identifiant du chantier d’origine : `atelier check-commits` ne le signale pas sur la branche d’un autre chantier.
7. **Verdict de revue** : un renvoi à `review.md`, puis une ligne par point accepté en exception, écarté ou ayant amendé la spec ; un point reporté vers le bilan ne figure que dans « Suites ». Viennent ensuite les lignes du verdict.

Pour un `FIX`, s’y ajoute la cause réelle (confirmée ou non) et les autres endroits où le même schéma existe. Pour un `SPIKE`, la réponse à la question, l’extrait de code utile à la conclusion (le code étant retiré), et la suite `Fn` que porte chaque « autre fichier » ramené à la base.

### Preuves ponctuelles au bilan

Un chantier qui a eu une [preuve ponctuelle](./tests#tests-du-projet-et-tests-de-chantier) cite, sous le tableau « Livré vs spécifié », chaque preuve retirée, une ligne par preuve, d’après sa trace dans `decisions.md` : `fichier › nom`, ce qu’elle prouvait, commit où elle figurait, résultat de son dernier lancement et PR qui garde ce commit. Un AC qu’elle seule couvrait la nomme comme test. Sans preuve, il n’y a rien à écrire.

Après une fusion par squash, ce commit n’est plus dans l’historique de la branche par défaut : seule la PR le garde. Quand la PR est créée après la clôture, son lien est ajouté au bilan par un commit de documents, poussé avant la fusion. Sans PR, le bilan le dit : rien ne garantit que le commit survive.

La clôture s’arrête sur une preuve encore dans la suite (retour à la [revue](./revue#tests-de-chantier-et-preuves-ponctuelles)) et sur une preuve retirée sans trace : l’utilisateur choisit alors de la faire rejouer pour compléter la trace, ou d’écrire au bilan qu’elle n’est pas tracée. Un rejeu en échec bloque la clôture. Une preuve nommée mais jamais écrite, réécrite en invariant, est signalée au bilan sans arrêt si `decisions.md` ou `review.md` le dit, ou si l’invariant qui la remplace est dans la suite ; dans le doute, elle est traitée comme retirée sans trace.

Ces arrêts sont ceux de la commande `/atelier:close`. `atelier close-check` ne connaît pas les preuves ponctuelles, et aucun contrôle automatique ne vérifie la règle : la revue en répond.

### Commit avant le verdict

Avant de demander le verdict, `/atelier:close` commite le bilan avec les autres documents du chantier, lignes « Verdict », « Validé par » et « Date » vides (vidées si une clôture précédente les a remplies). Les [avertissements de longueur](../reference/commandes#longueur-des-documents) arrivent ainsi à temps : chaque document signalé perd ses recopies ou se justifie d’une ligne au bilan (toujours, pour une spec signée), puis les documents modifiés sont commités de nouveau, une fois. L’utilisateur relit ensuite le bilan.

## 3. Verdict

L’utilisateur rend le verdict : accepté, accepté avec exceptions (à préciser), ou refusé (avec ce qui est à reprendre). Le verdict est inscrit dans le bilan avec la date ; « Validé par » reçoit le [nom réglé](../reference/configuration#nom-de-l-utilisateur), tel quel.

## 4. Vérifications déterministes

Après le verdict de l’utilisateur, avant la montée de version et le passage en `done`, `atelier close-check` vérifie :

- un [nom est réglé](../reference/configuration#nom-de-l-utilisateur) ;
- la spec est signée ;
- `reviewed_commit` est renseigné et est un ancêtre de `HEAD` (sinon, après un rebase par exemple, une nouvelle revue est nécessaire) ;
- **aucun commit de code** depuis le commit revu : tests, `.claude/` et fusions compris ; seuls les autres chemins libres, le dossier du chantier et `.atelier/` ne comptent pas, ni un commit qui ne fait que [monter la version](./revue#obsolescence-de-la-revue), ni, pour un `SPIKE` en TDD dont la revue du chantier est enregistrée, les fichiers ramenés à leur état de la base ([retrait du code](#cloture-d-un-spike)) ;
- **aucun amendement** de la spec depuis la revue ;
- aucun changement de code non commité ;
- en TDD, les tests sont figés ;
- chaque point de `review.md` a un traitement, aucun n’est encore `reporté (tranche N)`, aucun n’est mal formé (mêmes contrôles qu’à la [revue](./revue#_4-consigner-valider-passer-a-la-suite)), et `review.md` est commité ;
- les dépendances (`rel_depends_on`) sont `done` dans la branche courante : pour l’enfant d’un EPIC à branche d’intégration, le message dit de fusionner la branche d’intégration ; un chantier hors de l’EPIC qui dépend d’un enfant livré seulement dans la branche d’intégration attend la clôture de l’EPIC ;
- le bilan (`report.md`) est valable : présent, avec une section « Suites » (l’ancienne section unique des versions précédentes est refusée), des suites `F1`, `F2`… sans trou, sans doublon ni `F0` ou `F01`, des lignes de fermeture bien formées, sans commentaire ni bloc de code non refermé, et « Aucune. » seul quand il n’y a pas de suite ;
- aucun ADR du chantier n’est resté proposé : chacun est accepté ou rejeté par `/atelier:adr`, chaque ligne `- Portée : projet, ADR NNNN` de `decisions.md` cite un ADR accepté, remplacé ou rejeté, et aucun numéro n’est porté par deux fichiers ;
- les contrôles de `.claude/atelier.json` sont verts.

Un `SPIKE` sans TDD ignore tout ce qui touche à la revue ; le reste s’applique, livraison comprise (voir [la clôture d’un SPIKE](#cloture-d-un-spike)). En cas d’échec, les problèmes sont listés, avec retour à `/atelier:review` (pour un `SPIKE` sans TDD, sans revue : corriger puis relancer `/atelier:close`) ; si seul le bilan est fautif, le corriger et relancer `atelier close-check` ; si seuls des ADR bloquent, les traiter par `/atelier:adr` (ou corriger `decisions.md`) et relancer `atelier close-check`, sans nouvelle revue. Pour un `SPIKE`, un refus qui ne vient que de la livraison (code ou fichiers à retirer, branche autre que celle du `branch:` ou partagée, aucun commit propre, base inutilisable) se traite en retirant ou en corrigeant, puis en relançant `/atelier:close`, sans nouvelle revue.

## 5. Montée de version

Un projet qui déclare la clé [`version`](../reference/configuration#montee-de-version) fait monter sa version à la clôture. La montée a lieu au dernier moment : après le verdict « accepté » et un `close-check` vert, juste avant le passage en `done`, quand plus rien du chantier ne s’écrit ensuite, hors les commits de clôture.

`/atelier:close` lance `atelier bump-version` avec l’argument reçu, tel quel ([règles de la commande](../reference/commandes)). La commande lance la commande de montée du projet, vérifie que seul le numéro de version a changé, puis commite. Si elle échoue, le chantier ne passe pas en `done` : régler la cause, puis relancer `/atelier:close`. Une relance après un refus ne monte pas deux fois.

Ce commit ne périme pas la revue. `atelier set-status done` refait ensuite les vérifications de `close-check` et refuse si l’une échoue ; la montée ayant changé l’arbre, les contrôles sont relancés et la clôture prend le temps de la suite de tests.

Un chantier clos rebloque le code sur sa branche : toute modification ultérieure est un nouveau chantier.

### Remonter après la fusion d’un autre chantier

Si un autre chantier a pris le numéro entre-temps, la remontée se fait après `done` : fusionner la branche par défaut dans la branche du chantier, puis lancer `atelier bump-version <niveau>`. En cas de conflit sur la ligne de version, reprendre la version de la branche par défaut par git, commiter la fusion, puis relancer la montée. Dans un clone neuf, la montée se fait [hors de `atelier bump-version`](../reference/limites#la-montee-de-version).

## 6. PR

atelier propose la PR : titre `[<ID>] <titre>` avec la convention de commit par défaut ; avec un `commitFormat` déclaré, le sujet construit selon lui avec le titre pour description (une fusion par squash en fait le sujet du commit livré) ; avec `null`, le titre seul. Puis le résumé du bilan, liens vers la spec, la revue et le bilan. Il ne la crée qu’à la demande de l’utilisateur. La PR d’un `SPIKE` est fusionnée comme les autres, et n’apporte que ses documents.

Sa cible est la base du chantier (`baseBranch`). L’enfant d’un EPIC à branche d’intégration vise la branche d’intégration, et sa PR se fusionne par un commit de fusion, ni squash ni rebase : ils effaceraient le commit revu. L’EPIC à branche d’intégration se termine par une seule PR qui fusionne la branche d’intégration dans sa base (en général la branche par défaut ; la branche d’intégration du parent pour un sous-EPIC).

Pendant l’EPIC, la branche par défaut avance : on la fusionne dans la branche d’intégration, dans sa version distante après un `git fetch` (`git merge --no-edit <remote>/<branche par défaut>`, ref donnée par `atelier base --json`, message par défaut de git), jamais de rebase. Une fusion sans conflit sur du code laisse la revue d’ensemble à jour ; ses résolutions de conflits la périment, puisque c’est elle qui doit les relire. Elles se font sous [débrayage](./debrayage), levé aussitôt le commit de fusion fait : la branche de l’EPIC reste fermée au code.

## 7. Un chantier, une PR

Bonne pratique proposée par la méthode, sans être imposée : réunir tout un chantier dans une seule PR, et le clôturer avant de la fusionner. Le bilan, le statut `done` et la montée de version font partie de la PR du chantier. Une fusion avant `/atelier:close` est la cause connue des secondes PR : ces trois éléments arrivent alors après la fusion.

Après la fusion, une seconde PR qui touche le dossier du chantier `done` (bilan, statut, version) passe le [contrôle avant la fusion](../projet/installation#bloquer-la-fusion-avant-la-cloture). Du code seul, lui, passe par un nouveau chantier, par exemple un `FIX` avec `rel_origin`.
