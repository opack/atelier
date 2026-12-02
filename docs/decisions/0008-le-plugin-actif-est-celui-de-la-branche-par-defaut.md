# 0008. Le plugin actif d'une session sur ce dépôt est celui de la branche par défaut

- Date :
- Décision prise le : 2026-11-23
- Statut : proposée
- Chantiers d'origine : TEC-19

## Contexte
Ce dépôt s'applique sa propre méthode : chaque chantier qui modifie atelier est mené sous la garde d'atelier. Si la session chargeait le plugin de la branche du chantier, le chantier qui modifie la garde serait jugé par sa propre garde modifiée : celui qui joue écrirait les règles de l'arbitre. Avant TEC-19, aucune session ne chargeait le plugin : les hooks ne tournaient pas du tout, et les skills étaient suivies à la main.

Une session cloud ignore les plugins déclarés par le dépôt (`enabledPlugins` de `.claude/settings.json`) : il faut les installer par le script de l'environnement. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Une session ouverte sur ce dépôt doit charger le plugin atelier publié sur la branche par défaut : en local par la déclaration de `.claude/settings.json`, dans le cloud par le script d'installation de l'environnement (ajout de la marketplace, mise à jour, installation).
- Le plugin de la branche du chantier ne doit jamais remplacer celui de la branche par défaut sans un geste explicite et visible : `claude --plugin-dir ./plugins/atelier`, ou `node plugins/atelier/bin/atelier` pour la seule CLI, le temps d'éprouver la branche.

## Alternatives rejetées
- Le statu quo, aucun plugin chargé : pas de garde d'écriture, pas de tests figés, pas de rappel d'étape ; un humain ne peut pas rejouer un hook à la main.
- Charger le plugin de la branche (`--plugin-dir` par défaut) : l'arbitre devient modifiable par le joueur, et une erreur dans la garde de la branche désactive la garde du chantier qui l'introduit.
- Une version figée installée à la main dans chaque environnement : elle prend du retard sans que personne le voie.

## Conséquences
- Un chantier qui change la garde est jugé par la garde d'avant ; il n'en bénéficie qu'après sa fusion.
- Coût : le cloud dépend d'un script hors du dépôt, que l'utilisateur tient à jour. TEC-19 l'a écrit en deux commandes (`marketplace add`, `install`) ; l'utilisateur l'a complété le 2026-11-30 (`marketplace update`, puis réinstallation). Une session peut malgré tout tourner sur une version en retard : constaté le 2026-12-02 au démarrage de TEC-51, plugin 0.13.0 installé pour une branche par défaut en 0.16.1.
- Coût : un chantier qui a besoin de sa propre nouveauté pour avancer (nouvelle commande) doit la lancer par `node plugins/atelier/bin/atelier` ou suivre les skills de la branche à la main.
