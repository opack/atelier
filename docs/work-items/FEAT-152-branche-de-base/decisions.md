# Décisions : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ».
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture. L'ADR porte le détail : l'entrée y renvoie en une ligne, sans recopier options ni conséquences.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants ; sans « Écarté » ni « Conséquence », que porte l'ADR)
-->

## 2026-12-28 : `branch_base` est livré sans attendre un projet réel (SD12)
- Contexte : aucun projet n'utilise encore `dev`, un hotfix ou des branches de version, et l'ADR 0037 écarte la compatibilité pour un usage sans cas réel.
- Écarté : reporter `branch_base` au premier cas réel, parce que l'utilisateur veut que le système soit présent ce jour-là ; c'est une fonctionnalité demandée, pas une compatibilité ajoutée au cas où.
- Écarté : sortir les EPIC dans un second chantier ; un seul chantier, découpé en tranches.
- Conséquence : la preuve vient des dépôts construits par les tests. L'essai sur un projet réel reste à faire et devient une suite au bilan.

## 2026-12-28 : `integration_branch` devient `epic_delivery` (SD1)
- Contexte : à côté de `branch_base`, l'ancien nom se lit comme un nom de branche.
- Écarté : garder l'ancien nom, moins coûteux, parce qu'il est équivoque et qu'aucun EPIC n'a encore la valeur `yes` : la rupture ne coûtera jamais moins.

## 2026-12-28 : huit tranches
- Contexte : la première conception en comptait treize, trop pour l'utilisateur.
- Écarté : sept tranches, en réunissant la livraison (5) et `atelier branches` (6), parce que la preuve qui autorise une suppression s'appuie sur `deliveryOf`, qui doit être revue d'abord.
- Conséquence : la tranche 2 est la plus grosse ; elle se commite en deux temps et peut se scinder au même endroit.

## 2026-12-28 : les dix specs converties partent dans un seul commit git, au sujet de FEAT-152
- Contexte : `atelier commit-docs FEAT-152` refuse les fichiers d'un autre chantier.
- Écarté : dix commits `EPIC-nn` par `commit-docs`, que `check-commits` signalerait et qu'il faudrait couvrir par une exception de revue.
- Écarté : le débrayage, qui ne lève ni la garde des specs signées, ni les contrôles de commit.
- Conséquence : dérogation, pour ce seul commit, à la règle « un document ne se commite que par `commit-docs` ».

## 2026-12-28 : le modèle de la vue d'ensemble passe en `schemaVersion` 4
- Contexte : `awaitingDelivery` et l'état `delivered` changent de référence.
- Écarté : garder la version 3, parce qu'un script lirait un autre sens sous le même numéro (ADR 0024).

## 2026-12-28 : une base introuvable se signale dans `status` et `list --ready` seulement
- Contexte : la spec ne dit pas si `list --problems` et `overview` la signalent pour un chantier ouvert.
- Écarté : une famille de plus dans `list --problems`, qu'aucun critère n'exige (ADR 0061).

## 2026-12-28 : pas de tolérance pour un chantier déjà déclaré sur une base autre que la branche par défaut
- Contexte : AC-17 ne garde le comportement actuel que pour la branche par défaut.
- Écarté : étendre la tolérance à toute base, par amendement, parce qu'aucun projet n'a ce cas (ADR 0037).

## 2026-12-28 : le plan d'un EPIC `by_lot` se lit dans la base de cet EPIC
- Contexte : la spec ne dit pas où le lire quand l'EPIC déclare son `branch_base`.
- Écarté : la base du projet, où le plan n'arrive qu'après report.

## 2026-12-28 : un champ figé peut être renommé lors d'une rupture de format
- Portée : projet, ADR 0080

## 2026-12-28 : une base déclarée se lit par la règle du remote, sans repli
- Portée : projet, ADR 0081

## 2026-12-28 : la preuve qui rend une branche supprimable se cherche là où son chantier est livré
- Portée : projet, ADR 0082

## 2026-12-28 : la livraison d'un chantier se juge dans sa base
- Portée : projet, ADR 0083

## 2026-12-28 : la branche officielle d'un EPIC livré d'un bloc donne la base de ses enfants
- Portée : projet, ADR 0084

## 2026-12-28 : les branches qui servent de base sont protégées
- Portée : projet, ADR 0085

## 2026-12-28 : seule la fusion de la base du chantier laisse sa revue à jour
- Portée : projet, ADR 0086
