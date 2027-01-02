# 0084. La branche officielle d'un chantier ne change que par atelier move, et celle d'un EPIC livré d'un bloc donne la base de ses enfants

- Date : 2026-12-29
- Chantiers d'origine : FEAT-152
- Remplace : 0050

## Contexte
L'en-tête `branch:` d'une spec dit sur quelle branche un chantier est mené. L'ADR 0050 a fixé quelle valeur fait foi quand le chantier existe sur plusieurs branches, et réservé son changement à `atelier move`. Il limite cette lecture, coûteuse, à `use` et `move`.

La base des enfants d'un EPIC livré d'un bloc était un nom recalculé, `epic/<dossier de l'EPIC>`. Il devient faux dès que `move` déplace l'EPIC ou que le projet nomme ses branches autrement, et la branche d'un enfant peut porter une copie de l'EPIC antérieure au déplacement.

La règle qui détermine la branche officielle et celle qui la change forment un seul dispositif : une auto-déclaration que toute commande peut réécrire ne désignerait plus rien. La base des enfants n'est qu'un usage de cette lecture.

## Décision
La branche officielle d'un chantier est celle où l'équipe le mène et le livre. Elle doit se déterminer par une seule règle, et seule une commande dédiée doit pouvoir la changer.

Portée :
- Les commandes qui agissent sur un chantier selon sa branche (`use`, `move`) doivent appliquer cette règle, jamais en recoder une.
- La base des enfants d'un EPIC livré d'un bloc est la branche officielle de cet EPIC, jamais un nom recalculé ni recopié chez l'enfant. Les commandes qui ont besoin de cette base pour agir ou juger (`base`, revue, tests, clôture) doivent la lire par cette règle. Ambiguë, divergente ou introuvable, la base est indisponible, sans repli ; pour un EPIC clos, son `branch:` déclaré est pris.
- Les affichages et ce qui tourne à chaque tour (`status`, bandeau, titre, démarrage de session, fin de tour, `list`, `branches`, vue d'ensemble) ne doivent pas payer ce calcul : ils prennent le `branch:` de l'EPIC dans les versions déjà lues.
- `list`, `branches` et la vue d'ensemble ne sont pas soumises à cette règle tant qu'un ADR ne règle pas son coût pour tous les chantiers sans déroger à l'ADR 0083. D'ici là, elles ne doivent jamais appeler « branche officielle » la branche qu'elles affichent.
- `status` et le bandeau ne nomment que le `branch:` de l'arbre courant, et ne doivent jamais l'appeler « branche officielle ».
- La branche officielle ne se juge que pour un chantier ni `done` ni `abandoned` dans l'arbre courant (ADR 0083), et pas pour un EPIC livré lot par lot : un chantier clos dans l'arbre courant n'est jamais « introuvable ».

Pour la déterminer :
- La **version** d'un chantier sur une branche est le dernier commit de cette branche qui touche son dossier. Une ref locale et sa ref distante, sur le remote désigné par la règle du remote (ADR 0081), forment une seule branche.
- Si une ref locale et sa ref distante ont divergé (leurs versions ne se contiennent pas l'une l'autre), la branche est **divergente** : c'est une divergence git ordinaire, qui se règle par une fusion, pas une ambiguïté. atelier ne doit jamais choisir l'une des deux refs.
- Sur la branche courante, le `branch:` se lit sur le disque (spec non commitée comprise) et le commit dans HEAD (aucun si le chantier n'y a jamais été commité ; une version sans commit ne contient aucune autre). À commit égal, elle l'emporte sur toute autre version.
- Une version est **auto-déclarée** si son `branch:` nomme la branche qui la porte.
- La branche officielle doit être celle de l'unique version auto-déclarée. S'il y en a plusieurs, c'est celle dont la version contient les autres (ancêtres git).
- Si aucune ne contient les autres, la branche officielle est **ambiguë**. Sans version auto-déclarée, elle est **introuvable**. Si une branche dont une ref porte une version auto-déclarée est divergente, la règle s'arrête là : elle rend « divergente » pour cette branche, sans juger les autres, et aucune commande soumise à cette règle ne doit agir avant la fusion. Dans ces trois cas, atelier ne doit jamais deviner, et une commande qui les affiche doit dire « ambiguë », « divergente » ou « introuvable » au lieu de choisir.
- Dans un compagnon (ADR 0016), la branche officielle est le `branch:` de l'unique version, celle de l'arbre courant du compagnon. Elle est introuvable si elle nomme une branche absente du projet. Sa pointe, dans le projet, suit la même lecture d'une ref locale et de sa ref distante : divergentes, elle est divergente.

Pour la changer :
- Un `branch:` vide peut être rempli au premier rattachement.
- Un `branch:` rempli ne doit changer que par `atelier move`, et chaque changement doit laisser une entrée datée dans le `decisions.md` du chantier.
- `atelier move` ne doit agir que depuis un HEAD qui contient la version officielle (en compagnon : la pointe de la branche officielle dans le projet). Il ne crée ainsi jamais lui-même une ambiguïté au vu des refs connues localement, et ne déplace jamais le chantier vers une branche qui n'a pas son code.
- Seule exception : une branche officielle introuvable. `move` en est le remède, depuis toute branche qui porte le chantier.

## Alternatives rejetées
- Le statu quo, un nom recalculé `epic/<dossier>` : faux dans les deux cas du Contexte.
- Recopier la branche de l'EPIC chez chaque enfant : une donnée écrite à deux endroits, périmée au premier déplacement.
- Lire le `branch:` de l'EPIC dans le seul arbre courant, partout : un enfant ouvert avant le déplacement serait revu et clos contre l'ancienne branche.
- Lire la branche officielle partout, affichages compris : le coût serait payé à chaque tour.
- Laisser toute commande réécrire `branch:` (au rattachement) : un geste local change une donnée d'équipe sans trace, et un chantier ne peut pas être mené ailleurs que sur sa branche officielle sans la déplacer.
- Faire foi la version la plus récente (date du commit) : une modification sur une ancienne branche oubliée la rendrait officielle en silence.
- Faire foi la version de la branche par défaut : un chantier en cours n'y est pas, ou y est dans une version périmée.
- Aucune commande ne change `branch:`, un nouveau chantier à la place : l'historique, les décisions et les tests d'un chantier se perdraient pour un simple changement de branche.
- Un fichier versionné qui liste la branche de chaque chantier : un second lieu pour une donnée déjà portée par la spec, et les mêmes conflits entre branches.

## Conséquences
- Une commande peut rendre un chantier actif sur une autre branche que l'officielle (par le pointeur local, ADR 0005) sans rien changer pour les autres. Ce rattachement (fork) n'existe que sur ce poste : le pointeur n'est pas versionné.
- Le repli de l'ADR 0005 reste le `branch:` de l'arbre courant : il désigne le chantier actif, pas la branche officielle. `move` écrit aussi le pointeur, comme `use`.
- Un commit sur une branche qui ne touche pas le dossier du chantier ne change pas sa version : plusieurs chantiers peuvent partager une branche.
- Coût : déterminer la branche officielle demande de lire les versions sur toutes les branches, puis un appel git par version auto-déclarée (son commit) et un test d'ancêtre entre elles : le nombre d'appels dépend du nombre de versions auto-déclarées, pas du nombre de branches.
- Coût : après un `move`, l'ancienne branche garde un `branch:` périmé. Si quelqu'un y modifie le chantier, la branche officielle devient ambiguë, et seule une fusion git ou la suppression de l'ancienne branche la rétablit. Le repli de l'ADR 0005 y désigne encore le chantier dans une copie de travail neuve, sans avertissement : l'ambiguïté se découvre au `use` suivant.
- Coût : un chantier livré, vu d'une branche qui ne contient pas sa livraison (ouvert ou absent), est jugé « introuvable » si sa branche est supprimée : le message invite à un `move` inutile, voire impossible depuis la branche par défaut.
- Coût : si la nouvelle branche est supprimée alors que l'ancienne existe encore, l'ancienne redevient officielle en silence, dans une version périmée.
- Coût : `move` ne récupère le remote que lorsque le chantier ou sa branche est introuvable (ADR 0052). Depuis une ref distante périmée mais trouvée, ou avec deux `move` concurrents depuis deux clones, il peut rendre la branche ambiguë ; le refus de `use` la signale ensuite.
- Un fork perdu (copie de travail neuve) ne se retrouve pas par le repli : il se refait par `use --here`.
- Coût : après le déplacement d'un EPIC livré d'un bloc, les affichages, `list --ready` et la fin de tour peuvent prendre l'ancienne base de ses enfants, la clôture la nouvelle.
- Coût : une branche d'EPIC ambiguë ou divergente arrête les commandes de tous ses enfants jusqu'à la fusion.
