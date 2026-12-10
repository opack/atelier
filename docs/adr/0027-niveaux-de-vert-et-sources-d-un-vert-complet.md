# 0027. Un vert réduit ne vaut que pour la fin de tour ; un vert complet ne vient que d'un passage complet, lancé par atelier ou par l'agent à l'identique

- Date : 2026-12-10
- Chantiers d'origine : FEAT-98

## Contexte
Le contrôle de fin de tour lançait chaque contrôle du projet en entier dès que du code avait changé : sur une suite longue, l'utilisateur attend toute la suite à chaque tour, quel que soit le fichier touché (EPIC-97). Un projet peut désormais déclarer, par contrôle, une commande réduite qui ne vérifie que ce qui découle des fichiers changés. Atelier ne connaît aucun lanceur de tests : il ne peut pas juger si la sélection du projet est juste, et une sélection trop étroite laisse passer une régression.

L'état de passage (`.atelier/gate.json`) est partagé entre la fin de tour et les commandes qui protègent la fusion (`atelier checks`, lancé par la revue, `close-check`, `set-status done`), qui ne relancent pas les contrôles sur un état déjà vert. Aujourd'hui, un vert complet est enregistré par `atelier checks`, `close-check`, `set-status done` et la fin de tour quand elle a tout lancé au complet ; EPIC-97 prévoit d'y ajouter une commande lancée par l'agent. La garde de fin de tour est un garde-fou contre l'oubli, pas une barrière (ADR 0004) : la garantie de la fusion est portée par la revue et la clôture. Reconnaître une commande de l'agent ne contredit pas l'ADR 0004, qui refuse de bloquer sur une analyse du shell : ici, la règle crédite un résultat, elle ne bloque rien.

## Décision
- La fin de tour peut se contenter des commandes réduites que le projet déclare ; sans commande réduite, ou sans état vert connu et lisible, elle doit lancer les commandes complètes.
- Un vert complet ne doit être enregistré pour un état que si chaque contrôle configuré y a réussi avec sa commande complète, que la commande ait été lancée par atelier ou par l'agent dans les conditions de la puce suivante (strictement identique à la commande complète d'un contrôle, au premier plan, depuis la racine du projet, réussie).
- Un vert obtenu par une commande réduite ne doit jamais valoir pour `atelier checks`, `close-check` ni `set-status done` : ils doivent lancer les commandes complètes sur tout état qui n'est pas vert au niveau complet.
- Une commande lancée par l'agent ne doit jamais être reconnue par approximation (redirection, tube, arguments ajoutés, commande réduite) : seule l'égalité stricte vaut.

## Alternatives rejetées
- Statu quo, la fin de tour lance toujours les commandes complètes : l'attente d'une suite longue à chaque tour pousse l'utilisateur à vider `checks`, donc à perdre le garde-fou entier.
- Un vert réduit qui vaut partout : la fusion dépendrait de la justesse d'une sélection qu'atelier ne peut pas vérifier ; une régression hors de la sélection atteindrait la branche de base sans qu'aucun contrôle complet ne l'ait vue.
- Atelier choisit lui-même les tests concernés (analyse des imports, graphe de dépendances) : il faudrait connaître chaque langage et chaque lanceur, ce qu'atelier refuse ; le projet sait mieux que lui ce qu'un fichier impacte.
- Ne reconnaître aucune commande de l'agent (seuls les lancements d'atelier donnent un vert complet) : quand l'agent vient de lancer la suite complète, la fin de tour la relancerait, soit deux fois sa durée pour un seul résultat (EPIC-97).
- Reconnaître une commande de l'agent proche de la commande complète : un faux vert complet coûte plus cher qu'un contrôle relancé, puisqu'il vaut aussi pour la clôture.

## Conséquences
- Un test que la commande réduite n'a pas sélectionné n'est rattrapé qu'au niveau complet, à la revue ou à la clôture : l'agent peut finir plusieurs tours sur un état rouge sans le savoir. C'est le prix accepté d'une fin de tour rapide.
- La justesse de la commande réduite est de la responsabilité du projet, pas d'atelier.
- Un vert complet reconnu d'une commande de l'agent vaut pour le texte lancé : l'environnement de son shell (alias, fonctions, variables exportées comme `NODE_OPTIONS`) n'est pas vu. Un faux vert de ce type (une suite découpée par une variable exportée, par exemple) vaut jusqu'à la clôture, sans que rien le signale.
- `gate.json` porte deux niveaux de vert ; toute commande qui réutilise un vert doit dire lequel elle accepte.
- Une commande de l'agent qui diffère d'un caractère de la commande complète n'est pas reconnue : le contrôle est relancé.
