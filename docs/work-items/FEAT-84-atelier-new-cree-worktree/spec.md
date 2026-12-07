---
id: FEAT-84
type: FEAT
title: /atelier:new crée le worktree du chantier
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-84-atelier-new-cree-worktree
created_at: 2026-12-07
signed_by:
signed_at:
---

# FEAT-84 /atelier:new crée le worktree du chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
La méthode recommande « 1 worktree = 1 branche = 1 chantier = 1 session » (`site/agent/sessions.md`), mais `/atelier:new` ne sait travailler que dans la copie de travail courante : il y crée la branche (`git switch -c`) ou y reste. Ouvrir un chantier dans son propre worktree demande aujourd'hui un savoir-faire manuel, et chacune des deux façons de faire a un défaut (constaté le 2026-12-07 en ouvrant ce chantier depuis Orca) :

- **Worktree d'abord, chantier ensuite** : le worktree reçoit un nom et une branche arbitraires, avant que le chantier n'existe. `/atelier:new` propose alors soit de rester sur cette branche, qui ne suit pas la convention, soit d'en créer une autre, ce qui laisse une branche orpheline et un dossier dont le nom ne correspond plus à rien.
- **Chantier d'abord, dans la copie principale** : `git switch -c` fait quitter `main` à la copie principale, alors que dans ce dépôt c'est elle qui porte le plugin actif (ADR 0008). Pour l'éviter, il faut calculer l'identifiant et le nom de branche à la main (`atelier next-id`, `atelier conventions branch`), créer le worktree, puis y reprendre `/atelier:new`, souvent dans une nouvelle session qui a perdu le contexte de la discussion.

Si on ne fait rien, chaque ouverture de chantier en parallèle repose sur ce contournement manuel, avec une branche hors convention, une copie principale déplacée ou un contexte perdu à la clé.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
À l'ouverture d'un chantier, l'utilisateur peut demander à `/atelier:new` de le créer dans un nouveau worktree. `/atelier:new` calcule alors l'identifiant et la branche comme aujourd'hui, crée le worktree sur cette branche à partir du point de départ habituel (branche par défaut à jour, ou branche d'intégration de l'EPIC parent), y écrit la spec, y rattache le chantier (`atelier use`), puis commite et pousse depuis le worktree. La copie de travail courante n'est pas touchée : elle reste sur sa branche.

La session qui a cadré le chantier continue à le rédiger dans le worktree, sans passage de contexte à une autre session. À la fin, `/atelier:new` indique le chemin du worktree, où mener la suite du chantier.

Le worktree reste un choix : sans la demande de l'utilisateur, `/atelier:new` se comporte comme aujourd'hui.

Hors périmètre :
- La suppression du worktree à la fusion ou à la clôture (`site/agent/sessions.md` : « supprimez le worktree à la fusion »).
- Le lancement d'une nouvelle session ou d'un agent dans le worktree.
- La détection du chantier dans un worktree où le pointeur local manque (FIX à ouvrir, voir §4).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/skills/new/SKILL.md` §3 (création de la branche) et §7 (commit, push) : aujourd'hui `git switch --no-track -c`. Le worktree se crée par `git worktree add -b <branche> <dossier> <point de départ>`, sans suivi de branche distante (même raison que `--no-track`).
- Règle de la CLI (ADR 0002) : le dossier du worktree, son nom et la commande git relèvent d'une commande `atelier` (par exemple `atelier worktree <ID> <slug>`, ou une option de `atelier conventions`), pas du texte de la skill. Logique pure dans `lib/<domaine>.mjs`, lectures et `git` dans `lib/cli/<domaine>.mjs`.
- Pointeur local (ADR 0005) : chaque copie de travail a le sien ; `atelier use` doit être lancé avec le worktree pour dossier courant.
- Mode compagnon (ADR 0016) : un worktree neuf n'est pas configuré (`copyConfigured: false`) ; à traiter (configuration de la copie comme `/atelier:init`, ou refus avec un message).
- Orca : un worktree créé par `git worktree add` apparaît-il dans Orca ? Sinon, faut-il passer par la CLI Orca quand elle est présente, sans en dépendre (aucune dépendance, ADR 0002) ?
- Session : l'outil `EnterWorktree` de Claude Code fait entrer la session dans un worktree ; à défaut, la skill travaille par chemins absolus dans le worktree.
- Course sur `next-id` : le push du brouillon réserve l'identifiant ; inchangé, mais le worktree ne doit être créé qu'après le `git fetch` du §3.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Déclenchement : argument de `/atelier:new`, réglage du projet (`.claude/atelier.json`), question posée par la skill quand on est sur la branche par défaut, ou une combinaison ?
- Emplacement des worktrees : dossier par défaut (frère du dépôt, `../<dépôt>-worktrees/<ID>-<slug>` ?), réglable dans `.claude/atelier.json` ?
- Orca : `git worktree add` seul, ou la CLI Orca quand elle est détectée ?
- Session : la session courante entre-t-elle dans le worktree (`EnterWorktree`) ou reste-t-elle dans la copie principale en écrivant par chemins absolus ?
- Ordre avec le FIX « chantier non détecté dans un worktree » (`isLedOnABranch`, `lib/pointer.mjs`) : le faire avant, ou l'inclure ici ? `atelier use` posant le pointeur, ce chantier n'en dépend pas strictement.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
<!-- Brouillon : critères à préciser une fois les questions ouvertes tranchées. -->
- [ ] AC-1 : Étant donné la copie principale sur la branche par défaut, quand on ouvre un chantier dans un worktree, alors un worktree est créé sur la branche donnée par `atelier conventions branch`, partie de la branche par défaut à jour, sans branche distante suivie, et la copie principale reste sur la branche par défaut sans modification.
- [ ] AC-2 : Étant donné un chantier ouvert dans un worktree, quand on lance `atelier status --json` dans ce worktree, alors le chantier est actif (pointeur posé par `atelier use`) et sa spec porte `branch:` égal à la branche du worktree.
- [ ] AC-3 : Étant donné un chantier dont le parent a une branche d'intégration, quand on l'ouvre dans un worktree, alors le worktree part de cette branche d'intégration, comme le ferait `git switch`.
- [ ] AC-4 : Étant donné un dossier de worktree déjà existant ou une branche déjà prise, quand on demande le worktree, alors rien n'est créé et le message dit pourquoi.
- [ ] AC-5 : Étant donné aucune demande de worktree, quand on lance `/atelier:new`, alors son comportement est inchangé.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le nom du dossier vient de l'identifiant et du slug ; aucun chemin hors du dossier des worktrees (pas de `..` ni de séparateur venant du slug).
- Performance : N/A, une commande git par ouverture de chantier.
- Accessibilité : N/A, pas d'interface.
- Données personnelles : N/A.
- Compatibilité : Windows, macOS, Linux ; git ≥ 2.17 (`git worktree add -b`) ; aucune dépendance (ADR 0002) ; fonctionne sans Orca.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôt jetable avec remote local (comme `test/pointer.test.mjs`) : branche par défaut, un EPIC à branche d'intégration, un dossier de worktree déjà présent.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
