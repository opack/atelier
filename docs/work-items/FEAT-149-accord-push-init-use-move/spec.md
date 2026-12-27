---
id: FEAT-149
type: FEAT
title: Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-149-accord-push-init-use-move
created_at: 2026-12-27
signed_by:
signed_at:
rel_origin: FIX-116/F2, FIX-116/F3
---

# FEAT-149 Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Une session Claude Code cloud peut interdire de pousser une autre branche que la sienne sans accord. Depuis FIX-116, `/atelier:new` demande cet accord une fois, sauf s'il figure dans le `CLAUDE.md` du projet. L'autorisation écrite dans celui d'atelier fonctionne : la session cloud qui a ouvert FEAT-148 a poussé la branche du chantier sans rien demander (constaté par l'utilisateur, 2026-12-27).

Deux manques restent :
- **Autres projets** (FIX-116/F2) : rien ne leur apporte cette ligne ; elle n'est que documentée sur le site. L'accord est redemandé à chaque chantier.
- **`/atelier:use` et `/atelier:move`** (FIX-116/F3) : elles poussent aussi une branche qui peut différer de celle de la session, sans parler d'accord. Claude peut alors pousser malgré l'interdiction, refuser ou poser la question à sa façon.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**L'autorisation fait partie de la section « Process (atelier) »**, comme celle de la branche `atelier` dans FEAT-144. Texte :

> - Autorisation permanente, sessions cloud comprises : pousser la branche d'un chantier (celle que déclare le `branch:` de sa spec) sans demander. Elle ne vaut ni pour la branche par défaut, ni pour un push forcé, ni pour la suppression d'une branche distante, ni pour le dépôt du projet en mode compagnon.

- Un nouveau projet la reçoit par `/atelier:init`, qui la signale à l'utilisateur et la retire s'il la refuse.
- Un projet déjà installé la reçoit en relançant `/atelier:init`, qui propose déjà les lignes absentes et n'écrit qu'après accord.
- Le `CLAUDE.md` de ce dépôt porte ce texte dans sa section Process, à la place de la ligne ajoutée par FIX-116.

**`/atelier:use` et `/atelier:move` suivent la règle « Push restreint » de `/atelier:new` (§7)**, par renvoi, sans la recopier : l'accord est demandé avant de pousser une autre branche que celle de la session, sauf s'il est déjà donné ; il vaut pour toute la session ; en cas de refus, rien n'est poussé et l'utilisateur est prévenu que le commit, local seulement, disparaît avec le conteneur.

**Hors périmètre**
- L'autorisation de pousser sur la branche `atelier` (FEAT-144).
- Tout réglage dans `.claude/atelier.json` ou dans les options du plugin, et les règles `permissions` de `.claude/settings.json`.
- Les autres commandes : `/atelier:sign` et `/atelier:close` renvoient déjà aux règles de `/atelier:new` ou de `/atelier:use`.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/templates/process.md` et `templates/en/process.md` : la ligne, dans les deux langues ; source de `atelier template process`, de `atelier check-process` et de la section injectée au démarrage en mode compagnon.
- `plugins/atelier/skills/init/SKILL.md` (§3) : signaler l'autorisation.
- `plugins/atelier/skills/use/SKILL.md` (§3) et `plugins/atelier/skills/move/SKILL.md` (§4) : le renvoi. `move` pousse aussi la branche du projet en mode compagnon, où l'autorisation ne vaut pas : l'accord y est donc demandé dans une session restreinte.
- `CLAUDE.md` du dépôt ; `site/projet/installation.md` (l'exemple de phrase à écrire soi-même) ; `site/reference/commandes.md` ; `site/reference/mises-a-jour.md` (relancer `/atelier:init`, action facultative).
- Aucun code à modifier : `check-process` compare déjà la section au template, ligne à ligne.
- FEAT-144 (signé, pas encore réalisé) touche `process.md`, `init`, `CLAUDE.md` et les mêmes pages du site : les deux lignes se complètent, le second fusionné résout un conflit de texte.
- FEAT-148 (traduction des skills) et REF-141 (allègement) réécriront les skills touchées : livrer celui-ci avant.
- Aucun test ajouté : l'ADR 0058 exclut un test qui vérifie la présence d'une formulation ; la parité des templates et la détection d'une ligne absente sont déjà testées.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un projet en français ou en anglais, quand `atelier template process` est lancé, alors la section contient l'autorisation du §2 dans la langue du projet, avec ses quatre exclusions. Vérifié en lançant la commande et par revue.
- [ ] AC-2 : Étant donné un `CLAUDE.md` dont la section Process est celle de la version précédente, quand `atelier check-process` est lancé, alors il ne signale que cette ligne. Vérifié en lançant la commande.
- [ ] AC-3 : Étant donné le `CLAUDE.md` de ce dépôt, quand `atelier check-process` de la branche est lancé, alors rien ne manque, et l'autorisation n'y figure qu'une fois. Vérifié en lançant la commande et par revue.
- [ ] AC-4 : Étant donné un projet neuf, quand `/atelier:init` ajoute la section Process, alors la skill demande de signaler l'autorisation à l'utilisateur et de la retirer s'il la refuse. Vérifié par revue.
- [ ] AC-5 : Étant donné une session dont les consignes interdisent de pousser une autre branche que la sienne, et un projet sans autorisation, quand `/atelier:use` ou `/atelier:move` doit pousser une telle branche, alors l'accord est demandé avant le push, une seule fois par branche et par session ; en cas de refus, rien n'est poussé et l'utilisateur est prévenu de la perte possible. Vérifié par revue, et par un essai de `/atelier:move` dans un dépôt jetable, consigné dans `review.md`.
- [ ] AC-6 : Étant donné la même session et un projet dont la section Process porte l'autorisation, quand `/atelier:move` pousse la branche du chantier, alors rien n'est demandé. Vérifié par un essai dans un dépôt jetable, consigné dans `review.md`.
- [ ] AC-7 : Étant donné une session sans restriction de push, quand `/atelier:use` ou `/atelier:move` pousse, alors leur comportement ne change pas. Vérifié par revue.
- [ ] AC-8 : Étant donné le site, quand il est construit, alors le build réussit, la page d'installation dit que `/atelier:init` apporte l'autorisation, et la page des mises à jour propose de relancer `/atelier:init`. Vérifié par `npm run build` dans `site/` et par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : permission limitée aux branches de chantier ; branche par défaut, push forcé, suppression distante et dépôt du client en compagnon exclus. Le droit d'écrire sur le remote ne change pas.
- Performance : N/A, du texte seulement.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée traitée.
- Compatibilité : aucune rupture ; un projet qui n'ajoute pas la ligne garde le comportement actuel, et `atelier check-process` la lui signale.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
