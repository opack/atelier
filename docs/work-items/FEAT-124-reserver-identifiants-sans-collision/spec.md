---
id: FEAT-124
type: FEAT
title: Réserver identifiants et numéros d'ADR sans collision entre développeurs
status: draft
tdd: yes
supervision: full        # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/wonderful-cerf-wgd18m
created_at: 2026-12-17
signed_by:
signed_at:
spec_reviewed_at: 2026-12-17
---

# FEAT-124 Réserver identifiants et numéros d'ADR sans collision entre développeurs

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le numéro d'un chantier (`atelier next-id`) et celui d'un ADR (`atelier adr new`) sont le plus grand numéro visible plus un. « Visible » veut dire : dans l'arbre courant, les commits et les branches récupérés. Deux développeurs qui numérotent dans le même intervalle obtiennent le même numéro.

- Chantier : `/atelier:new` récupère le remote avant `next-id`, mais ne pousse le commit `spec draft`, qui réserve l'identifiant, qu'au §7, après tout le cadrage (souvent plus d'une heure). Pendant ce temps, l'identifiant n'est visible que localement.
- ADR : `/atelier:plan` réserve par un push dès la création (ADR 0047, FIX-113), mais rien ne vérifie qu'un autre n'a pas poussé le même numéro dans les secondes qui séparent la récupération du push.
- Dans les deux cas, une collision n'est découverte que tard (incohérences de `/atelier:list`, acceptation de l'ADR, fusion) et se corrige à la main, quand des documents citent déjà le numéro. Collision déjà vécue : l'ADR 0032, pris à la fois par FEAT-107 et FEAT-89 (ADR 0047).

Ce dépôt a plus de 120 chantiers avec un seul développeur ; sur un projet à plusieurs développeurs, la fréquence des collisions croît avec le nombre de chantiers ouverts en parallèle.

