# 0087. L’état d’un chantier vit dans un fichier d’état à côté de sa spec, écrit par la CLI seule

- Date :
- Chantiers d'origine : FEAT-160
- Remplace : 0003
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Atelier doit savoir où en est un chantier : statut, signature, tests figés, revue, tranche en cours. Cet état doit survivre au plugin, se lire dans git par un humain, voyager avec la branche et résister à l'agent, qui viderait la méthode de son sens en signant lui-même sa spec.

L'ADR 0003 le plaçait dans l'en-tête de `spec.md`. La spec signée est pourtant un contrat, qui ne change que par amendement (ADR 0076) : y écrire l'état la fait changer à chaque étape et cache ses vrais changements. Cet ADR remplace l'ADR 0003, dont il reprend tout sauf l'emplacement.

L'ADR 0003 écartait un fichier versionné à côté de la spec pour deux raisons, reconstituées au rattrapage. « Deux fichiers à garder cohérents » ne tient pas si chaque information n'est écrite qu'à un endroit (ADR 0070). « Une fusion qui peut les désaccorder » est vrai, mais l'était déjà : git fusionne aussi sans conflit deux zones éloignées d'un même fichier.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

- L'état d'un chantier, c'est-à-dire tout ce qui dit où il en est (cycle de vie, branche, avancement de la réalisation, traces de relecture), doit vivre dans un fichier d'état du dossier du chantier, `state.md`, versionné avec lui, et nulle part ailleurs. La spec ne doit jamais en porter.
- Seule une commande `atelier` doit écrire ce fichier ; la garde doit refuser toute écriture par un outil d'édition.
- Seule l'ouverture d'un chantier doit créer son fichier d'état. Absent ou illisible, il rend l'état invalide : le chantier doit être signalé comme tel, jamais traité comme un brouillon ni recréé en silence.
- La désignation du chantier actif d'une copie de travail (pointeur, ADR 0005) n'est pas de l'état du chantier : elle ne doit jamais être versionnée.
- Là où un ADR en vigueur situe un champ d'état dans la spec ou son en-tête, ou renvoie à l'ADR 0003, il faut lire le fichier d'état et le présent ADR.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Statu quo, l'état dans l'en-tête de la spec : le contrat signé change sans que l'engagement change.
- L'état dans le plan : le plan dit ce qui est prévu, l'agent l'édite, et il n'existe pas encore à la signature.
- Une base locale ou un fichier non versionné : l'état ne voyagerait pas avec la branche et disparaîtrait avec le conteneur.
- L'état déduit d'un journal des événements : l'agent écrit dans ce journal, il pourrait donc s'y fabriquer une signature ou une revue.
- Un fichier JSON ou YAML : le premier se lit mal dans une PR, le second demande un lecteur que Node ne fournit pas.
- Laisser l'agent écrire l'état et faire confiance aux consignes : rien n'empêcherait une édition de signer une spec.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Après la signature, un changement de la spec est un amendement ou une anomalie.
- `git log -p state.md` raconte la vie du chantier ; un humain lit l'état sans le plugin.
- Coût : la spec seule ne dit plus si elle est signée ; il faut ouvrir le second fichier.
- Coût : une fusion peut réunir sans conflit un amendement d'un côté et une revue de l'autre. La péremption de la revue par un amendement (ADR 0075, ADR 0076) couvre ce cas.
- Coût : une erreur dans l'état ne se corrige pas par une édition ; il faut une commande, git ou l'utilisateur, à la main : le débrayage ne lève pas le refus de la garde.
- Limite : la protection ne vaut que contre les outils d'édition (ADR 0004).
