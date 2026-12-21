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

FEAT-124 traitait ce problème par un protocole « réserver par commit vide, vérifier, lâcher » (ADR 0053 et 0054, acceptés sur sa branche, jamais fusionnés). Il a été abandonné : ce protocole dépend de la vie des branches de chantier (suppression, branches gardées, double abandon) et laisse des commits vides dans l'historique. Ce chantier le remplace par un registre central, tenu sur une branche git dédiée, que tout clone peut pousser, y compris une session cloud : elle pousse toute branche sous `refs/heads/`, seules les refs hors `refs/heads/` lui sont refusées (constaté le 2026-12-17, voir `decisions.md`). FEAT-124 et ses ADR 0053 et 0054 disaient le contraire, à tort.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Le registre.** Une branche longue `atelier` sur le remote de la branche par défaut du dépôt qui porte les chantiers (règle du remote, ADR 0028), quelle que soit la branche courante (SD3) : le compagnon s'il y en a un, jamais le dépôt du code (ADR 0021). Elle ne contient que deux fichiers :
- `last-work-item-id` : le dernier numéro de chantier donné, compteur commun à tous les types ;
- `last-adr-id` : le dernier numéro d'ADR donné.

Chaque fichier contient un entier décimal sans zéro en tête, suivi d'un saut de ligne (`125\n`) (SD1). Chaque réservation ajoute un commit dont le sujet est `reserve <ID> · <titre>` (`reserve FEAT-130 · Titre du chantier`, `reserve ADR 0056 · Titre de l'ADR`, le numéro d'ADR sur quatre chiffres comme ailleurs). Le registre se lit dans l'historique de la branche : qui a pris quel numéro, quand, pour quel titre. Le titre gravé ne suit pas un changement ultérieur du titre de la spec.

**Lecture stricte** (ADR 0037, SD1) : une branche `atelier` dont la pointe ne contient pas exactement ces deux fichiers, ou dont un fichier n'a pas ce format, n'est pas un registre. La CLI le dit en nommant la branche et l'élément fautif, ne pousse rien et passe en « non réservé ».

**Protection.** La branche se protège chez l'hébergeur contre le force push et la suppression, et rien d'autre : une règle qui exige une PR ou des statuts de CI ferait refuser chaque réservation (SD10). Atelier ne la force ni ne la supprime jamais.

**Réserver** (`atelier reserve <TYPE> '<titre>'`, nouvelle commande) :
1. Valider les arguments avant tout accès réseau : type connu, titre non vide et sur une seule ligne. Une erreur d'usage ne consomme aucun numéro (SD4).
2. Récupérer la branche `atelier` du remote.
3. Lire le compteur sur la branche distante. Le numéro candidat est le plus grand entre ce compteur et les numéros que portent les noms de branche du remote, lus par un seul `git ls-remote --heads`, plus un. Ce filet rattrape un numéro donné sans réservation puis poussé avec le brouillon de son chantier (SB1). Il ne lit ni les sujets de commit ni les dossiers.
4. Construire un commit dont le parent est la pointe distante, qui ne change que ce fichier (porté au numéro candidat) et porte le sujet `reserve <ID> · <titre>`. Le commit se construit sans checkout et sans toucher à l'index, à l'arbre de travail ni à `HEAD`.
5. Le pousser sur `atelier`, sans force. Le push se fait sans invite et avec un délai borné, comme celui de `commit-docs` (SD5).
6. Classer l'issue du push par `--porcelain`, indépendamment de la langue de git (SD5) :
   - refus parce que la branche distante a avancé : recommencer en 2, cinq tentatives au plus, dans une durée totale bornée ;
   - tout autre échec (rejet par l'hébergeur, délai dépassé, identité git absente…) : pas de nouvelle tentative.

La réservation fait d'un bout à l'autre ses commandes git, push compris, sans demander. C'est une exception à la raison qu'avance l'ADR 0026 pour écarter les commandes git qui agissent (un accord que la skill recueille) : le push ne porte qu'un commit de registre, jamais du contenu de l'utilisateur, et une boucle de tentatives par allers-retours avec la skill serait plus longue et plus fragile (SD2).

**Sortie** (SD4) :

| Cas | Code de sortie | Sortie standard | Sortie d'erreur |
|---|---|---|---|
| Numéro réservé | 0 | l'identifiant | — |
| Numéro non réservé | 3 | l'identifiant | la raison |
| Erreur d'usage | 1 | — | le message |

Avec `--json`, la sortie porte l'identifiant, `reserved` et la raison.

**Amorçage.** Quand la branche `atelier` n'existe pas sur le remote (premier usage, ou branche recréée), la première réservation commence par récupérer toutes les branches du remote (SB2). Elle crée ensuite la branche par un commit sans parent qui pose chaque compteur au plus grand numéro trouvé par :
- pour les chantiers, les sources de `next-id`, les dossiers de chantier étant lus dans toutes les branches, et pas seulement dans l'arbre courant ;
- pour les ADR, les sources de la numérotation des ADR.

Puis elle réserve comme ci-dessus. Sa sortie annonce la création de la branche `atelier` sur le remote (SD2). Lors de deux amorçages simultanés, le second push est refusé et le second clone recommence sur la branche créée.

**Une fois amorcé, le registre est la source** des numéros, avec le seul filet des noms de branche. Les sources complètes ne servent plus qu'à l'amorçage.

**Chantier** (`/atelier:new`) :
- avant la réservation : le type, le titre (lu dans la source, une page Notion par exemple, si elle le donne), le parent EPIC, et le choix entre rester sur la branche courante ou en créer une ;
- puis `atelier reserve` donne l'identifiant ;
- après : le nom de la branche (qui porte l'identifiant), le dossier, la spec, `atelier use` et le cadrage, comme aujourd'hui (SD9).

Une réservation manquée (code 3) est signalée et ne bloque pas. Le push du brouillon à la fin du cadrage ne réserve plus rien. Il reste, pour sauvegarder le brouillon (un conteneur cloud perd ce qui n'est pas poussé) et pour en faire une PR avant la réalisation. C'est aussi lui qui rend visible au filet un numéro donné sans réservation. `atelier conventions reserves-id`, qui disait si ce push réservait l'identifiant, est retiré.

**Identifiant fourni par l'utilisateur** : il sert à reprendre un identifiant déjà réservé dont le chantier n'a pas été créé, après une session interrompue entre la réservation et le dossier, ou pour recréer un chantier perdu. `atelier reserve --check <ID>` le contrôle (SD6) :
- **accepté** si un commit `reserve <ID> · …` existe sur la branche `atelier` distante et qu'aucun dossier de chantier ne porte cet identifiant, dans aucune branche ;
- **refusé** sinon, avec la raison (jamais réservé, ou dossier existant sur telle branche) et la consigne de réserver ;
- **accepté avec l'avertissement « non vérifié »**, sans registre lisible (pas de remote, échec de la récupération, branche absente ou qui n'est pas un registre), pour ne pas bloquer, comme aujourd'hui.

Le compteur ne bouge jamais par un identifiant fourni. Les numéros posés par l'amorçage n'ont pas de commit `reserve` : ils ont tous déjà un dossier ou une branche, rien n'est à reprendre.

**ADR** : `atelier adr new <slug> '<titre>'` valide ses arguments et le chantier actif, puis réserve le numéro dans le registre (`reserve ADR NNNN · <titre>`), puis crée le fichier sous ce numéro. Sans réservation, le fichier est créé quand même sous le numéro suivant de ce que la commande voit, avec le code 3 et la raison. Le commit seul et le push de l'ADR vide, qui réservaient le numéro (ADR 0047), ne sont plus nécessaires : le contenu de l'ADR part avec le commit de l'étape. Restent les règles de l'ADR 0047 (SD8) :
- le remote est récupéré une fois au début de l'acceptation d'un ADR, avant le premier contrôle de son numéro ;
- un numéro n'est jamais réutilisé ni un trou comblé ;
- un ADR réservé dont on ne veut plus se rejette, il ne se supprime jamais (ADR 0014).

**Sans réservation possible** (pas de remote, remote non choisi, registre illisible, récupération ou push en échec, cinq refus) : la commande ne bloque jamais l'ouverture d'un chantier ni la création d'un ADR. Elle rend le numéro suivant de ce qu'elle voit (le registre récupéré s'il est lisible, sinon les sources actuelles, avec le filet des noms de branche s'il est joignable), dit qu'il n'est pas réservé et pourquoi, et sort avec le code 3.

**`atelier next-id <TYPE>`** reste une lecture sans effet : le prochain identifiant selon le registre récupéré et le filet, ou selon les sources actuelles sans registre.

Limites acceptées :
- deux sessions qui reprennent en même temps le même identifiant réservé passent toutes deux le contrôle de l'identifiant fourni ;
- une CI déclenchée par tout push tourne aussi sur la branche `atelier` à chaque réservation : le site dit de l'en exclure (SD10).

Hors périmètre :
- un identifiant calqué sur une source externe (numéro de ticket, TEC-64/F2) ;
- la correction des collisions déjà présentes dans un dépôt ;
- la pose de la protection de la branche par atelier (relève de l'hébergeur ; documentée seulement) ;
- les numéros donnés sans réservation : pas de garantie, mais signalés, et rattrapés par le filet une fois leur branche poussée.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/registry.mjs` (nouveau domaine, pur) : il porte
  - la lecture stricte d'un compteur et d'une pointe de registre ;
  - le numéro candidat (compteur, filet des noms de branche) ;
  - les valeurs d'amorçage à partir des sources ;
  - le sujet `reserve <ID> · <titre>` et sa lecture ;
  - la validation du titre ;
  - le classement de l'issue d'un push à partir de sa sortie `--porcelain` ;
  - la décision de recommencer.
