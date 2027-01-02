---
id: FEAT-53
type: FEAT
title: Détecter les ADR au fil du chantier
status: done
branch: feat/FEAT-53-detecter-adr
created_at: 2026-12-02
signed_by: Opack
signed_at: 2026-12-02
rel_parent: EPIC-50
rel_depends_on: TEC-51
rel_origin: TEC-51/F1, FEAT-49/F1, FEAT-52/F4, FIX-54/F4
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 2fdfc29eea01c61e275f96be2c56340c20ec74a7
last_slice: 11
reviewed_commit: 6e9a5ee3978139303a00565f22126c64bc1c289b
done_at: 2026-12-08
---

# FEAT-53 Détecter les ADR au fil du chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 2 d'EPIC-50 « Ne plus rater les ADR » (spec signée, §3 AC-3 à AC-9, §4 cadre). TEC-51 a rattrapé douze décisions en ADR 0002 à 0013, acceptés par l'utilisateur et tracés à la main dans son `decisions.md`. Rien n'empêche encore de refaire l'erreur :
- le seul déclencheur d'un ADR est une ligne en fin de `/atelier:close`, au pire moment, sans critère ni contrôle ;
- l'agent peut écrire un ADR « accepté » lui-même, ou réécrire un ADR accepté : `docs/**` est un chemin libre de la garde ;
- ni le spec-critic, ni le reviewer, ni le planner ne lisent `docs/decisions/` : une spec ou un code qui contredit un ADR accepté passe ;
- le numéro d'un ADR se choisit à la main, avec un risque de collision entre chantiers parallèles (déjà vécu pour les identifiants de chantier, FIX-42 / FEAT-43) ;
- un statut écrit dans le fichier ne se voit pas : pour savoir quelles règles s'appliquent, il faut ouvrir chaque ADR ;
- le template d'ADR, le template de `decisions.md`, la section Process et le site (« en dix lignes ») ne décrivent pas le format du §4 d'EPIC-50.

Si on ne fait rien, avec EPIC-14 qui porte atelier sur d'autres dépôts, chaque projet retombe dans le cas d'atelier avant EPIC-50 : des décisions dans les bilans et la mémoire de l'assistant, et des ADR acceptés par l'agent lui-même.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**L'emplacement d'un ADR dit s'il s'applique** ; aucun statut n'est écrit dans le fichier. Un fichier d'ADR se nomme `NNNN-<slug>.md` (`^\d{4}-[a-z0-9]+(-[a-z0-9]+)*\.md$`) ; les autres fichiers de ces dossiers (`.gitkeep` de `/atelier:init`) ne sont ni des ADR ni protégés.

| État | Emplacement | Qui l'écrit |
|---|---|---|
| proposé | `adr/` du dossier du chantier qui le rédige | l'agent, librement, tant que le chantier est ouvert |
| rejeté | `adr/rejected/` du dossier du chantier | la commande de rejet ; figé ensuite |
| accepté (en vigueur) | racine de `docs/adr/` (le `adrDir`) | la commande d'acceptation ; figé ensuite |
| remplacé (obsolète) | `docs/adr/superseded/`, avec « Remplacée par : NNNN » | la commande d'acceptation du nouvel ADR ; figé ensuite |

Le dossier des ADR s'appelle `docs/adr/` et non plus `docs/decisions/` (décision de Didier, 2026-12-02) : `decisions.md` désigne le journal du chantier, `adr/` les ADR, partout. Les ADR 0001 à 0013 y sont déplacés tels quels ; la clé de configuration `decisionsDir` devient `adrDir`, sans lecture de l'ancienne clé (ADR 0011).

Un ADR accepté ne s'amende pas : un changement, même partiel, est un nouvel ADR qui réénonce toute la règle et porte « Remplace : NNNN ». La racine de `docs/adr/` ne contient donc que des règles en vigueur. Les citations se font par numéro, jamais par chemin.

