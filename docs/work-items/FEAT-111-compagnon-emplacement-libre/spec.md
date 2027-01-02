---
id: FEAT-111
type: FEAT
title: Compagnon à n'importe quel emplacement, y compris dans le projet
status: done
branch: feat/FEAT-111-compagnon-emplacement-libre
created_at: 2026-12-10
signed_by: Opack
signed_at: 2026-12-10
rel_parent: EPIC-14
slice_tdd: 
tests_commit: c69c7a0
slice: work-item
slice_base: 0808a367e791a063526fb56ee495ab7fa3a63270
tests_reviewed_at: 2026-12-15
overfit_checked_at: 
last_slice: 7
reviewed_commit: 70a24800668b3e9b077b9f0a6892866ce883e87f
adrs_reviewed: 0039
done_at: 2026-12-15
---

# FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Le compagnon (FEAT-52, ADR 0016) doit être un dépôt git distinct du projet, « ni le projet, ni dans son arbre, ni un dossier qui le contient ». `atelier companion register` et `/atelier:init` refusent un emplacement dans le projet. Aucune raison n'est écrite pour ce refus : l'ADR 0016 n'a écarté que des documents ignorés **sans** git à eux (historique perdu), jamais un dépôt git à part rangé dans un dossier ignoré du projet.

Conséquence pour l'utilisateur : le compagnon vit forcément à côté du projet, dans un second dossier à créer, à cloner et à déplacer avec lui, et à donner à Claude par `additionalDirectories`. Ce que l'utilisateur veut, c'est seulement que les documents d'atelier ne soient pas dans le git du projet. Rangé dans la copie principale du projet, dans un dossier ignoré, le compagnon reste avec elle sur le disque, Claude y a accès sans réglage depuis cette copie, et une recherche lancée depuis la racine du projet ne le voit pas.

Si on ne fait rien : chaque mission demande un dossier de plus à gérer, et l'accès de Claude au compagnon reste un réglage par copie, fragile (FEAT-52, 5D1).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

« Compagnon » veut dire : les documents d'atelier ne sont pas dans le dépôt git du projet. Son emplacement est libre, y compris dans un dossier du projet que git ignore, avec trois exclusions : le projet lui-même, un dossier qui le contient, et le dossier d'état local `.atelier/` lui-même (ou un chemin sous le dossier git du projet).

**« Ignoré par git »** se juge par git (`git check-ignore`, sur le chemin relatif à la racine canonique du projet) : une ligne `.atelier/` déjà présente, un `.gitignore` du client ou le fichier d'exclusion global suffisent pour accepter un compagnon. atelier ne pose lui-même une exclusion que dans le fichier d'exclusion commun de git (`info/exclude`), jamais dans un fichier versionné : une ligne ancrée (`/<chemin>/`), sauf si le dossier est déjà ignoré par une source qui ne dépend pas de la branche (`info/exclude` ou exclusion globale, source lue par `git check-ignore -v`) ; une exclusion portée par un `.gitignore` versionné ne suffit pas à s'en dispenser, puisqu'un changement de branche peut la retirer (SD14).

