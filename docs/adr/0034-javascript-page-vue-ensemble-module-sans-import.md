# 0034. Le JavaScript d'une page de la vue d'ensemble est un module de lib/ sans import, partagé avec la CLI et embarqué

- Date : 2026-12-13
- Chantiers d'origine : FEAT-89
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

La page de la vue d'ensemble (`atelier overview`) est un fichier HTML autonome, généré par une fonction pure du modèle (ADR 0024) et instantané à l'ouverture, sans framework ni dépendance (`decisions.md` d'EPIC-73, 2026-12-07 ; ADR 0026). Jusqu'au lot 3 d'EPIC-73, elle n'a aucun JavaScript. À partir du lot 4 (FEAT-89), elle doit juger à l'affichage ce que la CLI juge à l'heure de la commande : l'âge d'un chantier et son arrêt. Le lot 7 y ajoutera le filtrage des décisions et des ADR. Deux copies d'une même règle, l'une en JavaScript de page et l'autre dans la CLI, divergeraient. L'ADR 0026 veut que la CLI et ses modules de `lib/` tiennent toute règle : la règle reste tenue par un module de `lib/`, et la page n'en est qu'un second exécutant, pas une seconde implémentation.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Tout JavaScript d'une page de la vue d'ensemble doit vivre dans des modules de `lib/` sans aucun import, un par domaine, testés sous node, dont la CLI importe les fonctions quand elle applique la même règle, et que la page embarque, fonction exportée par fonction exportée, par la fonction pure qui la génère, sans lire le disque. Seule une amorce sans règle, qui lit le modèle embarqué et appelle les fonctions de ces modules, peut s'écrire hors d'eux. Chaque fonction exportée doit tenir seule, sans constante ni aide du module, puisqu'elle est embarquée seule. Une règle jugée à la fois par la CLI et par la page ne doit être écrite que dans ces modules, jamais copiée ailleurs dans `lib/` ; si deux de leurs fonctions l'appliquent, elle s'y écrit deux fois, et un test d'accord doit les garder identiques.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Statu quo, une page sans JavaScript : l'âge et l'arrêt seraient figés à la génération, alors que la page publiée vieillit entre deux pushes (`decisions.md` d'EPIC-73, 2026-12-07).
- Un script de page écrit à part, en JavaScript de navigateur : deux copies de la règle d'âge et de la normalisation de recherche, qui divergent sans qu'aucun test ne le voie.
- Un framework ou un bundler : contraire à « aucune dépendance » (ADR 0026) et à une page instantanée.
- La CLI lit le fichier du module et le passe au rendu : la page cesse d'être une fonction pure du modèle et le rendu dépend d'un chemin sur le disque.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Une règle d'affichage (âge, arrêt, recherche) se teste une fois, sous node, et vaut pour la CLI comme pour la page.
- Un test vérifie que chaque module embarqué n'a aucun import.
- Un module embarqué ne peut importer aucun autre module de `lib/` : un utilitaire sans règle peut s'y dupliquer ou passer en argument ; une règle dont la page a besoin vit dans le module, et le reste du code l'importe de là. Une règle de `lib/common.mjs` dont la page a besoin doit en sortir (négatif accepté).
- Une règle employée par deux fonctions d'un module s'écrit deux fois : le test d'accord, et non le langage, empêche la divergence (négatif accepté).
- Un module embarqué s'écrit dans le JavaScript commun à node et aux navigateurs à jour, sans API propre à node ; aucun test ne tourne dans un navigateur, et une API absente ne se voit qu'à l'ouverture de la page (négatif accepté).
