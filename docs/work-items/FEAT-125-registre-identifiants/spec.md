---
id: FEAT-125
type: FEAT
title: Réserver identifiants et numéros d'ADR par une branche registre
status: done
branch: feat/FEAT-125-registre-identifiants
created_at: 2026-12-17
signed_by: Opack
signed_at: 2026-12-22
rel_replaces: FEAT-124
spec_reviewed_at: 2026-12-22
adrs_reviewed: 0055
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 9cfab5049ad5695e5bcd2ffd54a55c330ec4831e
last_slice: 6
reviewed_commit: ef1e0caf1804823b334ff12f345a605c9434daf4
done_at: 2026-12-23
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

Chaque fichier contient un entier décimal sans zéro en tête, suivi d'un saut de ligne (`125\n`). La branche se récupère en ref de suivi (`refs/remotes/<remote>/atelier`), jamais en branche locale. Chaque numéro donné y a son commit, dont le sujet est `reserve <ID> · <titre>` (`reserve FEAT-130 · Titre du chantier`, `reserve ADR 0056 · Titre de l'ADR`, le numéro d'ADR sur quatre chiffres comme ailleurs). Le registre se lit dans l'historique de la branche : qui a pris quel numéro, quand, pour quoi ; la lecture d'un sujet coupe au premier ` · `, et un commit dont le sujet n'a pas cette forme (poussé à la main) est ignoré à la lecture, sans bloquer. Le titre gravé ne suit pas un changement ultérieur du titre de la spec.

**Lecture stricte** (ADR 0037) : une branche `atelier` dont la pointe ne contient pas exactement ces deux fichiers, ou dont un fichier n'a pas ce format, n'est pas un registre. La CLI le dit en nommant la branche et l'élément fautif, ne pousse rien et la traite comme une réservation impossible.

**Protection.** La branche se protège chez l'hébergeur contre le force push et la suppression, et rien d'autre : une règle qui exige une PR ou des statuts de CI ferait refuser chaque réservation. Atelier ne la force ni ne la supprime jamais.

**Réserver** (`atelier reserve <TYPE> '<titre>'`, nouvelle commande) :
1. Valider les arguments avant tout accès réseau : type connu, titre non vide et sur une seule ligne. Une erreur d'usage ne consomme aucun numéro.
2. Récupérer la branche `atelier` du remote.
3. Lire le compteur sur la branche distante et préparer, en partant de sa pointe, une suite de commits construits sans checkout et sans toucher à l'index, à l'arbre de travail ni à `HEAD` : d'abord le rattrapage des numéros en attente de ce clone (voir « Hors ligne »), puis la réservation demandée, au compteur (éventuellement avancé par le rattrapage) plus un.
4. Pousser cette suite d'un coup sur `atelier`, sans force et sans lancer les hooks du dépôt (`--no-verify` : un commit de registre n'a rien à vérifier, et un hook de push qui lance tests ou lint ferait échouer chaque réservation).
5. Classer l'issue du push par `--porcelain`, indépendamment de la langue de git :
   - la branche distante a avancé : `[rejected]` (fetch first, non-fast-forward), ou `[remote rejected]` dont la raison est un échec de verrou ou de mise à jour de la ref : recommencer en 2, cinq tentatives au plus ;
   - tout autre échec (autre `[remote rejected]`, dont une règle de protection, délai dépassé, identité git absente…) : pas de nouvelle tentative.
6. Si la réservation n'a pas abouti, rendre un numéro en attente (voir « Hors ligne »).

Chaque appel au réseau (`fetch`, `push`) se fait sans invite d'identifiants et avec un délai borné, comme le push de `commit-docs` (`remoteEnv`, `PUSH_LIMIT_MS`) ; la réservation entière dure 30 secondes au plus.

La réservation fait d'un bout à l'autre ses commandes git, push compris, sans demander. C'est une exception à la raison qu'avance l'ADR 0026 pour écarter les commandes git qui agissent (un accord que la skill recueille) : le push ne porte que des commits de registre, jamais du contenu de l'utilisateur, et une boucle de tentatives par allers-retours avec la skill serait plus longue et plus fragile.

**Hors ligne : numéro en attente, puis rattrapage.** Quand la réservation est impossible (pas de remote choisi, registre illisible, récupération ou push en échec, cinq refus), la commande ne bloque jamais l'ouverture d'un chantier ni la création d'un ADR :
- elle rend le numéro suivant de ce qu'elle voit : la ref de suivi `atelier` si elle est lisible, sinon les sources actuelles, et dans les deux cas au-dessus des numéros déjà en attente dans ce clone ; après des refus, une dernière récupération bornée relit le compteur, pour que ce numéro dépasse tout candidat refusé ;
- elle note ce numéro **en attente**, avec son identifiant et son titre (une ligne `<ID>\t<titre>` par numéro, `ADR NNNN` pour un ADR), dans un fichier local du clone, placé dans le dossier git commun du dépôt qui porte le registre (`git rev-parse --git-common-dir` : le compagnon s'il y en a un ; partagé par les worktrees), jamais commité, écrit de façon atomique (fichier temporaire puis renommage) ;
- elle dit que le numéro n'est pas réservé et pourquoi, et sort avec le code 3.

Le **rattrapage** a lieu à chaque poussée réussie sur le registre depuis ce clone (`atelier reserve`, `atelier adr new`), et peut se demander seul par `atelier reserve --sync` (que `/atelier:new` lance avant de pousser le brouillon). Pour chaque numéro en attente, dans l'ordre :
- **numéro au-dessus du compteur** : un commit `reserve <ID> · <titre>` le réserve, et le compteur avance jusqu'à lui ; le numéro est rattrapé, sans collision ;
- **numéro déjà réservé au registre pour le même identifiant et le même titre** (par exemple un push réussi mais dont la réponse a expiré) : rien n'est écrit, le numéro est rattrapé ;
- **numéro au plus égal au compteur, réservé pour un autre identifiant, ou pour le même identifiant sous un autre titre** (chantier ou ADR) : rien n'est écrit, et la **collision est signalée** aussitôt, en nommant le commit qui a pris le numéro (identifiant, titre, auteur, date) et le chantier ou l'ADR local à renuméroter ;
- **numéro au plus égal au compteur, sans aucune réservation** (trou laissé par un saut du compteur, sujet poussé à la main) : rien n'est écrit, et un message distinct le signale (« sous le compteur sans réservation ») ; le numéro reste en attente jusqu'à ce que l'utilisateur le retire (`atelier reserve --drop <ID>`), une fois le chantier renuméroté ou abandonné.

Un numéro rattrapé quitte le fichier. Un fichier illisible est signalé en nommant le fichier et l'élément fautif (ADR 0037), puis lu comme vide et **jamais réécrit** : la réservation a lieu quand même, mais un numéro qui devrait y être noté ne l'est pas, et le message le dit. Sans remote du tout, il n'y a ni registre ni rattrapage : la numérotation suit les sources actuelles et les numéros déjà en attente du clone (ADR 0055), sans rien noter ni message ; un fichier des numéros en attente illisible y est signalé comme ailleurs, puis lu comme vide, sans changer le code de sortie ; `reserve` et `adr new` sortent avec le code 0 (avec `--json` : `reserved` à `false`, raison `no-remote`), `--sync` avec 0, et `--check` avec 3, sans rien noter.

**Sortie** de `atelier reserve` (réservation, `--sync`, `--drop`) :

| Cas | Code de sortie | Sortie standard | Sortie d'erreur |
|---|---|---|---|
| Réservé, ou rattrapage sans collision | 0 | l'identifiant réservé (réservation) | les numéros rattrapés |
| Non réservé (noté en attente), ou rattrapage impossible faute de réseau | 3 | l'identifiant (réservation) | la raison |
| Collision ou numéro sous le compteur sans réservation, au rattrapage (l'emporte sur 3) | 5 | l'identifiant réservé ou noté, s'il y en a un | chaque cas |
| Erreur d'usage | 1 | — | le message |

Avec `--json`, la sortie porte l'identifiant, `reserved`, les numéros rattrapés, les collisions et la raison. `--sync` sans rien en attente rend 0 sans accès au réseau ; `--drop` d'un identifiant absent du fichier est une erreur d'usage (1) ; un ADR s'y désigne par `ADR NNNN`, en un ou deux arguments ; `--drop` réussi n'écrit rien sur la sortie standard, nomme le numéro retiré sur la sortie d'erreur et sort avec 0. `--sync` avec des numéros en attente, sur un remote sans branche `atelier`, l'amorce comme une réservation (voir « Amorçage »), sans réservation demandée, et l'annonce. Le type `ADR` est accepté (`atelier reserve ADR '<titre>'`), pour renuméroter un ADR après une collision.

**Amorçage.** Quand la branche `atelier` n'existe pas sur le remote (premier usage, ou branche recréée), la première réservation commence par récupérer toutes les branches du remote, par un refspec explicite (`+refs/heads/*:refs/remotes/<remote>/*`), qu'un clone partiel ne suit pas sinon. Elle crée ensuite la branche par un commit sans parent qui pose chaque compteur au plus grand numéro trouvé par :
- pour les chantiers, les sources de `next-id`, les dossiers de chantier étant lus dans toutes les branches, et pas seulement dans l'arbre courant ;
- pour les ADR, les sources de la numérotation des ADR.

Le commit racine pose chaque compteur au plus grand numéro des sources hors identifiants du fichier en attente (un identifiant en attente compte s'il figure tel quel dans les sources : son propre dossier ou ADR créé hors ligne). Les numéros en attente au-dessus de cette valeur sont réservés par des commits `reserve` juste après le commit racine, et rattrapés : ils ne passent jamais pour des collisions ; ceux d'en dessous suivent le classement du rattrapage. Un même identifiant pris aussi par un autre clone avant l'amorçage n'est pas signalé (limite). Puis elle réserve comme ci-dessus. Sa sortie annonce la création de la branche `atelier` sur le remote. Lors de deux amorçages simultanés, le second push est refusé et le second clone recommence sur la branche créée.

**Une fois amorcé, le registre est la seule source** des numéros ; les sources actuelles ne servent plus qu'à l'amorçage et à une réservation impossible sans registre lisible.

**Chantier** (`/atelier:new`) :
- avant la réservation : le type, le titre (lu dans la source, une page Notion par exemple, si elle le donne), le parent EPIC, et le choix entre rester sur la branche courante ou en créer une ;
- puis `atelier reserve` donne l'identifiant ;
- après : le nom de la branche (qui porte l'identifiant), le dossier, la spec, `atelier use` et le cadrage, comme aujourd'hui.

Un numéro non réservé (code 3) est signalé sans bloquer ; une collision (code 5) est rapportée telle quelle. Le push du brouillon à la fin du cadrage ne réserve plus rien ; il reste, pour sauvegarder le brouillon (un conteneur cloud perd ce qui n'est pas poussé) et pour en faire une PR avant la réalisation, précédé de `atelier reserve --sync`, et a lieu même si `--sync` signale une collision. `atelier conventions reserves-id`, qui disait si ce push réservait l'identifiant, est retiré.

**Identifiant fourni par l'utilisateur** : il sert à reprendre un numéro réservé dont le chantier n'a pas été créé (session interrompue entre la réservation et le dossier, chantier perdu à recréer). `atelier reserve --check <ID> '<titre>'` le contrôle, sans jamais changer le registre :

| Cas | Code de sortie | Comportement de `/atelier:new` |
|---|---|---|
| Réservé sans dossier : un commit `reserve` du registre porte ce numéro (même type ou non), et aucun dossier de chantier ne le porte sur aucune branche ; la sortie donne l'identifiant, le titre, l'auteur et la date de la réservation | 0 | affiche la réservation et demande une confirmation explicite : rien ne dit quel clone ou quelle session l'a faite, peut-être encore en cours |
| Refusé : numéro jamais réservé, ou déjà porté par un dossier de chantier (même numéro, quel que soit le type), commité sur une branche locale ou distante après récupération, ou présent dans l'arbre courant (la raison nomme la branche) | 2 | arrêt, consigne de réserver |
| Non vérifié : registre illisible (pas de remote choisi, échec de la récupération, branche absente ou qui n'est pas un registre) | 3 | avertissement, puis on continue ; `--check` a noté l'identifiant en attente, avec le titre, pour le rattrapage (sans doublon) |
| Refusé hors ligne : registre illisible et identifiant au-delà du prochain numéro visible, soit le plus grand de la ref de suivi (à défaut, des sources actuelles) et des numéros en attente, plus un ; un identifiant égal à ce numéro est accepté comme non vérifié : reprendre un numéro suppose qu'il existe déjà | 2 | arrêt |
| Erreur d'usage | 1 | arrêt |

Avec `--json`, la sortie porte `status` (`reserved`, `refused`, `unverified`), la raison et le commit de réservation. Un identifiant fourni ne fait jamais avancer le compteur, sauf au rattrapage d'un identifiant non vérifié qui le dépasse, ce qui ne peut le porter qu'au prochain numéro visible au moment du contrôle. Les numéros posés par l'amorçage n'ont pas de commit `reserve` : ils ont tous déjà un dossier ou une branche, rien n'est à reprendre ; un chantier d'avant le registre, perdu, ne peut donc plus être recréé sous son identifiant.

**ADR** : `atelier adr new <slug> '<titre>'` valide ses arguments et le chantier actif, puis réserve le numéro dans le registre (`reserve ADR NNNN · <titre>`, avec le rattrapage des numéros en attente), puis crée le fichier sous ce numéro. Une réservation impossible crée l'ADR sous un numéro en attente, avec le code 3 ; une collision au rattrapage rend le code 5, l'ADR demandé étant créé quand même. Le commit seul et le push de l'ADR vide, qui réservaient le numéro (ADR 0047), ne sont plus nécessaires : le contenu de l'ADR part avec le commit de l'étape. Restent les règles de l'ADR 0047 :
- le remote est récupéré une fois au début de l'acceptation d'un ADR, avant le premier contrôle de son numéro ;
- un numéro n'est jamais réutilisé ni un trou comblé ;
- un ADR réservé dont on ne veut plus se rejette, il ne se supprime jamais (ADR 0014).

**`atelier next-id <TYPE>`** reste une lecture sans effet et sans réseau : le prochain identifiant au-dessus de la ref de suivi `atelier` (ou des sources actuelles sans ref de suivi) et, dans les deux cas, des numéros en attente du clone.

Limites acceptées :
- un numéro donné hors ligne peut être pris ailleurs avant le rattrapage : la collision est alors signalée au rattrapage, et la renumérotation reste à la main ; le stock de numéros réservés d'avance, qui l'évite, est un chantier suivant ;
- un numéro repris par `--check` hors ligne sous un titre modifié depuis sa réservation ressort en collision au rattrapage (code 5), à retirer par `atelier reserve --drop` ; deux clones qui prennent le même identifiant sous le même titre ne sont pas départagés ;
- un chantier ouvert hors ligne dont la branche est poussée plus tard par une autre étape (`commit-docs` au plan, par exemple) reste non réservé jusqu'à la prochaine réservation ou au prochain `--sync` de ce clone ;
- deux sessions qui reprennent en même temps le même identifiant réservé passent toutes deux le contrôle ;
- deux worktrees du même clone qui réservent au même moment peuvent écraser le fichier des numéros en attente : un rattrapage peut se perdre ;
- une CI déclenchée par tout push tourne aussi sur la branche `atelier` à chaque réservation : le site dit de l'en exclure.

Hors périmètre :
- le stock de numéros réservés d'avance pour travailler hors ligne sans collision (chantier suivant, qui dépend de celui-ci) ;
- un identifiant provisoire renommé une fois en ligne (écarté, voir `decisions.md`) ;
- un identifiant calqué sur une source externe (numéro de ticket, TEC-64/F2) ;
- la correction des collisions déjà présentes dans un dépôt, et la renumérotation outillée d'une collision signalée ;
- la pose de la protection de la branche par atelier (relève de l'hébergeur ; documentée seulement).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/registry.mjs` (nouveau domaine, pur) : il porte
  - la lecture stricte d'un compteur et d'une pointe de registre, et celle du fichier des numéros en attente ;
  - le sujet `reserve <ID> · <titre>` et sa lecture ;
  - la suite de commits d'une réservation (rattrapage, puis réservation) et le classement de chaque numéro en attente (rattrapé, déjà réservé, collision) ;
  - le classement de `--check` ;
  - les valeurs d'amorçage à partir des sources ;
  - la validation du titre ;
  - le classement de l'issue d'un push à partir de sa sortie `--porcelain` et la décision de recommencer.
- `lib/cli/registry.mjs` : `atelier reserve` (`--sync`, `--drop`, `--check`, `--json`) et la réservation appelée par `adr new`. Il enchaîne `git fetch`, `hash-object`, `mktree`, `commit-tree` et `push --porcelain --no-verify <commit>:refs/heads/atelier`, sans force ; chaque appel au réseau sans invite et avec un délai (`remoteEnv`, `PUSH_LIMIT_MS`, comme `lib/cli/commit-docs.mjs`), 30 secondes au plus en tout. Un point d'injection entre la lecture du compteur et le push sert aux tests de concurrence, lancés dans le processus (ADR 0033). Le remote est celui de la branche par défaut, par la règle du remote (ADR 0028), y compris en compagnon.
- Amorçage et `--check` : dossiers de chantier de toutes les branches (index des chantiers déjà utilisé par `atelier list`).
- Nouvel ADR proposé (0055), qui remplace l'ADR 0047 et dit l'exception à la raison de l'ADR 0026.
- `FIXED_NAMES` (`lib/common.mjs`) : le nom de la branche `atelier`, les noms des deux fichiers et du fichier des numéros en attente, le mot `reserve` des sujets, identiques dans toutes les langues (ADR 0015).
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
  - `reference/commandes.md`, `reference/limites.md`, `reference/nomenclature.md`, `reference/configuration.md` (lien vers l'identifiant non réservé) ;
  - `projet/compagnon.md`, `projet/pret-pour-ia.md` ;
  - `cycle/intention.md`, `cycle/conception.md`, `fondations/chantier.md` ;
  - la protection de la branche `atelier`, l'exclusion de la CI, le travail hors ligne (numéro en attente, rattrapage, collision signalée).
- Le suivi TEC-37/F3 (`AC-27` pris pour un identifiant par `highestChantierNumber`) touche les sources de l'amorçage. Il reste hors périmètre.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées du 2026-12-17 au 2026-12-22, voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un dépôt nu sans branche `atelier`, et un clone qui ne voit localement que la branche par défaut, alors que le plus grand identifiant de chantier est FEAT-130, porté par le dossier d'une branche distante que le clone n'a pas récupérée, et le plus grand numéro d'ADR 54, quand `atelier reserve FEAT 'Titre'` s'exécute, alors :
  - la branche `atelier` du remote est créée par un commit sans parent qui pose `last-work-item-id` à `130\n` et `last-adr-id` à `54\n` ;
  - ce commit est suivi d'un commit `reserve FEAT-131 · Titre` qui pose `last-work-item-id` à `131\n` ;
  - la sortie annonce la création de la branche ;
  - la commande rend FEAT-131 avec le code 0 ;
  - dans le même état initial, avec FEAT-131 en attente, `atelier reserve --sync` crée la branche de la même façon, rattrape FEAT-131 et annonce la création.
- [ ] AC-2 : Étant donné une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier reserve FIX 'Titre'` s'exécute, alors :
  - elle pousse sans force un commit dont le parent est l'ancienne pointe, qui ne change que `last-work-item-id` (`131\n`) et porte le sujet `reserve FIX-131 · Titre` ;
  - elle rend FIX-131 avec le code 0 ;
  - `HEAD`, l'index et l'arbre de travail du clone restent inchangés.
- [ ] AC-3 : Étant donné deux clones A et B d'un même dépôt nu, et B qui réserve après que A a lu le compteur mais avant son push (point d'injection), quand le push de A est refusé, alors A récupère de nouveau, réserve le numéro suivant celui de B, et les deux identifiants rendus diffèrent.
- [ ] AC-4 : Étant donné un dépôt nu qui avance à chaque tentative de A (point d'injection), quand `atelier reserve` a vu cinq refus, alors elle s'arrête, dit que le numéro n'est pas réservé et pourquoi, rend avec le code 3 un numéro supérieur au dernier candidat refusé, et le note en attente.
- [ ] AC-5 : Étant donné un remote injoignable qui ne répond pas dans le délai et une ref de suivi `atelier` à 130, quand `atelier reserve FEAT 'Titre'` s'exécute deux fois, alors chaque appel rend la main dans la durée totale de 30 secondes, avec le code 3 ; le premier rend FEAT-131, le second FEAT-132 (au-dessus du numéro en attente), et les deux sont notés en attente avec leur titre.
- [ ] AC-6 : Étant donné une branche `atelier` distante dont `last-adr-id` vaut 55, quand `atelier adr new <slug> 'Titre'` s'exécute, alors elle réserve 56 par un commit `reserve ADR 0056 · Titre` qui ne change que `last-adr-id`, puis crée l'ADR proposé sous le numéro 0056, avec le code 0 ; avec un remote injoignable, elle crée l'ADR sous un numéro noté en attente, avec le code 3.
- [ ] AC-7 : Étant donné un identifiant fourni, quand `atelier reserve --check <ID>` s'exécute, alors elle rend :
  - 0 pour un numéro réservé au registre (même pour un autre type) sans dossier sur aucune branche, avec l'identifiant, le titre, l'auteur et la date de la réservation ;
  - 2 pour un numéro jamais réservé, ou porté par un dossier, en nommant sa branche ;
  - 3 sans registre lisible, en notant l'identifiant en attente avec son titre ;
  - 2 sans registre lisible pour un identifiant au-delà du prochain numéro visible ;
  et ne change jamais le registre, ni le fichier des numéros en attente hors du cas 3.
- [ ] AC-8 : Étant donné un projet en compagnon, quand un chantier ou un ADR est numéroté, alors la branche `atelier` est lue et poussée sur le remote du compagnon, un numéro en attente est noté dans le dossier git du compagnon, et le dépôt du code ne reçoit aucune branche, aucun commit ni aucun fichier.
- [ ] AC-9 : Étant donné toute réservation, quand la CLI pousse, alors les arguments du push contiennent `--no-verify` et ne contiennent ni option de force ni suppression de branche (vérifié par test sur les arguments et par revue du code).
- [ ] AC-10 : Étant donné une ref de suivi `atelier` dont `last-work-item-id` vaut 130, quand `atelier next-id FEAT` s'exécute, alors il rend FEAT-131 sans accès au réseau, sans rien commiter ni pousser ; avec un numéro 131 en attente, il rend FEAT-132 ; sans ref de suivi, il rend le numéro suivant des sources actuelles, comme aujourd'hui. Dans un dépôt sans aucun remote, `atelier reserve FEAT 'Titre'` rend avec le code 0 le numéro qui suit les sources et les numéros de chantier déjà en attente du clone, sans message, sans rien noter (un fichier des numéros en attente illisible est signalé, en nommant le fichier et l'élément fautif), et `--json` porte `reserved` à `false` et la raison `no-remote`.
- [ ] AC-11 : Étant donné le chantier livré, quand on lance `atelier conventions reserves-id FEAT-1`, alors la commande répond par l'usage de `conventions`, qui ne cite plus `reserves-id`.
- [ ] AC-12 : Étant donné le chantier livré, quand on relit `skills/new/SKILL.md`, alors (vérifié par revue) :
  - type, titre, parent et choix de branche sont demandés avant la numérotation, le nom de la branche après ;
  - l'identifiant vient de `atelier reserve` ;
  - un identifiant fourni passe par `atelier reserve --check`, avec la réservation affichée et une confirmation explicite dans le cas « réservé sans dossier » ;
  - un numéro non réservé (code 3) est signalé sans bloquer, une collision (code 5) rapportée ;
  - un identifiant fourni passe le titre à `--check` ;
  - le push du brouillon est gardé comme sauvegarde, précédé de `atelier reserve --sync`, fait même en cas de collision, sans parler de réservation.
- [ ] AC-13 : Étant donné le chantier livré, quand on relit la recette de création d'un ADR (`skills/plan/SKILL.md` §5 étape 4, `ADR_CREATION_RECIPE`, `templates/decisions.md`), `skills/adr/SKILL.md` et les skills qui renvoient à la recette, alors le numéro vient de `atelier adr new`, sans commit seul ni push de l'ADR vide pour réserver, une collision au rattrapage est rapportée, et l'acceptation récupère toujours le remote avant le premier contrôle du numéro (vérifié par revue).
- [ ] AC-14 : Étant donné le chantier livré, quand on relit le site (pages de la section 3), alors il décrit le registre (branche `atelier`, deux fichiers et leur format, sujets des commits, amorçage), sa place dans le compagnon, le hors-ligne (numéro en attente, rattrapage, collision signalée, `--sync`, `--drop`), la protection à poser chez l'hébergeur (force push et suppression seulement) et l'exclusion de la CI, et ne parle plus de réservation par le push du brouillon (vérifié par revue).
- [ ] AC-15 : Étant donné une branche `atelier` distante qui n'est pas un registre (fichier manquant ou en trop, valeur non numérique ou avec un zéro en tête), quand `atelier reserve` s'exécute, alors elle ne pousse rien, nomme la branche et l'élément fautif, rend un numéro avec le code 3 et le note en attente.
- [ ] AC-16 : Étant donné un type inconnu, un titre vide ou un titre sur plusieurs lignes, quand `atelier reserve` ou `atelier adr new` s'exécute, alors elle sort en erreur d'usage (code 1) sans aucun accès au remote, aucun commit ni aucune écriture du fichier des numéros en attente.
- [ ] AC-17 : Étant donné des sorties `--porcelain` d'un push (`[rejected]` fetch first, `[rejected]` non-fast-forward, `[remote rejected]` sur échec de verrou ou de mise à jour de la ref, `[remote rejected]` par une règle de protection, autre échec), quand le module pur les classe, alors seuls les trois premiers font recommencer.
- [ ] AC-18 : Étant donné FEAT-131 et ADR 0056 en attente avec leur titre, et une branche `atelier` distante à 130 pour les chantiers et 55 pour les ADR, quand `atelier reserve FIX 'Autre'` s'exécute, alors un seul push ajoute `reserve FEAT-131 · <titre>`, `reserve ADR 0056 · <titre>` puis `reserve FIX-132 · Autre`, les compteurs valent 132 et 56, la commande rend FIX-132 avec le code 0 et cite les numéros rattrapés, et le fichier des numéros en attente est vide.
- [ ] AC-19 : Étant donné FEAT-131 en attente, et une branche `atelier` distante dont le compteur vaut 133 avec un commit `reserve FIX-131 · Autre`, quand `atelier reserve --sync` s'exécute, alors elle ne pousse rien pour 131, signale la collision avec FIX-131 (titre, auteur, date) et le chantier local FEAT-131, sort avec le code 5, et FEAT-131 reste en attente ; `atelier reserve --drop FEAT-131` le retire ensuite du fichier.
- [ ] AC-20 : Étant donné FEAT-131 en attente sous le titre `Titre` et un commit `reserve FEAT-131 · Titre` déjà au registre (push abouti dont la réponse a expiré), quand `atelier reserve --sync` s'exécute, alors elle ne pousse rien, compte FEAT-131 comme rattrapé, le retire du fichier, et sort avec le code 0.
- [ ] AC-21 : Étant donné un fichier des numéros en attente illisible, quand `atelier reserve FEAT 'Titre'` s'exécute en ligne, alors elle signale le fichier et l'élément fautif, le lit comme vide sans le réécrire, et réserve le chantier.
- [ ] AC-22 : Étant donné deux worktrees du même clone, quand l'un note un numéro en attente, alors l'autre le voit, et son prochain `atelier reserve --sync` le rattrape.
- [ ] AC-23 : Étant donné un dépôt nu sans branche `atelier` et un clone qui a créé hors ligne FEAT-131 (dossier) et noté FEAT-131 en attente, quand `atelier reserve FIX 'Titre'` s'exécute en ligne, alors l'amorçage pose le compteur à 130 puis réserve `reserve FEAT-131 · <titre>`, puis `reserve FIX-132 · Titre`, sans signaler de collision.
- [ ] AC-24 : Étant donné FEAT-129 en attente et un registre à 133 sans aucun commit `reserve` pour 129, quand `atelier reserve --sync` s'exécute, alors il ne pousse rien pour 129, le signale comme « sous le compteur sans réservation », distinct d'une collision, et sort avec le code 5.
- [ ] AC-25 : Étant donné ADR 0056 en attente et un registre où `reserve ADR 0056 · Autre` existe, quand `atelier adr new <slug> 'Titre'` s'exécute en ligne, alors il crée l'ADR demandé sous le numéro suivant le compteur, signale la collision sur 0056, et sort avec le code 5.
- [ ] AC-26 : Étant donné un fichier des numéros en attente illisible et un remote injoignable, quand `atelier reserve FEAT 'Titre'` s'exécute, alors elle rend un numéro non réservé (code 3), dit qu'il n'a pas pu être noté, et laisse le fichier inchangé ; `--sync` sans rien en attente rend 0 sans accès au réseau ; `--drop` d'un identifiant absent rend 1 ; avec ADR 0056 en attente, `--drop ADR 0056` et `--drop 'ADR 0056'` le retirent, avec le code 0 et rien sur la sortie standard.
- [ ] AC-27 : Étant donné FEAT-131 en attente sous le titre `Hors ligne` et un registre où `reserve FEAT-131 · Autre sujet` existe (pris en ligne par un autre clone), quand `atelier reserve --sync` s'exécute, alors elle ne pousse rien pour 131, signale la collision avec `FEAT-131 · Autre sujet` (titre, auteur, date) et le chantier local FEAT-131, sort avec le code 5, et FEAT-131 reste en attente ; de même pour un ADR (AC-25).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : action nouvelle, un push sans demander sur la branche `atelier`, jamais de force ni de suppression (AC-9), jamais sur une branche qui n'est pas un registre (AC-15). Quiconque peut pousser sur le remote peut réserver ; la protection de la branche contre la réécriture relève de l'hébergeur. Le fichier des numéros en attente reste dans le dossier git du clone, jamais commité.
- Performance : par réservation, une récupération de la branche `atelier` et un push qui porte rattrapages et réservation ; cinq tentatives au plus, 30 secondes au plus en tout. La récupération de toutes les branches n'a lieu qu'à l'amorçage et à `--check` ; la lecture des sources complètes, qu'à l'amorçage et sans registre lisible.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur du commit de réservation et le titre du chantier ou de l'ADR, déjà enregistrés par git dans les commits de documents ; rien de nouveau.
- Compatibilité : nouveau format (branche `atelier`, deux fichiers, fichier des numéros en attente), lu strictement (ADR 0037) ; aucun format existant ne change ; une commande retirée (`conventions reserves-id`) : version mineure, annonce au bilan et sur le site. Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Deux clones d'un même dépôt nu, comme dans les tests de FIX-113, et un compagnon de test pour l'AC-8. La concurrence (AC-3, AC-4) se provoque par un point d'injection de la CLI entre la lecture du compteur et le push, dans le test lancé dans le processus (ADR 0033), qui fait réserver B (AC-3) ou fait avancer le dépôt nu à chaque tentative (AC-4) ; un hook `pre-push` ne s'exécute pas (`--no-verify`), et un hook `pre-receive` du dépôt nu produirait un rejet par l'hébergeur, l'autre chemin. Le clone partiel de l'AC-1 se fait avec un refspec limité à la branche par défaut ; le remote injoignable, par une URL vers un dépôt absent ou un remote qui ne répond pas.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-22 : cinq précisions relevées par le planner à la conception (réponses par défaut retenues avec l'utilisateur) : sortie sans aucun remote (AC-10 complété) ; valeur de la racine d'amorçage hors numéros en attente, et limite associée (AC-23) ; portée de « porté par un dossier » et du prochain numéro visible pour `--check` ; `--sync` qui amorce une branche absente quand des numéros attendent (AC-1 complété) ; désignation d'un ADR pour `--drop` et sortie de `--drop` (AC-26 complété).
- 2026-12-22 : tests rouverts (gel quitté : 603a01e) (Claude) : OD1 (overfit-checker, tranche 1) : test ajouté pour AC-15, numéro de repli tiré des sources et non du compteur d'une branche qui n'est pas un registre
- 2026-12-22 : tests regelés : cbf4741
- 2026-12-22 : tests rouverts (gel quitté : 45aa1a4) (Claude) : OD2, OD3 (overfit-checker, tranche 2) : tests ajoutés pour la dernière récupération après refus quand le registre avance de plus d'un cran (AC-4) et pour plusieurs remotes sans choix (code 3, noté en attente)
- 2026-12-22 : tests regelés : 22e154d
- 2026-12-22 : tests rouverts (gel quitté : 22e154d) (Claude) : RD5 (revue 1, tranche 2) : test ajouté pour un échec d'écriture du fichier des numéros en attente (code 3, identifiant rendu, pas pu être noté, fichier inchangé)
- 2026-12-22 : sans aucun remote, le numéro rendu (`reserve`, `adr new`) dépasse aussi les numéros déjà en attente du clone, sans rien noter, et un fichier des numéros en attente illisible est signalé (AC-10 et § Hors ligne), pour suivre l'ADR 0055 (« au-dessus […] des numéros en attente du clone ») que la spec contredisait (RB1, revue 1, tranche 2)
- 2026-12-22 : tests regelés : 89e596a
- 2026-12-22 : tests rouverts (gel quitté : 3b77e09) (Claude) : OD5, OD6 (surapprentissage tranche 3) : tests ajoutés pour une nouvelle tentative pendant un rattrapage (AC-19) et le classement entre compteurs (AC-19, AC-24)
- 2026-12-22 : tests regelés : 3c3cb22
- 2026-12-22 : tests rouverts (gel quitté : 3c3cb22) : RD6 et RD7 (revue 1 de la tranche 3) : test pur de la planification du rattrapage (RD6) et refus en erreur d’usage d’une option placée après le type (RD7, option A)
- 2026-12-22 : tests regelés : 1f2a79a
- 2026-12-22 : tests rouverts (gel quitté : 1f2a79a) (Claude) : OD7 (surapprentissage, corrections de la revue 1 de la tranche 3) : test de bout en bout d’une collision avec une réservation écrite dans le même passage (auteur et date)
- 2026-12-22 : tests regelés : e20d422
- 2026-12-22 : tests rouverts (gel quitté : cb0cf04) (Claude) : OD8 et OD9 (surapprentissage tranche 4) : --check non vérifié avec un fichier des numéros en attente illisible dit que l’identifiant n’est pas noté (OD8) ; amorçage dont le push est refusé sans branche avancée (OD9)
- 2026-12-23 : tests regelés : 8737bc1
- 2026-12-23 : tests rouverts (gel quitté : 8737bc1) : RB2 et RD10 (revue 1 tranche 4) : --check refusé beyond-next-id signale un fichier des numéros en attente illisible (RB2) ; --check <ID> suivi d’une option de rattrapage est une erreur d’usage (RD10)
- 2026-12-23 : tests regelés : 6b2736a
- 2026-12-23 : tests rouverts (gel quitté : 7e03235adb5639f876a8d3a0e8464942bdf5b6b0) : U10 (décision d’Opack) : retrait des tests de reserves-id (conventions, conventions-companion) et réduction du test de companion-roots à sa moitié next-id, AC-11 retirant la commande
- 2026-12-23 : tests regelés : b1d1de3
- 2026-12-23 : rattrapage : un numéro en attente n'est rattrapé que s'il est réservé au registre pour le même identifiant et le même titre ; même identifiant sous un autre titre, chantier ou ADR : collision signalée (code 5) ; limite : un `--check` hors ligne sous un titre modifié depuis la réservation donne une collision, à retirer par `--drop`. Pourquoi : comparé au seul identifiant, deux clones qui prennent le même FEAT-131 (l'un hors ligne, l'autre en ligne) ne voyaient aucune collision, et l'AC-25 (collision d'ADR) était impossible ; constat à l'implémentation de la tranche 5, choix d'Opack (decisions.md) ; AC-20 précisé (même titre), AC-27 ajouté
- 2026-12-23 : tests rouverts (gel quitté : b1d1de3) : Amendement du rattrapage (choix d’Opack) : les deux tests AC-20 « sous un autre titre : rattrapé » (registry-catch-up-plan.test.mjs:71, registry-catch-up.test.mjs:234) deviennent des collisions ; tests de l’AC-27 (même identifiant sous un autre titre : collision, chantier et ADR)
- 2026-12-23 : tests regelés : ecb6460
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