- `lib/cli/registry.mjs` : `atelier reserve` (`--check`, `--json`) et la réservation appelée par `adr new`. Il enchaîne `git fetch`, `ls-remote --heads`, `hash-object`, `mktree`, `commit-tree` et `push --porcelain <commit>:refs/heads/atelier`, sans force, sans invite et avec un délai (`remoteEnv`, délai de `PUSH_LIMIT_MS`, comme `lib/cli/commit-docs.mjs`). Les arguments du push ne contiennent jamais d'option de force ni de suppression. Le remote est celui de la branche par défaut, par la règle du remote (ADR 0028), y compris en compagnon.
- Amorçage : récupération de toutes les branches du remote, dossiers de chantier de toutes les branches (index des chantiers déjà utilisé par `atelier list`).
- Nouvel ADR proposé (0055), qui remplace l'ADR 0047 et dit l'exception à la raison de l'ADR 0026.
- `FIXED_NAMES` (`lib/common.mjs`) : le nom de la branche `atelier`, les noms des deux fichiers et le mot `reserve` du sujet, identiques dans toutes les langues (ADR 0015).
- Autres modules touchés :
  - `lib/cli/identifiers.mjs` (`next-id`) ;
  - `lib/cli/adr.mjs` (`adr new`) ;
  - `lib/adr.mjs` (`ADR_CREATION_RECIPE`) ;
  - `lib/cli/conventions.mjs` et `lib/conventions.mjs` : retrait de `reserves-id` et de `reservesIdentifier`.
