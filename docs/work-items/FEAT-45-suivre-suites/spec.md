---
id: FEAT-45
type: FEAT
title: Suivre les suites des chantiers
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
created_at: 2026-11-29
signed_by:
signed_at:
rel_depends_on: FIX-42
---

# FEAT-45 Suivre les suites des chantiers

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Les chantiers finissent avec des « suites » : travail à planifier, bug constaté en passant, vérification à faire au prochain événement. Elles sont écrites dans la section « Dette et suites » du bilan (`report.md`), puis oubliées. Recensement du 2026-11-25 sur les 24 bilans de `main` : une vingtaine de suites sont du vrai travail, la moitié dort, dont un bug (`review-ids` et `close-check` en désaccord sur un point reporté) et un risque déjà survenu (tests qui héritent d'un `GIT_DIR`). Ce qui a été traité l'a été parce que ça bloquait le chantier suivant. Le bilan de TEC-37 en laisse cinq de plus.

Causes : la section mélange limites assumées (près de la moitié des puces), travail à faire, vérifications et ménage ; une suite n'a pas d'identité, donc rien ne peut dire qu'elle est traitée ; `rel_origin` existe mais ne pointe que vers un chantier entier, et n'est renseigné que pour la moitié des chantiers nés d'une suite.

Cadrage avec Didier (fil « Ne plus oublier les suites des chantiers », 2026-11-25 au 2026-11-28) : pas de fichier fourre-tout ni de backlog séparé ; le bilan reste la seule source et l'outil calcule la liste.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

- **Deux sections dans le bilan** au lieu de « Dette et suites » : « Dette assumée » (limites, raccourcis, trous de couverture : rien à suivre) et « Suites » (travail à faire ou vérification à faire plus tard). Le ménage ponctuel (branche à supprimer, montée de version) n'est ni l'un ni l'autre : il se fait avant la clôture.
- **Une suite a un identifiant** `F1`, `F2`, etc. (F = Follow-up), numéroté à partir de 1 dans chaque bilan, écrit en tête de son élément de liste : `- F1 : …`. Hors de son bilan, on la cite en entier : `FIX-22/F1`.
- **Une suite se ferme de deux façons** :
  - par un chantier qui la cite dans son en-tête : `rel_origin: FIX-22/F1` (plusieurs suites ou chantiers séparés par des virgules, comme aujourd'hui) ; tant que ce chantier n'est pas `done`, la suite est « en cours » ;
  - par une ligne ajoutée sous la suite dans le bilan, seul ajout permis dans un bilan clos : `  - écartée le AAAA-MM-JJ : <raison>` (on ne la fera pas) ou `  - faite le AAAA-MM-JJ : <constat>` (vérification faite, ou travail fait sans chantier qui la cite).
- **`atelier follow-ups`** liste les suites ouvertes et en cours, de la plus ancienne à la plus récente : identifiant complet, texte, date de clôture du chantier d'origine, et pour une suite en cours le chantier qui la traite et sa branche. `--json` donne la même liste en JSON. Les suites closes n'apparaissent pas.
- **`/atelier:close`** refuse un bilan dont la section « Suites » contient un élément de liste sans identifiant `Fn`, un identifiant en double ou un trou de numérotation ; une section sans suite contient « Aucune. ».
- **`/atelier:new`** lance `atelier follow-ups`, propose celles dont le sujet est proche du chantier à ouvrir et, si l'utilisateur en retient, les met dans `rel_origin`.
- **`check-spec`** vérifie une référence `<ID>/Fn` dans `rel_origin` : format, existence du bilan et de la suite.
- **Migration** des bilans existants sur `main` : chaque section « Dette et suites » est répartie entre les deux nouvelles sections, avec l'accord de Didier sur la répartition ; les suites déjà traitées par un chantier qui ne les citait pas reçoivent une ligne `faite le <date> : par <ID>`.
- **Site** : la ligne `F` dans la nomenclature des identifiants, la clôture et la commande dans la référence.

Hors périmètre :
- Un rappel automatique (au démarrage de session ou dans `atelier status`) : la question est ouverte, voir §4.
- Un tri par priorité ou par étiquette des suites.
- Les suites des chantiers abandonnés sans bilan.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/vocabulary.mjs` : titres « Dette assumée » et « Suites », mots-clés « écartée » et « faite », « Aucune. ».
- `lib/criteria.mjs` (TEC-37) ou un module `lib/follow-ups.mjs` : identifiant `F<n>`, référence `<ID>/F<n>`, lecture de la section « Suites » d'un bilan, état d'une suite (ouverte, en cours, close).
- `lib/relations.mjs` : `rel_origin` accepte `<ID>/F<n>` en plus de `<ID>` ; aujourd'hui `rel_origin` n'est contrôlé que sur son format.
- `lib/cli/follow-ups.mjs` : lecture des bilans du dossier des chantiers sur la branche courante, des `rel_origin` de toutes les branches par l'index des chantiers (FEAT-4, FEAT-35 : statut jugé dans l'arbre courant, liens dans toutes les branches, ADR 0001).
- `lib/close.mjs` : contrôle de la section « Suites » à la clôture.
- `templates/report.md`, skills `close` et `new`, `review` (le traitement « reporté » vers la section « Suites »).
- Site : `reference/nomenclature.md`, `reference/commandes.md`, `cycle/cloture.md`, glossaire.
- Dépend de FIX-42 (lot 3 d'EPIC-17), en cours sur `lib/` : implémentation après sa fusion.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Rappel périodique : Didier veut « périodiquement fouiller ». Proposé : la commande suffit pour cette version ; un rappel au démarrage de session (« 7 suites ouvertes, la plus ancienne a 30 jours ») pourra venir ensuite si la commande ne suffit pas à l'usage.
- Une suite citée par un chantier `abandoned` redevient ouverte (proposé), puisque le travail n'a pas été fait.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun testable automatiquement. Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné la section « Suites » d'un bilan avec `- F1 : …`, `- F2 : …` et des sous-éléments, quand on la lit, alors on obtient F1 et F2 avec leur texte, les sous-éléments rattachés à leur suite ; les commentaires HTML sont ignorés.
- [ ] AC-2 : Étant donné une suite suivie d'une ligne `- écartée le 2026-12-01 : …` ou `- faite le 2026-12-01 : …`, quand on calcule son état, alors elle est close ; une ligne `écartée` sans date ou sans raison ne la ferme pas.
- [ ] AC-3 : Étant donné `FIX-22/F1` cité dans le `rel_origin` d'un chantier, quand on calcule l'état de la suite, alors elle est « en cours » si ce chantier n'est pas `done`, avec son identifiant et sa branche, close s'il est `done`, et ouverte s'il est `abandoned`.
- [ ] AC-4 : Étant donné un dépôt avec des bilans sur la branche courante et des chantiers qui citent des suites sur `main` et sur d'autres branches, quand on lance `atelier follow-ups`, alors il liste les suites ouvertes et en cours (identifiant complet, texte, date de clôture du chantier d'origine, chantier et branche qui la traitent), triées de la plus ancienne à la plus récente, sans les suites closes ; `--json` donne les mêmes données ; sans suite ouverte, il le dit et sort avec le code 0.
- [ ] AC-5 : Étant donné un `rel_origin` qui vaut `FIX-22/F1`, quand on lance `check-spec`, alors rien n'est signalé si le bilan de FIX-22 a une suite F1, et un problème est signalé si la suite n'existe pas, si FIX-22 n'a pas de bilan, ou si la référence est mal formée (`FIX-22/1`, `FIX-22/F`).
- [ ] AC-6 : Étant donné un bilan dont la section « Suites » contient un élément sans identifiant, un `F2` en double ou un saut de F1 à F3, quand on lance `close-check`, alors la clôture est refusée avec le problème nommé ; une section qui contient « Aucune. » est acceptée ; une section absente est refusée.
- [ ] AC-7 : Étant donné le template `report.md`, quand on le lit, alors il porte les sections « Dette assumée » et « Suites » (format `- F1 : …` en commentaire) à la place de « Dette et suites » ; les skills `close`, `new` et `review` décrivent la section « Suites », l'identifiant `Fn`, sa citation `<ID>/Fn` et, pour `new`, l'appel à `atelier follow-ups`.
- [ ] AC-8 : Étant donné les bilans de `main` après migration, quand on les contrôle comme au moment de la clôture, alors chacun a les deux sections et passe le contrôle d'AC-6, et aucun ne garde de section « Dette et suites ».
- [ ] AC-9 : Étant donné le site, quand `docs.test.mjs` s'applique, alors la nomenclature des identifiants a une ligne `F` (suite, bilan, citation `<ID>/Fn`), et la référence des commandes décrit `atelier follow-ups`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, lecture seule du dépôt local.
- Performance : `atelier follow-ups` lit les bilans de la branche courante et réutilise l'index des chantiers de FEAT-35, sans lecture supplémentaire de git par bilan ; de l'ordre de la seconde sur ce dépôt.
- Accessibilité : sortie texte lisible sans couleur.
- Données personnelles : N/A.
- Compatibilité : Node ≥ 20, sans dépendance ; git 2.36 comme le reste.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Cas réels pour la migration : bilans de FIX-20 (cinq suites, dont le commentaire HTML non refermé déjà cité par FIX-22), REF-29 (`GIT_DIR`), TEC-37 (bug `AC-27` de `next-id`), FIX-25 (CI absente).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
