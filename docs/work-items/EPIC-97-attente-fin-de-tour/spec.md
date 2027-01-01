---
id: EPIC-97
type: EPIC
title: Réduire l'attente du contrôle de fin de tour
status: done
branch: epic/EPIC-97-attente-fin-de-tour
epic_delivery: by_lot
created_at: 2026-12-08
signed_by: Opack
signed_at: 2026-12-09
done_at: 2026-12-23
---

# EPIC-97 Réduire l'attente du contrôle de fin de tour

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-97` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
À la fin d'un tour où l'agent a modifié du code, le contrôle de fin de tour (hook Stop, `atelier hook-gate`) ne fait attendre que ce qui protège ce tour : les contrôles qui concernent les fichiers modifiés, et seulement s'ils n'ont pas déjà été vus verts sur cet état du code. Le niveau complet reste exigé là où il protège la fusion : `atelier checks`, la revue, `close-check` et `set-status done`.

On reconnaît que c'est fini quand, dans ce dépôt, un tour qui touche un seul domaine rend la main en quelques secondes au lieu de la durée de la suite complète, et qu'un tour où l'agent a déjà lancé les contrôles lui-même ne les relance pas.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Le contrôle de fin de tour lance chaque contrôle de `.claude/atelier.json` en entier dès que du code a changé et que l'état n'est pas déjà vert (`decideStop`, `lib/stop-hook.mjs`). Dans ce dépôt, c'est `npm test` : 1210 tests, de 44 à 54 s sous WSL (Ubuntu 26.04, Node 22.23.5, 12 cœurs, mesure du 2026-12-07, branche FEAT-53), 123 s de médiane sous Windows au départ de TEC-75. L'utilisateur attend cette durée à chaque tour qui touche du code, quel que soit le fichier touché.
- Le passage vert n'est enregistré que par le hook lui-même, `atelier checks`, `close-check` et `set-status done`. Un agent qui lance `npm test` directement, comme le dit la section Commandes du `CLAUDE.md` de ce dépôt, attend la suite, la voit verte, termine son tour, et le hook la relance sur le même état : deux fois la durée pour un seul résultat.
- La garde est un garde-fou, pas une barrière (ADR 0004) : la fin de tour n'a pas à porter la garantie de la fusion, que la revue et la clôture portent déjà en relançant tout.
- Un ensemble plutôt qu'un chantier : les deux leviers sont indépendants (l'un choisit quoi lancer, l'autre évite de relancer), livrables et réversibles séparément, et touchent des parties différentes du code (le choix des contrôles d'un côté, un nouveau hook après les commandes Bash de l'autre).
- Pour information, mesures de la session du 2026-12-07 qui servent surtout au lot 7 d'EPIC-55 : la suite lance 1188 fois `bin/atelier` (dont 217 `status`, 116 `adr`, 89 `list`) ; un lancement coûte de 55 à 70 ms de plus qu'un appel dans le processus (démarrage de Node) ; `status --band` lance 21 `git`, dont 7 répètent une lecture déjà faite dans la même commande (`origin/HEAD` résolu 4 fois, `rev-parse --abbrev-ref HEAD` 2 fois).

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné ce dépôt et un tour qui ne modifie qu'un module `lib/<domaine>.mjs` ou `lib/cli/<domaine>.mjs` et ses tests, quand le tour se termine, en partant d'un état vu vert au niveau complet, alors le contrôle de fin de tour ne lance que les tests de ce domaine et rend la main en au plus 15 s, durée du hook `hook-gate` en médiane de 3 passages, sur la machine de la mesure du §2 ou, à défaut, sur la machine de clôture avec la durée de la suite complète mesurée sur cette même machine ; mesure et conditions consignées au bilan de l'EPIC.
- AC-2 : Étant donné un tour où l'agent a lancé avec succès chacun des contrôles configurés, à l'identique, sur l'état final du code, quand le tour se termine, alors le contrôle de fin de tour n'en relance aucun.
- AC-3 : Étant donné un état du code qui n'a passé que les contrôles réduits de la fin de tour, quand `atelier checks` (lancé par la revue), `close-check` ou `set-status done` s'exécute, alors la suite complète est lancée ; aucune garantie d'avant l'EPIC n'est perdue à la revue ni à la clôture.
- AC-4 : Étant donné un projet dont la configuration ne déclare aucun contrôle réduit, quand un tour se termine, alors le comportement est celui d'avant l'EPIC, au lancement près évité par l'AC-2.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
- **Deux niveaux de contrôle.** Le niveau complet est la commande `command` de chaque contrôle, inchangée. Le niveau réduit est facultatif, déclaré par le projet, et ne sert qu'à la fin de tour. Atelier ne connaît aucun runner : il passe au projet la liste des fichiers modifiés, c'est-à-dire les fichiers de code qui diffèrent du dernier état vu vert, à n'importe quel niveau, et le projet décide quels tests en découlent ; sans état vert connu et lisible (jamais vu, ou arbre élagué par git), la fin de tour lance le niveau complet. Un test que la commande réduite n'a pas sélectionné n'est rattrapé qu'au niveau complet (revue, clôture). La forme exacte (clé de configuration, passage de la liste) se décide dans l'enfant qui le porte.
- **Un vert réduit n'est pas un vert complet.** L'état de passage (`.atelier/gate.json`) distingue les deux niveaux : un vert complet vaut pour la fin de tour, un vert réduit ne vaut jamais pour `atelier checks`, `close-check` ni `set-status done`. Un contrôle lancé par l'agent et reconnu (puce suivante) donne un vert complet, valable partout comme celui d'`atelier checks`.
- **Reconnaître un contrôle lancé par l'agent** : seulement une commande Bash identique à la commande complète (`command`) d'un contrôle configuré, jamais à sa commande réduite, lancée au premier plan depuis la racine du projet, terminée avec succès. Pas de reconnaissance approximative (commande enrichie d'une redirection, d'un tube, d'arguments) : un faux vert coûte plus cher qu'un contrôle relancé.
- **Coût des hooks.** Un hook après les commandes Bash évite de lancer `node` quand Claude Code permet de filtrer la commande avant ; sinon il l'accepte (environ 60 ms, comme le bandeau).
- Logique dans `lib/<domaine>.mjs` (pures, testées), lectures et écritures dans `lib/cli/<domaine>.mjs` (ADR 0002) ; toute évolution d'un hook a son test ; la page Configuration du site documente toute clé nouvelle, et un guide du site explique à l'utilisateur pourquoi et comment régler la commande réduite, ce qu'elle implique (fin de tour plus rapide, rattrapage par la revue et la clôture, risque d'une commande trop étroite) avec des exemples par lanceur de tests.
- Les niveaux de vert et les sources d'un vert complet sont une règle de portée projet (la fin de tour ne lance que les contrôles réduits ; un vert réduit ne vaut jamais pour la fusion ; un contrôle lancé à l'identique par l'agent vaut passage complet, sans reconnaissance approximative) : l'enfant qui porte les contrôles réduits la pose par un seul ADR proposé dans son dossier ; l'autre enfant la respecte.
- Limite assumée, documentée dans `site/reference/limites.md` : un fichier écrit par un autre processus pendant la commande reconnue n'est pas vu ; le vert vaut pour l'état lu après la commande. De même, l'état du shell de l'agent (alias, fonctions, variables exportées comme `NODE_OPTIONS`) n'est pas vu.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Accélérer la suite de tests elle-même (CLI appelée dans le processus, moins de `git` par commande, dépôts partagés) : EPIC-55, lot 7 et sa conception à relancer.
- Le délai total du hook de fin face à plusieurs contrôles (`TEC-1/F2`) : sujet voisin, laissé à sa suite.
- Lancer les contrôles en arrière-plan pendant le tour, avant la fin de tour.
- Reconnaître un contrôle lancé par l'outil PowerShell : seules les commandes Bash sont reconnues.
- Choisir les tests concernés à la place du projet (analyse d'imports, graphe de dépendances) : c'est le rôle de la commande réduite que le projet déclare.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-09 : seule la commande complète d'un contrôle est reconnue ; l'AC-1 se mesure depuis un état vert complet ; sans vert complet lisible, la fin de tour lance la suite complète ; limite de l'état du shell de l'agent ; un seul ADR (niveaux de vert et sources d'un vert complet) porté par l'enfant des contrôles réduits ; un guide du site explique le réglage de la commande réduite. Pourquoi : manques relevés par le planner à la conception de l'EPIC, et demande de Didier pour le guide.
- 2026-12-09 : la liste passée au niveau réduit porte sur les fichiers de code qui diffèrent du dernier état vu vert à n'importe quel niveau, et non plus du dernier vert complet. Pourquoi : relecture de la spec de FEAT-98 (SD3) ; avec la base complète, un fichier partagé touché (24 des 32 chantiers récents) fait relancer toute la suite à chaque tour jusqu'à la revue, sans rien rattraper de plus, puisqu'un fichier mal sélectionné l'est à chaque tour.
- 2026-12-30 : `integration_branch` devient `epic_delivery: by_lot`, à sens égal. Pourquoi : rupture de format de FEAT-152 (ADR 0080) ; la livraison lot par lot ne change pas.
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
