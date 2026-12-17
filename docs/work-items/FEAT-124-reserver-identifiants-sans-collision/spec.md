---
id: FEAT-124
type: FEAT
title: Réserver identifiants et numéros d'ADR sans collision entre développeurs
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full        # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/wonderful-cerf-wgd18m
created_at: 2026-12-17
signed_by:
signed_at:
---

# FEAT-124 Réserver identifiants et numéros d'ADR sans collision entre développeurs

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le numéro d'un chantier (`atelier next-id`) et celui d'un ADR (`atelier adr new`) sont le plus grand numéro visible plus un. « Visible » veut dire : dans l'arbre courant, les commits et les branches récupérés. Deux développeurs qui numérotent dans le même intervalle obtiennent le même numéro.

- Chantier : `/atelier:new` récupère le remote avant `next-id`, mais ne pousse le commit `spec draft`, qui réserve l'identifiant, qu'au §7, après tout le cadrage (souvent plus d'une heure). Pendant ce temps, l'identifiant n'est visible que localement.
- ADR : `/atelier:plan` réserve par un push dès la création (ADR 0047, FIX-113), mais rien ne vérifie qu'un autre n'a pas poussé le même numéro dans les secondes qui séparent la récupération du push.
- Dans les deux cas, une collision n'est découverte que tard (incohérences de `/atelier:list`, acceptation de l'ADR, fusion) et se corrige à la main, quand des documents citent déjà le numéro. Collisions déjà vécues : FIX-42 / FEAT-43, ADR 0032 de FEAT-107 / FEAT-89.

Ce dépôt a plus de 120 chantiers avec un seul développeur ; sur un projet à plusieurs développeurs, la fréquence des collisions croît avec le nombre de chantiers ouverts en parallèle.

