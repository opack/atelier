# 0035. Une relecture prescrite est exigée par la CLI

- Date : 2026-12-13
- Chantiers d'origine : FEAT-109
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Le process d'atelier prescrit une relecture par un sous-agent à plusieurs étapes : la spec avant sa signature, les tests avant leur gel, le surapprentissage avant la revue d'une tranche en TDD, le code avant l'enregistrement de sa revue, un ADR avant son acceptation. Ces relectures n'étaient prescrites que par le texte des skills. Un agent qui suit une skill de mémoire, ou lance la CLI directement, peut sauter l'étape sans que rien ne le signale : c'est arrivé pour la spec de FEAT-89. L'ADR 0026 confie déjà à la CLI toutes les règles d'atelier, l'ADR 0003 lui réserve l'écriture de l'état d'un chantier, et l'ADR 0004 fait de la garde un garde-fou contre l'oubli, pas contre la fraude. Enfin, la relecture de spec n'est pas archivée (décision de l'utilisateur du 2026-11-28, suite FEAT-35/F6).

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Chaque relecture qu'un sous-agent relecteur doit faire selon le process doit être exigée par la commande de la CLI qui clôt l'étape ou, à défaut, par la première commande qui la suit : sans trace d'au moins un passage du relecteur pour l'étape en cours, la commande doit refuser et nommer le relecteur à lancer. La relecture et les accords de l'utilisateur restent des consignes de skills (ADR 0013). La trace est un état du chantier, écrit par la CLI seule (ADR 0003), et ne doit jamais porter le contenu de la relecture (points, avis) ; une trace qui existe déjà et porte ce contenu par ailleurs, comme la section d'une revue de code dans `review.md`, peut servir de preuve. Aucune option ne doit permettre de passer outre. Une nouvelle relecture ajoutée au process doit l'être avec sa trace et la commande qui l'exige.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Statu quo, la relecture prescrite par la seule skill : un oubli passe sans trace, et la rigueur, raison d'être de la méthode, dépend de la vigilance de l'agent.
- Trace écrite par un hook à la fin du sous-agent : plus difficile à oublier, mais les hooks ne tournent pas dans toutes les sessions (fils de Projet), où toutes les commandes gardées seraient alors refusées.
- Une dispense (option de la commande, ou débrayage qui lèverait aussi cette garde) : elle redeviendrait la porte de l'oubli ; le débrayage sert l'urgence avant la spec, pas à sauter une relecture.
- Une relecture liée à la version relue (empreinte, comparaison de dates) : fragile, et hors de la cible, qui est l'oubli ; une retouche après la relecture n'exige pas de la relancer.
- Preuve du traitement des points, ou archive de la relecture : contredit la décision de ne pas archiver la relecture de spec, et alourdit chaque étape pour une garantie qui ne vise pas l'oubli.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Un oubli de relecture est arrêté par la commande suivante, quel que soit l'environnement.
- La preuve ne résiste pas à une trace forgée volontairement, par exemple la commande d'enregistrement lancée sans relecteur : la règle vise l'oubli, pas la fraude (ADR 0004).
- Chaque étape gardée coûte un appel de plus à la skill. Une relecture nouvellement exigée vaut pour les chantiers en cours dès leur étape en cours, sans trace exigée pour les étapes passées (ADR 0011).
