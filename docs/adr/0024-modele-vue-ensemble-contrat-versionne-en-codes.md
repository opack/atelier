# 0024. Le modèle de la vue d'ensemble est un contrat versionné, en codes

- Date : 2026-12-09
- Chantiers d'origine : FEAT-87
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
`atelier overview --json` (EPIC-73, AC-17) rend le modèle de la vue d'ensemble des chantiers. La page HTML locale en est le premier lecteur ; la page publiée (EPIC-73, lot 8) et la future app de gestion atelier en seront d'autres, et chaque lot de l'EPIC-73 y ajoute sa section. Sans règle, chaque lot serait tenté d'y glisser le libellé qu'il affiche ou de changer une clé pour sa page, et le modèle deviendrait une sortie de la page plutôt que sa source. Le modèle sera aussi publié (EPIC-73, lot 8) et calculé sur des machines différentes : une adresse mail issue de git ou une donnée propre à la machine qui le calcule n'a rien à y faire ; les noms publiés (signataires, auteurs) sont annoncés à l'activation de la publication (EPIC-73, AC-6). Le cadre de l'EPIC-73 (signé) le pose déjà ; cet ADR en fait une règle qui s'impose aux lots suivants (ADR 0014).

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Le modèle de `atelier overview --json` doit être un contrat de données indépendant de toute présentation :
- il ne doit contenir que des données et des codes (étapes, causes, raisons d'indisponibilité, natures), jamais un texte produit par atelier pour l'affichage, ni une adresse mail, ni un chemin absolu de la machine qui le calcule ; les textes lus dans les documents ou dans git (titres, valeurs des en-têtes, noms d'auteur, raisons de débrayage, décisions) sont des données et y figurent tels qu'écrits ; les chemins qu'il porte sont relatifs à la racine du dépôt des documents ; les textes affichés vivent chez chaque lecteur ;
- il doit porter `schemaVersion`, et un changement incompatible (clé retirée ou renommée, sens ou type d'une valeur changé, code renommé ou retiré) doit l'incrémenter ; ajouter une section, une clé ou un code ne l'incrémente pas, et un lecteur doit donc tolérer une clé ou un code qu'il ne connaît pas ;
- toute page générée par `atelier overview`, locale ou publiée, doit être une fonction de ce seul modèle et des options de rendu que lui passe la commande, sans lecture du disque ni de git ; ces options sont des choix de présentation (langue, cible locale ou publiée), jamais une donnée sur les chantiers ou sur le dépôt : une donnée dont la page a besoin entre dans le modèle.

La règle d'incrément vaut dès maintenant, même sans lecteur extérieur à atelier : le type déclaré dans `plugins/atelier/types/` doit changer dans le même chantier. Tant que l'ADR 0011 s'applique, un lecteur ne lit que la version courante : l'incrément signale la rupture, il n'oblige à aucune double lecture.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, laisser chaque lot décider : la règle serait redécidée à chaque section, et un libellé glissé dans le modèle ne se verrait qu'au moment de traduire la page.
- Des phrases françaises dans le modèle, prêtes à afficher : elles lient le contrat à une langue et à une page, et chaque lecteur devrait les analyser pour en retrouver le sens.
- Pas de numéro de version, le type faisant foi : un lecteur extérieur n'aurait aucun moyen de détecter un modèle qu'il ne sait pas lire.
- Suspendre l'incrément tant qu'aucun lecteur extérieur n'existe (ADR 0011) : une exception de plus à lire et à réactiver au bon moment, pour épargner un entier qui ne coûte rien ; un lecteur apparu sans que la règle soit réactivée ne serait pas protégé.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Chaque lecteur porte ses propres textes et sa table des codes ; un code nouveau demande d'ajouter son texte chez chaque lecteur.
- Le modèle se lit sans la page : la future app de gestion le reprend sans réinventer les règles (ADR 0026).
- Coût : un code repris d'une autre commande (les étapes de `atelier list`) entre tel quel dans le contrat ; le renommer pour cette commande incrémente `schemaVersion`, même sans lecteur extérieur.
