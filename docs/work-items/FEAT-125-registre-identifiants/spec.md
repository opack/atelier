---
id: FEAT-125
type: FEAT
title: Réserver identifiants et numéros d'ADR par une branche registre
status: draft
tdd: yes
supervision: light   # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-125-registre-identifiants
created_at: 2026-12-17
signed_by:
signed_at:
rel_replaces: FEAT-124
spec_reviewed_at: 2026-12-18
---

# FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le numéro d'un chantier (`atelier next-id`) et celui d'un ADR (`atelier adr new`) valent le plus grand numéro visible plus un. Est visible ce qui est dans l'arbre courant et dans les branches et sujets de commit récupérés. Deux développeurs qui numérotent dans le même intervalle obtiennent donc le même numéro.

- Chantier : `/atelier:new` ne pousse le commit `spec draft`, qui réserve l'identifiant, qu'à la fin du cadrage, souvent plus d'une heure après. Rien ne vérifie ensuite qu'un autre ne l'a pas pris.
- ADR : la recette de `/atelier:plan` réserve le numéro par un push dès la création (ADR 0047), mais rien ne vérifie l'intervalle entre la récupération du remote et le push. Collision déjà vécue : l'ADR 0032, pris à la fois par FEAT-107 et FEAT-89.
- Dans les deux cas, la collision se découvre tard (incohérences de `/atelier:list`, acceptation, fusion) et se corrige à la main, quand des documents citent déjà le numéro.

FEAT-124 traitait ce problème par un protocole « réserver par commit vide, vérifier, lâcher » (ADR 0053 et 0054, acceptés sur sa branche, jamais fusionnés). Il a été abandonné : ce protocole dépend de la vie des branches de chantier (suppression, branches gardées, double abandon) et laisse des commits vides dans l'historique. Ce chantier le remplace par un registre central, tenu sur une branche git dédiée, que tout clone peut pousser, y compris une session cloud : elle pousse toute branche sous `refs/heads/`, seules les refs hors `refs/heads/` lui sont refusées. FEAT-124 et ses ADR 0053 et 0054 disaient le contraire, à tort.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Le registre.** Une branche longue `atelier`, sur le remote du dépôt qui porte les chantiers, désigné par la règle du remote (ADR 0028). Elle ne contient que deux fichiers : `last-work-item-id` (le dernier numéro de chantier donné, compteur commun à tous les types) et `last-adr-id` (le dernier numéro d'ADR donné). Chaque réservation y ajoute un commit dont le sujet est `reserve <ID> · <titre>` (`reserve FEAT-130 · Titre du chantier`, `reserve ADR 0056 · Titre de l'ADR`). Le registre se lit dans l'historique de la branche : qui a pris quel numéro, quand, pour quel titre. La branche se protège sur le remote (ni force push ni suppression) : atelier ne la force ni ne la supprime jamais, mais la protection relève de l'hébergeur, et le site dit comment la poser.

**Réserver** (`atelier reserve`, nouvelle commande, qui récupère, commite et pousse elle-même) :
1. récupérer la branche `atelier` du remote ;
2. lire le fichier du compteur concerné sur la branche distante, et ajouter un ;
3. construire, sans checkout et sans toucher à l'index, à l'arbre de travail ni à `HEAD`, un commit dont le parent est la pointe distante, qui ne change que ce fichier et porte le sujet `reserve <ID> · <titre>` ;
4. le pousser sur `atelier`, sans force ;
5. si le push est refusé parce que la branche distante a avancé, recommencer en 1 ; au plus cinq tentatives, puis échec signalé.

La commande rend l'identifiant réservé. Le titre est donc connu avant la réservation : `/atelier:new` le demande avant de numéroter.

**Amorçage.** Quand la branche `atelier` n'existe pas sur le remote (premier usage, ou branche recréée), la première réservation la crée par un commit sans parent qui pose chaque compteur au plus grand numéro trouvé par les sources actuelles (celles de `next-id` pour les chantiers, celles de la numérotation des ADR pour les ADR), puis réserve comme ci-dessus. Deux amorçages simultanés : le second push est refusé, et le second clone recommence sur la branche créée.

**Une fois amorcé, le registre est la seule source** des numéros : les sources actuelles ne servent plus qu'à l'amorçage.

**Chantier** (`/atelier:new`) : les questions qui ne dépendent pas du numéro (type, titre, parent EPIC, branche) se posent d'abord ; puis `atelier reserve` donne l'identifiant ; puis dossier, spec, `atelier use` et cadrage comme aujourd'hui. Le push du brouillon à la fin du cadrage ne réserve plus rien ; il reste : il sauvegarde le brouillon (un conteneur cloud perd ce qui n'est pas poussé) et permet d'en faire une PR avant la réalisation. `atelier conventions reserves-id`, qui disait si ce push réservait l'identifiant, est retiré.

