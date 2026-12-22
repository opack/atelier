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
spec_reviewed_at: 2026-12-21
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
**Le registre** (registre des numéros, distinct du registre des compagnons de l'ADR 0020 ; le site parle de « branche `atelier` » et de « compteurs »). Une branche longue `atelier`, sur le remote de la branche par défaut du dépôt qui porte les chantiers (règle du remote, ADR 0028), quelle que soit la branche courante : le compagnon s'il y en a un, jamais le dépôt du code (ADR 0021). Elle ne contient que deux fichiers :
- `last-work-item-id` : le dernier numéro de chantier donné, compteur commun à tous les types ;
- `last-adr-id` : le dernier numéro d'ADR donné.

Chaque fichier contient un entier décimal sans zéro en tête, suivi d'un saut de ligne (`125\n`). La branche se récupère en ref de suivi (`refs/remotes/<remote>/atelier`), jamais en branche locale. Chaque numéro donné y a son commit :
- `reserve FEAT-130 · Titre du chantier` : numéro réservé pour un chantier ;
- `reserve ADR 0056 · Titre de l'ADR` : numéro d'ADR, sur quatre chiffres comme ailleurs ;
- `reserve 131 · en réserve` : numéro mis en stock, sans type ni titre (voir « Stock ») ;
- `reserve FIX-131 · Titre` sans changement du compteur : confirmation d'un numéro du stock consommé.

Le registre se lit dans l'historique de la branche : qui a pris quel numéro, quand, pour quoi ; la lecture d'un sujet coupe au premier ` · `. Le titre gravé ne suit pas un changement ultérieur du titre de la spec.

**Lecture stricte** (ADR 0037) : une branche `atelier` dont la pointe ne contient pas exactement ces deux fichiers, ou dont un fichier n'a pas ce format, n'est pas un registre. La CLI le dit en nommant la branche et l'élément fautif, ne pousse rien et la traite comme une réservation impossible.

**Protection.** La branche se protège chez l'hébergeur contre le force push et la suppression, et rien d'autre : une règle qui exige une PR ou des statuts de CI ferait refuser chaque réservation. Atelier ne la force ni ne la supprime jamais.

**Réserver** (`atelier reserve <TYPE> '<titre>'`, nouvelle commande) :
1. Valider les arguments avant tout accès réseau : type connu, titre non vide et sur une seule ligne. Une erreur d'usage ne consomme aucun numéro.
2. Récupérer la branche `atelier` du remote.
3. Lire le compteur sur la branche distante et préparer, en partant de sa pointe, une suite de commits construits sans checkout et sans toucher à l'index, à l'arbre de travail ni à `HEAD` :
   - les confirmations des numéros du stock consommés hors ligne depuis la dernière réservation (voir « Stock ») ;
   - la réservation du chantier : le compteur plus un ;
   - le renouvellement du stock, s'il y a lieu.
4. Pousser cette suite d'un coup sur `atelier`, sans force et sans lancer les hooks du dépôt (`--no-verify` : un commit de registre n'a rien à vérifier, et un hook de push qui lance tests ou lint ferait échouer chaque réservation).
5. Classer l'issue du push par `--porcelain`, indépendamment de la langue de git :
   - la branche distante a avancé : `[rejected]` (fetch first, non-fast-forward), ou `[remote rejected]` dont la raison est un échec de verrou ou de mise à jour de la ref : recommencer en 2, cinq tentatives au plus ;
   - tout autre échec (autre `[remote rejected]`, dont une règle de protection, délai dépassé, identité git absente…) : pas de nouvelle tentative.
6. Si la réservation n'a pas abouti, prendre un numéro dans le stock (voir « Réservation impossible »).

Chaque appel au réseau (`fetch`, `push`) se fait sans invite d'identifiants et avec un délai borné, comme le push de `commit-docs` (`remoteEnv`, `PUSH_LIMIT_MS`) ; la réservation entière dure 30 secondes au plus.

La réservation fait d'un bout à l'autre ses commandes git, push compris, sans demander. C'est une exception à la raison qu'avance l'ADR 0026 pour écarter les commandes git qui agissent (un accord que la skill recueille) : le push ne porte que des commits de registre, jamais du contenu de l'utilisateur, et une boucle de tentatives par allers-retours avec la skill serait plus longue et plus fragile.

