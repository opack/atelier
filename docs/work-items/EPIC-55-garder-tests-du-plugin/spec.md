---
id: EPIC-55
type: EPIC
title: Refondre la suite de tests du plugin
status: signed
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-55-garder-tests-du-plugin
integration_branch: no
created_at: 2026-12-02
signed_by: Opack
signed_at: 2026-12-03
---

# EPIC-55 Refondre la suite de tests du plugin

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-55` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
La suite de tests du plugin (`plugins/atelier/test/`) ne vérifie que ce que le plugin fait : les commandes, les hooks, la garde, les fichiers qu'il lit et écrit, les règles d'architecture du code, et les contrats entre les textes (skills, agents, site) et la CLI. Chaque test qui y figure protège un comportement que le plugin doit garder demain ; aucun test de fonctionnement n'est perdu.

Un test qui ne sert qu'à prouver qu'un chantier a été fait (une migration, un renommage, l'absence d'une forme retirée, les valeurs exactes d'avant un REF) n'entre pas dans la suite : il se réécrit en invariant positif durable (« on ne lit que X »), ou c'est une preuve ponctuelle, écrite avec le framework de test du projet, lancée pendant le chantier puis retirée avant la revue de sa dernière tranche, sa sortie citée dans le bilan. Aucun mécanisme d'atelier ne la range, ne la lance ni ne l'archive : la règle vaut dans tout projet, quel que soit son runner, mode compagnon compris.

On reconnaît que c'est fini quand les tests de chantier, les tests de l'ancien modèle et les tests de formulation ont quitté la suite, que les contrats entre textes et CLI sont vérifiés, et que `/atelier:write-tests`, `/atelier:build` et le reviewer appliquent la règle d'eux-mêmes.

La suite est aussi rapide et portable : elle passe à l'identique sous Linux et sous Windows, en CI à chaque PR, sans dépendre de la configuration git de la machine, et tient largement dans le délai des contrôles, de sorte qu'on la lance sans hésiter à chaque tranche.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- Recensement du 2026-11-29 sur `main` 0.11.1 (637 tests) : environ 85 tests ne protègent aucun comportement durable. Ils prouvent une migration faite (TEC-37, TEC-39, REF-41), entretiennent l'ancien modèle d'avant les tranches que plus aucun chantier n'utilise, figent la formulation des skills, des agents et du site, ou recopient les valeurs du vocabulaire au moment de REF-34. Depuis, des fichiers de tests de formulation se sont ajoutés (`docs-process`, `docs-placement`, `agent-settings-docs`, `docs-follow-ups`).
- Ils coûtent à chaque évolution : FIX-42 a dû modifier l'instantané du vocabulaire, EPIC-14 cassera de nouveau les tests du vocabulaire, et chaque reformulation d'une skill casse un test qui passerait pourtant avec une skill absurde. Le test des anciens noms oblige les tests à connaître des formes mortes, ce que l'ADR 0011 refuse.
- Ils sont rejoués à chaque lancement de la suite, pour rien, et rien n'empêche d'en écrire d'autres : `/atelier:write-tests` et `/atelier:build` placent tout test dans la suite du projet.
- Un ensemble plutôt qu'un chantier : retirer l'historique est un nettoyage sans nouveau comportement, livrable tout de suite ; remplacer les tests de formulation demande des tests de contrat ; poser la règle touche les skills, les agents, le site et un ADR. Réunis, ils feraient un diff trop gros pour une revue utile.
- Référence au 2026-12-05 (`b9845dc`) : 1071 tests, 269 s de médiane sur 3 lancements de `npm test` (261, 269 et 300 s ; Node 22.23.1, Windows 11, 12 cœurs), à comparer dans le bilan de clôture (AC-9). Le délai des contrôles de ce dépôt (`checkTimeoutSeconds`) est de 300 s : il est frôlé. La durée vient surtout des processus lancés par les tests : chaque test crée son dépôt git (`git init`, `add`, `commit`) et chaque appel de la CLI lance un `node`, qui relance lui-même `git` ; sous Windows, chaque processus coûte des dizaines de millisecondes. Retirer environ 85 tests n'y change presque rien.
- La suite n'est pas portable : des tests écrits sous Linux cassent sous Windows (FEAT-52 tranche 6 : le `~/.config/git/ignore` de l'utilisateur, lu par git via `XDG_CONFIG_HOME`, ignorait `.claude/settings.local.json` et cassait 3 tests), et aucune CI ne lance les tests (seul le site est construit en CI). Node 20, minimum déclaré, est en fin de vie depuis avril 2026.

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
- AC-4 : Étant donné un chantier qui doit prouver qu'il a été fait (migration, renommage, forme retirée, valeurs d'avant un REF), quand `/atelier:write-tests` (en TDD) ou `/atelier:build` (hors TDD) écrit le test correspondant, alors soit ce test est un invariant positif durable, qui reste dans la suite, soit c'est une preuve ponctuelle : nommée comme telle dans le plan du chantier, ou dans sa spec s'il n'a pas de plan, écrite à l'emplacement habituel des tests du projet avec son framework, lancée par les contrôles comme tout test pendant le chantier, puis retirée dans la dernière tranche, avant sa revue ; en TDD, ce retrait passe par la réouverture des tests existante (`/atelier:write-tests` avec sa raison), sans mécanisme nouveau ; vérifié en revue.
- AC-5 : Étant donné un chantier dont le plan ou la spec nomme une preuve ponctuelle, quand il est clos, alors son bilan cite chaque preuve, le commit de la branche où elle figurait, la PR qui garde ce commit après la fusion et le résultat de son dernier lancement, et la suite fusionnée n'en contient plus aucune ; vérifié en revue.
- AC-6 : Étant donné `/atelier:write-tests`, `/atelier:build`, chaque agent ou skill qui écrit des tests (l'agent implementer, et tout agent d'écriture des tests à venir), la grille du reviewer et le site, quand on les lit, alors ils énoncent la règle du §4 (test du projet ou test de chantier, forme retirée ou forme interdite, garde-fou en liste blanche, test de texte limité au contrat, nom de test par le comportement), et le reviewer signale en point à discuter un test de chantier qui n'est ni un invariant positif ni une preuve ponctuelle nommée au plan ou à la spec, et en point bloquant une preuve ponctuelle encore présente à la revue de la dernière tranche ; vérifié en revue.
- AC-7 : Étant donné le dossier des décisions, quand l'EPIC est clos, alors le ou les ADR qui consignent la règle du §4 sont acceptés, et `CLAUDE.md` les cite par leur numéro ; vérifié en revue.
- AC-8 : Étant donné une PR vers `main`, quand la CI s'exécute, alors `npm test` est lancé sous Node 22 (le minimum) et Node 24 (la LTS courante), sur `ubuntu-latest` et sur `windows-latest`, et la PR est en échec si l'un des lancements échoue ; ce contrôle est déclaré obligatoire dans la protection de la branche `main` (réglage du dépôt, consigné dans le bilan du lot qui le pose), pour que l'échec bloque la fusion ; les tests n'héritent pas de la configuration git de la machine (configurations globale, système et `XDG_CONFIG_HOME` neutralisées par les utilitaires de test), si bien qu'un `~/.config/git/ignore` ou un `core.autocrlf` de l'utilisateur ne change aucun résultat.
- AC-9 : Étant donné les conditions de la référence du §2 (même machine, `npm test`, médiane de 3 lancements), quand l'EPIC est clos, alors la médiane est au plus de 135 s, la moitié de la référence, et chaque fichier de test compte 400 lignes au plus ; mesure et conditions consignées dans le bilan de l'EPIC.
- AC-10 : Étant donné `CLAUDE.md`, le site et les deux `package.json` (racine et `plugins/atelier/`), quand on les lit, alors ils déclarent Node 22 au minimum (`engines` dans chaque `package.json`), et la CI teste cette version ; l'ADR 0002 garde sa mention de Node 20, conséquence datée de sa décision ; vérifié en revue.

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
- D'abord l'invariant : une preuve se réécrit autant que possible en invariant positif durable (« la configuration ne lit que ces clés »), qui reste dans la suite ; la moitié négative d'un test (« ne lit plus X ») part quand la moitié positive existe.
- Tests de caractérisation d'un REF : un test qui vérifie un comportement que le REF doit garder est un test durable de la suite ; un test qui fige les valeurs exactes d'avant le REF (instantané) est une preuve ponctuelle.
- Sinon, une preuve ponctuelle (AC-4, AC-5) : un test comme les autres, à l'emplacement habituel des tests du projet, avec son framework et son runner, lancé par les contrôles et protégé par la garde et le gel pendant le chantier ; nommée au plan, retirée dans la dernière tranche avant sa revue, citée au bilan avec le commit où elle figurait. Aucun runner maison, aucune commande par langage, aucun code nouveau dans atelier : la règle vaut dans tout projet et en mode compagnon.
- Écarté : un dossier `tests/` du chantier reconnu par la garde, le gel, la revue et `atelier checks`, avec une commande de lancement déclarée et un archivage `.archived` à la clôture (amendement du 2026-12-06 : un lot FEAT lourd pour 5 à 8 preuves en une cinquantaine de chantiers, une commande par langage car pytest ou jest découvrent les tests dans tout le dépôt, `docs/` compris, et le mode compagnon sans réponse) ; modifier la configuration de test du projet à l'initialisation (un format par runner, écriture intrusive) ; garder les preuves dans la suite (rejouées pour rien à chaque lancement, elles figent des formes mortes).

**Garde-fous du nettoyage.** Aucun test de fonctionnement n'est retiré : un enfant ne retire que des tests des catégories A à D, chacun listé dans son bilan avec sa catégorie, et un cas douteux reste. Un test figé d'un chantier en cours ne se modifie jamais : avant de retirer ou de modifier un fichier de `test/`, l'enfant vérifie qu'aucune branche d'un chantier ouvert ne le touche (`git diff main...<branche> -- <fichier>`), et sinon attend la fusion de ce chantier. Fichiers de test de 400 lignes au plus.

**Chantiers hors EPIC.** La règle s'applique dès que l'enfant qui la pose (AC-6, AC-7) est fusionné et que sa version est active sur `main` ; aucun ordre n'est imposé entre les enfants, ni aucun gel des autres chantiers. Les tests de chantier ajoutés entre-temps à `test/` relèvent du recensement que chaque enfant refait sur `main` à son début.

**Suite rapide et portable** (AC-8 à AC-10).
- Portabilité d'abord : les utilitaires de test neutralisent la configuration git de la machine (`GIT_CONFIG_GLOBAL`, `GIT_CONFIG_NOSYSTEM`, `XDG_CONFIG_HOME`) pour tout `git` lancé par un test, directement ou par la CLI ; la CI lance `npm test` sur Linux et Windows ; Node 22 devient le minimum. Ce travail passe avant les gains de vitesse, que la CI Windows protège ensuite.
- Vitesse ensuite, mesurée avant d'être optimisée : durée par fichier de test, puis dépôts de test partagés (un dépôt modèle créé une fois et copié, au lieu de `git init`, `add` et `commit` à chaque test), puis CLI appelée dans le processus du test plutôt que par un `node` lancé à chaque appel. Quelques tests de bout en bout gardent le binaire `bin/atelier` réel, pour vérifier l'entrée, les codes de sortie et les hooks.
- Toujours sans dépendance (ADR 0002) : `node:test` et les modules de Node seulement.
- Ordre avec le nettoyage : la CLI dans le processus passe par les utilitaires de test (`test/helpers*.mjs`), que les enfants du nettoyage modifient aussi ; elle vient après eux pour limiter les conflits sur ces utilitaires et ne pas éprouver le harnais sur des tests promis au retrait. La portabilité et les dépôts partagés, qui touchent surtout `test/helpers.mjs`, peuvent partir tout de suite.

**Suites des bilans.** Un enfant ne cite en `rel_origin` qu'une suite qu'il traite entièrement, petits restes compris. Suites concernées : `TEC-23/F1` (durée de la suite : dépôts de test partagés, moins de processus), `FIX-25/F1` (pas de CI de tests), `TEC-51/F8` (retrait des sections « Tour », avec ses deux autres éléments : entrées d'amendement de `set-tdd` par `VOCABULARY`, `workItemsDir` et `decisionsDir` lus par les skills), `REF-34/F5` (test d'`escapeRegExp`), `FIX-42/F4` (motifs faibles de `docs-placement.test.mjs`), `FEAT-47/F2` (imports morts de `docs.test.mjs` et second import `node:fs` de `review.test.mjs`).

**ADR.** La règle (classement des tests, invariant positif ou preuve ponctuelle) est une décision de portée projet. Le plan de l'EPIC nomme l'enfant qui rédige l'ADR, au plan de cet enfant, selon la règle des ADR en vigueur sur `main` à ce moment (EPIC-50).

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Réduire les doublons entre tests unitaires et tests de commande : ce sont des tests de fonctionnement ; la vitesse s'obtient en réduisant le coût de chaque test (§4), pas en en retirant.
- Remplacer `node:test` par un autre runner, ou ajouter une dépendance pour accélérer la suite.
- Les tests de chantier déjà fusionnés dans les dossiers des chantiers clos (scripts `migrate-tests.mjs`, `compare.mjs`…) : ils restent tels quels.
- Tout mécanisme d'atelier qui range, lance ou archive les tests de chantier hors de la suite (écarté au §4).
- Le réexamen de l'ADR 0011 au premier projet réel : il appartient à EPIC-14.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-03 : sans commande configurée, `atelier checks` échoue dès que `tests/` du chantier actif contient un fichier (AC-4, §4) ; le garde-fou sur les tests figés d'un chantier en cours dit comment les repérer ; retrait du chemin hors dépôt de la note de cadrage. Pourquoi : SD2 (un test de chantier jamais lancé passerait inaperçu), SD8 et SD9 de la relecture de spec, perdus lors de la fusion de deux relectures parallèles.
- 2026-12-04 : ordre des enfants et règle de fusion pour les chantiers hors EPIC (§4, garde-fous). Pourquoi : un chantier ouvert avant que le rangement soit sur `main` remettrait sinon des tests de chantier dans `test/` après le nettoyage ; demande de l'utilisateur.
- 2026-12-06 : réduction de périmètre. Plus de mécanisme pour les tests de chantier (dossier `tests/` reconnu par la garde, le gel, la revue et `checks`, commande de lancement, archivage `.archived`) : une règle le remplace (AC-4 et AC-5 réécrits ; Vision, §2, §4 et §5 ajustés). L'ordre entre enfants et la règle de fusion du 2026-12-04 deviennent sans objet ; durée de référence de la suite ajoutée au §2. Pourquoi : à la conception, sur environ 85 tests à retirer, seuls 5 à 8 sont de vraies preuves ponctuelles de chantier (les autres relèvent de l'ancien modèle, de la formulation, ou sont des moitiés négatives d'un test positif existant) ; le mécanisme demandait un lot FEAT lourd, une commande par langage (les runners comme pytest ou jest découvrent les tests dans tout le dépôt) et laissait le mode compagnon sans réponse, que FEAT-52 a livré sans traiter.
- 2026-12-06 : extension de périmètre, l'EPIC devient la refonte de la suite de tests : suite rapide et portable (isolation de la configuration git, CI Linux et Windows, Node 22 minimum, dépôts de test partagés, CLI appelée dans le processus), AC-8 à AC-10 ajoutés, titre, Vision, §2, §4 et §5 ajustés. Précisions de la conception : preuve nommée au plan ou à défaut dans la spec (AC-4), PR citée au bilan (AC-5), AC-6 élargi à l'agent ou la skill qui écrit les tests, tests de caractérisation d'un REF (§4). Pourquoi : la suite prend 269 s de médiane pour un délai de contrôle de 300 s, et des tests écrits sous Linux cassent sous Windows ; ces chantiers touchent les mêmes fichiers de test que le nettoyage et doivent s'ordonner avec lui ; demande de l'utilisateur. Extension faite par amendement plutôt que par un nouveau chantier, parce que l'EPIC n'a encore ni plan ni enfant.
- 2026-12-06 : précisions de la conception de la partie rapide et portable : CI sous Node 22 et 24 et blocage de la fusion par la protection de branche (AC-8), « 400 lignes au plus » (AC-9), `engines` dans les deux `package.json` et ADR 0002 (AC-10), justification de l'ordre corrigée et suite `FIX-25/F1` ajoutée (§4). Pourquoi : manques relevés par le planner ; Node 22 est en fin de vie en avril 2027.
- 2026-12-06 : l'ADR 0002 sort de l'AC-10 et garde sa mention de Node 20. Pourquoi : RD15 de la revue du chantier TEC-72 ; la règle des ADR interdit de le modifier, et un ADR qui le remplace pour une seule ligne de coût est disproportionné (décision de TEC-72).