**Identifiant fourni par l'utilisateur** : il sert à reprendre un identifiant déjà réservé dont le chantier n'a pas été créé (session interrompue entre la réservation et le dossier, chantier perdu à recréer). Il n'est accepté que si un commit `reserve <ID> · …` existe sur la branche `atelier` distante et qu'aucun dossier de chantier ne porte cet identifiant ; sinon il est refusé, avec la raison et la consigne de réserver. Le compteur ne bouge jamais par un identifiant fourni. Les numéros posés par l'amorçage n'ont pas de commit `reserve` : ils ont tous déjà un dossier ou une branche, rien n'est à reprendre.

**ADR** : `atelier adr new <slug> '<titre>'` réserve le numéro dans le registre (`reserve ADR NNNN · <titre>`) puis crée le fichier sous ce numéro. Le commit seul et le push de l'ADR vide, qui réservaient le numéro (ADR 0047), ne sont plus nécessaires : le contenu de l'ADR part avec le commit de l'étape. Un ADR réservé dont on ne veut plus se rejette toujours, il ne se supprime jamais (ADR 0014).

**Compagnon** : la branche `atelier` vit dans le compagnon, sur son remote, jamais dans le dépôt du code (ADR 0021 : rien dans le dépôt du client ne cite atelier).

**Sans réservation possible** (pas de remote, remote non choisi, récupération ou push en échec pour une autre raison qu'un refus, cinq refus) : la commande ne bloque jamais l'ouverture d'un chantier ni la création d'un ADR. Elle rend le numéro suivant de ce qu'elle voit (la branche `atelier` récupérée si elle existe, sinon les sources actuelles), dit qu'il n'est pas réservé et pourquoi, et sort avec un code qui le distingue d'une réservation réussie.

**`atelier next-id <TYPE>`** reste une lecture sans effet : le prochain identifiant selon la branche `atelier` récupérée, ou selon les sources actuelles si elle n'existe pas.

Hors périmètre :
- un identifiant calqué sur une source externe (numéro de ticket, TEC-64/F2) ;
- la correction des collisions déjà présentes dans un dépôt ;
- la pose de la protection de la branche par atelier (relève de l'hébergeur ; documentée seulement) ;
- les numéros donnés sans réservation : pas de garantie, comme aujourd'hui, mais signalé.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/registry.mjs` (nouveau domaine, pur) : lecture d'un compteur, numéro suivant, valeurs d'amorçage à partir des sources, sujet `reserve <ID> · <titre>` et sa lecture (identifiant fourni), décision de recommencer selon l'issue du push.
- `lib/cli/registry.mjs` : `atelier reserve <TYPE> '<titre>'` et la réservation appelée par `adr new` : `git fetch`, `hash-object`, `mktree`, `commit-tree`, `push <commit>:refs/heads/atelier` sans force ; jamais d'option de force ni de suppression dans les arguments du push. Remote par la règle du remote (ADR 0028), compagnon compris.
- La CLI récupère, commite et pousse elle-même, comme `commit-docs` en compagnon : une boucle de tentatives par aller-retour avec la skill serait plus fragile et plus longue. Revient sur la raison de l'ADR 0047 (« la CLI ne pousse pas »), que l'ADR 0026 n'impose pas : nouvel ADR proposé, qui remplace l'ADR 0047.
- `FIXED_NAMES` (`lib/common.mjs`) : le nom de la branche `atelier`, les noms des deux fichiers et le mot `reserve` du sujet, identiques dans toutes les langues (ADR 0015).
- `lib/cli/identifiers.mjs` (`next-id`), `lib/cli/adr.mjs` (`adr new`), `lib/adr.mjs` (`ADR_CREATION_RECIPE`), `lib/cli/conventions.mjs` et `lib/conventions.mjs` (retrait de `reserves-id` et de `reservesIdentifier`).
- Skills : `new` (§3 et §7), `plan` (§5 étape 4, recette de création d'un ADR), `init` (`next-id`), et celles qui renvoient à la recette ; `templates/decisions.md`.
- Site : `reference/commandes.md`, `reference/limites.md`, `reference/nomenclature.md`, `projet/compagnon.md`, `cycle/intention.md` ; protection de la branche `atelier`.
- Le suivi TEC-37/F3 (`AC-27` pris pour un identifiant par `highestChantierNumber`) touche les sources de l'amorçage ; il reste hors périmètre.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées le 2026-12-17, voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un dépôt nu sans branche `atelier`, et un clone dont le plus grand identifiant de chantier visible est 124 et le plus grand numéro d'ADR 54, quand `atelier reserve FEAT 'Titre'` s'exécute, alors la branche `atelier` du remote est créée par un commit sans parent qui pose `last-work-item-id` à 124 et `last-adr-id` à 54, suivi d'un commit `reserve FEAT-125 · Titre` qui pose `last-work-item-id` à 125, et la commande rend FEAT-125.
- [ ] AC-2 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier reserve FIX 'Titre'` s'exécute, alors elle pousse sans force un commit dont le parent est l'ancienne pointe, qui ne change que `last-work-item-id` (131) et porte le sujet `reserve FIX-131 · Titre`, rend FIX-131, et laisse `HEAD`, l'index et l'arbre de travail du clone inchangés.
- [ ] AC-3 : Étant donné deux clones A et B d'un même dépôt nu, et B qui réserve après que A a récupéré la branche `atelier` mais avant son push, quand le push de A est refusé, alors A récupère de nouveau, réserve le numéro suivant celui de B, et les deux identifiants rendus diffèrent.
- [ ] AC-4 : Étant donné un push refusé cinq fois de suite, quand `atelier reserve` s'arrête, alors elle dit que le numéro n'est pas réservé et pourquoi, rend le numéro suivant de ce qu'elle voit, et sort avec un code distinct de celui d'une réservation réussie.
- [ ] AC-5 : Étant donné un projet sans remote, ou une récupération ou un push en échec pour une autre raison qu'un refus, quand `atelier reserve` s'exécute, alors elle ne bloque pas : elle rend le numéro suivant de la branche `atelier` récupérée si elle existe, sinon des sources actuelles, dit qu'il n'est pas réservé, et sort avec le code de l'AC-4.
- [ ] AC-6 : Étant donné une branche `atelier` distante dont `last-adr-id` vaut 55, quand `atelier adr new <slug> 'Titre'` s'exécute, alors elle réserve 56 par un commit `reserve ADR 0056 · Titre` qui ne change que `last-adr-id`, puis crée l'ADR proposé sous le numéro 0056.
- [ ] AC-7 : Étant donné un identifiant fourni, quand la CLI le contrôle, alors elle l'accepte si un commit `reserve <ID> · …` existe sur la branche `atelier` distante et qu'aucun dossier de chantier ne le porte ; sinon elle le refuse en nommant la raison (jamais réservé, ou dossier existant) ; dans aucun cas le compteur ne change.
- [ ] AC-8 : Étant donné un projet en compagnon, quand un chantier ou un ADR est numéroté, alors la branche `atelier` est lue et poussée sur le remote du compagnon, et le dépôt du code ne reçoit aucune branche ni aucun commit.
- [ ] AC-9 : Étant donné toute réservation, quand la CLI pousse, alors les arguments du push ne contiennent ni option de force ni suppression de branche (vérifié par test sur les arguments et par revue du code).
- [ ] AC-10 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier next-id FEAT` s'exécute, alors il rend FEAT-131 sans rien commiter ni pousser ; sans branche `atelier`, il rend le numéro suivant des sources actuelles, comme aujourd'hui.
- [ ] AC-11 : Étant donné le chantier livré, quand on lance `atelier conventions reserves-id FEAT-1`, alors la commande répond par l'usage de `conventions`, qui ne cite plus `reserves-id`.
- [ ] AC-12 : Étant donné le chantier livré, quand on relit `skills/new/SKILL.md`, alors le titre est demandé avant la numérotation, l'identifiant vient de `atelier reserve`, un identifiant fourni passe par le contrôle de l'AC-7, une réservation manquée est signalée sans bloquer, et le push du brouillon est gardé comme sauvegarde, sans parler de réservation (vérifié par revue).
- [ ] AC-13 : Étant donné le chantier livré, quand on relit la recette de création d'un ADR (`skills/plan/SKILL.md` §5 étape 4, `ADR_CREATION_RECIPE`, `templates/decisions.md`) et les skills qui y renvoient, alors le numéro vient de `atelier adr new`, sans commit seul ni push de l'ADR vide pour réserver (vérifié par revue).
- [ ] AC-14 : Étant donné le chantier livré, quand on relit le site, alors il décrit le registre (branche `atelier`, deux fichiers, sujet des commits, amorçage), sa place dans le compagnon, la protection à poser chez l'hébergeur, et ne parle plus de réservation par le push du brouillon (vérifié par revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : action nouvelle, un push sur la branche `atelier` ; jamais de force ni de suppression (AC-9). Quiconque peut pousser sur le remote peut réserver ; la protection de la branche contre la réécriture relève de l'hébergeur.
- Performance : une récupération de la branche `atelier` et un push par numéro réservé ; la lecture des sources actuelles (5000 sujets au plus) n'a plus lieu qu'à l'amorçage et sans réservation possible.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur du commit de réservation et le titre du chantier ou de l'ADR, déjà enregistrés par git dans les commits de documents ; rien de nouveau.
- Compatibilité : aucun format lu par atelier ne change ; une branche et deux fichiers nouveaux, une commande retirée (`conventions reserves-id`) : version mineure, annonce au bilan et sur le site (ADR 0037). Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Deux clones d'un même dépôt nu, comme dans les tests de FIX-113 ; un compagnon de test pour l'AC-8.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
