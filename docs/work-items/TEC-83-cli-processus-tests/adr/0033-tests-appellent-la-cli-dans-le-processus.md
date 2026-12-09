# 0033. Les tests appellent la CLI dans le processus ; le binaire est réservé au bout en bout

- Date :
- Chantiers d'origine : TEC-83
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
La suite de tests du plugin lançait un processus `node bin/atelier` à chaque appel de la CLI : 1 385 lancements sur 1 521 processus `node` au 2026-12-09 (`802bfb0`), de 55 à 70 ms de plus chacun qu'un appel de `main` dans le processus sous Linux, davantage sous Windows. Chaque test qui appelle la CLI alourdit la suite et les contrôles de chaque PR. EPIC-55 fixe une cible en nombre de processus (AC-9) que seul l'appel dans le processus permet d'atteindre.

## Décision
Un test du plugin doit appeler la CLI dans son propre processus, par le harnais de `test/helpers-cli.mjs`, qui rend la même sortie et le même code de sortie que le binaire. Il ne doit lancer `bin/atelier` que pour un test de bout en bout : le lanceur lui-même, une commande qui lit l'entrée standard, une commande dont `main` rend une promesse, ou un test qui a besoin d'un processus séparé.

## Alternatives rejetées
- Statu quo, un processus par appel : la durée de la suite croît avec chaque test, et la cible de l'AC-9 d'EPIC-55 est hors d'atteinte.
- Tout dans le processus, sans test de bout en bout : le lanceur, la lecture de l'entrée standard et les codes de sortie réels ne seraient plus vérifiés nulle part.
- Changer `lib/` pour rendre chaque commande appelable sans effet global (sortie et code rendus au lieu d'écrits) : refonte de toutes les commandes pour un gain que le harnais obtient sans toucher au code de production.

## Conséquences
- La CLI ne doit garder aucun état d'un appel de `main` à l'autre : un cache ou un réglage gardé au niveau d'un module fuirait d'un test à l'autre. Un cache limité à une commande se vide à chaque appel de `main`.
- Le harnais simule `process.exit` par une exception : du code qui suit un `catch` peut encore s'exécuter après une sortie, ce que le binaire ne fait jamais. Le harnais fige la sortie et échoue si `main` rend la main après une sortie ; un effet de bord sur le disque après une sortie rattrapée reste invisible (conséquence négative acceptée, à surveiller en revue).
- Une commande nouvelle qui lit l'entrée standard ou devient asynchrone doit rejoindre la liste des commandes que le harnais refuse.
