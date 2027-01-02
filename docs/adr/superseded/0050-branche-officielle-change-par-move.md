# 0050. La branche officielle d'un chantier se lit dans sa version auto-déclarée et ne change que par `atelier move`

- Date : 2026-12-15
- Chantiers d'origine : FEAT-119
- Remplacée par : 0084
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

La règle qui détermine la branche officielle et celle qui la change forment un seul dispositif : « seul `move` change `branch:` » n'a de sens que parce que la branche officielle se lit dans l'auto-déclaration, et une auto-déclaration que toute commande peut réécrire ne désignerait plus rien.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->
La branche officielle d'un chantier est celle où l'équipe le mène et le livre. Elle doit se déterminer par une seule règle, et seule une commande dédiée doit pouvoir la changer.

Portée :
- Les commandes qui agissent sur un chantier selon sa branche (`use`, `move`) doivent appliquer cette règle, jamais en recoder une.
- `list`, `branches` et la vue d'ensemble ne sont pas soumises à cette règle tant qu'un ADR ne règle pas son coût pour tous les chantiers sans déroger à l'ADR 0041. D'ici là, elles ne doivent jamais appeler « branche officielle » la branche qu'elles affichent.
- `status` et le bandeau ne nomment que le `branch:` de l'arbre courant, et ne doivent jamais l'appeler « branche officielle ».
- La branche officielle ne se juge que pour un chantier ni `done` ni `abandoned` dans l'arbre courant (ADR 0041), et pas pour un EPIC sans branche d'intégration : un chantier clos dans l'arbre courant n'est jamais « introuvable ».

Pour la déterminer :
- La **version** d'un chantier sur une branche est le dernier commit de cette branche qui touche son dossier. Une ref locale et sa ref distante, sur le remote désigné par la règle du remote (ADR 0028), forment une seule branche.
- Si une ref locale et sa ref distante ont divergé (leurs versions ne se contiennent pas l'une l'autre), la branche est **divergente** : c'est une divergence git ordinaire, qui se règle par une fusion, pas une ambiguïté. atelier ne doit jamais choisir l'une des deux refs.
- Sur la branche courante, le `branch:` se lit sur le disque (spec non commitée comprise) et le commit dans HEAD (aucun si le chantier n'y a jamais été commité ; une version sans commit ne contient aucune autre). À commit égal, elle l'emporte sur toute autre version.
- Une version est **auto-déclarée** si son `branch:` nomme la branche qui la porte.
- La branche officielle doit être celle de l'unique version auto-déclarée. S'il y en a plusieurs, c'est celle dont la version contient les autres (ancêtres git).
- Si aucune ne contient les autres, la branche officielle est **ambiguë**. Sans version auto-déclarée, elle est **introuvable**. Si une branche dont une ref porte une version auto-déclarée est divergente, la règle s'arrête là : elle rend « divergente » pour cette branche, sans juger les autres, et aucune commande soumise à cette règle (`use`, `move`) ne doit agir avant la fusion. Dans ces trois cas, atelier ne doit jamais deviner, et une commande qui les affiche doit dire « ambiguë », « divergente » ou « introuvable » au lieu de choisir.
- Dans un compagnon (ADR 0016), la branche officielle est le `branch:` de l'unique version, celle de l'arbre courant du compagnon. Elle est introuvable si elle nomme une branche absente du projet. Sa pointe, dans le projet, suit la même lecture d'une ref locale et de sa ref distante : divergentes, elle est divergente.

Pour la changer :
- Un `branch:` vide peut être rempli au premier rattachement.
- Un `branch:` rempli ne doit changer que par `atelier move`, et chaque changement doit laisser une entrée datée dans le `decisions.md` du chantier.
- `atelier move` ne doit agir que depuis un HEAD qui contient la version officielle (en compagnon : la pointe de la branche officielle dans le projet). Il ne crée ainsi jamais lui-même une ambiguïté au vu des refs connues localement, et ne déplace jamais le chantier vers une branche qui n'a pas son code.
- Seule exception : une branche officielle introuvable. `move` en est le remède, depuis toute branche qui porte le chantier.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->
- Statu quo (toute commande qui rattache réécrit `branch:`) : un geste local change une donnée d'équipe sans trace, et un chantier ne peut pas être mené ailleurs que sur sa branche officielle sans la déplacer.
- Faire foi la version la plus récente (date du commit) : une modification sur une ancienne branche oubliée la rendrait officielle en silence.
- Faire foi la version de la branche par défaut : un chantier en cours n'y est pas, ou y est dans une version périmée.
- Aucune commande ne change `branch:`, un nouveau chantier à la place : l'historique, les décisions et les tests d'un chantier se perdraient pour un simple changement de branche.
- Un fichier versionné qui liste la branche de chaque chantier : un second lieu pour une donnée déjà portée par la spec, et les mêmes conflits entre branches.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->
- Une commande peut rendre un chantier actif sur une autre branche que l'officielle (par le pointeur local, ADR 0005) sans rien changer pour les autres. Ce rattachement (fork) n'existe que sur ce poste : le pointeur n'est pas versionné.
- Le repli de l'ADR 0005 reste le `branch:` de l'arbre courant : il désigne le chantier actif, pas la branche officielle. `move` écrit aussi le pointeur, comme `use`.
- Un commit sur une branche qui ne touche pas le dossier du chantier ne change pas sa version : plusieurs chantiers peuvent partager une branche.
- Coût : déterminer la branche officielle demande de lire les versions sur toutes les branches, puis un appel git par version auto-déclarée (son commit) et un test d'ancêtre entre elles : le nombre d'appels dépend du nombre de versions auto-déclarées, pas du nombre de branches. Ce coût ne doit pas être payé par les commandes lancées à chaque tour (`status`, bandeau), qui se limitent à l'arbre courant (ADR 0041).
- Coût : après un `move`, l'ancienne branche garde un `branch:` périmé. Si quelqu'un y modifie le chantier, la branche officielle devient ambiguë, et seule une fusion git ou la suppression de l'ancienne branche la rétablit. Le repli de l'ADR 0005 y désigne encore le chantier dans une copie de travail neuve, sans avertissement : l'ambiguïté se découvre au `use` suivant.
- Coût : un chantier livré, vu d'une branche qui ne contient pas sa livraison (ouvert ou absent), est jugé « introuvable » si sa branche est supprimée : le message invite à un `move` inutile, voire impossible depuis la branche par défaut.
- Coût : si la nouvelle branche est supprimée alors que l'ancienne existe encore, l'ancienne redevient officielle en silence, dans une version périmée.
- Coût : `move` ne récupère pas le remote. Depuis une ref distante périmée, ou avec deux `move` concurrents depuis deux clones, il peut rendre la branche ambiguë ; le refus de `use` la signale ensuite.
- Un fork perdu (copie de travail neuve) ne se retrouve pas par le repli : il se refait par `use --here`.