Une source de numéros centrale et atomique (une ref git dédiée, `refs/atelier/...`, créée par `git push --force-with-lease=<ref>:`) a été écartée : une session cloud ne peut pousser que sa propre branche (push de la ref et création par l'API GitHub refusés, HTTP 403, essayé le 2026-12-17), et deux systèmes de réservation pourraient diverger.


## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Même source de vérité qu'aujourd'hui (dossiers, sujets de commit et branches du remote), avec un protocole optimiste : réserver aussitôt, vérifier, lâcher en cas de conflit.

**Chantier** (`/atelier:new`) :
1. Récupérer le remote, puis `atelier next-id` (inchangé).
2. Réserver aussitôt : la spec squelette (template rempli, `atelier use` fait) est commitée (`spec draft`) et poussée dès la fin du §3, avant le cadrage. Les commits suivants complètent la spec.
3. Vérifier : récupérer de nouveau le remote, puis demander à la CLI si une autre référence porte le même identifiant.
4. Si oui, lâcher : prendre un nouvel identifiant (retour en 1 après un délai aléatoire), renommer le dossier et la branche du chantier, retirer la réservation abandonnée qui peut l'être, puis réserver et vérifier de nouveau.

**ADR** (recette de `/atelier:plan` §5 étape 4, utilisée aussi par `/atelier:new` et à tout moment du chantier) : même vérification après le push de réservation, même règle.

**Règle** : un porteur qui voit un autre porteur du même numéro le lâche, toujours. Deux porteurs ne peuvent donc pas garder le même numéro : celui qui garde n'a vu personne, l'autre a poussé après et le verra. Si les deux lâchent (pushs quasi simultanés), chacun réessaie après un délai aléatoire.

Le commit qui réserve porte nativement l'auteur, la date, le numéro et le titre : aucun registre de plus.

Hors périmètre :
- un compteur central ou un service externe (ref git dédiée, numéros d'un outil de tickets) ;
- la réécriture de l'historique : en cloud, le commit de réservation d'un numéro lâché reste sur la branche de session, et le numéro devient un trou ;
- la correction des collisions déjà présentes dans un dépôt ;
- les numéros réservés sans remote ou avec un push refusé : pas de garantie, comme aujourd'hui, mais signalé.


## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/identifiers.mjs` : fonction pure qui, à partir des identifiants portés par chaque référence (nom de branche, sujets de commit, dossiers), rend les autres porteurs d'un identifiant ; même chose pour un numéro d'ADR (`lib/adr.mjs`).
- Un porteur n'est retenu que hors de la branche courante et de sa branche distante, et sur des commits qui ne sont pas ancêtres de `HEAD` : une branche partie de la branche courante après la réservation ne compte pas.
- `lib/cli/identifiers.mjs`, `lib/cli/adr.mjs` : commandes de vérification (par exemple `atelier next-id --check <ID>`, `atelier adr check-number NNNN`) qui lisent git ; la récupération du remote et les pushs restent dans la skill (ADR 0026, ADR 0047 : la CLI ne lance pas les commandes git qui agissent).
- `skills/new/SKILL.md` (§3 et §7), `skills/plan/SKILL.md` (§5 étape 4), et les skills qui renvoient à cette recette.
- ADR 0047 à remplacer : il dit qu'un ADR réservé ne se supprime jamais et décrit la réservation des identifiants de chantier par `/atelier:new`.
- Site : page de la méthode qui décrit la numérotation.


## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Un ADR réservé puis lâché dans la foulée (vide, sans citation) : supprimé, en exception à « un ADR réservé ne se supprime jamais » (ADR 0047), ou rejeté sous son numéro, ce qui laisse deux ADR du même numéro ?
- En local, la branche lâchée (`feat/FEAT-124-x`, déjà poussée) : supprimée sur le remote par la skill, sur accord de l'utilisateur ?
- Nombre maximal de tentatives avant d'abandonner et de laisser l'utilisateur trancher, et bornes du délai aléatoire.


## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier neuf dans un projet avec remote, quand `/atelier:new` a choisi l'identifiant et écrit la spec squelette, alors le commit `spec draft` est poussé avant toute question de cadrage (vérifié par revue de `skills/new/SKILL.md`).
- [ ] AC-2 : Étant donné deux clones d'un même dépôt nu, et dans le clone B une branche poussée qui porte FEAT-7 (nom, sujet de commit ou dossier), quand le clone A, qui a réservé FEAT-7 sur sa branche puis récupéré le remote, lance la vérification, alors elle signale FEAT-7 comme porté ailleurs et nomme la branche de B.
- [ ] AC-3 : Étant donné la même situation sans autre porteur, quand A lance la vérification, alors elle répond que FEAT-7 n'est porté que par la branche de A (et sa distante).
- [ ] AC-4 : Étant donné une branche C partie de la branche de A après sa réservation, quand A lance la vérification, alors C n'est pas un porteur (ses commits `[FEAT-7]` sont ancêtres de `HEAD`).
- [ ] AC-5 : Étant donné un ADR NNNN réservé sur la branche de A et un ADR NNNN sur une branche poussée de B, quand A lance la vérification du numéro, alors elle signale NNNN comme porté ailleurs ; sans autre porteur, elle répond qu'il est libre.
- [ ] AC-6 : Étant donné une vérification qui signale un autre porteur, quand la skill applique la règle, alors elle lâche le numéro, attend un délai aléatoire, renumérote (dossier, `id:`, titre de la spec, branche si elle porte le numéro), réserve et vérifie de nouveau, jusqu'au nombre maximal de tentatives, puis s'arrête et rend la main à l'utilisateur (vérifié par revue des skills).
- [ ] AC-7 : Étant donné un projet sans remote, un HEAD détaché ou un push refusé, quand la réservation n'a pas lieu, alors la skill dit que le numéro n'est pas réservé et ne lance pas la vérification (vérifié par revue des skills).
- [ ] AC-8 : Étant donné une session cloud (branche imposée `claude/...`), quand un chantier est ouvert, alors la réservation et la vérification portent sur la branche de session, sans push vers une autre branche ni vers `main` (vérifié par revue des skills).


## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, aucun droit nouveau ; les pushs sont ceux d'aujourd'hui, sur la branche du chantier.
- Performance : une récupération du remote de plus par numéro réservé, plus la lecture des références déjà faite par `next-id` ; négligeable devant le cadrage.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur du commit de réservation, déjà enregistré par git aujourd'hui ; rien de nouveau.
- Compatibilité : aucun format lu par atelier ne change (ADR 0037) ; Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Deux clones d'un même dépôt nu, comme dans les tests de FIX-113.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
