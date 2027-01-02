---
id: FEAT-45
type: FEAT
title: Suivre les suites des chantiers
status: done
created_at: 2026-11-29
signed_by: Opack
signed_at: 2026-11-29
rel_depends_on: FIX-42
rel_origin: REF-34/F6, FEAT-35/F8
slice_tdd: 
tests_commit: c90d23b
slice: work-item
slice_base: 6fe86f76b2afe9da1e0c9ce86d17e22fe938aabd
branch: feat/FEAT-45-suivre-suites
last_slice: 4
reviewed_commit: 4768ec288ce344ecc8570baea4e94b555f4f1a9c
done_at: 2026-12-01
---

# FEAT-45 Suivre les suites des chantiers

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Les chantiers finissent avec des « suites » : travail à planifier, bug constaté en passant, vérification à faire au prochain événement. Elles sont écrites dans la section « Dette et suites » du bilan (`report.md`), puis oubliées. Recensement du 2026-11-25 sur les 24 bilans de `main` de l'époque (31 au 2026-11-29) : une vingtaine de suites sont du vrai travail, la moitié dort, dont un bug (`review-ids` et `close-check` en désaccord sur un point reporté) et un risque déjà survenu (tests qui héritent d'un `GIT_DIR`). Ce qui a été traité l'a été parce que ça bloquait le chantier suivant. Le bilan de TEC-37 en laisse cinq de plus.

Causes : la section mélange limites assumées (près de la moitié des puces), travail à faire, vérifications et ménage ; une suite n'a pas d'identité, donc rien ne peut dire qu'elle est traitée ; `rel_origin` existe mais ne pointe que vers un chantier entier, et n'est renseigné que pour la moitié des chantiers nés d'une suite.

Cadrage avec Didier (fil « Ne plus oublier les suites des chantiers », 2026-11-25 au 2026-11-28) : pas de fichier fourre-tout ni de backlog séparé ; le bilan reste la seule source et l'outil calcule la liste.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

