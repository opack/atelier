# 0051. Le titre de session réservé auto est un contrat stable, jamais traduit ni réglable

- Date : 2026-12-16
- Chantiers d'origine : FEAT-122
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
Depuis FEAT-107, atelier protège un titre de session donné à la main (`/rename`, ou un renommage dans l'app) : le hook `hook-title` ne le remplace plus. FEAT-122 rend la main à atelier par un titre réservé, `auto`, que l'utilisateur tape lui-même (`/rename auto`) : c'est un geste appris, écrit dans la documentation et dans les habitudes, que le code reconnaît dans le titre courant reçu de Claude Code. FEAT-63 rendra la langue des textes d'atelier réglable (ADR 0009) et sera tenté de traduire ce mot comme tout ce qui se lit. L'ADR 0031 protège de la même tentation le langage du format du titre, valeur `off` comprise, mais pas un titre reçu.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
Le titre de session réservé qui rend la main au titre automatique d'atelier doit être `auto`, reconnu sans tenir compte de la casse ni des espaces autour, le même dans toutes les langues et pour tous les utilisateurs. Il ne doit jamais être traduit, rendu réglable, renommé ni retiré ; un autre mot peut s'y ajouter, jamais le remplacer.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo, sans règle écrite : un chantier de traduction remplacerait `auto` par un mot localisé ; `/rename auto` deviendrait un titre protégé comme un autre, la session resterait figée sans aucun message, et la documentation comme les habitudes seraient fausses.
- Mot traduit selon la langue de l'utilisateur : le geste changerait avec un réglage, et une documentation ou un conseil partagé entre deux personnes de langues différentes ne vaudrait que pour l'une.
- Mot réglable dans les options du plugin : un réglage de plus pour un gain nul, et un mot qui diffère d'une machine à l'autre pour la même personne.
- Renommage ou retrait annoncé comme une rupture (ADR 0037) : aucun fichier ni aucune lecture stricte ne signale l'ancien mot ; après un renommage, `/rename auto` deviendrait un titre protégé comme un autre et la session resterait figée sans un message, la lecture silencieuse que l'ADR 0037 interdit.
- Commande d'atelier pour rendre la main (`atelier title --resume`) : seul le hook reçoit l'identifiant de la session ; et en session cloud, `/rename` est le seul geste qui atteint le titre affiché par les apps (FIX-121).

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- `/rename auto` rend la main à atelier dans toutes les langues et toutes les versions suivantes.
- Hors des fils de Projet, une session ne peut pas garder le titre `auto`, quelle que soit la casse : atelier le remplace dès qu'il a un titre à poser. Le mot est réservé même là où il est un mot courant (« Auto » en allemand).
