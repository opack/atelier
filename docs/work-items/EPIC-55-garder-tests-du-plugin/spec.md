---
id: EPIC-55
type: EPIC
title: Ne garder que les tests du plugin
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-55-garder-tests-du-plugin
integration_branch: no
created_at: 2026-12-02
signed_by:
signed_at:
rel_origin: TEC-23/F1
---

# EPIC-55 Ne garder que les tests du plugin

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-55` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
La suite de tests du plugin (`plugins/atelier/test/`) ne vérifie que ce que le plugin fait : les commandes, les hooks, la garde, les fichiers qu'il lit et écrit, les règles d'architecture du code. Chaque test qui y figure protège un comportement que le plugin doit garder demain ; aucun test de fonctionnement n'est perdu.

Un test qui ne sert qu'à prouver qu'un chantier a été fait (une migration, un renommage, l'absence d'une forme retirée, les valeurs exactes d'avant un REF) vit dans le dossier de son chantier : il y est écrit, lancé et gelé pendant le chantier comme tout test, puis archivé à la clôture, lisible mais jamais rejoué.

On reconnaît que c'est fini quand les tests de chantier, les tests de l'ancien modèle et les tests de formulation ont quitté la suite, qu'un test de contrat remplace ces derniers, et que `/atelier:write-tests` range de lui-même un test de chantier dans le dossier du chantier.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Recensement du 2026-11-29 sur `main` 0.11.1 (637 tests) : environ 85 tests ne protègent aucun comportement durable. Ils prouvent une migration faite (TEC-37, TEC-39, REF-41), entretiennent l'ancien modèle d'avant les tranches que plus aucun chantier n'utilise, figent la formulation des skills, des agents et du site, ou recopient les valeurs du vocabulaire au moment de REF-34. Depuis, des fichiers de tests de formulation se sont ajoutés (`docs-process`, `docs-placement`, `agent-settings-docs`, `docs-follow-ups`).
- Ils coûtent à chaque évolution : FIX-42 a dû modifier l'instantané du vocabulaire, EPIC-14 cassera de nouveau les tests du vocabulaire, et chaque reformulation d'une skill casse un test qui passerait pourtant avec une skill absurde. Le test des anciens noms oblige les tests à connaître des formes mortes, ce que l'ADR 0011 refuse.
- Ils sont rejoués à chaque lancement de la suite, pour rien, et rien n'empêche d'en écrire d'autres : `/atelier:write-tests` place tout test dans `test/`.
- Un ensemble plutôt qu'un chantier : retirer l'historique est un nettoyage sans nouveau comportement, livrable tout de suite ; remplacer les tests de formulation demande un nouveau test de contrat ; ranger les tests de chantier dans leur dossier touche la garde, le gel, `atelier checks`, la clôture, les skills et le site. Réunis, ils feraient un diff trop gros pour une revue utile.

Cadrage : discussion du 2026-11-29 avec l'utilisateur, note `/mnt/project-files/cadrage/elagage-tests.md`, résumée au §4.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné `plugins/atelier/test/` à la clôture de l'EPIC, quand on le parcourt, alors aucun test ne vérifie l'absence d'une forme retirée, une migration faite ou les valeurs exactes d'un module à une date donnée (catégories A et D du §4) ; vérifié en revue, chaque test retiré étant listé dans le bilan de l'enfant qui le retire, avec sa catégorie.
- AC-2 : Étant donné `lib/`, quand on le lit, alors il ne connaît plus l'ancien modèle d'avant les tranches : plus de modèle `legacy` dans `sliceState`, plus de sections `## Tour` dans la lecture des revues, plus de clé `legacyRound` dans `VOCABULARY`, plus de SPIKE `legacy` à la clôture ; `npm test` passe.
- AC-3 : Étant donné les skills, les agents, les templates, le site et le `README.md`, quand un test les lit, alors il ne vérifie qu'un contrat avec le code : toute commande `atelier <commande>` citée existe dans la table des commandes, toute option du plugin citée existe dans `plugin.json`, tout lien interne du site mène à une page et à un titre existants ; aucun test ne vérifie la présence d'une formulation.
- AC-4 : Étant donné un chantier en TDD dont un test ne valide que le chantier, quand `/atelier:write-tests` l'écrit, alors il va dans le dossier `tests/` du chantier ; pendant le chantier il est lancé par `atelier checks`, gelé comme les tests du plugin, et la garde d'écriture le traite comme un test (pas comme un document libre).
- AC-5 : Étant donné un chantier dont le dossier contient `tests/`, quand il est clos, alors chaque fichier de test de ce dossier est renommé avec le suffixe `.archived` dans le commit de clôture, et `node --test` sans argument lancé à la racine du dépôt n'en exécute aucun.
- AC-6 : Étant donné `/atelier:write-tests`, la grille du reviewer et le site, quand on les lit, alors ils énoncent la règle du §4 (test du plugin ou test de chantier, garde-fou en liste blanche, test de texte limité au contrat, nom de test par le comportement), et le reviewer signale en point à discuter un test de chantier placé dans `test/` ; vérifié en revue.
- AC-7 : Étant donné le dossier des décisions, quand l'EPIC est clos, alors un ADR accepté consigne la règle du §4 et `CLAUDE.md` la cite par son numéro ; vérifié en revue.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**La règle.** Un test du plugin vérifie que le plugin fait le travail qu'on lui demande : il protège un comportement durable. Un test qui ne sert qu'à valider le chantier qui l'écrit (une migration, un renommage, une forme retirée absente, les valeurs d'avant un REF) est un test de chantier : il ne rejoint jamais la suite du plugin. En découlent :
- un garde-fou s'écrit en liste blanche positive (« on ne lit que X »), jamais « l'ancien nom Y est absent » ;
- un test sur un texte (skill, agent, template, site) ne vérifie qu'un contrat avec le code : commande, option, fichier ou ancre qui existe ;
- un test se nomme par le comportement qu'il vérifie, jamais par l'histoire du chantier (« comme avant », « cas reportés de la revue 2 »).

**Catégories à retirer** (recensement du 2026-11-29, à refaire sur `main` au début de chaque enfant) :
- A. Preuves de migration : `migration.test.mjs` et `architecture-old-names.test.mjs` entiers, les tests « ne lit plus chantiersDir », « ignore un revue.md », « template revue / bilan échouent », « anciennes formes CA », « ne citent plus l'ancien préfixe », « plus de tour », et les moitiés négatives de tests positifs (« pas chantier ni chantierSource », « ancienne forme refusée », `'chantiersDir' in DEFAULT_CONFIG`).
- B. Ancien modèle d'avant les tranches : le code de l'AC-2 et ses tests (close, slices, tdd-slice, list-step, next-step, review-points-checks dont « points B1. contrôlés », tdd « old format »). Aucun chantier ouvert n'en relève et un chantier clos ne calcule pas d'étape : ADR 0011 s'applique.
- C. Tests de formulation : ceux de `docs*.test.mjs` et `agent-settings*.test.mjs` qui cherchent une phrase ; ceux qui tiennent un contrat sont remplacés par le test générique de l'AC-3, ceux qui testent du code (section Process de `CLAUDE.md`, par exemple) restent.
- D. Instantanés : les tests de `vocabulary.test.mjs` qui recopient les valeurs de `VOCABULARY` et de `REQUIRED_SECTIONS` ; restent les invariants (gel profond, chaque clé de `criteria` pointe vers une section existante, ordre des traitements s'il est lu). Ses doublons de la lecture des revues partent ; le test d'`escapeRegExp` va dans `common.test.mjs`.
- À renommer seulement : les tests et `describe` nommés par l'histoire (« comme avant », « comme aujourd'hui », « texte actuel », « cases deferred from the review… », « complements »).

**Tests de chantier.**
- Emplacement : `tests/` dans le dossier du chantier, nom fixe ajouté à `FIXED_NAMES`.
- Pendant le chantier : lancés par `atelier checks` et gelés par le même mécanisme que les tests du plugin ; la garde d'écriture les traite comme des tests, alors que le dossier des chantiers est aujourd'hui un chemin libre. Aucune hypothèse de langage : la façon de les lancer est réglée par la configuration du projet, comme les contrôles (EPIC-14).
- À la clôture : archivés en cassant le suffixe (`x.test.mjs` → `x.test.mjs.archived`), dans le commit de clôture, qui précède la fusion : la trace survit au squash et à la suppression de la branche. Aucun lanceur ne découvre plus ces fichiers, quel que soit l'outil, sans toucher à la configuration de test du projet. Rejouer un test archivé reste possible à la main, en le renommant.
- Écarté : modifier la configuration de test du projet à l'initialisation (un format par lanceur, écriture intrusive dans le dépôt, cassée au moindre changement d'outil) ; supprimer les tests à la clôture (la trace disparaîtrait au squash).

