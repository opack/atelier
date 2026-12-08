# 0024. Le modèle de la vue d'ensemble est un contrat versionné, en codes

- Date :
- Chantiers d'origine : FEAT-87
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
`atelier overview --json` (EPIC-73, AC-17) rend le modèle de la vue d'ensemble des chantiers. La page HTML locale en est le premier lecteur ; la page publiée (EPIC-73, lot 8) et la future app de gestion atelier en seront d'autres, et chaque lot de l'EPIC-73 y ajoute sa section. Sans règle, chaque lot serait tenté d'y glisser le libellé qu'il affiche ou de changer une clé pour sa page, et le modèle deviendrait une sortie de la page plutôt que sa source. Le cadre de l'EPIC-73 (signé) le pose déjà ; cet ADR en fait une règle qui s'impose aux lots suivants (ADR 0014).

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Le modèle de `atelier overview --json` doit être un contrat de données indépendant de toute présentation :
- il ne doit contenir que des données et des codes (étapes, causes, raisons, natures), jamais un texte destiné à l'affichage, ni une adresse mail, ni un chemin absolu de la machine qui le calcule ; les textes affichés vivent chez chaque lecteur (la page, la sortie texte de `atelier list`) ;
- il doit porter `schemaVersion`, et un changement incompatible (clé retirée ou renommée, sens ou type d'une valeur changé, code renommé) doit l'incrémenter ; ajouter une section ou une clé ne l'incrémente pas ;
- la page doit être une fonction de ce seul modèle, sans autre lecture.

Tant qu'aucun lecteur extérieur à atelier n'existe (ADR 0011), un changement incompatible ne doit pas incrémenter `schemaVersion` : le type déclaré dans `plugins/atelier/types/` est adapté dans le même chantier. La règle d'incrément s'applique dès le premier lecteur extérieur, publication comprise.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Le statu quo, laisser chaque lot décider : la règle serait redécidée à chaque section, et un libellé glissé dans le modèle ne se verrait qu'au moment de traduire la page.
- Des phrases françaises dans le modèle, prêtes à afficher : elles lient le contrat à une langue et à une page, et chaque lecteur devrait les analyser pour en retrouver le sens.
- Pas de numéro de version, le type faisant foi : un lecteur extérieur n'aurait aucun moyen de détecter un modèle qu'il ne sait pas lire.
- Incrémenter `schemaVersion` dès maintenant à chaque rupture : un compteur qui monte sans aucun lecteur à protéger (ADR 0011).

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Chaque lecteur porte ses propres textes et sa table des codes ; un code nouveau demande d'ajouter son texte chez chaque lecteur.
- Le modèle se lit sans la page : la future app de gestion le reprend sans réinventer les règles (ADR 0002).
- Coût : les codes hérités d'autres commandes (étapes de `atelier list`) entrent dans le contrat tels quels, y compris un code qui devra être renommé ; tant que l'incrément est suspendu, un lecteur qui apparaîtrait sans que la règle soit réactivée ne serait pas protégé.
