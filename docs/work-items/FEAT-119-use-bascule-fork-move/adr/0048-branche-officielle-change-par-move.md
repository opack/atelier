# 0048. La branche officielle d'un chantier ne change que par atelier move ; atelier use bascule ou forke

- Date :
- Chantiers d'origine : FEAT-119
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->
L'ADR 0005 désigne le chantier actif par un pointeur local (`.atelier/pointer.json`, non versionné), avec en repli l'en-tête `branch:` de la spec (versionné). Il ne dit pas qui change `branch:` : en pratique, `atelier use` le réécrit à chaque rattachement. Travailler sur un chantier depuis une autre branche change donc, sans que l'utilisateur le veuille, la branche où toute l'équipe le cherche et le livre. Et `use` refuse un chantier absent de l'arbre courant, ce qui oblige à chercher sa branche et à basculer à la main.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
- `branch:` doit porter la branche officielle du chantier, celle où l'équipe le mène et le livre ; seul `atelier move` doit la changer, une fois qu'elle est remplie, et chaque changement doit laisser une entrée datée dans `decisions.md`.
- `atelier use` ne doit jamais réécrire un `branch:` rempli : il doit amener sur la branche officielle (bascule calculée par la CLI, lancée par la skill), ou, avec `--here`, rendre le chantier actif sur la branche courante par le seul pointeur (un fork, local à la copie de travail). Le pointeur est écrit par `use` et par `move`.
- La branche officielle doit se lire dans la version auto-déclarée du chantier : la version d'une branche est le dernier commit de cette branche qui touche le dossier du chantier, et elle est auto-déclarée si son `branch:` nomme cette branche. S'il y en a plusieurs, fait foi celle qui contient les autres (ancêtres git) ; sinon la branche officielle est ambiguë et atelier ne doit pas la deviner. Sans version auto-déclarée, elle est introuvable. Dans un compagnon, la branche officielle est le `branch:` de l'unique version, introuvable si elle nomme une branche absente du projet.
- `move` ne doit changer la branche officielle que depuis un HEAD qui contient la version officielle (en compagnon : la pointe de la branche officielle du projet), pour ne jamais créer lui-même une ambiguïté ni déplacer le chantier vers une branche privée de son code ; sauf si la branche officielle est introuvable, où `move` est le remède, depuis toute branche qui porte le chantier.
- `use` et `move` ne doivent proposer à git que des opérations non destructives (bascule, fast-forward), et seulement sur un arbre propre.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo (`use` réécrit `branch:`) : un rattachement local change une donnée d'équipe, et le fork est impossible.
- Une commande `switch` distincte de `use` pour basculer : deux commandes pour une même intention (« je travaille sur X »), et le réflexe `use` retombe sur le refus.
- Changer la branche officielle par une option de `use` (`--here` qui réécrit `branch:`) : une décision d'équipe cachée dans une option, sans trace dans `decisions.md`, et le fork n'a plus de commande.
- Amener le chantier sur la branche courante par défaut (fast-forward) quand elle est neuve : multiplie les branches d'un même chantier et sépare les collaborateurs.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Le geste courant (reprendre un chantier) se fait en une commande, y compris dans un conteneur neuf.
- Un fork n'existe que dans la copie de travail qui l'a créé : un conteneur neuf ou un autre clone revient à la branche officielle tant que `use --here` n'est pas relancé.
- Coût : après un `move`, l'ancienne branche garde un `branch:` périmé. Tant que sa version du chantier ne change pas, la nouvelle fait foi ; si quelqu'un y modifie le chantier, la branche officielle devient ambiguë, et seule une fusion git ou la suppression de l'ancienne branche la rétablit.
- Coût : en session cloud, `use` quitte la branche imposée de la session pour la branche officielle ; l'utilisateur l'accepte en lançant la commande.
