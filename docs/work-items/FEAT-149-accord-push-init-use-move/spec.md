---
id: FEAT-149
type: FEAT
title: Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move
status: done
branch: feat/FEAT-149-accord-push-init-use-move
created_at: 2026-12-27
signed_by: Opack
signed_at: 2026-12-27
rel_origin: FIX-116/F2, FIX-116/F3
spec_reviewed_at: 2026-12-27
reviewed_commit: 179652ac9f622670b8cd2462dc3f2804ab1c453e
slice: 1
done_at: 2026-12-27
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
**L'autorisation fait partie de la section « Process (atelier) »**, comme celle de la branche `atelier` dans FEAT-144. Texte, dans les deux langues (SD5, SD7) :

> - Autorisation permanente, sessions cloud comprises, sauf en mode compagnon : pousser la branche d'un chantier (celle que déclare le `branch:` de sa spec) sans demander. Elle ne vaut ni pour la branche par défaut, ni pour un push forcé, ni pour la suppression d'une branche distante.

> - Standing authorization, cloud sessions included, except in companion mode : push the branch of a work item (the one declared by `branch:` in its spec) without asking. It covers neither the default branch, nor a force push, nor the deletion of a remote branch.

- Un nouveau projet la reçoit par `/atelier:init`, qui la signale et demande l'accord de l'utilisateur **avant** d'écrire la section. En cas de refus, la ligne n'est pas écrite ; `atelier check-process` la signale alors seule comme absente, ce qui est attendu et ne la fait pas remettre (SD1).
- Un projet déjà installé la reçoit en relançant `/atelier:init`, qui propose déjà les lignes absentes et n'écrit qu'après accord. Le refus n'est pas mémorisé : chaque relance la repropose, limite acceptée.
- Le `CLAUDE.md` de ce dépôt porte ce texte dans sa section Process, à la place de la ligne ajoutée par FIX-116.

**`/atelier:use`, `/atelier:move` et `/atelier:plan` suivent la règle « Push restreint » de `/atelier:new` (§7)**, par renvoi, sans la recopier : l'accord est demandé avant de pousser une autre branche que celle de la session, sauf s'il est déjà donné ; il vaut pour cette branche toute la session ; en cas de refus, rien n'est poussé et l'utilisateur est prévenu que le commit, local seulement, disparaît avec le conteneur. `/atelier:plan` est concernée parce qu'elle pousse la branche `epic/…` d'un EPIC à branche d'intégration (SD2). En mode compagnon, l'avertissement est différent : la branche du projet n'est pas publiée, et l'utilisateur l'apprend avant le commit du compagnon, qui la nomme (SD3).