**Stock.** Chaque clone garde d'avance quelques numéros de chantier réservés, pour pouvoir ouvrir un chantier sans réseau :
- **Taille** : l'option du plugin `reserve_stock` (réglage de l'utilisateur, ADR 0032), entier positif ou nul, 2 par défaut ; 0 désactive le stock. Une valeur invalide est signalée en nommant l'option, et le stock n'est alors pas renouvelé ; la réservation a lieu quand même.
- **Où** : le registre porte les commits `reserve <n> · en réserve`, qui rendent ces numéros pris pour tout le monde ; un fichier local du clone, dans son dossier git commun (`git rev-parse --git-common-dir`, partagé par ses worktrees), jamais commité, dit lesquels sont à ce clone et lesquels ont été consommés hors ligne, en attente de confirmation (identifiant et titre).
- **Renouvellement** : après chaque réservation réussie, le stock du clone est complété jusqu'à sa taille, dans le même push. Les numéros du stock qu'une confirmation du registre dit consommés ailleurs en sont retirés. Partant d'un compteur à 130 et d'un stock vide, `reserve FEAT` rend FEAT-131 et met 132 et 133 en stock ; tant que le stock est plein, la réservation suivante prend 134 sans rien ajouter.
- **En ligne, le stock ne sert jamais** : un chantier reçoit toujours un numéro neuf.
- **Session cloud** (`CLAUDE_CODE_REMOTE` vaut `true`) : pas de renouvellement, puisqu'un conteneur éphémère perdrait son stock et laisserait autant de trous ; une session cloud est toujours en ligne.
- **Réserver d'avance** : `atelier reserve --ahead <n>` met `n` numéros de plus en stock (hors cloud) ; en cloud, il les réserve et les affiche seulement, pour qu'ils servent ailleurs comme identifiants fournis (depuis un téléphone, par exemple).
- **Reprendre un stock perdu** : un clone supprimé ou une machine réinitialisée laisse ses numéros en stock pris au registre mais sans propriétaire. `atelier reserve --reclaim` liste les numéros « en réserve » non confirmés, que ne porte aucun dossier de chantier sur aucune branche et qui ne sont pas dans le stock du clone, avec l'auteur et la date de leur réservation ; `atelier reserve --reclaim <n>…` les ajoute au stock du clone. La commande ne reprend jamais rien sans que l'utilisateur nomme les numéros : seul lui sait si l'ancien clone existe encore.

**Réservation impossible** (pas de remote, remote non choisi, registre illisible, récupération ou push en échec, cinq refus) : la commande ne bloque jamais l'ouverture d'un chantier.
- **Stock non vide** : elle prend le plus petit numéro du stock, le note consommé en attente de confirmation, et rend l'identifiant avec le code 0 : il est réservé. Sa sortie dit qu'il vient du stock. La prochaine réservation réussie écrit sa confirmation (étape 3).
- **Stock vide** : elle rend le numéro suivant de ce qu'elle voit (la ref de suivi `atelier` si elle est lisible, sinon les sources actuelles ; dans les deux cas au-dessus des numéros du stock local et de ceux consommés en attente), dit qu'il n'est pas réservé et pourquoi, et sort avec le code 3. Après des refus, une dernière récupération bornée relit le compteur, pour que ce numéro dépasse tout candidat refusé.

**Sortie** de `atelier reserve <TYPE> '<titre>'` :

| Cas | Code de sortie | Sortie standard | Sortie d'erreur |
|---|---|---|---|
| Numéro réservé (neuf ou pris dans le stock) | 0 | l'identifiant | — |
| Numéro non réservé | 3 | l'identifiant | la raison |
| Erreur d'usage | 1 | — | le message |

Avec `--json`, la sortie porte l'identifiant, `reserved`, `fromStock`, la raison et l'état du stock.

**Amorçage.** Quand la branche `atelier` n'existe pas sur le remote (premier usage, ou branche recréée), la première réservation commence par récupérer toutes les branches du remote, par un refspec explicite (`+refs/heads/*:refs/remotes/<remote>/*`), qu'un clone partiel ne suit pas sinon. Elle crée ensuite la branche par un commit sans parent qui pose chaque compteur au plus grand numéro trouvé par :
- pour les chantiers, les sources de `next-id`, les dossiers de chantier étant lus dans toutes les branches, et pas seulement dans l'arbre courant ;
- pour les ADR, les sources de la numérotation des ADR.

