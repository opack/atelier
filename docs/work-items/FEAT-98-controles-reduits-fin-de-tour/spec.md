---
id: FEAT-98
type: FEAT
title: Contrôles réduits en fin de tour
status: done
branch: feat/FEAT-98-controles-reduits-fin-de-tour
created_at: 2026-12-08
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-97
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: e726eac27f1b9a024a06dc3c590855c4e221fa58
last_slice: 6
reviewed_commit: 4bff5122cd01ff83f42005c7d4ef49b800420e38
done_at: 2026-12-10
---

# FEAT-98 Contrôles réduits en fin de tour

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le contrôle de fin de tour lance chaque contrôle configuré en entier dès que du code a changé et que l'état n'est pas déjà vert (EPIC-97, §2). Dans ce dépôt, chaque tour qui touche du code coûte la suite complète (de 44 à 54 s sous WSL, 123 s sous Windows), même quand le tour n'a touché qu'un module et ses tests. Tout utilisateur d'atelier dont la suite est longue subit la même attente, et finit par la contourner ou par vider `checks`.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Un contrôle de `.claude/atelier.json` peut déclarer, en plus de sa `command` (la commande complète), une commande réduite, clé `reducedCommand`, qui ne sert qu'à la fin de tour. Atelier ne connaît aucun lanceur de tests : il donne à la commande réduite la liste des fichiers de code qui diffèrent du dernier état vu vert, à n'importe quel niveau, et c'est elle qui choisit quoi vérifier.

À la fin d'un tour qui doit lancer les contrôles (règles actuelles : du code non commité hors des chemins libres, état pas déjà vert) :
- si la configuration déclare au moins une commande réduite, qu'il existe un dernier état vert lisible et que l'état courant n'en diffère par aucun fichier de code, aucun contrôle n'est lancé : le code est celui d'un état déjà vert ; l'état est noté dans `lastAnyGreen`, jamais dans `lastGreen` (un test peut lire un fichier non-code, que seule la suite complète de la revue vérifie). Sans commande réduite déclarée, ce cas garde le comportement d'avant ce chantier ;
- sinon, s'il existe un dernier état vert lisible, chaque contrôle qui déclare une commande réduite valide lance cette commande, les autres leur commande complète, dans l'ordre de la configuration ; le premier échec arrête la série ;
- sans dernier état vert lisible (jamais vu, ou arbre élagué par git), chaque contrôle lance sa commande complète.

Deux niveaux de vert sont enregistrés dans `.atelier/gate.json` : `lastGreen` garde son sens actuel (tous les contrôles passés au niveau complet), et `lastAnyGreen` note le dernier état passé, à n'importe quel niveau ; c'est la base de la liste. Un passage complet écrit les deux, un passage réduit seulement `lastAnyGreen`. Un test que la commande réduite n'a pas sélectionné n'est donc rattrapé qu'au niveau complet (revue, clôture). Un vert réduit évite de relancer les contrôles en fin de tour sur le même état, mais ne vaut jamais pour `atelier checks`, `close-check` ni `set-status done`, qui lancent toujours les commandes complètes et seuls enregistrent un vert complet, avec le hook quand il a tout lancé au niveau complet. Les autres clés de `gate.json` sont conservées.

La règle des niveaux de vert et des sources d'un vert complet (EPIC-97, §4) est posée par un ADR que ce chantier propose ; FEAT-99 la respecte.

Une valeur de `reducedCommand` qui n'est pas un texte non vide est signalée par `atelier status` et `atelier check-spec`, sans bloquer les hooks ni la signature d'une spec ; la fin de tour lance alors la commande complète de ce contrôle.

Dans ce dépôt, un script sans dépendance, `scripts/affected-tests.mjs`, sert de commande réduite au contrôle `tests` : il lance les fichiers de test des domaines touchés, et la suite complète dès qu'un fichier partagé est touché.

Le site explique la clé (Configuration), la limite (Limites) et, dans un guide, pourquoi et comment régler une commande réduite.