- Skills :
  - `new` (§3 et §7) ;
  - `plan` (§5 étape 4, recette de création d'un ADR, dont l'étape de récupération du remote reste pour l'acceptation) ;
  - `adr` (récupération au début de l'acceptation, SD8) ;
  - `init` (`next-id`) ;
  - celles qui renvoient à la recette, et `templates/decisions.md`.
- Site :
  - `reference/commandes.md`, `reference/limites.md`, `reference/nomenclature.md`, `reference/configuration.md` (lien vers l'identifiant non réservé) ;
  - `projet/compagnon.md`, `projet/pret-pour-ia.md` ;
  - `cycle/intention.md`, `cycle/conception.md`, `fondations/chantier.md` (SD10) ;
  - la protection de la branche `atelier` et l'exclusion de la CI.
- Le suivi TEC-37/F3 (`AC-27` pris pour un identifiant par `highestChantierNumber`) touche les sources de l'amorçage. Il reste hors périmètre.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées le 2026-12-17 et le 2026-12-21, voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un dépôt nu sans branche `atelier`, et un clone qui ne voit localement que la branche par défaut, alors que le plus grand identifiant de chantier est FEAT-130, porté par le dossier d'une branche distante que le clone n'a pas récupérée, et le plus grand numéro d'ADR 54, quand `atelier reserve FEAT 'Titre'` s'exécute, alors :
  - la branche `atelier` du remote est créée par un commit sans parent qui pose `last-work-item-id` à `130\n` et `last-adr-id` à `54\n` ;
  - ce commit est suivi d'un commit `reserve FEAT-131 · Titre` qui pose `last-work-item-id` à `131\n` ;
  - la sortie annonce la création de la branche ;
  - la commande rend FEAT-131 avec le code 0.
- [ ] AC-2 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier reserve FIX 'Titre'` s'exécute, alors :
  - elle pousse sans force un commit dont le parent est l'ancienne pointe, qui ne change que `last-work-item-id` (`131\n`) et porte le sujet `reserve FIX-131 · Titre` ;
  - elle rend FIX-131 avec le code 0 ;
  - `HEAD`, l'index et l'arbre de travail du clone restent inchangés.
- [ ] AC-3 : Étant donné deux clones A et B d'un même dépôt nu, et B qui réserve après que A a récupéré la branche `atelier` mais avant son push (hook `pre-push` dans A), quand le push de A est refusé, alors A récupère de nouveau, réserve le numéro suivant celui de B, et les deux identifiants rendus diffèrent.
- [ ] AC-4 : Étant donné un dépôt nu qui avance à chaque tentative de A (hook `pre-push`), quand `atelier reserve` a vu cinq refus, alors elle s'arrête, dit que le numéro n'est pas réservé et pourquoi, et rend le numéro suivant de ce qu'elle voit avec le code 3.
- [ ] AC-5 : Étant donné un projet sans remote, ou un remote injoignable, quand `atelier reserve` s'exécute, alors elle ne bloque pas : elle rend le numéro suivant du registre récupéré s'il est lisible, sinon des sources actuelles, dit qu'il n'est pas réservé, et sort avec le code 3.
- [ ] AC-6 : Étant donné une branche `atelier` distante dont `last-adr-id` vaut 55, quand `atelier adr new <slug> 'Titre'` s'exécute, alors elle réserve 56 par un commit `reserve ADR 0056 · Titre` qui ne change que `last-adr-id`, puis crée l'ADR proposé sous le numéro 0056, avec le code 0 ; sans remote, elle crée l'ADR sous le numéro suivant de ce qu'elle voit, avec le code 3.
- [ ] AC-7 : Étant donné un identifiant fourni, quand `atelier reserve --check <ID>` s'exécute, alors :
  - elle l'accepte si un commit `reserve <ID> · …` existe sur la branche `atelier` distante et qu'aucun dossier de chantier ne le porte, dans aucune branche ;
  - elle le refuse en nommant la raison (jamais réservé, ou dossier existant et sa branche) ;
  - sans registre lisible, elle l'accepte avec l'avertissement « non vérifié » ;
  - dans aucun cas le compteur ne change.
- [ ] AC-8 : Étant donné un projet en compagnon, quand un chantier ou un ADR est numéroté, alors la branche `atelier` est lue et poussée sur le remote du compagnon, et le dépôt du code ne reçoit aucune branche ni aucun commit.
- [ ] AC-9 : Étant donné toute réservation, quand la CLI pousse, alors les arguments du push ne contiennent ni option de force ni suppression de branche (vérifié par test sur les arguments et par revue du code).
- [ ] AC-10 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier next-id FEAT` s'exécute, alors il rend FEAT-131 sans rien commiter ni pousser ; sans branche `atelier`, il rend le numéro suivant des sources actuelles, comme aujourd'hui.
- [ ] AC-11 : Étant donné le chantier livré, quand on lance `atelier conventions reserves-id FEAT-1`, alors la commande répond par l'usage de `conventions`, qui ne cite plus `reserves-id`.
- [ ] AC-12 : Étant donné le chantier livré, quand on relit `skills/new/SKILL.md`, alors (vérifié par revue) :
  - type, titre, parent et choix de branche sont demandés avant la numérotation, le nom de la branche après ;
  - l'identifiant vient de `atelier reserve` ;
  - un identifiant fourni passe par `atelier reserve --check` ;
  - une réservation manquée (code 3) est signalée sans bloquer ;
  - le push du brouillon est gardé comme sauvegarde, sans parler de réservation.
- [ ] AC-13 : Étant donné le chantier livré, quand on relit la recette de création d'un ADR (`skills/plan/SKILL.md` §5 étape 4, `ADR_CREATION_RECIPE`, `templates/decisions.md`), `skills/adr/SKILL.md` et les skills qui renvoient à la recette, alors le numéro vient de `atelier adr new`, sans commit seul ni push de l'ADR vide pour réserver, et l'acceptation récupère toujours le remote avant le premier contrôle du numéro (vérifié par revue).
- [ ] AC-14 : Étant donné le chantier livré, quand on relit le site (pages de la section 3), alors il décrit le registre (branche `atelier`, deux fichiers et leur format, sujet des commits, amorçage, filet des noms de branche), sa place dans le compagnon, la protection à poser chez l'hébergeur (force push et suppression seulement) et l'exclusion de la CI, et ne parle plus de réservation par le push du brouillon (vérifié par revue).
- [ ] AC-15 : Étant donné une branche `atelier` distante qui n'est pas un registre (fichier manquant ou en trop, valeur non numérique ou avec un zéro en tête), quand `atelier reserve` s'exécute, alors elle ne pousse rien, nomme la branche et l'élément fautif, et rend un numéro non réservé avec le code 3.
- [ ] AC-16 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130 et une branche poussée `feat/FEAT-133-x` (numéro donné sans réservation), quand `atelier reserve FEAT 'Titre'` s'exécute, alors elle réserve FEAT-134 et pose le compteur à 134.
- [ ] AC-17 : Étant donné un type inconnu, un titre vide ou un titre sur plusieurs lignes, quand `atelier reserve` ou `atelier adr new` s'exécute, alors elle sort en erreur d'usage (code 1) sans aucun accès au remote ni commit.
- [ ] AC-18 : Étant donné des sorties `--porcelain` d'un push (refus parce que la branche a avancé, rejet par l'hébergeur, autre échec), quand le module pur les classe, alors seul le premier cas fait recommencer.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : action nouvelle, un push sans demander sur la branche `atelier`, jamais de force ni de suppression (AC-9), jamais sur une branche qui n'est pas un registre (AC-15). Quiconque peut pousser sur le remote peut réserver ; la protection de la branche contre la réécriture relève de l'hébergeur.
- Performance : par numéro réservé, une récupération de la branche `atelier`, un `ls-remote --heads` et un push ; cinq tentatives au plus, dans une durée totale bornée. La lecture des sources complètes n'a lieu qu'à l'amorçage et sans registre lisible.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur du commit de réservation et le titre du chantier ou de l'ADR, déjà enregistrés par git dans les commits de documents ; rien de nouveau.
- Compatibilité : nouveau format (branche `atelier`, deux fichiers), lu strictement (ADR 0037) ; aucun format existant ne change ; une commande retirée (`conventions reserves-id`) : version mineure, annonce au bilan et sur le site. Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Deux clones d'un même dépôt nu, comme dans les tests de FIX-113, et un compagnon de test pour l'AC-8. La concurrence (AC-3, AC-4) se provoque par un hook `pre-push` dans le clone A, qui fait réserver B (AC-3) ou fait avancer le dépôt nu à chaque tentative (AC-4) ; un hook `pre-receive` du dépôt nu produirait un rejet par l'hébergeur, l'autre chemin (SD11). Le clone partiel de l'AC-1 se fait avec un refspec limité à la branche par défaut.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
