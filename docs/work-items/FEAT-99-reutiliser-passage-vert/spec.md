---
id: FEAT-99
type: FEAT
title: Réutiliser le passage vert d'un contrôle lancé par l'agent
status: done
branch: feat/FEAT-99-reutiliser-passage-vert
created_at: 2026-12-08
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-97
rel_depends_on: FEAT-98
spec_reviewed_at: 2026-12-23
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: b6473bdcd085dc1a9c26e0ef39807ff52dca071c
last_slice: 3
reviewed_commit: cafe34dc2235ca2d0258379f4719a586b8d139f8
done_at: 2026-12-23
---

# FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Un vert complet (l'état du code où chaque contrôle a réussi avec sa commande complète, ADR 0027) n'est enregistré que par `atelier checks`, `close-check`, `set-status done` et la fin de tour quand elle a tout lancé au complet. Un agent qui lance lui-même la commande d'un contrôle (dans ce dépôt, `npm test`, comme le dit la section Commandes de `CLAUDE.md`) attend la suite et la voit verte, mais rien n'est enregistré : l'utilisateur attend une deuxième fois pour un résultat déjà connu (EPIC-97, §2).

Depuis FEAT-98, la fin de tour de ce dépôt lance le plus souvent une commande réduite (1,3 à 10,4 s mesurées, contre 69 s pour la suite complète). Le gain restant porte donc sur (SD1) :
- les projets sans commande réduite, où la fin de tour relance tout ;
- les tours où la commande réduite relance toute la suite (fichier partagé touché) ;
- `atelier checks` (lancé par la revue), `close-check` et `set-status done`, qui relancent la suite complète sur un état que l'agent vient de voir vert.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Quand l'agent lance par l'outil Bash une commande **strictement identique** à la commande complète (`command`) d'un contrôle configuré, au premier plan, depuis la racine du projet, et qu'elle se termine avec succès, atelier enregistre ce contrôle comme vert pour l'état du code à la fin de la commande. Ce sont les quatre conditions de l'ADR 0027 ; dans le doute sur l'une d'elles, rien n'est enregistré (SB1, SB2, SB4) :
- **identique** : égalité au caractère près, espaces compris ;
- **au premier plan et terminée** : ni lancée en arrière-plan, ni passée en arrière-plan en cours de route (délai de l'outil dépassé, geste de l'utilisateur) ;
- **depuis la racine** : le dossier courant de la commande est celui où atelier lance les contrôles ;
- **réussie** : ni échec, ni interruption, ni code de sortie non nul que Claude Code interprète comme un non-échec.

Quand tous les contrôles configurés sont ainsi verts sur le même état, cet état vaut vert complet, exactement comme après `atelier checks` : la fin de tour, `atelier checks`, `close-check` et `set-status done` ne les relancent pas sur cet état. Tant qu'il en manque un, rien ne change pour eux.

Dans ce dépôt, la section Commandes de `CLAUDE.md` invite à vérifier par `atelier checks`, qui enregistre le vert, plutôt que par `npm test` seul.

Comportements acceptés (SD8) : deux contrôles lancés en même temps peuvent se faire perdre un vert, ce qui fait seulement relancer un contrôle ; un contrôle vert puis rouge sur le même état (test instable) reste vert, comme aujourd'hui avec `atelier checks --force`.

