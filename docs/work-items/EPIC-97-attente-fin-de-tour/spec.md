---
id: EPIC-97
type: EPIC
title: Réduire l'attente du contrôle de fin de tour
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-97-attente-fin-de-tour
integration_branch: no
created_at: 2026-12-08
signed_by:
signed_at:
---

# EPIC-97 Réduire l'attente du contrôle de fin de tour

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-97` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
À la fin d'un tour où l'agent a modifié du code, le contrôle de fin de tour (hook Stop, `atelier hook-gate`) ne fait attendre que ce qui protège ce tour : les contrôles qui concernent les fichiers modifiés, et seulement s'ils n'ont pas déjà été vus verts sur cet état du code. La suite complète reste due là où elle protège la fusion : `atelier checks`, la revue, `close-check` et `set-status done`.

On reconnaît que c'est fini quand, dans ce dépôt, un tour qui touche un seul domaine rend la main en quelques secondes au lieu de la durée de la suite complète, et qu'un tour où l'agent a déjà lancé les contrôles lui-même ne les relance pas.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Le contrôle de fin de tour lance chaque contrôle de `.claude/atelier.json` en entier dès que du code a changé et que l'état n'est pas déjà vert (`decideStop`, `lib/stop-hook.mjs`). Dans ce dépôt, c'est `npm test` : 1210 tests, de 44 à 54 s sous WSL (Ubuntu 26.04, Node 22.23.5, 12 cœurs, mesure du 2026-12-07, branche FEAT-53), 123 s de médiane sous Windows au départ de TEC-75. L'utilisateur attend cette durée à chaque tour qui touche du code, quel que soit le fichier touché.
- Le passage vert n'est enregistré que par le hook lui-même, `atelier checks`, `close-check` et `set-status done`. Un agent qui lance `npm test` directement, comme le dit la section Commandes du `CLAUDE.md` de ce dépôt, attend la suite, la voit verte, termine son tour, et le hook la relance sur le même état : deux fois la durée pour un seul résultat.
- La garde est un garde-fou, pas une barrière (ADR 0004) : la fin de tour n'a pas à porter la garantie de la fusion, que la revue et la clôture portent déjà en relançant tout.
- Un ensemble plutôt qu'un chantier : les deux leviers sont indépendants (l'un choisit quoi lancer, l'autre évite de relancer), livrables et réversibles séparément, et touchent des parties différentes du code (le choix des contrôles d'un côté, un nouveau hook après les commandes Bash de l'autre).
- Mesures de la session du 2026-12-07, utiles aussi au lot 7 d'EPIC-55 : la suite lance 1188 fois `bin/atelier` (dont 217 `status`, 116 `adr`, 89 `list`) ; un lancement coûte de 55 à 70 ms de plus qu'un appel dans le processus (démarrage de Node) ; `status --band` lance 21 `git`, dont 7 répètent une lecture déjà faite dans la même commande (`origin/HEAD` résolu 4 fois, `rev-parse --abbrev-ref HEAD` 2 fois).

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné ce dépôt et un tour qui ne modifie qu'un module `lib/<domaine>.mjs` ou `lib/cli/<domaine>.mjs` et ses tests, quand le tour se termine, alors le contrôle de fin de tour ne lance que les tests de ce domaine et rend la main en au plus 15 s sur la machine de la mesure du §2 ; mesure et conditions consignées au bilan de l'EPIC.
- AC-2 : Étant donné un tour où l'agent a lancé avec succès un contrôle configuré, à l'identique, sur l'état final du code, quand le tour se termine, alors le contrôle de fin de tour ne le relance pas.
- AC-3 : Étant donné un état du code qui n'a passé que les contrôles réduits de la fin de tour, quand `atelier checks`, `close-check` ou `set-status done` s'exécute, alors la suite complète est lancée ; aucune garantie d'avant l'EPIC n'est perdue à la revue ni à la clôture.
- AC-4 : Étant donné un projet dont la configuration ne déclare aucun contrôle réduit, quand un tour se termine, alors le comportement est celui d'avant l'EPIC, au lancement près évité par l'AC-2.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
- **Deux niveaux de contrôle.** Le niveau complet est la commande `command` de chaque contrôle, inchangée. Le niveau réduit est facultatif, déclaré par le projet, et ne sert qu'à la fin de tour. Atelier ne connaît aucun runner : il passe au projet la liste des fichiers modifiés, et le projet décide quels tests en découlent. La forme exacte (clé de configuration, passage de la liste) se décide dans l'enfant qui le porte.
- **Un vert réduit n'est pas un vert complet.** L'état de passage (`.atelier/gate.json`) distingue les deux niveaux : un vert complet vaut pour la fin de tour, un vert réduit ne vaut jamais pour `atelier checks`, `close-check` ni `set-status done`.
- **Reconnaître un contrôle lancé par l'agent** : seulement une commande Bash identique à la commande d'un contrôle configuré, lancée au premier plan, terminée avec succès. Pas de reconnaissance approximative (commande enrichie d'une redirection, d'un tube, d'arguments) : un faux vert coûte plus cher qu'un contrôle relancé.
- **Coût des hooks.** Un hook ajouté à chaque commande Bash ne doit pas lancer `node` pour les commandes qui ne sont pas un contrôle ; si Claude Code ne permet pas de filtrer sur la commande, le filtre vit dans un code sans démarrage de processus, dans le respect de l'ADR 0002 (aucune logique d'état hors de la CLI).
- Logique dans `lib/<domaine>.mjs` (pures, testées), lectures et écritures dans `lib/cli/<domaine>.mjs` (ADR 0002) ; toute évolution d'un hook a son test ; la page Configuration du site documente toute clé nouvelle.
- Si la règle « la fin de tour ne lance que les contrôles réduits » est jugée de portée projet à la conception de l'enfant qui la porte, elle passe par un ADR proposé dans son dossier.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Accélérer la suite de tests elle-même (CLI appelée dans le processus, moins de `git` par commande, dépôts partagés) : EPIC-55, lot 7 et sa conception à relancer.
- Le délai total du hook de fin face à plusieurs contrôles (`TEC-1/F2`) : sujet voisin, laissé à sa suite.
- Lancer les contrôles en arrière-plan pendant le tour, avant la fin de tour.
- Choisir les tests concernés à la place du projet (analyse d'imports, graphe de dépendances) : c'est le rôle de la commande réduite que le projet déclare.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
