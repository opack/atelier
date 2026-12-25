# Mises à jour

Cette page réunit les versions qui demandent une action à la mise à jour, la plus récente en haut ; une version sans rupture n’y figure pas.

## Mise à jour vers 0.48

La supervision [`minimal`](../fondations/supervision) délègue désormais vraiment. Jusque-là, elle se conduisait comme `light` : un chantier déjà signé en `minimal` change de conduite à la mise à jour. Rupture :

- l’IA valide le plan, tranche les décisions, les bloquants et les assertions figées, commite et valide les tranches sans question ;
- l’utilisateur reste sollicité par [ce qui arrête encore](../fondations/supervision#ce-qui-arrete-encore-en-minimal) (amendement, ADR, TDD du chantier, revue facultative d’un `SPIKE` sans TDD), puis valide la revue du chantier sur le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions), et clôt ;
- la commande `atelier decisions` affiche ce dossier.

Avant de mettre à jour, chercher les chantiers ouverts signés en `minimal` (statut `signed`, champ `supervision:` de leur spec), sur chaque branche et dans les [compagnons](../projet/compagnon). Pour garder la conduite précédente sur l’un d’eux, l’amender en `light` (`/atelier:amend`).

## Mise à jour vers 0.45

Le [nom de l’utilisateur](./configuration#nom-de-l-utilisateur) vient désormais d’`ATELIER_USER`, et non plus de `git config user.name`. Rupture :

- sans nom réglé, la signature d’une spec, l’acceptation ou le rejet d’un ADR et la clôture sont refusés ;
- [régler son nom](../projet/installation#regler-son-nom) sur chaque poste (`/atelier:set-user`) et dans chaque environnement cloud (variable `ATELIER_USER`) ;
- les traces déjà commitées restent telles quelles.

## Mise à jour vers 0.43

Les numéros des chantiers et des ADR se réservent désormais dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs). Rupture :

- la première réservation **crée la branche `atelier`** sur le remote, et chaque réservation la pousse sans demander. La protéger contre le force push et la suppression seulement, et l’exclure de la CI ;
- `atelier conventions reserves-id` est retirée ; le push du brouillon ne réserve plus rien ;
- un clone resté sur une version antérieure du plugin numérote d’après l’historique, à côté du registre : mettre à jour tous les clones et environnements cloud en même temps.
