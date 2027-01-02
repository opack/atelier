# Amender la spec

Objectif : corriger une spec signée qui s’avère fausse ou incomplète, sans perdre la trace ni la décision de l’utilisateur.

Une spec signée est un engagement : elle ne se réécrit pas, elle s’**amende**. C’est le cas le plus courant après la signature : un critère mal formulé, un cas limite oublié, une contrainte découverte en codant.

## Avec atelier

```text
/atelier:amend <ce qui change, et pourquoi>
```

1. **Entrée datée d’abord** : une ligne `- AAAA-MM-JJ : quoi, pourquoi` à la fin de la section « Amendements » (`## Amendments` dans une spec en [anglais](../reference/configuration#langue-des-documents)). Si un point de relecture motive l’amendement, l’entrée le cite en une ligne qui [se comprend seule](../fondations/trace#une-information-a-un-seul-endroit).
2. **Éditions ciblées** de la spec, jamais une réécriture.
3. **Impact** : critères `AC-x` ajoutés, modifiés, supprimés, et ce qu’ils entraînent (tests, code, revue).
4. **Nouvel accord** : l’utilisateur valide l’amendement. C’est une petite re-signature : le commit `amend spec` en est la trace, `signed_by` et `signed_at` restent ceux de la signature initiale. Sans l’accord de l’utilisateur, les modifications de la spec sont annulées. Pour que cette annulation ne perde rien d’autre, la commande exige au départ une spec sans changement non commité.
5. **Suite** : si des critères ont changé, le plan suit d’abord (mis à jour, ou reconçu par `/atelier:plan`), puis les tests en TDD (`/atelier:write-tests <raison>`), puis le code ; sinon, le travail revient à l’implémentation ou à la revue.

Le TDD et la supervision ne sont pas dans la spec : les changer n’est pas un amendement ([Débrayage](./debrayage#changer-la-conduite-en-cours-de-route)).

## Garanties du hook

Dès que la spec n’est plus en brouillon, le hook refuse :

- toute modification du corps ou du titre sans nouvelle entrée datée dans « Amendements » ;
- la modification ou la suppression d’une entrée existante, et l’insertion d’une entrée avant elle : on ne fait qu’ajouter, à la fin ;
- une seconde section « Amendements » ;
- la réécriture complète de la spec ;
- la modification de `id`, `type`, `language`, `epic_delivery` et des champs écrits par la commande ; `branch_base`, lui, se change avec une entrée d’amendement. La [langue du chantier](../reference/configuration#langue-des-documents) ne change par aucun amendement.

La comparaison se fait avec la version commitée de la spec : on peut écrire l’entrée, puis modifier la spec en plusieurs éditions. Conséquence : une modification non commitée sans entrée, même faite par l’utilisateur, bloque les éditions suivantes de l’agent jusqu’au commit de cette modification ou à l’ajout d’une entrée.

Le hook garantit qu’une modification laisse une trace datée. Il ne vérifie pas que l’entrée décrit bien la modification : c’est le nouvel accord de l’utilisateur qui en juge.

Une spec TEC, REF ou EPIC ouverte sans critère numéroté est signalée par `atelier check-spec` (notamment lors d’un amendement de ses relations) : on lui ajoute un `AC-1` par amendement.

Un amendement qui ajoute `rel_parent` vers un EPIC planifié dont la colonne « Chantier » ne cite pas le chantier déclenche l’avertissement de `atelier check-spec` (sans bloquer) : atelier propose alors le lot dont l’objectif concorde, ou l’ajout d’un lot, écrit le choix de l’utilisateur par `atelier epic-lot` et commite le plan de l’EPIC avec la spec.

## Clé d’en-tête inconnue

Une clé d’en-tête qu’atelier ne connaît pas rend la spec illisible, chantiers clos compris : ils sont lus eux aussi.

- **La retirer** : l’agent le peut sur une spec signée ou close, avec une entrée d’amendement qui garde la valeur retirée, et sans toucher à un autre champ d’en-tête. Puis l’utilisateur donne son accord et la spec est commitée. Sur un chantier clos, `/atelier:amend` ne fait rien d’autre.
- **La renommer ou la remplacer** (`integration_branch: yes` devient `epic_delivery: whole`) : seul l’utilisateur le peut, à la main.

## Choix entre amendement et nouveau chantier

| Situation | Bonne voie |
|---|---|
| Erreur, oubli, critère mal formulé, petit ajout | Amendement |
| Le périmètre grossit vraiment | Nouveau chantier (`/atelier:new`) |
| La spec a été signée par erreur | Abandon (`atelier set-status abandoned`), puis nouveau chantier |

Une spec signée ne repasse jamais en brouillon : sinon, il suffirait de la repasser en brouillon pour la modifier librement, puis de la re-signer.
