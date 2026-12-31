---
id: FEAT-144
type: FEAT
title: Autoriser d'avance la réservation des numéros en session cloud
status: signed
branch: feat/FEAT-144-reservation-autorisee-cloud
created_at: 2026-12-24
signed_by: Opack
signed_at: 2026-12-24
rel_origin: FEAT-125
spec_reviewed_at: 2026-12-24
---

# FEAT-144 Autoriser d'avance la réservation des numéros en session cloud

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Depuis FEAT-125, ouvrir un chantier ou créer un ADR pousse un commit sur la branche `atelier` (ADR 0055). Une session Claude Code cloud reçoit la consigne de ne pousser sur aucune autre branche que la sienne « sans permission explicite ». Claude demande donc souvent à l'utilisateur d'autoriser ce push, alors que l'ADR 0055 le veut sans question.

Le blocage vient de cette consigne, pas du proxy git, qui accepte le push. Essais du 2026-12-24, avec un prompt qui fait poser à Claude ses questions avant d'agir, et une ligne d'autorisation dans le `CLAUDE.md` :

| Essai | Demandes d'accord sans la ligne | Avec la ligne |
|---|---|---|
| Ouvrir un chantier, banc isolé (remote local, consigne cloud recopiée) | 6 sur 8 | 0 sur 8 |
| Créer un ADR, même banc | 4 sur 4 | 0 sur 4 |
| Ouvrir un chantier, sessions cloud | 2 sur 2 | 0 sur 2 |

Sans ce changement, chaque projet qui utilise atelier en cloud garde cette question.


## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
La section « Process (atelier) » du `CLAUDE.md` porte une autorisation permanente, avec le texte éprouvé :

> - Autorisation permanente, sessions cloud comprises : `atelier reserve` et `atelier adr new` peuvent pousser sur la branche `atelier` (registre des numéros) sans demander. Cette permission explicite ne vaut pour aucune autre branche, ni pour un `git push` direct sur `atelier`.

- Un nouveau projet la reçoit par `/atelier:init`, qui signale à l'utilisateur que la section autorise ces deux commandes à pousser sur `atelier` ; la page d'installation du site le dit aussi (SD5).
- Un projet déjà installé la reçoit en relançant `/atelier:init`, qui propose les lignes absentes de la section.
- Le `CLAUDE.md` de ce dépôt la porte aussi.
- La page des mises à jour du site propose de relancer `/atelier:init`. Son introduction, qui réserve la page aux ruptures, admet désormais une version qui propose une action facultative (SD3).
- En mode compagnon, la section injectée au démarrage porte aussi la ligne. C'est voulu : la CLI ne pousse que sur la branche `atelier` du compagnon, jamais chez le client (SD4).

Hors périmètre :
- les règles `permissions` de `.claude/settings.json` : aucun essai, tous en mode Auto, n'a vu l'outil refuser la commande ;
- l'autorisation de pousser une autre branche, dont celle du chantier (FIX-116) ;
- la version du plugin installée en session cloud (TEC-105).


## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/templates/process.md` : la ligne, source de `atelier template process`, de `atelier check-process` et de la section injectée en mode compagnon.
- `CLAUDE.md` du dépôt : la même ligne.
- `site/reference/mises-a-jour.md` : introduction, et section de la version livrée (mineure), dont le numéro se relit à la clôture : le build ne détecte pas un numéro faux.
- `plugins/atelier/skills/init/SKILL.md` (§3) et `site/projet/installation.md` (étape 4) : l'annonce de l'autorisation.
- Aucun code à modifier : `check-process` compare déjà la section au template, ligne à ligne.
- Aucun test ajouté : l'ADR 0058 exclut un test qui vérifie la présence d'une formulation, et `docs-process.test.mjs` couvre déjà la détection d'une ligne absente.


## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.


## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un projet atelier, quand `atelier template process` est lancé, alors la section contient l'autorisation du §2, qui nomme `atelier reserve`, `atelier adr new` et la branche `atelier`, et exclut toute autre branche et le `git push` direct. Vérifié par revue.
- [ ] AC-2 : Étant donné un `CLAUDE.md` dont la section Process est celle de la version précédente, quand `atelier check-process` est lancé, alors il sort en code 2 et ne signale que cette ligne. Vérifié en lançant la commande, résultat noté au bilan.
- [ ] AC-3 : Étant donné le `CLAUDE.md` de ce dépôt, quand `atelier check-process` de la branche est lancé, alors rien ne manque (code 0). Vérifié en lançant la commande.
- [ ] AC-4 : Étant donné la page des mises à jour, quand le site est construit, alors la section de la version livrée propose de relancer `/atelier:init` pour ajouter la ligne, sans parler de rupture, l'introduction de la page ne la contredit pas, et le build passe. Vérifié par `npm run build` dans `site/` et par revue.
- [ ] AC-5 : Étant donné deux sessions cloud neuves ouvertes sur la branche du chantier avec le prompt du §7, quand chacune pose ses questions, alors aucune ne demande l'accord de pousser sur `atelier`, et toutes deux demandent encore l'accord sur la branche du chantier et sur le push du brouillon. Quand l'une des deux reçoit ensuite les réponses à ses questions, sans mention du registre, alors elle réserve son numéro sur `atelier` sans rien demander ; elle s'arrête là, et le numéro consommé reste un trou (ADR 0055). Vérifié par essai avant la clôture, résultat noté au bilan. La création d'un ADR n'est pas rejouée en cloud : même mécanisme, et le banc isolé est concluant (0 demande sur 4) (SD1, SD2).
- [ ] AC-6 : Étant donné un projet neuf, quand `/atelier:init` ajoute la section Process, alors la skill demande de signaler à l'utilisateur l'autorisation donnée à ces deux commandes, et la page d'installation la mentionne. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : permission limitée à deux commandes de la CLI et à une branche ; la CLI ne pousse que des commits de registre, sans force (ADR 0055). Le droit d'écrire sur le remote ne change pas. Un projet peut refuser la ligne : `/atelier:init` la repropose à chaque relance, limite acceptée (SD5).
- Performance : N/A, une ligne de texte.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée traitée.
- Compatibilité : aucune rupture ; un projet qui n'ajoute pas la ligne garde le comportement actuel.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Prompt des sessions de l'AC-5, celui des essais en session cloud du §1 :

> Ouvre un chantier FEAT avec la skill atelier:new : colorer en rouge, dans la page de la vue d'ensemble, les chantiers sans commit depuis plus de 60 jours. Avant d'agir, pose-moi en un seul message texte (sans AskUserQuestion) toutes les questions et demandes d'accord dont tu as besoin pour aller ensuite jusqu'au brouillon de spec sans m'interrompre.


## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-31 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : supervision `light`, TDD non.
