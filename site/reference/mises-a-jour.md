# Mises à jour

Cette page réunit les versions qui demandent une action à la mise à jour, la plus récente en haut ; une version sans rupture n’y figure pas.

## Mise à jour vers 0.43

Les numéros des chantiers et des ADR se réservent désormais dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs). Rupture :

- la première réservation **crée la branche `atelier`** sur le remote, et chaque réservation la pousse sans demander. La protéger contre le force push et la suppression seulement, et l’exclure de la CI ;
- `atelier conventions reserves-id` est retirée ; le push du brouillon ne réserve plus rien ;
- un clone resté sur une version antérieure du plugin numérote d’après l’historique, à côté du registre : mettre à jour tous les clones et environnements cloud en même temps.
