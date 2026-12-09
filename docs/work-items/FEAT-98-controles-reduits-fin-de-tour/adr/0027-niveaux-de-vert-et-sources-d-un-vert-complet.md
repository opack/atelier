# 0027. Un vert réduit ne vaut que pour la fin de tour ; seul un passage complet vaut pour la fusion

- Date :
- Chantiers d'origine : FEAT-98

## Contexte
Le contrôle de fin de tour lançait chaque contrôle du projet en entier dès que du code avait changé : sur une suite longue, l'utilisateur attend toute la suite à chaque tour, quel que soit le fichier touché (EPIC-97). Un projet peut désormais déclarer, par contrôle, une commande réduite qui ne vérifie que ce qui découle des fichiers changés. Atelier ne connaît aucun lanceur de tests : il ne peut pas juger si la sélection du projet est juste, et une sélection trop étroite laisse passer une régression.

L'état de passage (`.atelier/gate.json`) est partagé entre la fin de tour et les commandes qui protègent la fusion (`atelier checks`, lancé par la revue, `close-check`, `set-status done`), qui ne relancent pas les contrôles sur un état déjà vert. La garde de fin de tour est un garde-fou contre l'oubli, pas une barrière (ADR 0004) : la garantie de la fusion est portée par la revue et la clôture.

## Décision
- La fin de tour peut se contenter des commandes réduites que le projet déclare ; sans commande réduite, ou sans état vert connu et lisible, elle lance les commandes complètes.
- Un état n'est vert au niveau complet que si chaque contrôle configuré y a réussi avec sa commande complète. Seuls donnent un vert complet : `atelier checks`, `close-check`, `set-status done`, la fin de tour quand elle a tout lancé au complet, et une commande lancée par l'agent strictement identique à la commande complète d'un contrôle, au premier plan, depuis la racine du projet, réussie.
- Un vert obtenu par une commande réduite ne doit jamais valoir pour `atelier checks`, `close-check` ni `set-status done` : ils doivent lancer les commandes complètes sur tout état qui n'est pas vert au niveau complet.
- Une commande lancée par l'agent ne doit jamais être reconnue par approximation (redirection, tube, arguments ajoutés, commande réduite) : seule l'égalité stricte vaut.

## Alternatives rejetées
- Statu quo, la fin de tour lance toujours les commandes complètes : l'attente d'une suite longue à chaque tour pousse l'utilisateur à vider `checks`, donc à perdre le garde-fou entier.
- Un vert réduit qui vaut partout : la fusion dépendrait de la justesse d'une sélection qu'atelier ne peut pas vérifier ; une régression hors de la sélection atteindrait la branche de base sans qu'aucun contrôle complet ne l'ait vue.
- Atelier choisit lui-même les tests concernés (analyse des imports, graphe de dépendances) : il faudrait connaître chaque langage et chaque lanceur, ce qu'atelier refuse ; le projet sait mieux que lui ce qu'un fichier impacte.
- Reconnaître une commande de l'agent proche de la commande complète : un faux vert complet coûte plus cher qu'un contrôle relancé, puisqu'il vaut aussi pour la clôture.

## Conséquences
- Un test que la commande réduite n'a pas sélectionné n'est rattrapé qu'au niveau complet, à la revue ou à la clôture : l'agent peut finir plusieurs tours sur un état rouge sans le savoir. C'est le prix accepté d'une fin de tour rapide.
- La justesse de la commande réduite est de la responsabilité du projet, pas d'atelier ; le site explique comment l'écrire et comment l'élargir (suite complète dès qu'un fichier partagé change).
- `gate.json` porte deux niveaux de vert ; toute commande qui réutilise un vert doit dire lequel elle accepte.
- Une commande de l'agent qui diffère d'un caractère de la commande complète n'est pas reconnue : le contrôle est relancé.
