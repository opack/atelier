---
id: EPIC-55
type: EPIC
title: Ne garder que les tests du plugin
status: signed
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-55-garder-tests-du-plugin
integration_branch: no
created_at: 2026-12-02
signed_by: Opack
signed_at: 2026-12-03
---

# EPIC-55 Ne garder que les tests du plugin

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-55` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
La suite de tests du plugin (`plugins/atelier/test/`) ne vérifie que ce que le plugin fait : les commandes, les hooks, la garde, les fichiers qu'il lit et écrit, les règles d'architecture du code, et les contrats entre les textes (skills, agents, site) et la CLI. Chaque test qui y figure protège un comportement que le plugin doit garder demain ; aucun test de fonctionnement n'est perdu.

Un test qui ne sert qu'à prouver qu'un chantier a été fait (une migration, un renommage, l'absence d'une forme retirée, les valeurs exactes d'avant un REF) vit dans le dossier de son chantier : il y est écrit, lancé, gelé et revu pendant le chantier comme tout test, puis archivé à la clôture, lisible mais jamais rejoué.

On reconnaît que c'est fini quand les tests de chantier, les tests de l'ancien modèle et les tests de formulation ont quitté la suite, que les contrats entre textes et CLI sont vérifiés, et que `/atelier:write-tests` comme `/atelier:build` rangent d'eux-mêmes un test de chantier dans le dossier du chantier.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Recensement du 2026-11-29 sur `main` 0.11.1 (637 tests) : environ 85 tests ne protègent aucun comportement durable. Ils prouvent une migration faite (TEC-37, TEC-39, REF-41), entretiennent l'ancien modèle d'avant les tranches que plus aucun chantier n'utilise, figent la formulation des skills, des agents et du site, ou recopient les valeurs du vocabulaire au moment de REF-34. Depuis, des fichiers de tests de formulation se sont ajoutés (`docs-process`, `docs-placement`, `agent-settings-docs`, `docs-follow-ups`).
- Ils coûtent à chaque évolution : FIX-42 a dû modifier l'instantané du vocabulaire, EPIC-14 cassera de nouveau les tests du vocabulaire, et chaque reformulation d'une skill casse un test qui passerait pourtant avec une skill absurde. Le test des anciens noms oblige les tests à connaître des formes mortes, ce que l'ADR 0011 refuse.
- Ils sont rejoués à chaque lancement de la suite, pour rien, et rien n'empêche d'en écrire d'autres : `/atelier:write-tests` et `/atelier:build` placent tout test dans la suite du projet.
- Un ensemble plutôt qu'un chantier : retirer l'historique est un nettoyage sans nouveau comportement, livrable tout de suite ; remplacer les tests de formulation demande des tests de contrat ; ranger les tests de chantier dans leur dossier touche la garde, le gel, la revue, `atelier checks`, la clôture, les skills et le site. Réunis, ils feraient un diff trop gros pour une revue utile.

Cadrage : discussion du 2026-11-29 avec l'utilisateur, résumée au §4.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné `plugins/atelier/test/` à la clôture de l'EPIC, quand on le parcourt, alors aucun test ne vérifie l'absence d'une forme retirée, une migration faite ou les valeurs exactes d'un module à une date donnée (catégories A et D du §4), et aucun test ni `describe` n'est nommé par l'histoire d'un chantier (« comme avant », « cas reportés de la revue 2 ») ; vérifié en revue, chaque test retiré ou renommé étant listé dans le bilan de l'enfant qui le traite, avec sa catégorie.
- AC-2 : Étant donné `lib/`, quand on le lit, alors il ne connaît plus l'ancien modèle d'avant les tranches : plus de modèle `legacy` dans `sliceState`, plus de sections `## Tour` dans la lecture des revues, plus de clé `legacyRound` dans `VOCABULARY`, plus de SPIKE `legacy` à la clôture ; `npm test` passe.
- AC-3 : Étant donné les skills, les agents, les templates, le site et le `README.md`, quand un test les lit, alors il ne vérifie qu'un contrat avec le code, jamais la présence d'une formulation. Les contrats vérifiés sont :
  - toute commande citée (code en ligne ou bloc de code commençant par `atelier `) existe dans la table des commandes, et toute variable `${user_config.x}` citée existe dans `plugin.json` ;
  - tout lien interne du site mène à une page existante et, s'il porte une ancre, à un titre existant selon la règle d'ancres de VitePress ;
  - une skill appelle les commandes `atelier` dont elle dépend (les tests de cette nature déjà présents restent ou sont regroupés, jamais retirés) ;
  - chaque option de `userConfig` de `plugin.json` et chaque clé de la configuration par défaut figurent dans la page de configuration du site.
