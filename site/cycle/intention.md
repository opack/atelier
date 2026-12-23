# 1. Intention : écrire la spec

**Objectif** : décrire ce qui doit devenir vrai, assez précisément pour que l’agent ne devine pas, et pour que vous sachiez quand c’est fini.

## Entrée et sortie

- **Entrée** : un besoin, un brouillon (Notion, notes), un lien Sentry ou une issue.
- **Sortie** : `spec.md` complet selon son type, avec la décision TDD.

## Avec atelier

```text
/atelier:new [type] [description, lien Notion ou Sentry]
```

1. atelier demande d’abord le type, le titre (lu dans la source quand elle le donne), l’EPIC parent et la branche voulue : hors de la branche par défaut, rester sur la branche courante (par exemple une branche imposée par l’environnement) ou en créer une. Il **réserve** ensuite l’identifiant (`atelier reserve`, dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs)) ; si vous le fournissez, il le contrôle (`atelier reserve --check`) et vous fait confirmer la reprise. La branche est alors nommée selon la convention de branche du projet (`atelier conventions branch`, voir les [conventions déclarées](../reference/configuration#conventions-de-branche-et-de-commit)) ; depuis la branche par défaut, il la crée toujours, et sans convention de branche, il vous demande son nom. Puis il crée le dossier et copie le template du type. Un identifiant non réservé (hors ligne) est signalé sans bloquer.
2. **Rattachement** : `atelier use <ID>` rattache le chantier à la branche courante (pointeur local ; le chantier est neuf, `branch:` est vide et prend la branche courante). Pour reprendre plus tard un chantier existant : `/atelier:use <ID>`, qui bascule sur sa branche officielle (ou `/atelier:use <ID> --here` pour le mener sur la branche courante sans changer `branch:`). Pour changer sa branche officielle : `/atelier:move <ID> [branche]`. `/atelier:new` commite la spec à sa fin ; la description `use branch` concerne `use` sur un chantier dont `branch:` était vide, et `move branch` un changement de branche officielle ; dans les deux cas la spec est poussée, sauf sur la branche par défaut, où le commit reste local.
3. Il exploite d’abord vos sources : brouillon, trace Sentry, code existant.
4. Il remplit ce qu’il peut **sans rien inventer**, et ne vous interroge que sur les manques.
5. Il vous demande si le chantier se fait en **TDD**, sauf pour un `SPIKE`, dont la valeur par défaut est `tdd: no` (`tdd: yes` reste possible), et pour un EPIC.
6. atelier propose les suites ouvertes proches du sujet (`atelier follow-ups` ; `/atelier:follow-ups` les liste à tout moment) ; si vous en retenez une, `rel_origin: <ID>/Fn`.
7. `atelier check-spec` vérifie la complétude. Pour l’enfant d’un EPIC dont le plan existe, il avertit, sans bloquer, que le chantier n’est cité par aucun lot ; atelier propose alors les lots dont l’objectif concorde avec celui du chantier (en disant pourquoi) ou, si aucun ne concorde, d’ajouter un lot. Le choix est écrit par `atelier epic-lot` ; sans lot retenu, rien n’est écrit au plan.
8. **Commit du brouillon** : après `atelier reserve --sync` (le [rattrapage](../fondations/chantier#travailler-hors-ligne) des numéros en attente), la spec est commitée seule, ou avec le plan de l’EPIC parent si un lot y a été écrit, dans un seul commit (`docs(work-items): [<ID>] spec draft` avec la convention par défaut) puis poussée, sauf si vous refusez le push. Jamais sur la branche par défaut. Le brouillon ne se perd pas avec la session et peut faire l’objet d’une PR avant la réalisation. Chaque retouche du brouillon est commitée et poussée de la même façon.

## Les questions : seulement sur les manques

atelier ne vous fait jamais confirmer ce qui est déjà écrit et correct. Il intervient quand une section est :

- **absente ou vide** ;
- **imprécise** : « rapide », « simple », sans valeur ni seuil ;
- **invérifiable** : un critère qu’aucun moyen observable ne permet de vérifier ;
- **contredite par le code** ;
- marquée **« N/A » sans raison**.

## Écrire de bons critères d’acceptation

Un critère d’acceptation (AC, *Acceptance Criterion*) dit **quand le chantier est réussi**. Format :

```markdown
- [ ] AC-1 : Étant donné un budget avec trois enveloppes,
        quand j’ouvre le tableau de bord,
        alors je vois la somme des trois soldes.
```

Un bon AC est :

- **vérifiable** : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure) ;
- **observable** : il décrit un comportement, pas une implémentation ;
- **complet** : on pense aux cas limites (liste vide, doublon, très grand volume, hors-ligne, utilisateur non autorisé).

::: tip Le test du critère
Si ni un test ni un moyen observable nommé ne le vérifie, ce n’est pas encore un critère.
:::

## Le non-fonctionnel, dès la spec

Pour un `FEAT`, une ligne chacun, ou « N/A » avec la raison :

- **Sécurité / autorisation** : qui peut lire ou écrire quoi, et où est-ce vérifié côté serveur ?
- **Performance** : quel volume réaliste ?
- **Accessibilité** : clavier, lecteur d’écran, contraste.
- **Données personnelles** : ce qui est stocké, envoyé à des tiers.

Découvertes à la revue, ces questions arrivent trop tard.

## TDD ou pas ?

C’est **votre décision**, obligatoire avant signature (`tdd: yes | no`). atelier vous fait une recommandation :

- **plutôt oui** : logique métier, calculs, règles d’autorisation, transformation de données, bug reproductible, refactor sensible ;
- **plutôt non** : configuration, montée de version, texte, mise en page, prototype, exploration, câblage trivial.

« Non » ne veut pas dire « aucun test » : des tests là où ils ont de la valeur, sans phase imposée. Pas de test pour le principe. Voir [Tests d’abord](./tests).

## Sans le plugin

Copiez le [template](../reference/templates) du type, remplissez-le, puis demandez à Claude :

> Lis `docs/work-items/<ID>/spec.md`. Ne pose des questions que sur ce qui manque, est imprécis, invérifiable ou contredit par le code. Ne réécris pas ce qui est déjà bon.
