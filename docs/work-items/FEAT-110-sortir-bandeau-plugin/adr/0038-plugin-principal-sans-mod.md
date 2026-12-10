# 0038. Le plugin principal ne porte aucun mod

- Date :
- Chantiers d'origine : FEAT-110
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Le plugin atelier se charge dans des clients de Claude Code qui ne savent pas tous exécuter un mod. Le 2026-12-10, dans un fil de Projet claude.ai, la plateforme a coupé tout le plugin, skills comprises, à cause du seul mod du bandeau d'état (clé `modules` de `hooks/hooks.json`, FEAT-44) ; sans cette clé, les skills et la CLI se chargent. Un mod n'apporte que de l'affichage (bandeau, pied de réponse), alors que les skills et la CLI portent le process.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- Le plugin principal `atelier` ne doit porter aucun mod (aucune clé `modules`, aucun module de hooks).
- Tout mod d'atelier doit vivre dans un plugin à part de la même marketplace, qui déclare `atelier` en dépendance et n'affiche que ce que rend la CLI du plugin principal. La règle de l'ADR 0026 sur le mod (ni import, ni logique d'état, aucun texte affiché hors le séparateur) vaut pour tout mod d'atelier, où qu'il vive.
- Un plugin de mod doit porter la même version que le plugin principal : il lit une sortie de la CLI dont le format peut changer d'une version à l'autre, et il retrouve le plugin principal par cette version.
- Un plugin de mod ne doit contenir d'autre logique que celle qui trouve la CLI du plugin principal installé, couverte par `npm test` avec un faux moteur ; il ne doit jamais lire l'état d'atelier.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, un mod dans le plugin principal : le plugin entier disparaît là où les mods ne s'exécutent pas, et ce qui marche ne doit pas dépendre de ce qui décore.
- Retirer la clé `modules` à l'installation (script de l'environnement cloud) : un bricolage hors du dépôt, que chaque utilisateur devrait recopier et que la moindre reformulation de `hooks.json` casse.
- Supprimer le bandeau : il sert dans le terminal et l'app desktop, où il s'affiche.
- Un plugin du bandeau qui embarque sa propre copie de la CLI (copie commitée ou liens symboliques) : deux exemplaires des règles qui peuvent diverger, et des liens qu'un clone sous Windows ne crée pas par défaut.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Les skills et la CLI du plugin principal se chargent partout où Claude Code charge un plugin, avec ou sans mods ; ses hooks ne tournent que là où Claude Code les exécute.
- Négatif : l'utilisateur qui veut le bandeau installe et met à jour deux plugins, et une option d'affichage (`status_footer`) se règle sur le second.
- Négatif : le plugin du mod dépend de l'emplacement d'installation du plugin principal, qu'il doit retrouver lui-même faute d'API pour cela ; un changement de cet emplacement par Claude Code peut le priver de bandeau sans toucher au plugin principal.
- Les deux plugins montent de version ensemble.
