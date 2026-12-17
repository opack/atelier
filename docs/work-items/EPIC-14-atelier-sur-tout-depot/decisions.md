# Décisions : EPIC-14 Travailler avec atelier sur n'importe quel dépôt

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-26 : en mode compagnon, le plugin est activé au scope utilisateur
- Contexte : SB1 de la relecture de spec ; le scope local laisse une copie neuve (clone, worktree) sans plugin ni rappel.
- Écarté : le scope local, parce qu'il demande une installation en ligne de commande puis `/atelier:init` dans chaque copie, sans rien qui signale l'oubli ; le scope projet, parce qu'il écrit dans `.claude/settings.json`, versionné chez le client.
- Conséquence : installé une fois par machine ; le hook de démarrage d'une copie neuve trouve le compagnon et demande `/atelier:init` ; les commandes `/atelier:*` sont visibles dans tous les projets de l'utilisateur.

## 2026-11-26 : les conventions de branche et de commit forment un lot à part
- Contexte : SD5 de la relecture de spec ; les conventions déclarées servent au compagnon mais aussi à un projet atelier.
- Écarté : les intégrer au lot compagnon, parce qu'il est déjà le plus gros et qu'elles ont de la valeur sans lui.
- Conséquence : lot 2 entre le pointeur et le compagnon.

## 2026-11-26 : les langues forment une piste parallèle, et la réécriture des skills est un FEAT
- Contexte : les lots de langues ne dépendent ni du pointeur ni du compagnon, seulement de REF-34.
- Écarté : les placer après le compagnon, parce qu'une mission en anglais peut en avoir besoin avant ; le lot 6 en REF, parce que les échanges changent de langue, donc le comportement change.
- Conséquence : l'ordre entre les pistes se décide selon le besoin réel, en enchaînant les lots qui touchent les mêmes modules.

## 2026-11-26 : pas de branche d'intégration
- Contexte : option `integration_branch` de FEAT-21, figée à la signature.
- Écarté : `yes`, parce que chaque lot a de la valeur livré seul et que la branche d'intégration n'ajouterait que des fusions et une revue d'ensemble.
- Conséquence : chaque lot part de la branche par défaut et y est fusionné seul.

## 2026-12-03 : le lot compagnon hérite des tests de chantier d'EPIC-55
- Contexte : SB1 de la relecture de spec d'EPIC-55 ; EPIC-55 range les tests de chantier dans `<dossier du chantier>/tests/`, qui en mode compagnon vit hors du dépôt du projet (gel, `tests-changed` et `atelier checks` travaillent dans le dépôt du projet, imports relatifs vers le code cassés).
- Écarté : traiter le mode compagnon dans EPIC-55, parce que le compagnon n'existe pas encore et que ce serait concevoir pour un cas sans usage.
- Conséquence : le lot 3 décide où vivent et comment se lancent et se gèlent les tests de chantier en mode compagnon.

## 2026-12-06 : l'héritage des tests de chantier d'EPIC-55 est levé
- Contexte : EPIC-55 a réduit son périmètre (amendement du 2026-12-06) : plus de dossier `tests/` du chantier reconnu par atelier, une règle le remplace (invariant positif durable, ou preuve ponctuelle écrite dans la suite du projet puis retirée avant la revue de la dernière tranche).
- Écarté : garder l'entrée du 2026-12-03, parce que la contrainte qu'elle transmettait au lot compagnon n'existe plus ; FEAT-52 a d'ailleurs été livré sans la traiter.
- Conséquence : le mode compagnon n'a rien à faire pour les tests de chantier ; la règle d'EPIC-55 s'y applique telle quelle.

## 2026-12-09 : TEC-64, essai sur un dépôt client, est rattaché hors plan
- Contexte : le compagnon (lot 3, FEAT-52) n'a jamais servi sur un vrai dépôt ; TEC-64 l'éprouve sur Envo, un vrai bug mené de bout en bout, et corrige d'abord la garde du registre (FEAT-52/F1).
- Écarté : en faire un lot du plan, parce qu'il ne livre pas une capacité de l'EPIC mais vérifie le lot 3 et ses suites ; envo-admin comme cible, parce qu'il est mené en mode intégré.
- Conséquence : TEC-64 porte `rel_parent: EPIC-14` sans numéro de lot ; il passe avant les lots 4 et 5.

## 2026-12-10 : un lot 7 est ajouté au plan : le compagnon à n'importe quel emplacement (FEAT-111)
- Contexte : Didier remet en question le refus d'un compagnon dans l'arbre du projet (FEAT-52, ADR 0016), posé sans raison écrite ; l'ADR 0016 n'avait écarté que des documents ignorés sans git à eux. « Compagnon » doit vouloir dire « documents hors du git du projet », à un emplacement libre.
- Écarté : supprimer le mode compagnon au profit d'un `.atelier/` ignoré, parce que tout ce que le lot 3 a construit (deux racines, registre, commits par chemins, push) sert tel quel ; rattacher FEAT-111 à l'EPIC hors plan, parce qu'un lot absent du plan rendrait le découpage de l'EPIC incohérent (choix de Didier).
- Conséquence : le plan gagne un lot 7 (FEAT-111, après le lot 3, indépendant des lots 4 à 6) ; les lots existants gardent leur numéro. TEC-64 garde son compagnon à côté du projet, qui reste permis. Un compagnon par worktree sur branche jumelle reste un chantier à part.
