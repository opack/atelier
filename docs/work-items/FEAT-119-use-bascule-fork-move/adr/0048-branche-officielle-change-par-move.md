# 0048. La branche officielle d'un chantier se lit dans sa version auto-déclarée et ne change que par `atelier move`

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
L'en-tête `branch:` d'une spec dit sur quelle branche un chantier est mené. L'ADR 0005 s'en sert comme repli du pointeur local, et l'ADR 0003 réserve son écriture à la CLI. Mais aucune règle ne dit :
- quelle valeur fait foi quand le chantier existe sur plusieurs branches, chacune avec sa copie de la spec et parfois un `branch:` différent ;
- quelle commande peut changer cette valeur. En pratique, `atelier use` la réécrivait à chaque rattachement, si bien qu'un rattachement local changeait, pour toute l'équipe, la branche où l'on cherche et livre le chantier.

Plusieurs commandes lisent ou affichent la branche d'un chantier (`use`, `status`, `list`, `overview`, `branches`). Sans règle commune, chacune donnerait sa propre réponse à « où vit ce chantier ? ».

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
La branche officielle d'un chantier est celle où l'équipe le mène et le livre. Elle doit se déterminer par une seule règle, et seule une commande dédiée doit pouvoir la changer.

Pour la déterminer :
- La **version** d'un chantier sur une branche est le dernier commit de cette branche qui touche son dossier. Une ref locale et sa ref distante, sur le remote désigné par la règle du remote (ADR 0028), forment une seule branche.
- Une version est **auto-déclarée** si son `branch:` nomme la branche qui la porte.
- La branche officielle doit être celle de l'unique version auto-déclarée. S'il y en a plusieurs, c'est celle dont la version contient les autres (ancêtres git).
- Si aucune ne contient les autres, la branche officielle est **ambiguë**. Sans version auto-déclarée, elle est **introuvable**. Dans les deux cas, atelier ne doit jamais la deviner.
- Dans un compagnon (ADR 0016), la branche officielle est le `branch:` de l'unique version, celle de l'arbre courant du compagnon. Elle est introuvable si elle nomme une branche absente du projet.

Pour la changer :
- Un `branch:` vide peut être rempli au premier rattachement.
- Un `branch:` rempli ne doit changer que par `atelier move`, et chaque changement doit laisser une entrée datée dans le `decisions.md` du chantier.
- `atelier move` ne doit agir que depuis un HEAD qui contient la version officielle (en compagnon : la pointe de la branche officielle dans le projet). Il ne crée ainsi jamais lui-même une ambiguïté, et ne déplace jamais le chantier vers une branche qui n'a pas son code.
- Seule exception : une branche officielle introuvable. `move` en est le remède, depuis toute branche qui porte le chantier.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo (toute commande qui rattache réécrit `branch:`) : un geste local change une donnée d'équipe sans trace, et un chantier ne peut pas être mené ailleurs que sur sa branche officielle sans la déplacer.
- Faire foi la version la plus récente (date du commit) : une modification sur une ancienne branche oubliée la rendrait officielle en silence.
- Faire foi la version de la branche par défaut : un chantier en cours n'y est pas, ou y est dans une version périmée.
- Un fichier versionné qui liste la branche de chaque chantier : un second lieu pour une donnée déjà portée par la spec, et les mêmes conflits entre branches.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Toute commande qui juge ou affiche la branche d'un chantier doit appliquer cette règle, pas en recoder une.
- Une commande peut rendre un chantier actif sur une autre branche que l'officielle (par le pointeur local, ADR 0005) sans rien changer pour les autres.
- Un commit sur une branche qui ne touche pas le dossier du chantier ne change pas sa version : plusieurs chantiers peuvent partager une branche.
- Coût : déterminer la branche officielle demande de lire les versions sur toutes les branches, puis un appel git par version auto-déclarée (son commit) et un test d'ancêtre entre elles : le nombre d'appels dépend du nombre de versions auto-déclarées, pas du nombre de branches. Ce coût ne doit pas être payé par les commandes lancées à chaque tour (`status`, bandeau), qui se limitent à l'arbre courant (ADR 0041).
- Coût : après un `move`, l'ancienne branche garde un `branch:` périmé. Si quelqu'un y modifie le chantier, la branche officielle devient ambiguë, et seule une fusion git ou la suppression de l'ancienne branche la rétablit.
