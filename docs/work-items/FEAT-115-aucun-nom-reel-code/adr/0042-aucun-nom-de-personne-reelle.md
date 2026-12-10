# 0042. Aucun nom de personne réelle dans ce que l'agent écrit au projet, hors traces de validation, logins de dépôt et demande explicite

- Date :
- Chantiers d'origine : FEAT-115
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'agent qui écrit le code connaît le nom de l'utilisateur et celui des personnes citées dans les documents : conversation, signatures des specs, traces de validation. Il le recopie là où il n'a rien à faire : un exemple dans une skill, une valeur de test, un commentaire. Le cas est arrivé sur ce dépôt. Une fois poussé, un nom se retire mal (historique, forks, caches), et la personne n'a jamais accepté de le voir publié. La règle n'existait que dans la mémoire d'une session, que les relecteurs ne voient pas.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
L'agent ne doit jamais écrire le nom d'une personne réelle dans le code, les tests, les commentaires, les métadonnées, la documentation du projet ou les documents de chantier : il écrit « l'utilisateur », « le signataire », ou un nom fictif pour une donnée de test, y compris pour simuler un signataire. La revue doit le vérifier sur chaque diff, et un manquement est bloquant.

Le relecteur cite un manquement par son emplacement, sans recopier le nom. Seules exceptions :
- les traces de validation des documents de chantier (signataire d'une spec, « acceptée par », « validée par ») : elles disent qui a décidé ;
- un login de dépôt employé comme identifiant technique (préfixe de branche, propriétaire d'une marketplace, champ `author`, chemin d'une URL) ; employé pour désigner une personne, un login compte comme un nom ;
- un nom que l'utilisateur demande explicitement d'écrire à un endroit précis (licence, crédits) : à cet endroit seulement, la demande étant consignée dans le journal du chantier.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, une consigne dans la mémoire de l'utilisateur ou du projet : invisible des sous-agents et des autres projets, elle n'a pas empêché le cas réel.
- Une règle propre à chaque projet (`CLAUDE.md`) : le risque est le même partout où l'agent connaît un nom ; le laisser à chaque projet, c'est l'oublier dans la plupart.
- Un refus automatique (hook ou contrôle de clôture) sur une liste de noms : il ne sait pas distinguer un login technique d'un nom, ni un homonyme d'un mot courant ; il bloquerait à tort sans couvrir les noms absents de la liste.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le relecteur, qui ne voit pas la conversation, doit recevoir les noms réels connus du projet pour les reconnaître.
- Les données de test emploient des noms fictifs, y compris pour simuler un signataire.
- Négatif accepté : la règle repose sur le jugement de l'agent et du relecteur ; un nom réel que rien dans le projet ne désigne comme tel peut passer.
