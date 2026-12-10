---
id: FEAT-111
type: FEAT
title: Compagnon à n'importe quel emplacement, y compris dans le projet
status: draft
tdd: yes
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-111-compagnon-emplacement-libre
created_at: 2026-12-10
signed_by:
signed_at:
rel_parent: EPIC-14
---

# FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Le compagnon (FEAT-52, ADR 0016) doit être un dépôt git distinct du projet, « ni le projet, ni dans son arbre, ni un dossier qui le contient ». `atelier companion register` et `/atelier:init` refusent un emplacement dans le projet. Aucune raison n'est écrite pour ce refus : l'ADR 0016 n'a écarté que des documents ignorés **sans** git à eux (historique perdu), jamais un dépôt git à part rangé dans un dossier ignoré du projet.

Conséquence pour l'utilisateur : le compagnon vit forcément à côté du projet, dans un second dossier à créer, à cloner et à déplacer avec lui, et à donner à Claude par `additionalDirectories`. Ce que l'utilisateur veut, c'est seulement que les documents d'atelier ne soient pas dans le git du projet. Rangé dans le projet (par exemple sous `.atelier/`, déjà ignoré), le compagnon voyage avec la copie, Claude y a accès sans réglage, et une recherche dans le projet ne le voit pas.

Si on ne fait rien : chaque mission demande un dossier de plus à gérer, et l'accès de Claude au compagnon reste un réglage par copie, fragile (FEAT-52, 5D1).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

« Compagnon » veut dire : les documents d'atelier ne sont pas dans le dépôt git du projet. Son emplacement est libre, y compris dans un dossier du projet que git ignore.

- `/atelier:init` (variante compagnon) propose un emplacement dans le projet, `.atelier/companion/` par défaut, en plus d'un dossier existant ou à créer ailleurs. Pour un emplacement dans le projet, il pose l'exclusion de ce dossier dans le fichier d'exclusion de git (par la CLI) avant de créer quoi que ce soit. Pour un compagnon qui existe déjà ailleurs (autre machine, copie supprimée), il le clone à l'emplacement choisi depuis l'adresse que donne l'utilisateur, au lieu d'en créer un neuf.
- `atelier companion register` accepte un compagnon dans le projet, à condition que git ignore son dossier ; sinon il refuse avec un message qui dit comment l'exclure. Un compagnon qui **contient** le projet reste refusé.
- La garde, les lectures et les commits traitent un fichier du compagnon comme un document d'atelier, même quand il est sous la racine du code : la racine d'atelier se teste avant celle du code. Une spec signée du compagnon rangé dans le projet est protégée comme dans un compagnon à côté.
- Le dossier du compagnon n'est jamais compté comme du code (fichiers touchés, plages de revue, contrôles), ni comme un chemin libre.
- Pas d'`additionalDirectories` pour un compagnon dans le projet : Claude y a déjà accès.
- Les worktrees du projet retrouvent le compagnon de la copie principale par le registre (chemin absolu), comme aujourd'hui.
- Site : la page du compagnon présente les deux emplacements et leurs limites.