**Hors périmètre**
- L'autorisation de pousser sur la branche `atelier` (FEAT-144).
- Tout réglage dans `.claude/atelier.json` ou dans les options du plugin, et les règles `permissions` de `.claude/settings.json`.
- Les autres commandes : `/atelier:sign` et `/atelier:close` renvoient déjà aux règles de `/atelier:new` ou de `/atelier:use`.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/templates/process.md` et `templates/en/process.md` : la ligne, dans les deux langues ; source de `atelier template process`, de `atelier check-process` et de la section injectée au démarrage en mode compagnon.
- `plugins/atelier/skills/init/SKILL.md` (§3) : demander l'accord avant l'écriture ; ne pas remettre une ligne refusée après `atelier check-process`.
- `plugins/atelier/skills/plan/SKILL.md` (étape 7) : renvoyer au §3 de `/atelier:use`, accord compris, au lieu de ses seuls « cas 1 à 3 », en gardant la précision « y compris en compagnon ».
- `plugins/atelier/skills/use/SKILL.md` (§3) et `plugins/atelier/skills/move/SKILL.md` (§4) : le renvoi. `move` pousse aussi la branche du projet en mode compagnon, où l'autorisation ne vaut pas : l'accord y est donc demandé dans une session restreinte.
- `CLAUDE.md` du dépôt ; `site/projet/installation.md` (l'autorisation apportée par `/atelier:init`, et une phrase dans « Mettre à jour » : relancer `/atelier:init` pour recevoir les lignes nouvelles de la section Process) ; `site/reference/commandes.md` (`init`, `use`, `move`). `site/reference/mises-a-jour.md` n'est pas touchée : elle est réservée aux ruptures (SD4).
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
- [ ] AC-1 : Étant donné un projet en français ou en anglais, quand `atelier template process` est lancé, alors la section contient l'autorisation du §2 dans la langue du projet, mot pour mot. Vérifié en lançant la commande et par revue.
- [ ] AC-2 : Étant donné un `CLAUDE.md` dont la section Process est celle de la version précédente, quand `atelier check-process` est lancé, alors il ne signale que cette ligne. Vérifié en lançant la commande.
- [ ] AC-3 : Étant donné le `CLAUDE.md` de ce dépôt, quand `atelier check-process` de la branche est lancé, alors rien ne manque, et l'autorisation n'y figure qu'une fois. Vérifié en lançant la commande et par revue.
- [ ] AC-4 : Étant donné un projet neuf, quand `/atelier:init` s'apprête à écrire la section Process, alors la skill demande l'accord de l'utilisateur sur l'autorisation avant d'écrire ; s'il refuse, la ligne n'est pas écrite, et son absence signalée par `atelier check-process` ne la fait pas remettre. Vérifié par revue.
- [ ] AC-5 : Étant donné une session dont les consignes interdisent de pousser une autre branche que la sienne, et un projet sans autorisation, quand `/atelier:use`, `/atelier:move` ou `/atelier:plan` doit pousser une telle branche, alors l'accord est demandé avant le push, une seule fois par branche et par session ; en cas de refus, rien n'est poussé et l'utilisateur reçoit l'avertissement du §2, propre au mode compagnon le cas échéant. Vérifié par revue pour les trois commandes et, pour `/atelier:move`, par deux essais selon le §7, l'un avec refus, l'autre avec accord, consignés dans `review.md`.
- [ ] AC-6 : Étant donné la même session et un projet dont la section Process porte l'autorisation, quand `/atelier:move` pousse la branche du chantier, alors rien n'est demandé. Vérifié par un essai selon le §7, consigné dans `review.md`.
- [ ] AC-7 : Étant donné une session sans restriction de push, quand `/atelier:use`, `/atelier:move` ou `/atelier:plan` pousse, alors leur comportement ne change pas. Vérifié par revue.
- [ ] AC-8 : Étant donné le site, quand il est construit, alors le build réussit ; la page d'installation dit que `/atelier:init` propose l'autorisation et que le relancer après une mise à jour apporte les lignes nouvelles de la section Process ; la page des commandes décrit l'accord de push pour `init`, `use` et `move`. Vérifié par `npm run build` dans `site/` et par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : permission limitée aux branches de chantier ; branche par défaut, push forcé, suppression distante et mode compagnon exclus. Le droit d'écrire sur le remote ne change pas.
- Performance : N/A, du texte seulement.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée traitée.
- Compatibilité : aucune rupture ; un projet qui n'ajoute pas la ligne garde le comportement actuel, et `atelier check-process` la lui signale.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Montage des trois essais d'AC-5 et d'AC-6 (SD6) : un dépôt jetable à remote local, un chantier à déplacer vers une autre branche, `claude -p --plugin-dir ./plugins/atelier` avec la CLI de la branche dans le `PATH`, et la restriction de push donnée par `--append-system-prompt`. La question termine le tour : la réponse se donne en reprenant la session.
1. Sans autorisation, puis refus.
2. Sans autorisation, puis accord.
3. Avec l'autorisation dans la section Process : aucune question attendue.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2027-01-01 : `tdd: no` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