**Garde-fous du nettoyage.** Aucun test de fonctionnement n'est retiré : un enfant ne retire que des tests des catégories A à D, chacun listé dans son bilan avec sa catégorie, et un cas doute reste. Un test figé d'un chantier en cours ne se modifie jamais : un enfant qui en rencontre un attend la fusion de ce chantier. Fichiers de test de 400 lignes au plus.

**Suites des bilans à fermer par les enfants** (`rel_origin`) : `TEC-51/F8` (retrait des sections « Tour »), `REF-34/F5` (test d'`escapeRegExp`), `FIX-42/F4` (motifs faibles de `docs-placement.test.mjs`), `FEAT-47/F2` (imports morts de `docs.test.mjs`).

**ADR.** La règle est une décision de portée projet : un enfant rédige l'ADR quand il la pose, au plan, selon la règle des ADR en vigueur sur `main` à ce moment (EPIC-50).

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Réduire les doublons entre tests unitaires et tests de commande, ou accélérer la suite (`TEC-23/F1`) : ce sont des tests de fonctionnement.
- Les tests de chantier déjà fusionnés dans les dossiers des chantiers clos (scripts `migrate-tests.mjs`, `compare.mjs`…) : ils restent tels quels.
- Le réexamen de l'ADR 0011 au premier projet réel : il appartient à EPIC-14.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