Hors périmètre : tout ce qu'EPIC-97 exclut au §5 ; la reconnaissance d'un contrôle lancé par l'agent (FEAT-99) ; une commande réduite proposée par `/atelier:init` ; le déclenchement du contrôle de fin de tour (toujours sur du code non commité, inchangé) ; un contrôle réduit lancé ailleurs qu'en fin de tour.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Décision : `decideStop` (`plugins/atelier/lib/stop-hook.mjs`) et `checksGreenOn` / `withGreen` (`lib/checks.mjs`) ; lancement : `runChecks` et `runChecksOnce` (`lib/cli/checks.mjs`) ; branchement du hook : `lib/cli/stop-hook.mjs`. FEAT-103 (EPIC-61) se construit après la fusion de ce chantier (EPIC-97, `decisions.md`).
- Liste des fichiers : `git diff --name-only --no-renames -z` (idiome de `lib/cli/tdd.mjs` : un renommage donne l'ancien et le nouveau chemin, aucun chemin n'est cité par `core.quotePath`) entre l'arbre de `lastAnyGreen` et l'arbre courant (déjà calculé par `workingTreeId`), filtrée par les chemins non-code (`nonCodePaths`), chemins relatifs à la racine du projet avec `/`. Un échec de git (arbre élagué) vaut « pas de vert lisible ».
- Passage de la liste : écrite dans `.atelier/changed-files` (un chemin par ligne, UTF-8), dont le chemin absolu est donné à la commande par la variable `ATELIER_CHANGED_FILES`. Jamais de substitution dans la commande (les noms de fichiers ne passent pas par le shell), jamais la liste elle-même dans une variable (limite de 32 767 caractères de Windows).
- État : `lastGreen` reste le vert complet ; une nouvelle clé `lastAnyGreen`. Pas de lecture d'un ancien format (ADR 0011) : un `gate.json` d'avant ce chantier garde un `lastGreen` exact (c'était déjà un vert complet) ; sans `lastAnyGreen`, la première fin de tour lance le niveau complet. Base du choix : EPIC-97, amendement et `decisions.md` du 2026-12-09.
- Configuration : la clé suit le modèle de `supervision` (FEAT-74, ADR 0019) : camelCase, absente = comportement d'avant, valeur invalide signalée par une fonction pure de `lib/` dans `status` et `check-spec`. Écart assumé face à l'ADR 0019 (« une erreur, jamais un repli ») : ici le repli va vers la commande complète, plus stricte, jamais vers moins de contrôle ; à consigner dans `decisions.md`.
- Le message de blocage cite la commande réellement lancée (réduite ou complète).
- Ce dépôt : `scripts/affected-tests.mjs` lit la liste, en déduit les `plugins/atelier/test/<domaine>*.test.mjs` par la convention des domaines de `CLAUDE.md` (`lib/<domaine>.mjs`, `lib/cli/<domaine>.mjs` ; un module `lib/<domaine>-<sous-domaine>.mjs` prend les tests de son domaine), ajoute toujours `architecture*.test.mjs` dès qu'un fichier de `lib/` est dans la liste (ils vérifient les conventions de tout `lib/`), et lance `node --import ./scripts/git-test-env.mjs --test` sur eux. Fichiers partagés qui imposent la suite complète : `lib/common.mjs`, `lib/vocabulary.mjs`, `lib/cli/common.mjs`, `lib/cli.mjs`, `bin/atelier`, `test/helpers*.mjs`, `scripts/git-test-env.*`, `package.json`, `hooks/**`, `types/**`. Il est livré dans une tranche à part. `.claude/atelier.json` est protégé : l'utilisateur y déclare la commande réduite, l'agent la lui propose.
- Site : `site/reference/configuration.md` (tableau des clés, étape 5 du contrôle de fin de tour, ligne `gate.json`), `site/reference/limites.md`, un guide dans `site/guide/` et sa place dans la navigation.
- Toute évolution d'un hook a son test (`CLAUDE.md`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un contrôle qui déclare une commande réduite, un dernier vert lisible (réduit ou complet) et un état courant qui en diffère par des fichiers de code, quand le tour se termine, alors la commande réduite est lancée et non la commande complète, et le fichier désigné par `ATELIER_CHANGED_FILES` contient exactement les fichiers de code qui diffèrent de ce dernier vert, y compris ceux commités depuis, ceux supprimés et les deux chemins d'un fichier renommé, sans les chemins non-code.
- [ ] AC-2 : Étant donné un contrôle sans commande réduite, quand le tour se termine avec du code modifié, alors sa commande complète est lancée, comme avant ce chantier.
- [ ] AC-3 : Étant donné plusieurs contrôles, certains avec commande réduite et d'autres sans, quand le tour se termine, alors chacun est lancé à son niveau, dans l'ordre de la configuration, et le premier échec arrête la série.
- [ ] AC-4 : Étant donné aucun vert enregistré dans `lastAnyGreen`, ou un `lastAnyGreen` qui n'est plus lisible par git, quand le tour se termine avec du code modifié, alors chaque contrôle lance sa commande complète, et un passage enregistre un vert complet (`lastGreen` et `lastAnyGreen`).
- [ ] AC-5 : Étant donné une configuration qui déclare au moins une commande réduite, un dernier vert lisible et un état courant qui n'en diffère par aucun fichier de code (seulement des chemins non-code, ou retour au même code), quand le tour se termine, alors aucun contrôle n'est lancé, et l'état est noté vert à n'importe quel niveau (`lastAnyGreen`), jamais vert complet ; sans commande réduite déclarée, le même cas lance les commandes complètes, comme avant ce chantier.
- [ ] AC-6 : Étant donné un état vert au niveau réduit, quand le tour suivant se termine sur le même état, alors aucun contrôle n'est relancé ; et quand `atelier checks`, `close-check` ou `set-status done` s'exécute sur cet état, alors les commandes complètes sont lancées, et leur passage enregistre un vert complet.
- [ ] AC-7 : Étant donné un état vert au niveau complet, quand le tour se termine sur le même état, alors ni la commande réduite ni la commande complète ne sont lancées ; et un passage au niveau réduit sur un autre état déplace `lastAnyGreen`, base de la liste du tour suivant, sans déplacer `lastGreen`.
- [ ] AC-8 : Étant donné un `gate.json` qui porte d'autres clés (`lastBlock`, `reportedAdr`, etc.), quand le hook ou `atelier checks` enregistre un vert réduit ou complet, alors ces clés sont conservées ; et un `gate.json` sans `lastAnyGreen` est lu sans erreur.
- [ ] AC-9 : Étant donné une commande réduite qui échoue, quand le tour se termine, alors le tour est bloqué avec le nom du contrôle, la commande réellement lancée et la fin de sa sortie, et l'anti-boucle s'applique comme pour une commande complète.
- [ ] AC-10 : Étant donné un contrôle dont `reducedCommand` n'est pas un texte non vide, quand on lance `atelier status` ou `atelier check-spec`, alors le problème est signalé avec le nom du contrôle, sans faire refuser `atelier sign` (la clé ne touche pas la spec) ; et quand le tour se termine, alors la commande complète de ce contrôle est lancée, sans erreur du hook.
- [ ] AC-11 : Étant donné des noms de fichiers modifiés qui contiennent des espaces, des guillemets, des lettres accentuées ou des caractères spéciaux du shell, quand la commande réduite est lancée, alors elle les lit intacts dans le fichier de liste et aucun n'est interprété par le shell.
- [ ] AC-12 : Étant donné le script de ce dépôt et une liste de fichiers, quand il choisit les tests, alors il retient les fichiers de test des domaines touchés (un module `<domaine>-<sous-domaine>` retient ceux de son domaine, un fichier de test modifié est retenu lui-même, un fichier supprimé n'est pas lancé), plus les tests d'architecture dès qu'un fichier de `lib/` est touché, et toute la suite quand un fichier partagé est touché, qu'un fichier de code ne correspond à aucun fichier de test, ou que la liste est absente ou illisible ; vérifié par un test.
- [ ] AC-13 : Étant donné le site, quand on lit la page Configuration et la page Limites, alors la clé `reducedCommand`, son rôle en fin de tour, la liste reçue (`ATELIER_CHANGED_FILES`, base du dernier vert, réduit ou complet), les deux niveaux de `gate.json` et la règle « un vert réduit ne vaut pas pour `checks`, `close-check` ni `set-status done` » y figurent ; vérifié en revue.
- [ ] AC-14 : Étant donné le site, quand un utilisateur lit le guide de la commande réduite, alors il y trouve, en vouvoyant le lecteur : pourquoi la régler (attente de fin de tour) ; comment (clé, liste reçue, exemple de script qui lit le fichier) ; ce que ça implique (fin de tour plus rapide, liste limitée à ce qui a changé depuis le dernier vert, rattrapage par la revue et la clôture qui relancent tout) ; le risque d'une commande trop étroite (régression vue seulement à la revue) et comment l'éviter (suite complète dès qu'un fichier partagé change) ; des exemples pour jest (`--findRelatedTests`), vitest (`related`), nx (`affected`), go test et pytest-testmon ; vérifié en revue.
- [ ] AC-15 : Étant donné un ADR proposé dans le dossier du chantier, quand on le lit, alors il pose la règle des niveaux de vert et des sources d'un vert complet (la fin de tour peut se contenter des contrôles réduits ; un vert réduit ne vaut jamais pour la fusion ; un contrôle lancé à l'identique par l'agent vaut passage complet, sans reconnaissance approximative), et `decisions.md` porte la ligne `- Portée : projet, ADR NNNN` ; vérifié en revue.
- [ ] AC-16 : Étant donné ce dépôt avec la commande réduite déclarée et un état vu vert au niveau complet, quand un tour ne modifie qu'un module et ses tests, mesuré deux fois, sur `next-step` (domaine parmi les plus modifiés et les plus lents) et sur `stop-hook` (domaine rapide), alors `hook-gate` (code de la branche) ne lance que les tests de ce domaine et rend la main en au plus 15 s pour chacun, en médiane de 3 passages, sur la machine de la mesure d'EPIC-97 (§2) ou, à défaut, sur une autre machine avec la durée de la suite complète mesurée sur cette même machine ; mesure et conditions consignées au bilan.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les noms de fichiers ne passent jamais par l'interprétation du shell (AC-11) ; la commande réduite vient de `.claude/atelier.json`, que seul l'utilisateur modifie.
- Performance : c'est l'objet du chantier (AC-16) ; le calcul de la liste ajoute un `git diff` aux lancements de `git` que le hook fait déjà, et seulement quand des contrôles doivent tourner.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : sans commande réduite, comportement inchangé (EPIC-97, AC-4) ; Linux et Windows (CI d'EPIC-55) ; liste de toute longueur (fichier, pas de variable).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts de test des utilitaires existants, avec des contrôles factices (`node -e` qui écrit dans un fichier le niveau lancé et une copie de la liste reçue). Un `lastGreen` illisible s'obtient en y écrivant un identifiant d'arbre inexistant.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-09 : tests rouverts (gel quitté : 1ba5587) : OB1 : ATELIER_CHANGED_FILES ne doit arriver qu'aux commandes réduites (plan mixte, variable héritée)
- 2026-12-09 : tests regelés : 960f696
- 2026-12-09 : tests rouverts (gel quitté : 5ad9b39) : RD6 (revue 1 tranche 4) : script lancé par un chemin qui passe par un lien ou une jonction, main ne tourne pas
- 2026-12-09 : tests regelés : 54c2ac8
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