**Préparation de l'emplacement** (une commande de la CLI, appelée par `/atelier:init` avant toute création ou tout clonage) :
- l'emplacement par défaut est `.atelier/companion/` **de la copie principale** du projet (la racine de travail qui porte le dossier git commun), même quand `/atelier:init` est lancé dans un worktree lié : un compagnon créé dans un worktree disparaîtrait avec lui ;
- sans copie principale (dépôt nu avec des worktrees, dossier git séparé de toute racine de travail), l'emplacement par défaut est refusé avec un message qui demande un emplacement explicite (SD16) ;
- un emplacement dans l'arbre d'un worktree lié est refusé ;
- un dossier du projet qui contient des fichiers suivis par le client est refusé, de même qu'un emplacement atteint par un lien symbolique situé entre la racine du projet et le compagnon (un lien au-dessus de la racine du projet, comme `/var` sous macOS, ne compte pas) (SD15) ;
- un emplacement hors du projet est préparé sans exclusion ; un dossier qui existe déjà est accepté tel quel (créé s'il manque) ;
- l'ordre est fixe : juger l'emplacement, poser la ligne si besoin, juger de nouveau s'il est ignoré, puis créer le dossier ; s'il n'est toujours pas ignoré (une règle « !… » du projet le réinclut ; un chemin à caractères de motif est refusé avant), la commande retire la ligne posée et sort en erreur sans créer le dossier : un échec ne laisse ni ligne ni dossier (SD22).

**Création** d'un compagnon neuf : par la CLI, tout le squelette (`git init`, configuration d'atelier dont la skill lui passe le contenu validé par l'utilisateur, dossiers des chantiers et des ADR avec `.gitkeep`, commit initial par chemins explicites), jamais par l'outil d'écriture de l'agent, que la garde refuserait dans l'arbre du projet (SD13). Elle refuse, sans rien écrire, un emplacement que la préparation refuserait (jugé par rapport à la copie principale, même lancée depuis un worktree lié) ou qui n'est pas ignoré. Un échec (par exemple un commit sans identité git) ne laisse rien dans le dossier, avec un message. Dans le projet, `/atelier:init` rappelle de donner un remote au compagnon, faute de quoi il disparaît avec la copie.

**Clonage** d'un compagnon qui existe déjà (reprise sur une autre machine, copie supprimée) : par la CLI, à l'emplacement préparé, sans invite d'identifiants (`GIT_TERMINAL_PROMPT=0`), avec un délai borné de 60 s (SD20). Comme la création, il refuse, sans rien écrire, un emplacement que la préparation refuserait (jugé par rapport à la copie principale, même lancé depuis un worktree lié), avec un renvoi à la préparation pour le seul emplacement non ignoré. Il refuse un dossier cible non vide, et retire un clone qui n'a pas la forme d'un compagnon (pas de `.claude/atelier.json`, par exemple l'adresse du projet collée par erreur). En cas d'échec, rien n'est enregistré, aucun clone partiel ne reste, et le message donne la commande `git clone` à lancer à la main. Les identifiants d'une adresse (partie `utilisateur:secret@`) sont masqués dans tous les messages. C'est une reprise : l'usage simultané d'un compagnon depuis plusieurs machines reste non pris en charge (ADR 0018). L'adresse n'est jamais écrite dans le registre.

**Enregistrement et résolution :**
- `atelier companion register` accepte un compagnon dans le projet s'il est ignoré par git ; sinon il refuse, registre inchangé, avec l'exclusion à poser dans le message. Le projet, un dossier qui le contient, `.atelier/` lui-même et un emplacement dans l'arbre d'un worktree lié sont refusés (SD11), comme les autres interdits de la préparation. Lancé depuis un worktree lié, `register` juge aussi l'emplacement par rapport à la copie principale (elle-même, un dossier qui la contient, son `.atelier/`, ses fichiers suivis, un dossier qu'elle n'ignore pas) (OD5). Un emplacement de l'arbre du projet atteint par un lien situé hors du projet (`~/raccourci` vers `<projet>/.atelier`) est refusé comme un lien entre la racine et le compagnon (OD6). Un fait que git ne peut établir (git en erreur, sortie illisible) vaut refus, jamais acceptation (OD3).
- À la résolution (chaque commande et chaque hook), un compagnon enregistré dans l'arbre du projet mais plus ignoré (ligne d'exclusion retirée, registre édité à la main) est **inutilisable**, avec le motif et l'exclusion à poser : sinon un `git add -A` l'ajouterait au dépôt du client.
- Un compagnon enregistré sur `.atelier/` lui-même ou sous le dossier git du projet (registre édité à la main) est inutilisable, même s'il est ignoré.
- Un compagnon enregistré introuvable, où qu'il ait été (projet déplacé ou renommé) : si `.atelier/companion/` de la copie principale a la forme d'un compagnon, le motif propose de le réenregistrer (SD12).
- Le motif d'un compagnon dans l'arbre non ignoré garde le mot « distinct », que fixe un test figé de FEAT-52 (SD18).