Puis elle réserve comme ci-dessus. Sa sortie annonce la création de la branche `atelier` sur le remote. Lors de deux amorçages simultanés, le second push est refusé et le second clone recommence sur la branche créée.

**Une fois amorcé, le registre est la seule source** des numéros ; les sources actuelles ne servent plus qu'à l'amorçage et à une réservation impossible sans registre lisible.

**Chantier** (`/atelier:new`) :
- avant la réservation : le type, le titre (lu dans la source, une page Notion par exemple, si elle le donne), le parent EPIC, et le choix entre rester sur la branche courante ou en créer une ;
- puis `atelier reserve` donne l'identifiant ;
- après : le nom de la branche (qui porte l'identifiant), le dossier, la spec, `atelier use` et le cadrage, comme aujourd'hui.

Un numéro pris dans le stock est annoncé ; un numéro non réservé (code 3) est signalé sans bloquer. Le push du brouillon à la fin du cadrage ne réserve plus rien ; il reste, pour sauvegarder le brouillon (un conteneur cloud perd ce qui n'est pas poussé) et pour en faire une PR avant la réalisation. `atelier conventions reserves-id`, qui disait si ce push réservait l'identifiant, est retiré.

**Identifiant fourni par l'utilisateur** : il sert à reprendre un numéro déjà réservé dont le chantier n'a pas été créé (session interrompue entre la réservation et le dossier, chantier perdu, numéro réservé ailleurs, depuis un téléphone par exemple). `atelier reserve --check <ID>` le contrôle, sans rien changer :

| Cas | Code de sortie | Comportement de `/atelier:new` |
|---|---|---|
| Accepté : numéro du stock de ce clone, ou réservé au registre avec un commit `reserve <ID> · …` de ce clone, sans dossier de chantier sur aucune branche | 0 | aucune question |
| À confirmer : numéro réservé au registre, sans dossier, hors du stock de ce clone ; la sortie donne l'auteur, la date et le sujet du commit, et dit si c'est un stock (`en réserve`) ou une réservation typée d'une autre session, sans doute en cours | 4 | mise en garde, puis confirmation explicite de l'utilisateur |
| Refusé : numéro jamais réservé, ou déjà porté par un dossier (la raison nomme la branche) | 2 | arrêt, consigne de réserver |
| Non vérifié : registre illisible (pas de remote, échec de la récupération, branche absente ou qui n'est pas un registre) | 3 | avertissement, puis on continue |
| Erreur d'usage | 1 | arrêt |

Avec `--json`, la sortie porte `status` (`accepted`, `to-confirm`, `refused`, `unverified`), la raison et le commit de réservation. L'identifiant retenu se prend par `atelier reserve --take <ID> '<titre>'` (`--confirm` exigé dans le cas « à confirmer ») : il le retire du stock de ce clone s'il y est, et écrit sa confirmation au registre (aussitôt en ligne, à la prochaine réservation réussie sinon). Le compteur ne bouge jamais par un identifiant fourni. Les numéros posés par l'amorçage n'ont pas de commit `reserve` : ils ont tous déjà un dossier ou une branche, rien n'est à reprendre ; un chantier d'avant le registre, perdu, ne peut donc plus être recréé sous son identifiant.

**ADR** : `atelier adr new <slug> '<titre>'` valide ses arguments et le chantier actif, puis réserve le numéro dans le registre (`reserve ADR NNNN · <titre>`), puis crée le fichier sous ce numéro. Les ADR n'ont pas de stock : une réservation impossible crée l'ADR sous le numéro suivant de ce que la commande voit, avec le code 3 et la raison. Le commit seul et le push de l'ADR vide, qui réservaient le numéro (ADR 0047), ne sont plus nécessaires : le contenu de l'ADR part avec le commit de l'étape. Restent les règles de l'ADR 0047 :
- le remote est récupéré une fois au début de l'acceptation d'un ADR, avant le premier contrôle de son numéro, qui reste le garde-fou d'un ADR numéroté sans réservation ;
- un numéro n'est jamais réutilisé ni un trou comblé ;
- un ADR réservé dont on ne veut plus se rejette, il ne se supprime jamais (ADR 0014).

**`atelier next-id <TYPE>`** reste une lecture sans effet et sans réseau : le prochain identifiant selon la ref de suivi `atelier`, ou selon les sources actuelles sans ref de suivi.

Limites acceptées :
- un chantier ouvert hors ligne avec un stock vide, ou un ADR créé hors ligne, a un numéro non réservé : collision possible avec une réservation faite ailleurs entre-temps, découverte dans `/atelier:list`, à l'acceptation de l'ADR ou à la fusion, et corrigée à la main comme aujourd'hui ;
- un clone perdu laisse au plus `reserve_stock` trous, sauf reprise par `--reclaim` ;
- deux sessions qui reprennent en même temps le même identifiant passent toutes deux le contrôle ;
- deux worktrees du même clone, hors ligne au même moment, partagent le stock ; le fichier se met à jour de façon atomique, mais une course reste possible ;
- une CI déclenchée par tout push tourne aussi sur la branche `atelier` à chaque réservation : le site dit de l'en exclure.

Hors périmètre :
- un identifiant provisoire renommé une fois en ligne (écarté, voir `decisions.md`) ;
- un stock de numéros d'ADR ;
- un identifiant calqué sur une source externe (numéro de ticket, TEC-64/F2) ;
- la correction des collisions déjà présentes dans un dépôt ;
- la pose de la protection de la branche par atelier (relève de l'hébergeur ; documentée seulement).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/registry.mjs` (nouveau domaine, pur) : il porte
  - la lecture stricte d'un compteur et d'une pointe de registre ;
  - les sujets `reserve …` et leur lecture (réservation, stock, confirmation) ;
  - la suite de commits d'une réservation (confirmations, réservation, renouvellement du stock) ;
  - l'état du stock d'un clone (fichier local et registre), son renouvellement, la prise hors ligne, la liste de `--reclaim` ;
  - le classement de `--check` ;
  - les valeurs d'amorçage à partir des sources ;
  - la validation du titre et de l'option `reserve_stock` ;
  - le classement de l'issue d'un push à partir de sa sortie `--porcelain` et la décision de recommencer.
  Si le module dépasse 400 lignes, le stock va dans `lib/registry-stock.mjs`.
- `lib/cli/registry.mjs` : `atelier reserve` (`--ahead`, `--reclaim`, `--check`, `--take`, `--confirm`, `--json`) et la réservation appelée par `adr new`. Il enchaîne `git fetch`, `hash-object`, `mktree`, `commit-tree` et `push --porcelain --no-verify <commit>:refs/heads/atelier`, sans force ; chaque appel au réseau sans invite et avec un délai (`remoteEnv`, `PUSH_LIMIT_MS`, comme `lib/cli/commit-docs.mjs`), 30 secondes au plus en tout. Le fichier du stock s'écrit de façon atomique (fichier temporaire puis renommage). Un point d'injection entre la lecture du compteur et le push sert aux tests de concurrence, lancés dans le processus (ADR 0033). Le remote est celui de la branche par défaut, par la règle du remote (ADR 0028), y compris en compagnon.
- `.claude-plugin/plugin.json` : option `reserve_stock` (nombre, 2 par défaut), lue par `CLAUDE_PLUGIN_OPTION_RESERVE_STOCK` ; la session cloud se reconnaît comme dans `lib/title.mjs` (`CLAUDE_CODE_REMOTE`).
- Amorçage et `--check` : dossiers de chantier de toutes les branches (index des chantiers déjà utilisé par `atelier list`).
- Nouvel ADR proposé (0055), qui remplace l'ADR 0047 et dit l'exception à la raison de l'ADR 0026.
- `FIXED_NAMES` (`lib/common.mjs`) : le nom de la branche `atelier`, les noms des deux fichiers et du fichier du stock, le mot `reserve` et la mention `en réserve` des sujets, identiques dans toutes les langues (ADR 0015).
- Autres modules touchés :
  - `lib/cli/identifiers.mjs` (`next-id`) ;
  - `lib/cli/adr.mjs` (`adr new`) ;
  - `lib/adr.mjs` (`ADR_CREATION_RECIPE`) ;
  - `lib/cli/conventions.mjs` et `lib/conventions.mjs` : retrait de `reserves-id` et de `reservesIdentifier`.
- Skills :
  - `new` (§3 et §7) ;
  - `plan` (§5 étape 4, recette de création d'un ADR, dont l'étape de récupération du remote reste pour l'acceptation) ;
  - `adr` (récupération au début de l'acceptation) ;
  - `init` (`next-id`) ;
  - celles qui renvoient à la recette, et `templates/decisions.md`.
- Site :
  - `reference/commandes.md`, `reference/limites.md`, `reference/nomenclature.md`, `reference/configuration.md` (option `reserve_stock`, lien vers l'identifiant non réservé) ;
  - `projet/compagnon.md`, `projet/pret-pour-ia.md` ;
  - `cycle/intention.md`, `cycle/conception.md`, `fondations/chantier.md` ;
  - la protection de la branche `atelier`, l'exclusion de la CI, le travail hors ligne (stock, `--ahead`, `--reclaim`, réservation depuis un téléphone).
- Le suivi TEC-37/F3 (`AC-27` pris pour un identifiant par `highestChantierNumber`) touche les sources de l'amorçage. Il reste hors périmètre.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées du 2026-12-17 au 2026-12-22, voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
Sauf mention contraire, `reserve_stock` vaut 0 et la session n'est pas une session cloud.

- [ ] AC-1 : Étant donné un dépôt nu sans branche `atelier`, et un clone qui ne voit localement que la branche par défaut, alors que le plus grand identifiant de chantier est FEAT-130, porté par le dossier d'une branche distante que le clone n'a pas récupérée, et le plus grand numéro d'ADR 54, quand `atelier reserve FEAT 'Titre'` s'exécute, alors :
  - la branche `atelier` du remote est créée par un commit sans parent qui pose `last-work-item-id` à `130\n` et `last-adr-id` à `54\n` ;
  - ce commit est suivi d'un commit `reserve FEAT-131 · Titre` qui pose `last-work-item-id` à `131\n` ;
  - la sortie annonce la création de la branche ;
  - la commande rend FEAT-131 avec le code 0.
- [ ] AC-2 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier reserve FIX 'Titre'` s'exécute, alors :
  - elle pousse sans force un commit dont le parent est l'ancienne pointe, qui ne change que `last-work-item-id` (`131\n`) et porte le sujet `reserve FIX-131 · Titre` ;
  - elle rend FIX-131 avec le code 0 ;
  - `HEAD`, l'index et l'arbre de travail du clone restent inchangés.
- [ ] AC-3 : Étant donné deux clones A et B d'un même dépôt nu, et B qui réserve après que A a lu le compteur mais avant son push (point d'injection), quand le push de A est refusé, alors A récupère de nouveau, réserve le numéro suivant celui de B, et les deux identifiants rendus diffèrent.
- [ ] AC-4 : Étant donné un dépôt nu qui avance à chaque tentative de A (point d'injection) et un stock vide, quand `atelier reserve` a vu cinq refus, alors elle s'arrête, dit que le numéro n'est pas réservé et pourquoi, et rend avec le code 3 un numéro supérieur au dernier candidat refusé.
- [ ] AC-5 : Étant donné un projet sans remote, ou un remote injoignable qui ne répond pas dans le délai, et un stock vide, quand `atelier reserve` s'exécute, alors elle rend la main dans la durée totale de 30 secondes, avec le numéro suivant de la ref de suivi `atelier` si elle est lisible, sinon des sources actuelles, dit qu'il n'est pas réservé, et sort avec le code 3.
- [ ] AC-6 : Étant donné une branche `atelier` distante dont `last-adr-id` vaut 55, quand `atelier adr new <slug> 'Titre'` s'exécute, alors elle réserve 56 par un commit `reserve ADR 0056 · Titre` qui ne change que `last-adr-id`, puis crée l'ADR proposé sous le numéro 0056, avec le code 0 ; sans remote, elle crée l'ADR sous le numéro suivant de ce qu'elle voit, avec le code 3.
- [ ] AC-7 : Étant donné un identifiant fourni, quand `atelier reserve --check <ID>` s'exécute, alors elle rend :
  - 0 (accepté) pour un numéro du stock de ce clone, ou réservé par ce clone sans dossier ;
  - 4 (à confirmer) pour un numéro réservé au registre, sans dossier sur aucune branche, hors du stock de ce clone, avec l'auteur, la date et le sujet du commit de réservation ;
  - 2 (refusé) pour un numéro jamais réservé, ou porté par un dossier, en nommant sa branche ;
  - 3 (non vérifié) sans registre lisible ;
  et dans aucun cas ne change le registre ni le stock.
- [ ] AC-8 : Étant donné un projet en compagnon, quand un chantier ou un ADR est numéroté, alors la branche `atelier` est lue et poussée sur le remote du compagnon, et le dépôt du code ne reçoit aucune branche ni aucun commit.
- [ ] AC-9 : Étant donné toute réservation, quand la CLI pousse, alors les arguments du push contiennent `--no-verify` et ne contiennent ni option de force ni suppression de branche (vérifié par test sur les arguments et par revue du code).
- [ ] AC-10 : Étant donné une ref de suivi `atelier` dont `last-work-item-id` vaut 130, quand `atelier next-id FEAT` s'exécute, alors il rend FEAT-131 sans accès au réseau, sans rien commiter ni pousser ; sans ref de suivi, il rend le numéro suivant des sources actuelles, comme aujourd'hui.
- [ ] AC-11 : Étant donné le chantier livré, quand on lance `atelier conventions reserves-id FEAT-1`, alors la commande répond par l'usage de `conventions`, qui ne cite plus `reserves-id`.
- [ ] AC-12 : Étant donné le chantier livré, quand on relit `skills/new/SKILL.md`, alors (vérifié par revue) :
  - type, titre, parent et choix de branche sont demandés avant la numérotation, le nom de la branche après ;
  - l'identifiant vient de `atelier reserve` ; un numéro pris dans le stock est annoncé ;
  - un identifiant fourni passe par `atelier reserve --check`, avec mise en garde et confirmation explicite dans le cas « à confirmer », puis par `atelier reserve --take` ;
  - une réservation manquée (code 3) est signalée sans bloquer ;
  - le push du brouillon est gardé comme sauvegarde, sans parler de réservation.
- [ ] AC-13 : Étant donné le chantier livré, quand on relit la recette de création d'un ADR (`skills/plan/SKILL.md` §5 étape 4, `ADR_CREATION_RECIPE`, `templates/decisions.md`), `skills/adr/SKILL.md` et les skills qui renvoient à la recette, alors le numéro vient de `atelier adr new`, sans commit seul ni push de l'ADR vide pour réserver, et l'acceptation récupère toujours le remote avant le premier contrôle du numéro (vérifié par revue).
- [ ] AC-14 : Étant donné le chantier livré, quand on relit le site (pages de la section 3), alors il décrit le registre (branche `atelier`, deux fichiers et leur format, sujets des commits, amorçage), sa place dans le compagnon, le stock (option `reserve_stock`, renouvellement, hors ligne, `--ahead`, `--reclaim`, réservation depuis un téléphone), la protection à poser chez l'hébergeur (force push et suppression seulement) et l'exclusion de la CI, et ne parle plus de réservation par le push du brouillon (vérifié par revue).
- [ ] AC-15 : Étant donné une branche `atelier` distante qui n'est pas un registre (fichier manquant ou en trop, valeur non numérique ou avec un zéro en tête), quand `atelier reserve` s'exécute, alors elle ne pousse rien, nomme la branche et l'élément fautif, et se comporte comme une réservation impossible (stock, sinon code 3).
- [ ] AC-16 : Étant donné un type inconnu, un titre vide ou un titre sur plusieurs lignes, quand `atelier reserve` ou `atelier adr new` s'exécute, alors elle sort en erreur d'usage (code 1) sans aucun accès au remote ni commit, et sans toucher au stock.
- [ ] AC-17 : Étant donné des sorties `--porcelain` d'un push (`[rejected]` fetch first, `[rejected]` non-fast-forward, `[remote rejected]` sur échec de verrou ou de mise à jour de la ref, `[remote rejected]` par une règle de protection, autre échec), quand le module pur les classe, alors seuls les trois premiers font recommencer.
- [ ] AC-18 : Étant donné `reserve_stock` à 2, un stock vide et une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier reserve FEAT 'Titre'` s'exécute, alors un seul push ajoute `reserve FEAT-131 · Titre`, `reserve 132 · en réserve` et `reserve 133 · en réserve`, le compteur vaut 133, le stock du clone contient 132 et 133, et la commande rend FEAT-131 ; une seconde réservation rend FEAT-134 sans rien ajouter au stock.
- [ ] AC-19 : Étant donné un stock {132, 133} et un remote injoignable, quand `atelier reserve FIX 'Titre'` s'exécute, alors elle rend FIX-132 avec le code 0 en disant qu'il vient du stock, le stock ne contient plus que 133, et FIX-132 est noté en attente de confirmation ; quand, de nouveau en ligne avec un compteur à 133, `atelier reserve FEAT 'Autre'` s'exécute, alors un seul push ajoute `reserve FIX-132 · Titre` sans changer le compteur, puis `reserve FEAT-134 · Autre` et `reserve 135 · en réserve`, et plus rien n'est en attente.
- [ ] AC-20 : Étant donné `CLAUDE_CODE_REMOTE` à `true` et `reserve_stock` à 2, quand `atelier reserve FEAT 'Titre'` s'exécute, alors aucun numéro n'est mis en stock ; quand `atelier reserve --ahead 2` s'exécute, alors deux commits `reserve <n> · en réserve` sont poussés, les deux numéros sont affichés, et aucun fichier de stock n'est écrit.
- [ ] AC-21 : Étant donné `reserve_stock` négatif ou non entier, quand `atelier reserve FEAT 'Titre'` s'exécute, alors elle signale l'option invalide en la nommant, réserve le chantier et ne renouvelle pas le stock.
- [ ] AC-22 : Étant donné au registre des numéros `en réserve` non confirmés, dont l'un est porté par un dossier sur une branche et un autre est dans le stock du clone, quand `atelier reserve --reclaim` s'exécute, alors elle ne liste que les autres, avec l'auteur et la date, sans rien changer ; `atelier reserve --reclaim <n>` ajoute `<n>` au stock du clone seulement s'il figure dans cette liste.
- [ ] AC-23 : Étant donné un identifiant « à confirmer », quand `atelier reserve --take <ID> 'Titre'` s'exécute sans `--confirm`, alors elle refuse ; avec `--confirm`, en ligne, elle pousse `reserve <ID> · Titre` sans changer le compteur ; pour un numéro du stock du clone, elle le retire du stock.
- [ ] AC-24 : Étant donné deux worktrees du même clone, quand l'un met des numéros en stock, alors l'autre voit le même stock.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : action nouvelle, un push sans demander sur la branche `atelier`, jamais de force ni de suppression (AC-9), jamais sur une branche qui n'est pas un registre (AC-15). Quiconque peut pousser sur le remote peut réserver ; la protection de la branche contre la réécriture relève de l'hébergeur. Le fichier du stock reste dans le dossier git du clone, jamais commité.
- Performance : par chantier réservé, une récupération de la branche `atelier` et un push qui porte confirmations, réservation et renouvellement ; cinq tentatives au plus, 30 secondes au plus en tout. La récupération de toutes les branches n'a lieu qu'à l'amorçage, à `--check` et à `--reclaim` ; la lecture des sources complètes, qu'à l'amorçage et sans registre lisible.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur du commit de réservation et le titre du chantier ou de l'ADR, déjà enregistrés par git dans les commits de documents ; rien de nouveau.
- Compatibilité : nouveau format (branche `atelier`, deux fichiers, fichier du stock), lu strictement (ADR 0037) ; aucun format existant ne change ; une commande retirée (`conventions reserves-id`) et une option ajoutée (`reserve_stock`) : version mineure, annonce au bilan et sur le site. Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Deux clones d'un même dépôt nu, comme dans les tests de FIX-113, et un compagnon de test pour l'AC-8. La concurrence (AC-3, AC-4) se provoque par un point d'injection de la CLI entre la lecture du compteur et le push, dans le test lancé dans le processus (ADR 0033), qui fait réserver B (AC-3) ou fait avancer le dépôt nu à chaque tentative (AC-4) ; un hook `pre-push` ne s'exécute pas (`--no-verify`), et un hook `pre-receive` du dépôt nu produirait un rejet par l'hébergeur, l'autre chemin. Le clone partiel de l'AC-1 se fait avec un refspec limité à la branche par défaut ; le remote injoignable, par une URL vers un dépôt absent. L'option et la session cloud se règlent par les variables d'environnement passées à `runCli`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