- AC-4 : Étant donné un chantier dont un test ne valide que le chantier, quand `/atelier:write-tests` (en TDD) ou `/atelier:build` (hors TDD) l'écrit, alors il va dans le dossier `tests/` du chantier ; pendant le chantier, tout fichier de ce dossier compte comme un test partout où les tests comptent : la garde d'écriture, le gel, la revue périmée, les contrôles de fin de tour et le code non commité refusé à la clôture ; `atelier checks` lance ces tests par la commande que la configuration du projet déclare pour eux, seulement si le dossier `tests/` du chantier actif contient un fichier ; si ce dossier contient un fichier et qu'aucune commande n'est déclarée, `atelier checks` échoue avec un message qui nomme la clé à renseigner.
- AC-5 : Étant donné un chantier dont le dossier contient `tests/`, quand `atelier set-status` le passe à `done` ou à `abandoned`, alors, après ses vérifications, il renomme chaque fichier de ce dossier, sous-dossiers compris, qui ne finit pas déjà par `.archived` en lui ajoutant ce suffixe ; la skill de clôture inclut ces renommages dans le commit de clôture ; un fichier archivé ne compte plus comme un test, et `node --test` sans argument lancé à la racine du dépôt n'en exécute aucun.
- AC-6 : Étant donné `/atelier:write-tests`, `/atelier:build`, l'agent implementer, la grille du reviewer et le site, quand on les lit, alors ils énoncent la règle du §4 (test du projet ou test de chantier, forme retirée ou forme interdite, garde-fou en liste blanche, test de texte limité au contrat, nom de test par le comportement), et le reviewer signale en point à discuter un test de chantier placé dans la suite de tests du projet ; vérifié en revue.
- AC-7 : Étant donné le dossier des décisions, quand l'EPIC est clos, alors le ou les ADR qui consignent la règle du §4 sont acceptés, et `CLAUDE.md` les cite par leur numéro ; vérifié en revue.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**La règle.** Un test du projet vérifie que le logiciel fait le travail qu'on lui demande : il protège un comportement durable. Un test qui ne sert qu'à valider le chantier qui l'écrit (une migration, un renommage, une forme retirée absente, les valeurs d'avant un REF) est un test de chantier : il ne rejoint jamais la suite du projet. En découlent :
- une forme **retirée** (le nom ou le format d'avant un chantier passé) n'est vérifiée par aucun test de la suite ; une forme **interdite** par une règle durable de `CLAUDE.md` ou d'un ADR (les mots français dans les identifiants, la forme composée `docs(work-items)`) garde son test ;
- un nouveau garde-fou s'écrit de préférence en liste blanche positive (« on ne lit que X ») ;
- un test sur un texte (skill, agent, template, site) ne vérifie qu'un contrat avec le code (AC-3) ;
- un test se nomme par le comportement qu'il vérifie, jamais par l'histoire du chantier.

**Catégories à retirer** (recensement du 2026-11-29, à refaire sur `main` au début de chaque enfant) :
- A. Preuves de migration : `migration.test.mjs` et `architecture-old-names.test.mjs` entiers, les tests « ne lit plus chantiersDir », « ignore un revue.md », « template revue / bilan échouent », « anciennes formes CA », « ne citent plus l'ancien préfixe », « plus de tour », et les moitiés négatives de tests positifs (« pas chantier ni chantierSource », « ancienne forme refusée », `'chantiersDir' in DEFAULT_CONFIG`).
- B. Ancien modèle d'avant les tranches : le code de l'AC-2 et ses tests (close, slices, tdd-slice, list-step, next-step, review-points-checks dont « points B1. contrôlés »). Le test tdd « old format included » ne correspond à aucun code à retirer : seule son assertion sur l'ancien format part. Aucun chantier ouvert ne relève de l'ancien modèle et un chantier clos ne calcule pas d'étape : l'ADR 0011 s'applique.
- C. Tests de formulation : ceux de `docs*.test.mjs` et `agent-settings*.test.mjs` qui cherchent une phrase. Ceux qui tiennent un contrat de l'AC-3 restent ou sont regroupés ; ceux qui testent du code (section Process de `CLAUDE.md`, par exemple) restent.
- D. Instantanés : les tests de `vocabulary.test.mjs` qui recopient les valeurs de `VOCABULARY` et de `REQUIRED_SECTIONS` ; restent les invariants (gel profond, chaque clé de `criteria` pointe vers une section existante, ordre des traitements s'il est lu). Ses doublons de la lecture des revues partent ; le test d'`escapeRegExp` va dans `common.test.mjs`.
- À renommer seulement : les tests et `describe` nommés par l'histoire (« comme avant », « comme aujourd'hui », « texte actuel », « cases deferred from the review… », « complements »).

**Tests de chantier.**
- Emplacement : `tests/` dans le dossier du chantier. Le nom s'ajoute à `FIXED_NAMES` ; le test d'architecture des noms fixes ne le détecte que comme segment de chemin, pas comme mot (« des tests figés » n'est pas signalé).
- Pendant le chantier : tout fichier de `tests/` compte comme un test partout où les tests comptent (AC-4), alors que le dossier des chantiers est aujourd'hui exclu du code pour la garde, la revue et la fin de tour. `atelier checks` les lance par une commande que la configuration du projet déclare pour eux, qui reçoit le chemin du dossier ; avec un dossier vide, rien n'est lancé pour eux ; sans cette clé alors que le dossier contient un fichier, `atelier checks` échoue : un test de chantier jamais lancé ne passe pas inaperçu. Aucune hypothèse de langage.
- À la clôture : `atelier set-status done|abandoned` les archive en ajoutant le suffixe `.archived` (AC-5), dans le commit de clôture, qui précède la fusion : la trace survit au squash et à la suppression de la branche. Aucun lanceur qui découvre les tests par leur suffixe ne les trouve plus, sans toucher à la configuration de test du projet. Rejouer un test archivé reste possible à la main, en le renommant ; ses imports relatifs peuvent ne plus fonctionner.
- Écarté : modifier la configuration de test du projet à l'initialisation (un format par lanceur, écriture intrusive dans le dépôt, cassée au moindre changement d'outil) ; supprimer les tests à la clôture (la trace disparaîtrait au squash).

**Garde-fous du nettoyage.** Aucun test de fonctionnement n'est retiré : un enfant ne retire que des tests des catégories A à D, chacun listé dans son bilan avec sa catégorie, et un cas douteux reste. Un test figé d'un chantier en cours ne se modifie jamais : avant de retirer ou de modifier un fichier de `test/`, l'enfant vérifie qu'aucune branche d'un chantier ouvert ne le touche (`git diff main...<branche> -- <fichier>`), et sinon attend la fusion de ce chantier. Fichiers de test de 400 lignes au plus.

**Ordre et chantiers hors EPIC.** Le chantier enfant qui range les tests de chantier (AC-4 à AC-6) est fusionné dans `main` avant celui qui retire les tests de chantier de `test/` (catégorie A). À partir de cette fusion, aucun chantier, enfant ou non, n'est fusionné avec un test de chantier dans `test/` : un chantier ouvert avant met sa branche à jour depuis `main` et déplace les siens dans `<dossier du chantier>/tests/` avant sa revue. Aucun gel des autres chantiers n'est demandé.

**Suites des bilans.** Un enfant ne cite en `rel_origin` qu'une suite qu'il traite entièrement, petits restes compris. Suites concernées : `TEC-51/F8` (retrait des sections « Tour », avec ses deux autres éléments : entrées d'amendement de `set-tdd` par `VOCABULARY`, `workItemsDir` et `decisionsDir` lus par les skills), `REF-34/F5` (test d'`escapeRegExp`), `FIX-42/F4` (motifs faibles de `docs-placement.test.mjs`), `FEAT-47/F2` (imports morts de `docs.test.mjs` et second import `node:fs` de `review.test.mjs`).

**ADR.** La règle porte au moins une décision de portée projet, peut-être deux (le classement des tests ; le rangement et l'archivage des tests de chantier). Le plan de l'EPIC nomme l'enfant qui rédige chaque ADR, au plan de cet enfant, selon la règle des ADR en vigueur sur `main` à ce moment (EPIC-50).

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Réduire les doublons entre tests unitaires et tests de commande, ou accélérer la suite (`TEC-23/F1`) : ce sont des tests de fonctionnement.
- Les tests de chantier déjà fusionnés dans les dossiers des chantiers clos (scripts `migrate-tests.mjs`, `compare.mjs`…) : ils restent tels quels.
- Le mode compagnon d'EPIC-14, où les tests vivent dans le dépôt du projet et le dossier du chantier dans le compagnon : la place des tests de chantier y est à trancher par le lot 3 d'EPIC-14.
- Les langages dont le lanceur ne sait pas exécuter un test hors de son arborescence (Maven, par exemple) : la commande déclarée peut ne pas suffire ; limite documentée, pas traitée.
- Le réexamen de l'ADR 0011 au premier projet réel : il appartient à EPIC-14.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-03 : sans commande configurée, `atelier checks` échoue dès que `tests/` du chantier actif contient un fichier (AC-4, §4) ; le garde-fou sur les tests figés d'un chantier en cours dit comment les repérer ; retrait du chemin hors dépôt de la note de cadrage. Pourquoi : SD2 (un test de chantier jamais lancé passerait inaperçu), SD8 et SD9 de la relecture de spec, perdus lors de la fusion de deux relectures parallèles.
- 2026-12-04 : ordre des enfants et règle de fusion pour les chantiers hors EPIC (§4, garde-fous). Pourquoi : un chantier ouvert avant que le rangement soit sur `main` remettrait sinon des tests de chantier dans `test/` après le nettoyage ; demande de l'utilisateur.