Une source de numéros centrale et atomique (une ref git dédiée, `refs/atelier/...`, créée par `git push --force-with-lease=<ref>:`) a été écartée : une session cloud ne peut pousser que sa propre branche (push de la ref et création par l'API GitHub refusés, HTTP 403, essayé le 2026-12-17), et deux systèmes de réservation pourraient diverger.


## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Même source de vérité qu'aujourd'hui (sujets de commit et noms de branche du remote, dossiers de l'arbre courant, et pour les ADR leurs fichiers), avec un protocole optimiste : réserver aussitôt, vérifier, lâcher en cas de conflit. Le conflit porte sur le **numéro**, quel que soit le préfixe : le compteur est commun à tous les types (FEAT-7 et FIX-7 sont en conflit).

**Chantier** (`/atelier:new`) :
1. Poser d'abord toutes les questions du §3 (type, parent EPIC, rester sur la branche courante ou en créer une) et récupérer le remote de la branche de départ. Plus aucune interaction jusqu'à la fin de l'étape 4.
2. Récupérer le remote, puis `atelier next-id`.
3. Réserver par un **commit vide** dont le sujet porte l'identifiant, poussé aussitôt : en local, sur une branche de réservation nommée selon la convention de branche et créée pour l'occasion ; sur une branche gardée (par exemple `claude/...` en cloud), sur cette branche.
4. Vérifier : récupérer de nouveau le remote, puis demander à la CLI si une autre branche porte le même numéro. Si oui, lâcher : en local, supprimer la branche de réservation, localement et sur le remote (elle ne contient que le commit vide de ce passage) ; sur une branche gardée, rien à défaire, le commit vide reste et le numéro devient un trou. Puis attendre le délai rendu par la CLI et reprendre en 2. Trois tentatives au plus, puis la skill s'arrête, dit quels numéros ont été lâchés et quelles branches les portent, et l'utilisateur choisit : réessayer ou fournir un identifiant.
5. Une fois le numéro gagné seulement : dossier, spec, `atelier use`, puis cadrage. Rien n'est jamais renommé.

Un identifiant fourni par l'utilisateur est réservé et vérifié de même, mais jamais lâché automatiquement : un conflit est signalé et l'utilisateur tranche.

**ADR** (recette de `/atelier:plan` §5 étape 4, utilisée aussi par `/atelier:new` et à tout moment du chantier) : le fichier de l'ADR tel que créé réserve le numéro, comme aujourd'hui ; après son push, même vérification et même règle. Un ADR lâché, encore vide, est supprimé et recréé sous un numéro libre (la recréation que permet l'ADR 0014). La règle de porteur est celle qu'applique déjà l'acceptation (`adr accept --check`) : pas de seconde définition.

**Compagnon** : la réservation et la vérification ont lieu dans le compagnon, comme `next-id` et la numérotation des ADR.

**Règle** : un porteur qui voit un autre porteur du même numéro le lâche, toujours. Deux porteurs ne peuvent donc pas garder le même numéro : celui qui garde n'a vu personne, l'autre a poussé après et le verra. Si les deux lâchent, chacun réessaie après un délai aléatoire tiré par la CLI.

Le commit qui réserve porte nativement l'auteur, la date et le numéro : aucun registre de plus.

Hors périmètre :
- un compteur central ou un service externe (ref git dédiée, numéros d'un outil de tickets) ;
- la réécriture de l'historique : en cloud, le commit vide d'un numéro lâché reste sur la branche de session ;
- la correction des collisions déjà présentes dans un dépôt ;
- les clones qui ne récupèrent pas toutes les branches du remote (refspec restreint) : la vérification n'y voit pas les autres, limite documentée sur le site ;
- les numéros non réservés (sans remote, HEAD détaché, push refusé, ou convention qui ne porte pas l'identifiant, `reserves-id` = non) : pas de garantie, comme aujourd'hui, mais signalé.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/identifiers.mjs` : fonction pure qui, à partir des numéros portés par chaque branche (nom, sujets de commit non ancêtres de `HEAD`), rend les autres porteurs d'un numéro, hors de la branche courante, de sa branche distante et des branches dont la pointe contient `HEAD` ; et tirage du délai (1 à 5 secondes). Mêmes sources que `next-id`, sans les dossiers (la réservation ne crée plus de dossier).
- `lib/adr.mjs` : réutiliser `conflictingAdrPaths` (règle de l'acceptation).
- `lib/cli/identifiers.mjs`, `lib/cli/adr.mjs` : commandes de vérification avec `--json` (verdict, porteurs, délai à attendre) et code de sortie ; la branche distante est calculée par la CLI (upstream sur le remote de la règle, sinon `<remote>/<branche>`, ADR 0028). La récupération du remote, les commits et les pushs restent dans la skill (ADR 0026).
- La CLI rend aussi les arguments de suppression de la branche de réservation lâchée (locale et distante), et refuse toute autre branche : branche par défaut, branche d'intégration, branche qui contient autre chose que le commit vide de réservation.
- `commit-docs` doit savoir commiter la suppression d'un ADR lâché (à vérifier au plan : il accepte déjà un chemin présent dans l'index).
- `skills/new/SKILL.md` (§3, §7), `skills/plan/SKILL.md` (§5 étape 4), `skills/adr/SKILL.md` et les skills qui renvoient à la recette.
- ADR 0053 proposé, qui remplace l'ADR 0047.
- Site : page de la méthode qui décrit la numérotation.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées le 2026-12-17, voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier neuf dans un projet avec remote, quand `/atelier:new` numérote, alors toutes les questions du §3 sont posées avant `next-id`, et le commit vide de réservation est poussé sans interaction entre `next-id` et la vérification ; le dossier et la spec ne sont créés qu'après une vérification sans autre porteur (vérifié par revue de `skills/new/SKILL.md`).
- [ ] AC-2 : Étant donné deux clones d'un même dépôt nu, et dans le clone B une branche poussée qui porte FEAT-7 (dans son nom, ou dans le sujet d'un commit), quand le clone A, qui a réservé FEAT-7 sur sa branche puis récupéré le remote, lance la vérification, alors elle répond « porté ailleurs » et nomme la branche de B.
- [ ] AC-3 : Étant donné le clone A qui a réservé FEAT-7 et une branche poussée de B qui porte FIX-7, quand A lance la vérification, alors elle répond « porté ailleurs » : le conflit porte sur le numéro.
- [ ] AC-4 : Étant donné le clone A seul porteur de FEAT-7 (sa branche et sa branche distante, y compris une distante de nom différent), quand A lance la vérification, alors elle répond « libre ».
- [ ] AC-5 : Étant donné une branche C partie de la branche de A après sa réservation (nom qui porte FEAT-7 compris), quand A lance la vérification, alors C n'est pas un porteur.
- [ ] AC-6 : Étant donné un ADR NNNN réservé sur la branche de A et un ADR NNNN sur une branche poussée de B, quand A lance la vérification du numéro, alors elle répond « porté ailleurs », avec la même règle que `adr accept --check` ; sans autre porteur, « libre ».
- [ ] AC-7 : Étant donné une vérification « porté ailleurs », quand la CLI rend les arguments de suppression de la branche de réservation, alors ils ne visent que cette branche, et elle refuse la branche par défaut, une branche d'intégration ou une branche qui contient d'autres commits que la réservation.
- [ ] AC-8 : Étant donné deux vérifications successives « porté ailleurs », quand la CLI rend le délai à attendre, alors il est compris entre 1 et 5 secondes et tiré au hasard par la CLI.
- [ ] AC-9 : Étant donné une vérification « porté ailleurs », quand la skill applique la règle, alors elle lâche le numéro (suppression de la branche de réservation en local, rien en cloud ; ADR vide supprimé et recréé pour un ADR), attend le délai et recommence, trois tentatives au plus, puis s'arrête en nommant les numéros lâchés et les branches qui les portent et propose de réessayer ou de fournir un identifiant (vérifié par revue des skills).
- [ ] AC-10 : Étant donné un identifiant fourni par l'utilisateur et porté ailleurs, quand la skill vérifie, alors elle signale le conflit sans lâcher l'identifiant (vérifié par revue de `skills/new/SKILL.md`).
- [ ] AC-11 : Étant donné un projet sans remote, un HEAD détaché, un push refusé ou `reserves-id` = non, quand la réservation n'a pas lieu, alors la skill dit que le numéro n'est pas réservé et ne lance pas la vérification (vérifié par revue des skills).
- [ ] AC-12 : Étant donné une session cloud (branche imposée `claude/...`), quand un chantier est ouvert, alors la réservation et la vérification portent sur la branche de session, sans push vers une autre branche ni vers `main` (vérifié par revue des skills).
- [ ] AC-13 : Étant donné un projet en compagnon, quand un chantier ou un ADR est numéroté, alors la réservation et la vérification ont lieu dans le compagnon (vérifié par un test de la commande de vérification dans un compagnon et par revue des skills).
- [ ] AC-14 : Étant donné le chantier livré, quand on relit le site et les skills qui renvoient à la recette de création d'un ADR, alors la page de la numérotation décrit le protocole et la limite des clones à refspec restreint, et aucune skill ne décrit l'ancienne recette (vérifié par revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : action nouvelle, la suppression d'une branche distante : limitée à la branche de réservation lâchée par ce passage, qui ne contient que son commit vide ; la CLI refuse toute autre branche (AC-7).
- Performance : une récupération du remote de plus par numéro réservé, et la lecture des branches et des sujets de commit hors ancêtres de `HEAD` (déjà bornée à 5000 sujets par `next-id`) ; négligeable devant le cadrage.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur du commit de réservation, déjà enregistré par git aujourd'hui ; rien de nouveau.
- Compatibilité : aucun format lu par atelier ne change (ADR 0037) ; Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Deux clones d'un même dépôt nu, comme dans les tests de FIX-113.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