**Les deux racines :**
- La garde, les lectures et les commits traitent un fichier du compagnon comme un document d'atelier, même sous la racine du code : la racine d'atelier se teste avant celle du code. Une spec signée y est protégée comme dans un compagnon à côté ; `plan.md` et `decisions.md` s'y écrivent librement.
- Un fichier du compagnon n'est jamais compté comme du code (fichiers touchés, plages de revue, contrôles, hook d'arrêt), ni comme un chemin libre. Les endroits qui reconnaissent le mode compagnon à un dossier de chantier hors du projet (`toProjectRelativePath(...) === null`) le reconnaissent aussi pour un compagnon dans l'arbre.

**Configuration de la copie :**
- Dans la copie dont l'arbre contient le compagnon, aucun `additionalDirectories` n'est écrit pour lui, un `.claude/settings.local.json` versionné n'est pas un refus, et la copie est configurée dès que le compagnon est ignoré par git et `.atelier/` exclu par `info/exclude` (`copyConfigured` vrai ; `copyNotice` ne rappelle plus `/add-dir` pour des réglages versionnés) (SD21) : le démarrage ne rappelle ni `/atelier:init` ni `/add-dir`.
- Dans un worktree lié (dont l'arbre ne contient pas le compagnon de la copie principale), le comportement actuel est inchangé : `additionalDirectories` reçoit le compagnon. Depuis ce worktree, un compagnon de la copie principale qui a cessé d'être ignoré n'est pas détecté : la détection se fait à la prochaine commande dans la copie principale (limite documentée).

**Contrôles du projet** (SD17) : pour un compagnon dans l'arbre, `/atelier:init` repère dans les contrôles déclarés une commande qui parcourt tout le dossier (formateur, linter : `prettier --check .`, `eslint .`) et propose de l'adapter pour qu'elle ignore le compagnon.

**Site** : la page du compagnon présente les deux emplacements, les limites (recherche depuis la racine qui ne voit pas un compagnon ignoré, perte d'un compagnon non poussé avec sa copie, outils du client qui ne lisent pas l'exclusion de git : formateurs et linters lancés par les contrôles, `npm pack`, `COPY . .` d'un build Docker, archives) et la marche manuelle pour déplacer un compagnon existant vers `.atelier/companion/` (déplacer, `register`, retirer l'ancien chemin d'`additionalDirectories`). Les pages qui disent « ni dans son arbre », que `.atelier/` est protégé dans son ensemble ou qu'on peut supprimer `.atelier/` sont corrigées.

Hors périmètre :
- Un compagnon par worktree, sur une branche jumelle de celle du projet : chantier à part.
- Le déplacement outillé d'un compagnon existant vers le projet : marche manuelle documentée seulement.
- Un compagnon dans un sous-module du projet : non pris en charge, documenté.
- Le compagnon en session cloud (limite de l'ADR 0020, inchangée).
- Retirer le compagnon à côté du projet : il reste permis.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/companion.mjs` : `locateFile` teste la racine du code avant celle d'atelier ; `decideRoots` et `isWithin` refusent les racines imbriquées ; `copyState` exige le compagnon dans `additionalDirectories` ; `withExcludeLine` ne connaît que les formes de `.atelier/`.
- `lib/write-guard.mjs` (l. 130) : `.atelier/**` est refusé comme état d'atelier avant `nonCodePaths` ; avec la racine d'atelier testée d'abord, un compagnon sous `.atelier/companion/` doit échapper à ce refus, et `.atelier/` lui-même rester de l'état.
- `lib/common.mjs` : `nonCodePaths` range `.atelier/**` hors du code en compagnon (ce qui masque AC-6 si on ne teste que `.atelier/companion/`).
- `toProjectRelativePath(...) === null` comme signe du mode compagnon : `lib/cli/conventions.mjs` (l. 80-82), `lib/cli/slices.mjs` (l. 62), `lib/cli/close.mjs` (l. 53), à inventorier au plan.
- `lib/cli/next-step.mjs` (`copyConfigured`), `lib/cli/companion.mjs` (`register`, `setup`, `copyNotice`, `canonicalPath`), `lib/cli/companion-roots.mjs`, `lib/cli/write-guard.mjs` (`unusableCompanionRefusal`).
- Test figé de FEAT-52 qui fixe le motif d'un compagnon dans le projet non ignoré : `test/companion-roots.test.mjs` (l. 316-337, `[FEAT-52 AC-7]`, motif `/distinct/`) ; il reste vrai si le motif d'AC-3 garde « distinct ».
- `lib/companion.mjs` `copyNotice` (l. 235) rappelle `/add-dir` pour des réglages versionnés sans regarder `configured` ; `PUSH_LIMIT_MS` (8 s) ne convient pas au clonage. Les autres tests figés de FEAT-52 touchés sont à lister au plan.
- `skills/init/SKILL.md` : C1, C2 (emplacement), C4 (création, `git add -A`), clonage.
- ADR 0016 : remplacé par l'ADR 0039, proposé au cadrage. Cadre « Dépôt compagnon » d'EPIC-14 amendé.
- Vérifié le 2026-12-10 : ripgrep (Grep et Glob de Claude Code) saute un dossier ignoré quand on cherche depuis la racine, mais le lit quand on le vise ; `git clean -fdx` épargne un dépôt git imbriqué (seul `-ffdx` l'efface).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Tranchées le 2026-12-10 par Didier (voir decisions.md) : emplacement par défaut `.atelier/companion/` ; clonage dans ce chantier ; `init` pose l'exclusion, `register` refuse un dossier non ignoré ; points SB1 à SB3, SD1 à SD10 (premier passage) et SD11 à SD22 (relance) de la relecture intégrés.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un projet avec un remote et un dépôt compagnon dans `<projet>/.atelier/companion/` ignoré par git (par une ligne `.atelier/`, par une ligne qui le vise, ou par un `.gitignore` du projet), quand on l'enregistre par `atelier companion register`, alors l'enregistrement réussit et `atelier status --json` rend le mode `companion`, `atelierRoot` égal à ce dossier et `companionProblem` à `null` ; il en va de même pour un compagnon dans un autre dossier ignoré du projet (par exemple `notes/companion/`).
- [ ] AC-2 : Étant donné un dépôt compagnon dans un dossier du projet que git n'ignore pas, quand on l'enregistre par `atelier companion register`, alors l'enregistrement est refusé, le registre n'est pas modifié et le message donne l'exclusion à poser ; sont aussi refusés, registre inchangé : `<projet>/.atelier` lui-même, un chemin sous le dossier git du projet, un dossier qui contient des fichiers suivis du projet, un emplacement atteint par un lien symbolique entre la racine du projet et le compagnon, un emplacement de l'arbre du projet atteint par un lien situé hors du projet, un emplacement dans l'arbre d'un worktree lié, et, depuis un worktree lié, un emplacement interdit par rapport à la copie principale ; un projet situé sous un lien (au-dessus de sa racine) n'empêche pas l'enregistrement ; un compagnon qui est le projet lui-même ou qui le contient reste refusé, avec un message qui ne dit plus qu'un compagnon ne peut pas être dans l'arbre du projet. Sous Windows et macOS, un chemin d'une autre casse (`.Atelier/Companion`) est jugé comme le chemin réel.
- [ ] AC-3 : Étant donné un compagnon enregistré dans l'arbre du projet, quand son dossier cesse d'être ignoré par git, alors toute commande le rend inutilisable (`companionProblem` non nul) avec un motif qui donne l'exclusion à poser, et l'écriture de code est refusée ; ce motif contient le mot « distinct » ; un compagnon enregistré sur `<projet>/.atelier` lui-même ou sous le dossier git du projet est aussi inutilisable, même ignoré. Étant donné un projet déplacé après l'enregistrement de son compagnon dans `.atelier/companion/`, quand une commande s'y lance, alors le compagnon est introuvable et le motif propose `atelier companion register` sur `.atelier/companion/` de la copie principale.
- [ ] AC-4 : Étant donné un projet et la commande de préparation d'un compagnon dans le projet, quand on la lance sans emplacement depuis la copie principale ou depuis un worktree lié, alors elle rend `<copie principale>/.atelier/companion` ; le dossier est créé, et il est ignoré par git ; le fichier d'exclusion commun (`git rev-parse --git-path info/exclude`) reçoit une seule ligne ancrée s'il n'était pas déjà ignoré par `info/exclude` ou l'exclusion globale, aucune s'il l'était (par exemple par `.atelier/`), même après deux appels, et une ligne s'il ne l'était que par le `.gitignore` du projet ; aucun fichier versionné du projet ne change ; un emplacement dans l'arbre d'un worktree lié est refusé ; sans copie principale (dépôt nu avec un worktree), l'emplacement par défaut est refusé avec un message ; un emplacement dont le chemin contient un caractère de motif que la ligne posée n'exclut pas fait sortir la commande en erreur.
- [ ] AC-5 : Étant donné un compagnon enregistré dans `<projet>/.atelier/companion/` et une spec signée dans ce compagnon, quand l'agent tente de la modifier sans amendement, alors la garde la refuse comme pour un compagnon à côté du projet ; de même pour la configuration du compagnon et pour l'état local (`.atelier/bypass.json`) ; l'écriture de `plan.md` et `decisions.md` du chantier dans le compagnon est acceptée ; l'écriture d'un fichier de code du projet reste refusée tant qu'aucun chantier signé n'est actif.
- [ ] AC-6 : Étant donné un compagnon enregistré dans un dossier ignoré du projet (`.atelier/companion/` et `notes/companion/`) avec un fichier modifié puis commité dans ce compagnon, quand atelier liste les fichiers de code touchés (tranche, revue, contrôles, hook d'arrêt), alors aucun fichier du compagnon n'y figure ; un fichier du compagnon est situé dans la racine `atelier`, jamais `code` ; les commandes qui distinguent le mode compagnon (conventions des commits de documents, tranches, clôture) le traitent comme un compagnon à côté du projet.
- [ ] AC-7 : Étant donné une copie de travail dont l'arbre contient le compagnon enregistré, quand on configure la copie (`atelier companion setup`), alors `.claude/settings.local.json` ne reçoit aucun `additionalDirectories` pour ce compagnon, un `.claude/settings.local.json` versionné n'est pas un refus, `copyConfigured` vaut `true` quand `.atelier/` est aussi exclu par `info/exclude` (et `false` sinon), et le démarrage de session ne demande ni `/atelier:init` ni `/add-dir` ; pour un compagnon hors de l'arbre de la copie, le comportement actuel est inchangé.
- [ ] AC-8 : Étant donné un worktree lié du projet dont le compagnon est enregistré dans `.atelier/companion/` de la copie principale, quand on configure le worktree et que la session y démarre, alors `atelier status --json` rend comme `atelierRoot` ce compagnon, `additionalDirectories` du worktree le reçoit, et la garde y protège les specs signées comme en AC-5.
- [ ] AC-9 : Étant donné l'adresse d'un compagnon existant et un emplacement préparé, quand on le clone par la CLI, alors le compagnon est cloné puis peut être enregistré ; quand le clonage échoue (adresse invalide, identifiants demandés, délai dépassé), que le dossier cible n'est pas vide ou que le dépôt cloné n'a pas de `.claude/atelier.json`, alors la commande sort en erreur avec un message qui donne la commande `git clone` manuelle, ne demande rien à l'utilisateur, ne laisse aucun clone et ne modifie pas le registre ; à un emplacement que la préparation refuserait (jugé par rapport à la copie principale, même lancé depuis un worktree lié), le clonage est refusé sans rien écrire, avec un message qui ne renvoie à la préparation que pour un emplacement non ignoré ; l'adresse n'apparaît pas dans le registre, et ses identifiants (`https://utilisateur:secret@hôte/…`) n'apparaissent dans aucun message.
- [ ] AC-12 : Étant donné un emplacement préparé dans le projet et un contenu de configuration, quand la CLI crée le squelette d'un compagnon neuf, alors le dossier est un dépôt git avec `.claude/atelier.json` (ce contenu), les dossiers des chantiers et des ADR avec `.gitkeep`, et un commit initial qui ne contient que ces fichiers ; c'est vrai aussi quand le registre désigne déjà un compagnon inutilisable ou un autre compagnon ; la création est refusée dans un dossier non vide, et, sans rien écrire, à un emplacement que la préparation refuserait (jugé par rapport à la copie principale, même lancée depuis un worktree lié), avec un message qui ne renvoie à la préparation que pour un emplacement non ignoré ; quand elle échoue (commit impossible), la commande sort en erreur avec un message et le dossier est laissé vide.
- [ ] AC-10 : Étant donné la skill `/atelier:init` en variante compagnon, quand on lit ses consignes, alors elles proposent `.atelier/companion/` par défaut, font préparer l'emplacement par la CLI avant toute création, font créer le squelette d'un compagnon neuf par la CLI et cloner par la CLI un compagnon qui existe déjà, rappellent de donner un remote à un compagnon neuf créé dans le projet, signalent pour un compagnon dans l'arbre les contrôles qui parcourent tout le dossier, et ne contiennent plus aucun `git add -A` (vérifié par un test des consignes).
- [ ] AC-11 : Étant donné la PR du chantier, quand on la relit, alors le site présente ce que décrit le §2 (deux emplacements, limites dont celle du worktree lié, marche manuelle de déplacement) et plus aucune page ne dit « ni dans son arbre », que `.atelier/` est protégé dans son ensemble ou qu'on peut le supprimer sans risque (vérifié en revue, et `npm run build` du site réussit) ; l'ADR 0039 est accepté avant la clôture et l'ADR 0016 rangé dans `superseded/` (vérifié par `atelier adr list`).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la garde protège les specs signées, la configuration du compagnon et l'état local d'un compagnon rangé dans le projet comme ailleurs ; aucun fichier versionné du client n'est écrit (ADR 0016, 0021) ; l'adresse de clonage, qui peut porter un jeton, n'est jamais stockée par atelier (elle reste dans la configuration git du compagnon, comme pour tout clone).
- Performance : en mode compagnon, un `git rev-parse` de plus par commande et par hook (disposition du dépôt : dossier git commun, worktrees liés), lu une seule fois par résolution ; quand le compagnon est dans l'arbre du projet, un `git check-ignore` et un `git ls-files` de plus ; mesuré par `npm run measure:tests` (OD7).
- Accessibilité : N/A, pas d'interface.
- Données personnelles : N/A, le registre ne contient que des chemins locaux et des clés de remote, comme avant.
- Compatibilité : Windows, macOS, Linux (casse des chemins, liens, comme FEAT-52) ; un compagnon déjà enregistré à côté du projet marche sans rien changer.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-10 : manques relevés à la conception (planner), accord de Didier : la résolution rend inutilisable un compagnon enregistré sur `.atelier/` lui-même ou sous le dossier git (AC-3) ; la préparation accepte un dossier existant et n'exclut que dans l'arbre ; un échec de création ne laisse rien (AC-12) ; « `.atelier/` ignoré » pour `copyConfigured` se juge sur `info/exclude` (AC-7) ; depuis un worktree lié, la sortie de l'exclusion du compagnon de la copie principale n'est pas détectée (limite documentée, AC-11) ; les identifiants d'une adresse de clonage sont masqués dans les messages (AC-9).
- 2026-12-11 : points du contrôle de surapprentissage de la tranche 2, accord de Didier : `register` lancé depuis un worktree lié juge aussi l'emplacement par rapport à la copie principale (OD5) ; un lien hors du projet qui mène dans son arbre est refusé (OD6) ; une erreur de git vaut refus (OD3) ; la ligne Performance compte le `git rev-parse` de la disposition et le `git ls-files` des fichiers suivis (OD7).
- 2026-12-11 : tests rouverts (gel quitté : 3383130) : OB1, OD2 à OD6 du contrôle de surapprentissage de la tranche 2 : liens écrits hors de la racine, noms lus comme motifs par git, worktree lié en chemin relatif, register depuis un worktree lié, fait inconnu = refus
- 2026-12-11 : tests regelés : 9382b87
- 2026-12-11 : tests rouverts (gel quitté : 9382b87) : OD9 et OD10 de la relance du contrôle de surapprentissage de la tranche 2 : lien vers la racine dans l'arbre, dépôt nu rangé dans .git
- 2026-12-11 : tests regelés : 45f6878
- 2026-12-11 : supervision passée de `full` à `light` à partir de la tranche 3, choix de Didier après la validation de la tranche 2 (ADR 0019 : le niveau figé ne change que par amendement) : relecture des tests par le relecteur de tests, corrections directes de revue et validation d'une tranche sans point en attente par l'IA ; amendements, plan, décisions et revue du chantier restent à Didier.
- 2026-12-11 : tests rouverts (gel quitté : 002e75f7cb9b9371818756cdf536b08398b7d8b2) : RD5 de la revue de la tranche 2 (choix de Didier, decisions.md) : ranger par comportement les tests des emplacements interdits (companion-tree vers companion-tree-places, utilitaires partagés, imports fusionnés, en-têtes sans OB/OD), sans changer d'assertion
- 2026-12-11 : tests regelés : d87a8f5
- 2026-12-12 : tests rouverts (gel quitté : d87a8f5) (Claude) : RD6 de la revue 1 de la tranche 3 (correction directe, supervision light) : tester la règle « chemin d’un document du chantier relatif au projet, null en mode compagnon » dans une fonction pure de lib/common.mjs
- 2026-12-12 : tests regelés : 8d5e22a
- 2026-12-13 : tests rouverts (gel quitté : 6de325a) (Claude) : OD14 : avec un compagnon de l'arbre et des réglages locaux versionnés, setup ne doit pas ajouter .claude/settings.local.json à info/exclude ni annoncer « exclu de git » pour ce fichier (test ajouté, contrôle de surapprentissage de la tranche 4)
- 2026-12-13 : tests regelés : 5e5f100
- 2026-12-13 : tests rouverts (gel quitté : 5e5f100) : RD8 de la revue 1 de la tranche 4 : setup ne doit plus exclure .claude/settings.local.json pour un compagnon dans l'arbre (choix B de Didier)
- 2026-12-13 : tests regelés : 099a603
- 2026-12-13 : tests rouverts (gel quitté : c1307c2) (Claude) : OD15, OD16, OD17 (contrôle de surapprentissage de la tranche 5) : exclusion globale nommée .gitignore, emplacement qui est un fichier, retour arrière de l'exclusion, refus de skeletonFolders
- 2026-12-13 : tests regelés : 0e91d69
- 2026-12-13 : §2, préparation et création : l'ordre de la préparation devient « juger l'emplacement, poser la ligne si besoin, juger de nouveau, puis créer le dossier », pour qu'un échec ne laisse ni ligne ni dossier (RD9 de la revue 1 de la tranche 5, ordre déjà voulu par les tests figés d'OD16 et OD17) ; la création refuse un emplacement que la préparation refuserait, jugé par rapport à la copie principale, même lancée depuis un worktree lié (RD10 de la même revue). Choix A de Didier pour les deux.
- 2026-12-13 : tests rouverts (gel quitté : 0e91d69) : RD10 et RD14 de la revue 1 de la tranche 5 (choix A de Didier, spec amendée 72942d2) : create refuse les emplacements que prepare refuserait, jugés contre la copie principale ; skeletonFolders refuse un dossier à null
- 2026-12-13 : tests regelés : d50cd88
- 2026-12-13 : tests rouverts (gel quitté : d50cd88) (Claude) : OD24 et OD25 (surapprentissage de la correction de RD10, tranche 5) : le renvoi à prepare n'accompagne que le refus d'un emplacement non ignoré ; les refus de create arrivent avant toute écriture
- 2026-12-13 : tests regelés : 4b24e4d
- 2026-12-14 : AC-12 et §2 : AC-12 dit le refus, sans rien écrire, d'un emplacement que la préparation refuserait (jugé par rapport à la copie principale), avec un renvoi à la préparation pour le seul emplacement non ignoré ; la parenthèse du §2 sur l'échec du second jugement nomme sa vraie cause, une règle « !… » du projet (les caractères de motif sont refusés avant), RD18 de la revue 2 de la tranche 5.
- 2026-12-13 : tests rouverts (gel quitté : 425ed1562d057939be726c5c3896ded7ab52305c) : RD12 de la revue 1 de la tranche 5 (option A, choix de Didier) : ranger par comportement les tests de companion-prepare et companion-create (describe sans OD ni RD, imports fusionnés)
- 2026-12-14 : AC-9 et §2 : le clonage refuse, sans rien écrire, un emplacement que la préparation refuserait (jugé par rapport à la copie principale), avec un renvoi à la préparation pour le seul emplacement non ignoré, comme la création (RD10) ; décision D1 de la relecture des tests de la tranche 6.
- 2026-12-14 : tests regelés : 1a6db3c
- 2026-12-14 : tests rouverts (gel quitté : 1a6db3c) : OD27, OD28, OD31 du contrôle de surapprentissage de la tranche 6 (choix de Didier) : adresse relative lue depuis le dossier de lancement, refus d'un emplacement interdit avant « non vide » (clone et create), BatchMode ajouté à un GIT_SSH_COMMAND défini
- 2026-12-14 : tests regelés : 95875c4
- 2026-12-14 : tests rouverts (gel quitté : 95875c4) (Claude) : OD34 de la relance du contrôle de surapprentissage de la tranche 6 : avec GIT_SSH défini, une core.sshCommand configurée sert sans BatchMode (test ajouté)
- 2026-12-14 : tests regelés : 70f4311
- 2026-12-14 : tests rouverts (gel quitté : 70f4311) : FEAT-109 exige une section de revue avant set-reviewed : ajouter writeReview aux 2 tests AC-6 de review-companion
- 2026-12-14 : tests regelés : f37780b
- 2026-12-14 : tests rouverts (gel quitté : f37780b) : OD36 : masquer tout un secret qui contient un @ brut
- 2026-12-14 : tests regelés : 37d03f9
- 2026-12-14 : tests rouverts (gel quitté : 37d03f9) : RD19 et RD20 : règle de remoteEnv en fonction pure testée et maskedAddress dans lib/remote.mjs
- 2026-12-14 : tests regelés : 0f5e15a
- 2026-12-14 : tests rouverts (gel quitté : eb4e806051469a2a9049dc15896098ab04c6b05b) : RD21 de la revue 1 de la tranche 6 : ranger à l'identique les tests du clonage par comportement (fichier des commandes ssh, imports inutilisés, preparedProject partagé, refus de create réunis, tests de maskedAddress dans remote.test.mjs, ligne vide de remote.test.mjs), décidé par Didier
- 2026-12-14 : tests regelés : a705b65
- 2026-12-14 : tests rouverts (gel quitté : a705b65) : OD45 (contrôle de surapprentissage, tranche 7) : ajouter deux tests d'AC-10, appel de atelier companion prepare dans la section C2 avant C4, et signalement des contrôles qui parcourent tout le dossier avant le premier atelier companion create (décision de Didier, option A)
- 2026-12-14 : tests regelés : 95d9c77
- 2026-12-15 : AC-2, le refus d'un compagnon qui est le projet lui-même ou qui le contient ne garde plus « le message actuel » : le message ne dit plus « ni dans son arbre », que l'ADR 0039 autorise (RD28 de la revue 1 du chantier, choix A de Didier)
- 2026-12-15 : tests rouverts (gel quitté : 95d9c77) : RD33 de la revue 2 du chantier (choix A de Didier) : le test d'AC-2 du refus du projet ou d'un dossier qui le contient est renommé et vérifie l'absence de « dans son arbre », selon AC-2 amendé (d608138)
- 2026-12-15 : tests regelés : c69c7a0
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