Hors périmètre :
- Un compagnon par worktree, sur une branche jumelle de celle du projet : chantier à part.
- Le compagnon en session cloud (limite de l'ADR 0020, inchangée).
- Retirer le compagnon à côté du projet : il reste permis.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/companion.mjs` : `locateFile` teste la racine du code avant celle d'atelier ; le refus des racines imbriquées (`decideRoots`, `isWithin`).
- `lib/common.mjs` : `nonCodePaths` range `.atelier/**` dans les chemins libres en compagnon : un compagnon sous `.atelier/` y serait libre de toute garde.
- `lib/cli/companion.mjs` : `register`, `setup` (exclusions, `additionalDirectories`), `canonicalPath`.
- `skills/init/SKILL.md` : C2 (emplacement), C4 (création), clonage.
- ADR 0016 : la phrase « ni dans son arbre » tombe : l'ADR 0039, proposé au cadrage, le remplace.
- Vérifié le 2026-12-10 : ripgrep (Grep et Glob de Claude Code) saute un dossier ignoré quand on cherche depuis la racine, mais le lit quand on le vise ; `git clean -fdx` épargne un dépôt git imbriqué (seul `-ffdx` l'efface).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Tranchées le 2026-12-10 par Didier (voir decisions.md) : emplacement par défaut `.atelier/companion/` ; clonage dans ce chantier ; `init` pose l'exclusion, `register` refuse un dossier non ignoré.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un projet avec un remote et un dépôt compagnon dans `<projet>/.atelier/companion/` exclu par le fichier d'exclusion de git, quand on l'enregistre par `atelier companion register`, alors l'enregistrement réussit et `atelier status --json` rend le mode `companion`, `atelierRoot` égal à ce dossier et `companionProblem` à `null`.
- [ ] AC-2 : Étant donné un dépôt compagnon dans un dossier du projet que git n'ignore pas, quand on l'enregistre par `atelier companion register`, alors l'enregistrement est refusé, le registre n'est pas modifié et le message dit que le dossier doit être exclu par le fichier d'exclusion de git ; un compagnon qui est le projet lui-même ou qui le contient reste refusé, avec le message actuel.
- [ ] AC-3 : Étant donné un projet sans exclusion pour `.atelier/companion/`, quand la CLI prépare un compagnon dans ce dossier (commande appelée par `/atelier:init` avant la création ou le clonage), alors le fichier d'exclusion commun (`git rev-parse --git-path info/exclude`, y compris depuis un worktree) contient une seule ligne qui exclut ce dossier, même après deux appels, et aucun fichier versionné du projet n'a changé.
- [ ] AC-4 : Étant donné un compagnon enregistré dans `<projet>/.atelier/companion/` et une spec signée dans ce compagnon, quand l'agent tente de la modifier sans amendement, alors la garde la refuse comme pour un compagnon à côté du projet ; de même pour la configuration du compagnon ; et l'écriture d'un fichier de code du projet reste refusée tant qu'aucun chantier signé n'est actif.
- [ ] AC-5 : Étant donné un compagnon enregistré dans `<projet>/.atelier/companion/` avec un fichier modifié ou commité dans ce compagnon, quand atelier liste les fichiers de code touchés (tranche, revue, contrôles, hook d'arrêt), alors aucun fichier du compagnon n'y figure, et la racine d'un fichier du compagnon est `atelier`, jamais `code`.
- [ ] AC-6 : Étant donné une copie de travail dont le compagnon enregistré est dans son arbre, quand on configure la copie (`atelier companion setup`), alors `.claude/settings.local.json` ne reçoit aucun `additionalDirectories` pour ce compagnon ; pour un compagnon hors de l'arbre, le comportement actuel est inchangé.
- [ ] AC-7 : Étant donné un worktree du projet dont le compagnon est enregistré dans `.atelier/companion/` de la copie principale, quand la session démarre dans le worktree, alors `atelier status --json` rend comme `atelierRoot` le compagnon de la copie principale, et la garde y protège les specs signées comme en AC-4.
- [ ] AC-8 : Étant donné la skill `/atelier:init` en variante compagnon, quand on lit ses consignes, alors elles proposent `.atelier/companion/` par défaut, font poser l'exclusion par la CLI avant toute création, et, pour un compagnon qui existe déjà ailleurs, le font cloner depuis l'adresse donnée par l'utilisateur au lieu d'en créer un neuf (vérifié par un test des consignes).
- [ ] AC-9 : Étant donné la PR du chantier, quand on la relit, alors la page du compagnon du site présente les deux emplacements, la recherche qui ne voit pas un compagnon ignoré et la perte d'un compagnon non poussé avec sa copie (vérifié en revue) ; l'ADR 0039 est accepté avant la clôture et l'ADR 0016 rangé dans `superseded/` (vérifié par `atelier adr list`).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la garde protège les specs signées et la configuration du compagnon rangé dans le projet comme ailleurs ; aucun fichier versionné du client n'est écrit (ADR 0016, 0021).
- Performance : N/A, une comparaison de chemins de plus.
- Accessibilité : N/A, pas d'interface.
- Données personnelles : N/A.
- Compatibilité : Windows, macOS, Linux (casse des chemins, comme FEAT-52) ; un compagnon déjà enregistré à côté du projet marche sans rien changer.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