Au fil d'un chantier, une décision qui s'impose aux chantiers suivants (critère du §4 d'EPIC-50) devient un ADR au moment où elle se prend, en général au plan :
1. **Création.** Claude demande à la CLI un nouvel ADR : la CLI prend le plus grand numéro trouvé dans le dossier des ADR et dans les dossiers `adr/` des chantiers (sous-dossiers compris), dans l'arbre courant et toutes les branches connues, ajoute 1 (jamais un trou comblé), et crée le fichier depuis le template dans le dossier `adr/` du chantier actif, avec le chantier en « Chantiers d'origine ». Le nom du fichier vient d'un slug donné par Claude ; il n'a pas à reprendre le titre mot pour mot (TEC-51/F1).
2. **Journal.** L'entrée de `decisions.md` qui prend la décision porte la ligne `- Portée : projet, ADR NNNN`.
3. **Acceptation.** L'utilisateur lance `/atelier:adr <NNNN>`, réservée comme `/atelier:sign`. Pour accepter, elle fait d'abord relire l'ADR par le spec-critic en mode ADR (règles de contenu du §4 d'EPIC-50, aucun contenu de chantier, pas de contradiction avec un ADR en vigueur qu'il ne remplace pas), présente ses points, puis demande « J'accepte l'ADR NNNN ? ». Sur un « oui » explicite, la CLI contrôle la forme, écrit la date, déplace l'ADR dans le dossier des ADR, déplace l'ADR qu'il remplace dans `superseded/` avec « Remplacée par », et ajoute au `decisions.md` du chantier l'entrée de trace, et rend la liste des chemins touchés ; le skill commite exactement ces chemins. Pour rejeter : ni relecture ni contrôle de forme, la CLI déplace l'ADR dans `adr/rejected/` et ajoute l'entrée de trace.
4. **Lecture.** `atelier adr list` donne les ADR en vigueur (numéro, titre, chemin). `new`, `sign`, `plan`, `review` la lancent et passent la liste au spec-critic, au planner et au reviewer, qui ouvrent ceux qui touchent au chantier, signalent en bloquant une spec ou un code qui en contredit un sans le remplacer, et en point à discuter une décision de portée projet non marquée. Le planner signale une décision candidate ; `/atelier:plan` crée l'ADR par la CLI.
5. **Protection.** La garde refuse à l'agent, par les outils d'édition, toute écriture dans le dossier des ADR (sous-dossiers compris) et dans les dossiers `adr/rejected/` ; par le shell, la fin de tour signale une telle modification non commitée, sans jamais demander de la défaire (ADR 0004).
6. **Clôture.** `atelier close-check` refuse la clôture tant qu'il reste un ADR proposé dans le dossier du chantier, qu'une entrée de portée projet ne cite pas un ADR accepté ou rejeté, ou que deux ADR portent le même numéro.

La ligne « propose un ADR » de la fin de `/atelier:close` disparaît : l'ADR ne s'écrit plus à la clôture.

Ce chantier s'applique sa propre méthode : son plan produit, en proposé, l'ADR de la règle des ADR (critère de fin d'EPIC-50) ; cet ADR est accepté par la commande livrée avant la clôture (AC-15).

Hors périmètre :
- les écarts au code des ADR 0002 à 0013 (suites TEC-51/F2 à F8) ;
- l'identité du signataire (`signed_by`, TEC-51/F6) : la commande d'acceptation prend le nom comme `atelier sign` ;
- un contrôle par la CLI du fond d'un ADR (une décision, deux options écartées, une conséquence négative, « doit / ne doit jamais », pas de contenu de chantier) : il relève de la relecture par le spec-critic et de la revue ; seule la forme est contrôlée ;
- la réécriture des ADR 0001 à 0013 (leur ligne `Statut : acceptée` reste, inerte, sauf retrait au remplacement), du chemin `docs/decisions/` cité par les chantiers clos, des `decisions.md` et des bilans des chantiers clos ;
- les ADR proposés d'un chantier abandonné : ils restent dans son dossier, hors vigueur, sans contrôle ;
- le bruit des `decisions.md` (EPIC-50 §5).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- CLI (ADR 0002) : nouveau domaine `lib/adr.mjs` (en-tête et forme d'un ADR, numéro libre, plan des déplacements, contrôles de clôture) et `lib/cli/adr.mjs` (`atelier adr new|accept|reject|list`, lectures des branches) ; `close-check` dans `lib/close.mjs` ; garde dans `lib/write-guard.mjs`, avant la règle des chemins libres (comme la spec) ; fin de tour dans `lib/stop-hook.mjs`, avant ses sorties anticipées (phase `writing-tests`, aucun fichier de code modifié).
- Lecture des branches : celle de l'index des relations (`lib/cli/relations.mjs` : `for-each-ref` puis `git cat-file --batch`), dont le coût ne croît pas avec le nombre de branches (ADR 0001) ; pas celle de `next-id`, qui lit les noms de branche et les sujets de commit.
- Noms fixes dans `FIXED_NAMES` (ADR 0010) : `docs/adr` (remplace `docs/decisions`), `adr`, `rejected`, `superseded` ; clé `adrDir` dans `DEFAULT_CONFIG`, `.claude/atelier.json`, `/atelier:init`, `site/reference/configuration.md`, `site/projet/installation.md`. Termes lus ou écrits par le code dans `VOCABULARY` (ADR 0009) : champs d'en-tête (`Date`, `Décision prise le`, `Chantiers d'origine`, `Remplace`, `Remplacée par`, et `Statut`, seulement pour le refuser ou le retirer), titres des sections, ligne de portée, entrées de trace. Aucun statut n'est lu comme état.
- Les ADR 0001 à 0013 sont déplacés dans `docs/adr/` sans changement de contenu : 0001 porte « Chantier d'origine » au singulier, tous portent une ligne `Statut :` désormais inerte.
- Relecture d'un ADR : le spec-critic reçoit un mode ADR plutôt qu'un nouveau sous-agent (décision de Didier, 2026-12-02 : même métier, relire un document avant un engagement humain) ; numéros `AB` et `AD` ajoutés à `REVIEW_ID_PREFIXES`, tirés comme `SB` et `SD` des mentions dans `spec.md` et `decisions.md`.
- Skills et agents : `new`, `sign`, `plan`, `review`, `close`, le nouveau skill `adr`, `agents/planner.md` (FEAT-49/F1), `agents/reviewer.md`, `agents/spec-critic.md`.
- Templates : `adr.md` (format du §4 d'EPIC-50 amendé), `decisions.md` (ligne de portée), `process.md`, `report.md` (section « Choix techniques » qui renvoie aux ADR au lieu de recevoir les décisions structurantes).
- Site : `site/projet/pret-pour-ia.md` (section « Les ADR »), `site/reference/limites.md` (ADR 0004), `site/reference/commandes.md`, glossaire, `site/fondations/trace.md`, `site/agent/revue.md` ; montée de version dans la dernière tranche.
- EPIC-50 : son §4 (format, statuts) est amendé pour le modèle par emplacement, sans changer ses critères.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Tranchées par Didier le 2026-12-02 : dossier `docs/adr/` au lieu de `docs/decisions/` ; commande `/atelier:adr <NNNN>` ; ligne de portée `- Portée : projet, ADR NNNN` ; état d'un ADR donné par son emplacement, sans statut écrit, l'ADR remplacé rangé dans `superseded/` ; close-check bloque sur un ADR encore proposé ; l'acceptation contrôle la forme, le spec-critic en mode ADR juge le fond.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné le dossier des ADR avec 0001 à 0013 dans l'arbre courant, un 0014 dans le dossier `adr/` d'un chantier sur une autre branche connue seulement, et un 0016 dans `superseded/`, quand Claude lance `atelier adr new <slug> <titre>`, alors la CLI crée `0017-<slug>.md` depuis le template dans le dossier `adr/` du chantier actif, avec le titre, « Chantiers d'origine » au chantier actif et `Date` vide, et rend son chemin ; sans aucun ADR nulle part, le numéro est `0001`.
- [ ] AC-2 : Étant donné `atelier adr new`, quand le slug ne suit pas `^[a-z0-9]+(-[a-z0-9]+)*$`, que le fichier existe déjà, qu'il n'y a pas de chantier actif ou que le chantier actif est `done` ou `abandoned`, alors la commande refuse sans rien écrire.
- [ ] AC-3 : Étant donné un ADR proposé du chantier actif, quand l'utilisateur l'accepte, alors la CLI écrit `Date :` à la date du jour, le déplace dans le dossier des ADR et ajoute au `decisions.md` du chantier (créé depuis le template s'il manque) l'entrée `## AAAA-MM-JJ : ADR NNNN acceptée par <nom>` ; la commande rend en JSON la liste des chemins touchés (anciens et nouveaux emplacements, ADR remplacé compris, `decisions.md`) et le skill commite exactement ces chemins (test pour la liste, revue pour le skill).
- [ ] AC-4 : Étant donné l'acceptation d'un ADR, quand il lui manque « Chantiers d'origine », l'une des quatre sections du template ou un contenu hors commentaires dans l'une d'elles, que le numéro de son titre diffère de celui de son fichier, qu'il dépasse 1 500 mots, qu'il porte une ligne `Statut :`, que son numéro est porté par un autre fichier dans l'arbre courant ou une branche connue (une copie du même numéro dans le dossier `adr/` du même chantier, sur n'importe quelle branche, ne compte pas), ou qu'il n'est pas dans le dossier `adr/` du chantier actif, alors la CLI refuse sans rien écrire en nommant la cause ; elle refuse aussi sur un chantier actif absent, `done` ou `abandoned`.
- [ ] AC-5 : Étant donné un ADR proposé qui porte « Remplace : NNNN », quand il est accepté, alors l'ADR NNNN passe du dossier des ADR à `superseded/` avec la ligne « Remplacée par : » le nouveau numéro et sans sa ligne `Statut :` s'il en avait une, dans la même opération ; un « Remplace » vers un numéro absent du dossier des ADR (hors `superseded/`) est refusé sans rien écrire.
- [ ] AC-6 : Étant donné un ADR proposé du chantier actif, quand l'utilisateur le rejette, alors la CLI le déplace dans `adr/rejected/` et ajoute l'entrée `## AAAA-MM-JJ : ADR NNNN rejetée par <nom>`, sans contrôle de forme ni de « Remplace ».
- [ ] AC-7 : Étant donné le skill `/atelier:adr`, quand on lit son frontmatter, alors il porte `disable-model-invocation: true` (test) ; et ses consignes n'appellent la CLI que sur un « oui » explicite de l'utilisateur, après la relecture d'AC-14 pour une acceptation (revue).
- [ ] AC-8 : Étant donné un fichier d'ADR (nom `NNNN-<slug>.md`) du dossier des ADR (sous-dossiers compris) ou d'un dossier `adr/rejected/`, existant ou non, quand l'agent l'écrit par un outil d'édition (Edit, MultiEdit, Write), alors la garde refuse en renvoyant à `/atelier:adr`, débrayage compris ; dans le dossier `adr/` d'un chantier ouvert, et pour un fichier qui n'est pas un ADR (`.gitkeep`), l'écriture suit les règles ordinaires.
- [ ] AC-9 : Étant donné une modification non commitée (ajout, changement, suppression, déplacement) d'un fichier d'ADR du dossier des ADR ou d'un dossier `adr/rejected/`, quand l'agent termine son tour, alors la fin de tour la signale une fois, sur le modèle du message « code sans chantier signé » : si l'agent l'a faite par le shell, il le signale à l'utilisateur ; si elle vient de `/atelier:adr`, il la commite ; sinon, il ignore le message ; jamais il ne la défait (ADR 0004) ; dans toutes les phases, avec ou sans chantier actif, débrayage compris.
- [ ] AC-10 : Étant donné le chantier actif, quand on lance `atelier close-check`, alors il refuse la clôture, en nommant l'entrée ou les fichiers, si son dossier `adr/` contient un ADR proposé, si une entrée de son `decisions.md` porte la ligne de portée sans numéro ou avec un numéro qui n'est ni dans le dossier des ADR (`superseded/` compris) ni dans un `adr/rejected/`, ou si deux fichiers portent le même numéro dans le dossier des ADR et les dossiers `adr/` de l'arbre courant (sous-dossiers compris) ; un ADR rejeté cité est accepté (l'utilisateur a décidé).
- [ ] AC-11 : Étant donné les ADR 0001 à 0013 de `main`, déplacés dans `docs/adr/` sans changement de contenu, quand la CLI les lit (numéro, liste, doublons, clôture, remplacement), alors aucun n'est refusé ni signalé, leur ligne `Statut :` n'est pas lue, et aucun nom de fichier n'est comparé à son titre (TEC-51/F1).
- [ ] AC-12 : Étant donné `atelier adr list`, quand on la lance, alors elle rend numéro, titre et chemin des ADR du dossier des ADR hors `superseded/`, par numéro croissant, en texte et en `--json` ; un dossier vide ou absent donne une liste vide.
- [ ] AC-13 : Étant donné `VOCABULARY` et `FIXED_NAMES`, quand les tests tournent, alors un test vérifie que les champs d'en-tête, les titres de sections, la ligne de portée et les entrées de trace sont des clés de `VOCABULARY`, et `docs/adr`, `adr`, `rejected`, `superseded` des valeurs de `FIXED_NAMES`, et `test/architecture-vocabulary.test.mjs` et `test/architecture-names.test.mjs` passent.
- [ ] AC-14 : Étant donné un ADR proposé, quand l'utilisateur lance `/atelier:adr` pour l'accepter, alors, avant de demander l'accord, le skill fait relire l'ADR par le spec-critic en mode ADR avec la sortie d'`atelier adr list` ; il vérifie les règles du §4 d'EPIC-50 (une décision, au moins deux options écartées dont le statu quo, au moins une conséquence négative, « doit / ne doit jamais »), l'absence de contenu de chantier (écart du code, plan d'action, liste de corrections : une suite du bilan, jamais l'ADR) et l'absence de contradiction avec un ADR en vigueur qu'il ne remplace pas ; ses points sont numérotés `AB1`… et `AD1`… à la suite des numéros du chantier, donnés par `atelier review-ids` (test), et présentés comme les SB et SD. Vérifié en revue pour les consignes du skill et de `agents/spec-critic.md`, et par un essai consigné dans le bilan, mené avec le plugin de la branche (`claude --plugin-dir ./plugins/atelier`, ADR 0008) : un ADR de démonstration qui liste un écart du code fait signaler un point bloquant.
- [ ] AC-15 : Étant donné les consignes de `new`, `sign`, `plan`, `agents/planner.md`, `review`, `agents/reviewer.md` et `agents/spec-critic.md`, quand on les lit, alors elles font passer la sortie d'`atelier adr list` aux sous-agents et demandent d'ouvrir les ADR qui touchent au chantier, de signaler en bloquant une spec ou un code qui en contredit un sans le remplacer, et en point à discuter une décision de portée projet non marquée ; `plan` et le planner donnent le critère du §4 d'EPIC-50, le planner signale une décision candidate et `/atelier:plan` crée l'ADR par `atelier adr new` ; `/atelier:close` ne propose plus d'ADR. Vérifié en revue, et par un essai consigné dans le bilan, mené avec le plugin de la branche (`claude --plugin-dir ./plugins/atelier`) : une spec de démonstration qui contredit l'ADR 0001 fait signaler un point bloquant par le spec-critic, un code qui la contredit un point bloquant par le reviewer.
- [ ] AC-16 : Étant donné les templates `adr.md`, `decisions.md`, `process.md` et `report.md`, et le `CLAUDE.md` de ce dépôt, quand on les lit, alors `adr.md` suit le format du §4 amendé d'EPIC-50 (en-tête sans statut, sections, règles de contenu en commentaire), `decisions.md` montre la ligne de portée, `process.md` et `CLAUDE.md` renvoient à `docs/adr/` et à `/atelier:adr`, aucun ne cite plus `docs/decisions/`, et `report.md` renvoie les décisions structurantes aux ADR ; vérifié en revue.
- [ ] AC-17 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit, et la section ADR décrit le critère d'un ADR, son moment (la décision, pas la clôture), ses états par emplacement, son acceptation par l'utilisateur, ses règles de contenu et `/atelier:adr`, sans « dix lignes » ; `site/reference/limites.md` décrit ce que garde et fin de tour ne voient pas (modification commitée par le shell, `atelier adr accept` lancé par l'agent) ; le site ne cite plus `docs/decisions/` ni `decisionsDir` ; la version du plugin est montée. Vérifié en revue et par le build.
- [ ] AC-18 : Étant donné ce chantier, quand il est clos, alors l'ADR de la règle des ADR, et l'ADR qui remplace l'ADR 0010 pour le dossier `docs/adr` et ses sous-dossiers (le renommage contredit l'ADR 0010, en vigueur), ont été écrits au plan, à la main faute de commande, dans le dossier `adr/` du chantier au format du §4 amendé, leur numéro vérifié sur toutes les branches, avec la ligne de portée dans `decisions.md` ; ils ont été acceptés avant la clôture, l'ADR 0010 passant dans `superseded/` (cas réel d'AC-5), par le `/atelier:adr` de la branche, relecture du spec-critic comprise, dans une session `claude --plugin-dir ./plugins/atelier` (le plugin actif étant sinon celui de la branche par défaut, ADR 0008), sur l'accord de l'utilisateur ; les ADR 0016 à 0018 de FEAT-52, remis proposés dans le dossier `adr/` du chantier à la fusion de la branche par défaut (sans ligne `Statut :`, « Chantiers d'origine : FEAT-52 » gardé), ont été acceptés de la même façon ; et le `close-check` de la branche passe. Vérifié en revue (critère de fin d'EPIC-50).
- [ ] AC-19 : Étant donné un projet en mode compagnon (racine d'atelier distincte du dépôt du code, FEAT-52), quand on lance `atelier adr new`, `list`, `accept` ou `reject`, alors la CLI numérote, lit, déplace et trace dans le dossier des ADR et les chantiers du compagnon (son arbre et ses branches), n'écrit rien dans le dépôt du code, et rend des chemins qu'`atelier commit-docs` commite dans le compagnon ; la garde et la fin de tour ne protègent et ne signalent que les ADR du compagnon (un fichier `docs/adr/` du dépôt du code suit les règles du code), `close-check` juge les ADR du compagnon, et la section Process rendue en compagnon cite le dossier des ADR du compagnon.
- [ ] AC-20 : Étant donné un ADR proposé jamais commité, quand il est accepté ou rejeté puis que les chemins rendus sont commités par `atelier commit-docs`, comme le fait `/atelier:adr`, alors le commit réussit, contient l'ADR à sa nouvelle place, sans son ancien emplacement, et `decisions.md`, et ne laisse rien d'indexé hors de ces chemins, en projet comme en compagnon.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : l'acceptation est réservée à l'utilisateur par `disable-model-invocation` et un « oui » explicite ; la garde et la fin de tour sont des garde-fous contre l'oubli, pas une barrière (ADR 0004) : un agent déterminé peut lancer la CLI ou commiter par le shell, limite écrite dans `limites.md`.
- Performance : la lecture des branches se fait à la création et à l'acceptation seulement, en un nombre fixe d'appels git ; garde, fin de tour et `adr list` ne lisent que l'arbre courant.
- Accessibilité : N/A, sortie texte de la CLI et des skills.
- Données personnelles : le nom de l'utilisateur dans l'entrée de trace, comme `signed_by`.
- Compatibilité : Node ≥ 20, sans dépendance (ADR 0002) ; aucune lecture d'un autre format d'ADR que celui de 0001 à 0013 (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Les ADR 0001 à 0013 de `main`, copiés tels quels dans un dépôt jetable (AC-11).
- Une branche jetable portant un ADR 0014 dans le dossier `adr/` d'un chantier (AC-1, AC-4).
- Spec et code de démonstration contredisant l'ADR 0001 (statut jugé sur une autre branche que l'arbre courant) pour l'essai d'AC-15 ; ADR de démonstration qui liste un écart du code pour l'essai d'AC-14.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-02 : AC-18 étendu à l'ADR qui remplace l'ADR 0010 : le renommage de `docs/decisions` en `docs/adr` (clé `adrDir`) et les nouveaux noms `adr`, `rejected`, `superseded` changent une règle en vigueur, qui ne s'amende pas mais se remplace (Didier, au plan).
- 2026-12-02 : tests rouverts (gel quitté : 66b0d55) : RD4 et RD5 de la revue 1 de la tranche 3 : commit des chemins d'un ADR jamais commité, lecture de l'ADR 0010 dans superseded/
- 2026-12-02 : tests regelés : 6073806
- 2026-12-02 : tests rouverts (gel quitté : 6073806) : RD4 : le test du commit d'un ADR jamais commité dépend de la détection des renommages de git (--no-renames manquant)
- 2026-12-02 : tests regelés : b96072c
- 2026-12-02 : tests rouverts (gel quitté : 7484f00d886ab93f1a32274ba3e4c182b388eebe) : RD8 de la revue 2 de la tranche 3 : retirer l'import inutilisé de readdirSync dans adr-accept.test.mjs
- 2026-12-02 : tests regelés : c3b3de6
- 2026-12-02 : tests rouverts (gel quitté : c3b3de6) : OD24, OD26, OD27 et OD28 du contrôle de surapprentissage de la tranche 5 : conclusion de close-check sur les seuls ADR, ADR mal nommé, plusieurs numéros par ligne de portée, bords
- 2026-12-02 : tests regelés : 71a4ba2
- 2026-12-03 : tests rouverts (gel quitté : 7a7b899cb5ea89bc12635d6b7f2d88bf2a8f560d) : AC-14 : AB et AD ajoutés aux numéros de review-ids, trois attentes exactes de TEC-15 dans review-points-numbering.test.mjs les incluent
- 2026-12-03 : tests regelés : fccf40f
- 2026-12-06 : AC-19 et AC-20 ajoutés, AC-18 étendu aux ADR 0016 à 0018, `rel_origin` complété de FEAT-52/F4 : la fusion de main apporte le mode compagnon (FEAT-52), que le domaine ADR ignorait (RB1, RB2, RD47 de la revue 3 de la tranche 9), un `commit-docs` qui échoue sur un ADR jamais commité (RD48), et trois ADR proposés de FEAT-52 à adapter au modèle par emplacement puis à accepter (RB3) ; choix de Didier : une tranche en TDD dans ce chantier.
- 2026-12-06 : TDD de la tranche 10 : activé : tranche 10 ajoutée au plan par l'amendement du 2026-12-06 (ADR en compagnon), déclarée TDD : oui
- 2026-12-06 : tests rouverts (gel quitté : ad06d61) : OB1 et OD40 du contrôle de surapprentissage de la tranche 10 : seconde retouche d'ADR du compagnon, chemins de adr list, remplacement en compagnon, ADR proposé déjà commité
- 2026-12-06 : tests regelés : 6e78702
- 2026-12-08 : AC-16 ne vise plus `README.md`, et `rel_origin` reçoit FIX-54/F4 : la fusion cd39d3a a gardé le README réduit de main (TEC-56), qui renvoie au site sans table des commandes ni arborescence, et a fait la suite FIX-54/F4 (`adrDir` dans `spikeDeliveryOf` et `close-spike.test.mjs`) (RD64, RD65 de la revue 1 du chantier).
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
