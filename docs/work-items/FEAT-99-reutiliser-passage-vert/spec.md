---
id: FEAT-99
type: FEAT
title: Réutiliser le passage vert d'un contrôle lancé par l'agent
status: draft
tdd: yes
branch: feat/FEAT-99-reutiliser-passage-vert
created_at: 2026-12-08
signed_by:
signed_at:
rel_parent: EPIC-97
spec_reviewed_at: 2026-12-23
---

# FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le passage vert d'un état du code n'est enregistré que par le contrôle de fin de tour, `atelier checks`, `close-check` et `set-status done`. Un agent qui lance lui-même la commande d'un contrôle (dans ce dépôt, `npm test`, comme le dit la section Commandes de `CLAUDE.md`) attend la suite, la voit verte, termine son tour, et le contrôle de fin de tour relance la même suite sur le même état : l'utilisateur attend deux fois pour un seul résultat (EPIC-97, §2).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Quand l'agent lance par l'outil Bash, au premier plan, une commande identique à la commande complète d'un contrôle configuré, et qu'elle réussit, atelier enregistre ce contrôle comme vert pour l'état du code à la fin de la commande. Quand tous les contrôles configurés sont ainsi verts sur le même état, cet état vaut vert complet, exactement comme après `atelier checks` : la fin de tour, `atelier checks`, `close-check` et `set-status done` ne les relancent pas sur cet état.

Dans ce dépôt, la section Commandes de `CLAUDE.md` invite à vérifier par `atelier checks`, qui enregistre le vert, plutôt que par `npm test` seul.

Hors périmètre : une commande proche mais pas identique (tube, redirection, arguments ajoutés, `cd … &&`) ; une commande lancée en arrière-plan ; les contrôles réduits (FEAT-98) ; les commandes lancées hors de l'outil Bash.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Hook nouveau après l'outil Bash (`PostToolUse`, matcher `Bash`) dans `plugins/atelier/hooks/hooks.json`, commande de la CLI nouvelle ; Claude Code ne déclenche `PostToolUse` qu'après un succès (`PostToolUseFailure` sinon) ; l'entrée porte `tool_input.command` et `tool_input.run_in_background`.
- État partagé : `.atelier/gate.json` (`checksGreenOn`, `withGreen` dans `lib/checks.mjs` ; `workingTreeId`, `cachedGateState` dans `lib/cli/checks.mjs`). Le vert par contrôle sur un état s'ajoute à cet état ; le vert complet reste celui que lisent déjà la fin de tour et `runChecksOnce`.
- Coût : le bandeau (`hooks/band.mjs`) lance déjà `status --band` après chaque commande Bash ; le hook nouveau ne doit pas ajouter un `node` à chaque commande Bash qui n'est pas un contrôle (EPIC-97, §4).
- `CLAUDE.md` de ce dépôt, section Commandes ; page Configuration du site (étape 4 du contrôle de fin de tour, fichier `gate.json`) et page Limites (partage des verts).
- Toute évolution d'un hook a son test (`CLAUDE.md`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Filtrer les commandes Bash sans lancer `node` : condition de déclenchement de Claude Code sur la commande, si elle existe dans la version requise, sinon filtre dans le module du bandeau, qui ne doit porter aucune logique d'état (ADR 0002) ? À trancher à la conception, mesure à l'appui.
- Comparaison « identique » : égalité exacte, ou après retrait des espaces en tête et en fin seulement ? Proposition : seulement ces espaces.
- Interaction avec FEAT-98 : si les deux sont livrés, le vert d'une commande complète vaut aussi pour le niveau réduit (AC-5 de FEAT-98) ; rien à faire ici tant que FEAT-98 n'est pas fusionné.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un seul contrôle configuré, quand l'agent lance sa commande complète au premier plan et qu'elle réussit, alors l'état du code à la fin de la commande est enregistré vert, et la fin de tour suivante sur cet état ne relance pas le contrôle.
- [ ] AC-2 : Étant donné plusieurs contrôles configurés, quand l'agent n'en a lancé avec succès qu'une partie sur un état, alors cet état n'est pas vert complet et la fin de tour lance les contrôles ; et quand tous l'ont été sur le même état, dans n'importe quel ordre, alors il est vert complet.
- [ ] AC-3 : Étant donné un contrôle vert enregistré sur un état, quand un fichier change ensuite, alors ce vert ne vaut pas pour le nouvel état.
- [ ] AC-4 : Étant donné une commande Bash qui échoue, qui est lancée en arrière-plan, ou qui n'est pas identique à la commande d'un contrôle (tube, redirection, arguments ajoutés, autre commande), quand elle se termine, alors aucun vert n'est enregistré.
- [ ] AC-5 : Étant donné un projet sans contrôle configuré, sans configuration atelier, ou un état du code impossible à calculer, quand une commande Bash se termine, alors le hook n'écrit rien et ne bloque rien.
- [ ] AC-6 : Étant donné un état vert enregistré par ce hook, quand `atelier checks`, `close-check` ou `set-status done` s'exécute sur cet état, alors les contrôles ne sont pas relancés, comme après `atelier checks` (`--force` relance toujours).
- [ ] AC-7 : Étant donné une commande Bash qui n'est pas un contrôle, quand elle se termine, alors le hook ne lance aucun processus `node` de plus que ceux d'avant ce chantier ; vérifié par un test ou, si le filtre dépend de Claude Code, par une mesure consignée au bilan.
- [ ] AC-8 : Étant donné `CLAUDE.md` de ce dépôt et le site, quand on les lit, alors la section Commandes invite à vérifier par `atelier checks`, et les pages Configuration et Limites disent qu'un contrôle lancé à l'identique par l'agent compte comme passé ; vérifié en revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : un faux vert lèverait un contrôle ; d'où l'égalité stricte, le premier plan et le succès exigés (AC-4). La revue et la clôture restent les garanties de la fusion (ADR 0004).
- Performance : aucun `node` ajouté aux commandes Bash qui ne sont pas un contrôle (AC-7) ; pour un contrôle, le calcul de l'état coûte trois `git`, comme en fin de tour.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, seule la commande Bash est lue, comparée puis oubliée.
- Compatibilité : Linux et Windows (CI d'EPIC-55) ; outil `PowerShell` hors périmètre tant qu'aucun projet réel ne le demande (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Entrées de hook `PostToolUse` simulées (commande, `run_in_background`, `cwd`) sur les dépôts de test des utilitaires existants.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