- **Deux sections dans le bilan**, pour tous les types de chantier, au lieu de « Dette et suites » : « Dette assumée » (limites, raccourcis, trous de couverture : rien à suivre) et « Suites » (travail à faire ou vérification à faire plus tard). Le ménage ponctuel (branche à supprimer, montée de version) n'est ni l'un ni l'autre : il se fait avant la clôture. Les titres de section du bilan sont reconnus sans leur numéro (SB5).
- **Une suite a un identifiant** `F1`, `F2`, etc. (F = Follow-up), numéroté à partir de 1 dans chaque bilan, écrit en tête de son élément de liste : `- F1 : <texte>`. Son texte est la première ligne de l'élément ; ses sous-éléments la complètent. Hors de son bilan, on la cite en entier : `FIX-22/F1`. Une fois le bilan clos, une suite n'est jamais renumérotée ni supprimée : on la ferme (SB6).
- **Une suite se ferme de deux façons** :
  - par un chantier qui la cite dans son en-tête : `rel_origin: FIX-22/F1` (plusieurs références séparées par des virgules, éventuellement mêlées à des identifiants de chantier, comme aujourd'hui) ;
  - par une ligne ajoutée sous la suite dans son bilan : `  - écartée le AAAA-MM-JJ : <raison>` (on ne la fera pas) ou `  - faite le AAAA-MM-JJ : <constat>` (vérification faite, ou travail fait sans chantier qui la cite). C'est le seul ajout prévu dans un bilan clos ; c'est une convention que rien ne contrôle (les documents de chantier sont en écriture libre) : on l'ajoute sur la branche où l'on travaille, par un commit `docs(work-items): [<ID d'origine>] close <ID d'origine>/Fn` (SD1).
- **État d'une suite**, par ordre de priorité (SB2) : close si elle a une ligne de fermeture bien formée ; sinon close si un chantier qui la cite est `done` dans l'arbre courant ; sinon « en cours » si un chantier qui la cite n'est ni `done` ni `abandoned` dans l'arbre courant, ou n'existe que sur d'autres branches (statut jugé dans l'arbre courant, liens dans toutes les branches, ADR 0001) ; sinon ouverte. Un chantier `abandoned` qui la cite ne compte pas.
- **`atelier follow-ups`** lit les bilans des chantiers `done` dans l'arbre courant (SB4) et liste leurs suites ouvertes et en cours : identifiant complet, texte, état, date de clôture du chantier d'origine (`done_at`) et, pour une suite en cours, les chantiers qui la traitent avec « ici » ou leurs branches (SD9). Tri par `done_at`, puis par numéro de chantier, puis par numéro de suite. Les suites closes n'apparaissent pas. Une ligne de fermeture mal formée (mot-clé sans date valide ou sans texte) est signalée avec sa suite, qui reste ouverte (SD2). `--json` donne un tableau d'objets `{ id, origin, text, state, closedAt, by: [{ id, branches }] }` (`state` : `open` ou `in-progress` ; `branches` vide quand le chantier est dans l'arbre courant) (SD3). Sans suite ouverte, la commande le dit et sort avec le code 0.
- **`/atelier:close`** (contrôle `close-check`) lit la copie de travail de `report.md` et refuse (SB1) : un bilan absent ; une section « Suites » absente ; une section « Dette et suites » encore présente, avec un message qui demande de la répartir ; un élément de liste de « Suites » sans identifiant `Fn` en tête ; un identifiant en double ou un trou de numérotation ; un commentaire HTML non refermé dans la section (SD7) ; une section qui contient « Aucune. » et des suites. Une section sans suite contient « Aucune. » seul (SD8).
- **`/atelier:new`** lance `atelier follow-ups`, propose celles dont le sujet lui paraît proche du chantier à ouvrir (jugement du skill) et, si l'utilisateur en retient, les met dans `rel_origin`. Si la commande échoue, il poursuit sans proposition et le signale (SD10).
- **`check-spec`** vérifie chaque référence `<ID>/Fn` de `rel_origin` (SB3, SD4) : forme `<ID>/F<n>` avec n ≥ 1 sans zéro en tête, casse indifférente ; le bilan de `<ID>` doit exister dans l'arbre courant et porter la suite `Fn`, sinon c'est un problème, avec un message qui dit de fusionner d'abord le chantier d'origine si son bilan n'est que sur une autre branche ; une référence vers une suite du chantier lui-même est refusée.
- **Migration** des 31 bilans existants sur `main` (SB5) : exception datée au principe « on n'ajoute qu'une ligne de fermeture à un bilan clos », consignée dans `decisions.md`. Chaque section « Dette et suites » est répartie entre les deux nouvelles sections, avec l'accord de Didier sur la répartition ; « Verdict de revue » devient la section 8 ; les suites déjà traitées par un chantier qui ne les citait pas reçoivent une ligne `faite le <done_at du chantier qui l'a traitée> : par <ID>`.
- **Textes** : template `report.md` (consigne FIX comprise : la section « Suites » est exigée pour tous les types), template `review.md` et skills `close`, `new`, `review` (traitement « reporté » vers la section « Suites »).
- **Site** : la ligne `F` dans la nomenclature des identifiants, la commande dans la référence, les pages de clôture et de revue, les entrées « Bilan » et « Traitement » du glossaire (SD5).

Hors périmètre :
- Un rappel automatique (au démarrage de session ou dans `atelier status`) : écarté pour cette version, voir §4.
- Un tri par priorité ou par étiquette des suites.
- Les suites d'un chantier `abandoned`, et les bilans qui ne sont que sur une branche non fusionnée.
- Relier un point de revue `reporté` à la suite `Fn` qui le reprend (SD6).
- Contrôler les bilans des branches ouvertes avant FEAT-45 : ils passent par le contrôle de clôture en fusionnant `main`.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/follow-ups.mjs` (nouveau domaine, fichier de test `follow-ups.test.mjs`) : identifiant `F<n>`, référence `<ID>/F<n>`, lecture de la section « Suites » d'un bilan, lignes de fermeture, état d'une suite, problèmes de la section à la clôture (SD11).
- `lib/vocabulary.mjs` : titres « Dette assumée » et « Suites », ancien titre « Dette et suites », mots-clés « écartée » et « faite », « Aucune. ».
- `lib/relations.mjs` : `rel_origin` accepte `<ID>/F<n>` en plus de `<ID>`, l'index garde la référence complète ; aujourd'hui `rel_origin` n'est contrôlé que sur son format.
- `lib/cli/follow-ups.mjs` et `lib/cli.mjs` : commande `follow-ups`, lecture des bilans dans l'arbre courant, des `rel_origin` de toutes les branches par l'index des chantiers (FEAT-4, FEAT-35), sans lecture git supplémentaire par bilan.
- `lib/close.mjs` et `lib/cli/close.mjs` : contrôle de la section « Suites » à la clôture ; `closeProblems` ne lit aujourd'hui aucun bilan.
- `lib/spec.mjs` / `lib/cli/relations.mjs` : contrôle des références dans `check-spec`.
- `templates/report.md`, `templates/review.md`, skills `close`, `new`, `review`.
- Site : `reference/nomenclature.md`, `reference/commandes.md`, `cycle/cloture.md`, `cycle/revue.md`, `reference/glossaire.md`.
- Dépend de FIX-42 (lot 3 d'EPIC-17), en cours sur `lib/` : implémentation après sa fusion.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Rappel périodique : tranché par Didier le 2026-11-29, pas dans cette version ; la commande suffit, un rappel au démarrage de session viendra si l'usage montre qu'on l'oublie (voir `decisions.md`).
- Suite citée par un chantier `abandoned` : tranché par Didier le 2026-11-29, elle redevient ouverte (AC-3, AC-4).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun testable automatiquement. Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné la section « Suites » d'un bilan avec `- F1 : texte un`, `- F2 : texte deux` et des sous-éléments, quand on la lit, alors on obtient F1 et F2 avec pour texte leur première ligne, les sous-éléments rattachés à leur suite ; les commentaires HTML refermés sont ignorés ; le titre est reconnu avec ou sans son numéro.
- [ ] AC-2 : Étant donné une suite suivie d'une ligne `- écartée le 2026-12-01 : raison` ou `- faite le 2026-12-01 : constat`, quand on calcule son état, alors elle est close ; une ligne `écartée` ou `faite` sans date, avec une date invalide (`2026-13-01`) ou sans texte ne la ferme pas et est signalée comme mal formée.
- [ ] AC-3 : Étant donné `FIX-22/F1` cité dans le `rel_origin` d'un chantier, quand on calcule l'état de la suite, alors elle est « en cours » si ce chantier n'est ni `done` ni `abandoned` dans l'arbre courant ou n'existe que sur une autre branche (avec son identifiant et « ici » ou ses branches), close s'il est `done` dans l'arbre courant, ouverte s'il est `abandoned`.
- [ ] AC-4 : Étant donné une suite citée par plusieurs chantiers, quand on calcule son état, alors une ligne de fermeture l'emporte sur tout, puis un citant `done` dans l'arbre courant (close), puis un citant en cours (« en cours », tous les citants en cours listés), et des citants tous `abandoned` la laissent ouverte.
- [ ] AC-5 : Étant donné un dépôt avec des bilans de chantiers `done`, un bilan de chantier en cours et des chantiers qui citent des suites sur `main` et sur d'autres branches, quand on lance `atelier follow-ups`, alors il liste les suites ouvertes et en cours des seuls chantiers `done` (identifiant complet, texte, état, date de clôture du chantier d'origine, chantiers qui la traitent), triées par `done_at`, numéro de chantier puis numéro de suite, sans les suites closes, et signale les lignes de fermeture mal formées ; `--json` donne les mêmes données sous les clés `id`, `origin`, `text`, `state`, `closedAt`, `by` ; sans suite ouverte, il le dit et sort avec le code 0.
- [ ] AC-6 : Étant donné un `rel_origin` qui vaut `FIX-22/F1` (ou `fix-22/f1`, ou `FIX-22, FIX-22/F1`), quand on lance `check-spec`, alors rien n'est signalé si le bilan de FIX-22 est dans l'arbre courant et porte la suite F1 ; un problème est signalé si la suite n'existe pas, si FIX-22 n'a pas de bilan dans l'arbre courant (le message dit de fusionner d'abord le chantier d'origine), si la référence est mal formée (`FIX-22/1`, `FIX-22/F`, `FIX-22/F0`, `FIX-22/F01`) ou si le chantier cite une de ses propres suites.
- [ ] AC-7 : Étant donné un bilan, quand on lance `close-check`, alors la clôture est refusée, avec le problème nommé, si le bilan est absent, si la section « Suites » est absente, si une section « Dette et suites » est encore présente, si un élément de « Suites » n'a pas d'identifiant `Fn` en tête, si un identifiant est en double, si la numérotation saute (F1 puis F3), si un commentaire HTML n'est pas refermé dans la section, ou si « Aucune. » côtoie des suites ; une section qui ne contient que « Aucune. » est acceptée ; le contrôle lit la copie de travail.
- [ ] AC-8 : Étant donné le template `report.md`, quand on le lit, alors il porte les sections « Dette assumée » et « Suites » (format `- F1 : …` en commentaire) à la place de « Dette et suites », et sa consigne FIX garde la section « Suites » ; les skills `close`, `new` et `review` décrivent la section « Suites », l'identifiant `Fn`, sa citation `<ID>/Fn` et, pour `new`, l'appel à `atelier follow-ups` et son repli en cas d'échec ; « Dette et suites » n'apparaît plus dans `plugins/atelier/` ni dans `site/`, hors du code (`lib/`) et des tests du plugin, qui le gardent pour refuser l'ancienne section (AC-7).
- [ ] AC-9 : Étant donné les bilans de `main` au moment de la migration, quand on les contrôle comme à la clôture (AC-7), alors chacun passe le contrôle ; ce critère ne couvre que l'état de `main` à la migration.
- [ ] AC-10 : Étant donné le site, quand `docs.test.mjs` s'applique, alors la nomenclature des identifiants a une ligne `F` (suite, bilan, citation `<ID>/Fn`), et la référence des commandes décrit `atelier follow-ups`.
- [ ] AC-11 : Étant donné des suites ouvertes ou en cours, quand l'utilisateur lance `/atelier:follow-ups [demande]`, alors le skill lance `atelier follow-ups --json` et présente les suites (identifiant complet `<ID>/Fn`, texte, état, date de clôture du chantier d'origine, chantiers qui la traitent), filtrées selon une demande en langage naturel (sujet, chantier d'origine, état) ; pour une suite retenue, il propose d'ouvrir un chantier par `/atelier:new` avec `rel_origin: <ID>/Fn` ; la référence des commandes du site et le README décrivent `/atelier:follow-ups`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, lecture seule du dépôt local.
- Performance : `atelier follow-ups` lit les bilans de l'arbre courant et réutilise l'index des chantiers de FEAT-35, sans lecture supplémentaire de git par bilan ; de l'ordre de la seconde sur ce dépôt.
- Accessibilité : sortie texte lisible sans couleur.
- Données personnelles : N/A.
- Compatibilité : Node ≥ 20, sans dépendance ; git 2.36 comme le reste.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Cas réels pour la migration : bilans de FIX-20 (cinq suites, dont le commentaire HTML non refermé déjà cité par FIX-22), REF-29 (`GIT_DIR`), TEC-37 (bug `AC-27` de `next-id`), FIX-25 (CI absente).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-11-30 : tests rouverts (gel quitté : 1616c14) : le test REF-34 AC-3 de vocabulary.test.mjs doit accueillir la clé followUps (avec le marqueur de date, OD3), et des cas manquent pour OD1, OD2 et OD5 (OD7)
- 2026-11-30 : tests regelés : a615d9c
- 2026-11-30 : tests rouverts (gel quitté : af287ff) : OD9 (texte libre dans « Suites »), OD10 (fermeture mal formée à la clôture), OD11 (conseil de fusion quand le chantier d'origine est ici sans bilan), OD13 (clôture d'un autre type que FEAT)
- 2026-11-30 : tests regelés : 7fb53cf
- 2026-11-30 : tests rouverts (gel quitté : 7fb53cf) : RD2 (lignes F<n> ou fermeture sans marqueur, bloc de code non refermé), RD3 (message de refus quand seul le bilan est fautif), RD4 (commentaire et export de helpers.mjs)
- 2026-11-30 : tests regelés : f9b55d8
- 2026-12-01 : rel_origin cite REF-34/F6 et FEAT-35/F8, parce que FEAT-45 traite ces deux suites et doit les fermer par le mécanisme qu'il crée (OD19, accord de Didier) ; aucun critère touché
- 2026-12-01 : tests rouverts (gel quitté : 4920898) : tranches 4 et 5 fusionnées : tests des textes et du site (AC-8, AC-10)
- 2026-12-01 : tests regelés : 1de0c7b
- 2026-12-01 : AC-8 précise que `lib/` et les tests gardent « Dette et suites », nécessaire au refus de l'ancienne section par AC-7 (idée de la revue 3 de la tranche 4, accord de Didier) ; tests inchangés
- 2026-12-01 : AC-11 ajouté : commande `/atelier:follow-ups`, pour que l'utilisateur, qui ne lance pas la CLI lui-même, explore les suites à réaliser (choix de Didier après le bilan) ; tests à ajouter, revue du chantier à refaire
- 2026-12-01 : tests rouverts (gel quitté : 1de0c7b) : AC-11 ajouté par amendement : commande /atelier:follow-ups
- 2026-12-01 : tests regelés : c90d23b
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