Hors périmètre : une commande proche mais pas identique (tube, redirection, arguments ajoutés, `cd … &&`) ; la commande réduite d'un contrôle ; une commande lancée en arrière-plan, même si elle réussit ensuite ; les commandes lancées hors de l'outil Bash.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Hook nouveau après l'outil Bash (`PostToolUse`, matcher `Bash`) dans `plugins/atelier/hooks/hooks.json`, qui ne fait que lancer une commande `atelier hook-*` nouvelle (ADR 0026). Un filtre dans `hooks.json` serait statique, alors que la commande à reconnaître vient de la configuration de chaque projet ; un filtre dans `hooks/band.mjs` contredirait l'ADR 0026. Le hook lance donc un `node` par commande Bash, ce qu'EPIC-97 §4 accepte (SB3).
- Entrée du hook : `tool_input.command`, `tool_input.run_in_background`, `cwd`, `tool_response`. La forme de `tool_response` pour une commande passée en arrière-plan n'est pas documentée par Claude Code : à la conception, capturer de vraies entrées (commande terminée ; lancée en arrière-plan ; passée en arrière-plan après le délai ; lancée après un `cd` vers un sous-dossier fait dans un appel Bash précédent ; `diff` ou `grep` qui sort avec le code 1) et les consigner dans `decisions.md`. Si l'une montre qu'une condition de l'AC-4 n'est pas observable, revenir à l'utilisateur avant de valider le plan (SB2, SD10).
- Racine : `findProjectRoot` rend `CLAUDE_PROJECT_DIR` sans regarder le `cwd` reçu ; comparer les deux par `comparablePath` (`lib/cli/companion-roots.mjs`), pour les liens et la casse (SB1).
- État partagé : `.atelier/gate.json` (`checksGreenOn`, `withGreen` dans `lib/checks.mjs` ; `workingTreeId` dans `lib/cli/checks.mjs`). Une seule clé nouvelle porte les verts partiels : un état du code et la liste des **commandes** vertes sur cet état (pas les noms des contrôles, dont la commande peut changer sans que l'état change, en compagnon). Elle est remplacée dès que l'état change ; une forme inattendue vaut « aucun vert partiel » et se signale par un message qui nomme le fichier et la clé, comme `readPointer` pour le pointeur (SD3, SB6). `gate.json` n'est lu que pour une commande reconnue comme contrôle (AC-7) : le message ne revient pas à chaque commande Bash. Le vert complet s'écrit par `withGreen(…, 'full')`.
- `CLAUDE.md` de ce dépôt, section Commandes, et liste des commandes qui lisent l'entrée standard, section Conventions.
- Pages du site qui énumèrent les sources d'un vert complet ou les hooks (SD5) : `reference/configuration.md` (étape 5 du contrôle de fin de tour, fichier `gate.json`), `reference/commandes.md` (`atelier checks`, liste des `hook-*`), `guide/commande-reduite.md` (Conséquences), `reference/limites.md`.
- Tests existants à adapter dès l'écriture des tests (SD9) : `test/band-mod.test.mjs`, qui compare tout le bloc `hooks` de `hooks.json`, et `stdinCommands` dans `test/helpers-cli.mjs`.
- Toute évolution d'un hook a son test (`CLAUDE.md`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un seul contrôle configuré, quand l'agent lance sa commande complète au premier plan depuis la racine du projet et qu'elle se termine avec succès, alors l'état du code à la fin de la commande est enregistré vert complet (`lastGreen` et `lastAnyGreen`), et la fin de tour suivante sur cet état ne relance pas le contrôle.
- [ ] AC-2 : Étant donné plusieurs contrôles configurés, quand l'agent n'en a lancé avec succès qu'une partie sur un état, alors ni `lastGreen` ni `lastAnyGreen` ne changent et la fin de tour se comporte comme sans ces verts partiels (elle ne lance pas les seuls contrôles manquants) ; et quand tous l'ont été sur le même état, dans n'importe quel ordre, alors il est vert complet.
- [ ] AC-3 : Étant donné un contrôle vert enregistré sur un état, quand un fichier change ensuite, alors ce vert ne vaut pas pour le nouvel état ; et quand la commande configurée d'un contrôle change sans que l'état change, alors le vert partiel de l'ancienne commande ne vaut pas pour la nouvelle.
- [ ] AC-4 : Étant donné une commande Bash dans l'un des cas suivants, quand le hook la reçoit, alors aucun vert n'est enregistré :
  - elle n'est pas strictement identique à la commande complète d'un contrôle : tube, redirection, arguments ajoutés, espace en plus, commande réduite, autre commande ;
  - elle est lancée en arrière-plan, ou passée en arrière-plan en cours de route ;
  - elle a échoué, a été interrompue, ou son code de sortie non nul a été interprété comme un non-échec ;
  - elle est lancée depuis un autre dossier que la racine (sous-dossier, worktree d'un sous-agent) ;
  - l'entrée ne permet pas de le savoir : `cwd` absent, `tool_response` absent ou de forme inattendue.
- [ ] AC-5 : Étant donné un projet sans contrôle configuré ou sans configuration atelier, une configuration ou une entrée de hook illisible, ou un état du code impossible à calculer, quand une commande Bash se termine, alors le hook sort avec le code 0, sans rien afficher ni bloquer, et n'enregistre aucun vert (SD7).
- [ ] AC-6 : Étant donné un état vert complet enregistré par ce hook, quand `atelier checks`, `close-check` ou `set-status done` s'exécute sur cet état, alors les contrôles ne sont pas relancés, comme après `atelier checks` (`--force` relance toujours).
- [ ] AC-7 : Étant donné une commande Bash qui n'est pas un contrôle, quand elle se termine, alors le hook ne lance qu'un `node`, ne calcule pas l'état du code (`gate-index` intact) et n'écrit rien (`gate.json` intact) ; le surcoût par commande est mesuré et consigné au bilan (SB3).
- [ ] AC-8 : Étant donné `CLAUDE.md` de ce dépôt et le site, quand on les lit, alors la section Commandes invite à vérifier par `atelier checks` ; les pages Configuration, Commandes et Commande réduite comptent le contrôle lancé à l'identique par l'agent parmi les sources d'un vert complet ; et la page Limites dit qu'un fichier modifié par un autre processus pendant la commande n'est pas vu, que l'état du shell de l'agent (alias, fonctions, variables exportées comme `NODE_OPTIONS`) ne l'est pas non plus, et que l'agent et atelier n'utilisent pas forcément le même shell (SD4) ; vérifié en revue.
- [ ] AC-9 : Étant donné un `gate.json` qui porte d'autres clés (`lastBlock`, `reportedAdr`, etc.), quand le hook enregistre un vert partiel ou complet, alors ces clés sont conservées ; un `gate.json` sans la clé des verts partiels est lu comme sans vert partiel, sans message (SD3) ; et quand cette clé a une forme inattendue, ou que `gate.json` est illisible, alors son contenu fautif est ignoré (aucun vert n'en est tiré) et le hook affiche un message qui nomme le fichier et, le cas échéant, la clé, sans bloquer (code 0) (SB6, ADR 0037).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : un faux vert lèverait un contrôle ; il vaut jusqu'à la clôture ; d'où les quatre conditions exigées et l'absence de vert dans le doute (AC-4, ADR 0027). Limites restantes documentées (AC-8, ADR 0004).
- Performance : un `node` par commande Bash, environ 60 ms (ordre de grandeur du bandeau, à mesurer, AC-7) ; pour un contrôle, le calcul de l'état coûte trois `git`, comme en fin de tour.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, seule la commande Bash est lue, comparée puis oubliée.
- Compatibilité : Linux et Windows (CI d'EPIC-55) ; outil `PowerShell` hors périmètre tant qu'aucun projet réel ne le demande (ADR 0037).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Entrées de hook `PostToolUse` simulées (commande, `run_in_background`, `cwd`, `tool_response`), sur le modèle des entrées réelles capturées à la conception, sur les dépôts de test des utilitaires existants.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-23 : tests rouverts (gel quitté : 9b7b069) : OD1 (paramètre Bash inconnu, AC-4), OD2 (mode compagnon, AC-1 et AC-4), OD3 (réponse sans stdout ni stderr, AC-4) : tests ajoutés
- 2026-12-23 : tests regelés : 5287ba1
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
