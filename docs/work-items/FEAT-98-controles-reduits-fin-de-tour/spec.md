---
id: FEAT-98
type: FEAT
title: Contrôles réduits en fin de tour
status: draft
tdd: yes
branch: feat/FEAT-98-controles-reduits-fin-de-tour
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-97
---

# FEAT-98 Contrôles réduits en fin de tour

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le contrôle de fin de tour lance chaque contrôle configuré en entier dès que du code a changé (EPIC-97, §2). Dans ce dépôt, chaque tour qui touche du code coûte la suite complète, de 44 à 54 s sous WSL, 123 s sous Windows, même quand le tour n'a touché qu'un module et ses tests. Tout utilisateur d'atelier dont la suite est longue subit la même attente, et finit par la contourner ou par vider `checks`.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Un contrôle de `.claude/atelier.json` peut déclarer, en plus de sa `command`, une commande réduite (nom de clé provisoire : `stopCommand`) qui ne sert qu'à la fin de tour. Le contrôle de fin de tour lance la commande réduite quand elle existe, sinon la commande complète comme aujourd'hui. La commande réduite reçoit la liste des fichiers de code modifiés et choisit elle-même quoi vérifier : atelier ne connaît aucun runner.

Un vert obtenu par la commande réduite évite de la relancer en fin de tour sur le même état, mais ne vaut jamais pour `atelier checks`, `close-check` ni `set-status done`, qui lancent toujours les commandes complètes.

Dans ce dépôt, le contrôle `tests` déclare une commande réduite qui lance les fichiers de test des domaines touchés, et la suite complète dès qu'un fichier partagé est touché.

Hors périmètre : tout ce qu'EPIC-97 exclut au §5 ; la reconnaissance d'un contrôle lancé par l'agent (FEAT-99) ; une commande réduite par défaut proposée par `/atelier:init`.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Décision : `decideStop` (`plugins/atelier/lib/stop-hook.mjs`) et les fonctions d'état `checksGreenOn` et `withGreen` (`lib/checks.mjs`) ; lancement : `runChecks` et `runChecksOnce` (`lib/cli/checks.mjs`) ; branchement du hook : `lib/cli/stop-hook.mjs`.
- État : `.atelier/gate.json` garde aujourd'hui un seul `lastGreen` ; il doit distinguer le vert réduit du vert complet. Pas de lecture de l'ancien format (ADR 0011) : un état illisible équivaut à aucun vert.
- Configuration : la clé nouvelle passe par la lecture de la configuration (`lib/common.mjs`, `DEFAULT_CONFIG` si besoin) et figure dans `site/reference/configuration.md` (tableau des clés et étape 4 du contrôle de fin de tour) et `site/reference/limites.md` (partage des verts).
- Ce dépôt : un script sans dépendance (nom provisoire `scripts/affected-tests.mjs`) qui lit la liste des fichiers, en déduit les `plugins/atelier/test/<domaine>*.test.mjs` par la convention des domaines de `CLAUDE.md`, et lance `node --test` sur eux. `.claude/atelier.json` est protégé : c'est l'utilisateur qui y ajoute la commande réduite, l'agent la lui propose.
- Toute évolution d'un hook a son test (`CLAUDE.md`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Passage de la liste : variable d'environnement (proposition : `ATELIER_CHANGED_FILES`, un chemin relatif à la racine par ligne), plutôt qu'une substitution dans la commande, qui exposerait les noms de fichiers à l'interprétation du shell.
- Quels fichiers : les fichiers de code non commités, comme le contrôle les calcule déjà, ou les fichiers qui diffèrent du dernier état vu vert ? Le second couvre un agent qui commite pendant le tour.
- Liste des fichiers partagés qui imposent la suite complète dans ce dépôt (proposition : `lib/common.mjs`, `lib/vocabulary.mjs`, `lib/cli/common.mjs`, `lib/cli.mjs`, `bin/atelier`, `test/helpers*.mjs`, `package.json`, `hooks/hooks.json`).
- La règle « la fin de tour ne lance que les contrôles réduits » est-elle de portée projet (ADR) ?

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un contrôle qui déclare une commande réduite et du code modifié sur un état pas encore vert, quand le tour se termine, alors le contrôle de fin de tour lance la commande réduite et non la commande complète, et la commande réduite reçoit la liste des fichiers de code modifiés.
- [ ] AC-2 : Étant donné un contrôle sans commande réduite, quand le tour se termine avec du code modifié, alors sa commande complète est lancée, comme avant ce chantier.
- [ ] AC-3 : Étant donné plusieurs contrôles, certains avec commande réduite et d'autres sans, quand le tour se termine, alors chacun est lancé à son niveau, dans l'ordre de la configuration, et le premier échec arrête la série.
- [ ] AC-4 : Étant donné un état du code vert au niveau réduit, quand le tour suivant se termine sur le même état, alors aucun contrôle n'est relancé ; et quand `atelier checks`, `close-check` ou `set-status done` s'exécute sur cet état, alors les commandes complètes sont lancées.
- [ ] AC-5 : Étant donné un état du code vert au niveau complet, quand le tour se termine sur le même état, alors ni la commande réduite ni la commande complète ne sont lancées.
- [ ] AC-6 : Étant donné une commande réduite qui échoue, quand le tour se termine, alors le tour est bloqué avec le nom du contrôle, la commande réellement lancée et la fin de sa sortie, et l'anti-boucle s'applique comme pour une commande complète.
- [ ] AC-7 : Étant donné le script de ce dépôt et une liste de fichiers, quand il choisit les tests, alors il retient les fichiers de test des domaines touchés (un fichier de test modifié est retenu lui-même), et toute la suite quand un fichier partagé est touché ou qu'un fichier de code ne correspond à aucun fichier de test ; vérifié par un test.
- [ ] AC-8 : Étant donné le site, quand on lit la page Configuration et la page Limites, alors la clé de la commande réduite, son rôle en fin de tour, la liste reçue et la règle « un vert réduit ne vaut pas pour `checks`, `close-check` ni `set-status done` » y figurent ; vérifié en revue.
- [ ] AC-9 : Étant donné ce dépôt avec la commande réduite déclarée, quand un tour ne modifie qu'un domaine et ses tests, alors la fin de tour rend la main en au plus 15 s dans les conditions de mesure d'EPIC-97 (§2) ; mesure consignée au bilan.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les noms de fichiers ne passent jamais par l'interprétation du shell ; la commande réduite vient de `.claude/atelier.json`, que seul l'utilisateur modifie.
- Performance : c'est l'objet du chantier (AC-9) ; le calcul de la liste n'ajoute aucun lancement de `git` à ceux que le contrôle fait déjà.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : sans commande réduite, comportement inchangé ; Linux et Windows (CI d'EPIC-55).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts de test des utilitaires existants, avec des contrôles factices (`node -e` qui écrit la liste reçue et le niveau lancé dans un fichier).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
