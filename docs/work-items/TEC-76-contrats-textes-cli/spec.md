---
id: TEC-76
type: TEC
title: Contrats entre textes et CLI
status: done
branch: tec/TEC-76-contrats-textes-cli
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-08
rel_parent: EPIC-55
rel_origin: FIX-42/F4, FEAT-47/F2
slice_tdd: 
slice: work-item
slice_base: c3cc462e29cd0cd4446ba47c8d7ea3e45815b02c
tests_commit: 
last_slice: 5
reviewed_commit: 639be3758226ff80c85aaa3dea2993c865493852
done_at: 2026-12-08
---

# TEC-76 Contrats entre textes et CLI

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Lot 4 d'EPIC-55. Les tests qui lisent les skills, les agents, les templates, le site et le `README.md` ne vérifient plus que des contrats avec le code : les quatre contrats de l'AC-3 d'EPIC-55 (`lib/cli.mjs` exporte sa table de commandes pour le premier), plus les contrats du même ordre que la suite tient déjà (§3). Les tests de formulation (catégorie C), d'absence d'une forme retirée (A) et d'instantané (D) de `docs*.test.mjs` et `agent-settings*.test.mjs` quittent la suite, et les tests de ces fichiers nommés par l'histoire d'un chantier sont renommés. AC d'EPIC-55 visés : AC-3, AC-1 (partiel).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- Les six fichiers visés (environ 1 150 lignes) testent surtout la présence de phrases : `docs-placement.test.mjs` entier, la « revue calibrée » de FEAT-30, les consignes de `build` et de `plan`, les lignes de `commandes.md`. Chaque reformulation d'une skill casse l'un d'eux, alors qu'une skill absurde qui garde les mots les passerait : ils coûtent à chaque évolution sans rien protéger (EPIC-55 §2).
- D'autres prouvent l'absence d'une forme retirée (« tour » de revue, ancien préfixe `CA`, « Dette et suites », `opusplan`, « mode plan », sections retirées du `README`) : ils obligent la suite à connaître des formes mortes, ce que l'ADR 0011 refuse.
- À l'inverse, rien ne vérifie les vrais contrats : une skill ou une page du site peut citer une commande `atelier` qui n'existe pas, un lien interne du site peut mener à une page ou une ancre disparue, et une option de `plugin.json` peut manquer à la page de configuration. Ces erreurs ne se voient qu'à l'usage.
- Suites des bilans traitées : `FIX-42/F4` (motifs faibles de `docs-placement.test.mjs` : le fichier part), `FEAT-47/F2` (imports morts de `docs.test.mjs`, second import `node:fs` de `review.test.mjs`).

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
**Code.** `lib/cli.mjs` exporte sa table de commandes (aucun autre changement de comportement). Le calcul de l'ancre d'un titre selon la règle de VitePress est du code de test, pas du plugin : il vit avec les tests de contrat, dans `test/docs-contracts.test.mjs`, avec ses propres cas.

**Contrats vérifiés** (sur les skills, les agents, les templates, le site et le `README.md`) :
1. toute commande citée existe dans la table des commandes ; toute variable `${user_config.x}` citée existe dans `userConfig` de `plugin.json`. Une citation est `atelier` suivi d'un espace et d'un nom de la forme `[a-z][a-z-]*`, au début d'un code en ligne ou d'une ligne d'un bloc de code ; le reste est ignoré, placeholders `<…>` et exemples du bandeau (`atelier · …`, `atelier : …`) compris. Seul ce premier mot est vérifié : une sous-commande ou une option mal écrite (`conventions reserve-id`, `--jsn`) passe, et un nom cité sans `atelier ` devant n'est pas lu ; limite assumée, vérifier les sous-commandes demanderait de les exporter ;
2. tout lien interne du site mène à une page existante et, s'il porte une ancre, à un titre existant de cette page :
   - fichiers lus : `site/**/*.md`, hors `node_modules`, `.vitepress/dist` et `.vitepress/cache` ; plus les liens du frontmatter de `site/index.md` et les `link: '…'` de `site/.vitepress/config.mjs`, lus par expression régulière (le fichier n'est pas importable sans `vitepress`) ;
   - formes de lien : relatif `./x`, `../x`, avec ou sans `.md`, absolu `/x` (racine du site, sans le `base`), ancre seule `#x` sur la même page ; les liens externes sont ignorés ;
   - liens et titres situés dans un bloc de code ou un commentaire HTML ignorés (`visibleLines` de `lib/common.mjs`) ;
   - la page cible est cherchée dans le listing de son dossier, casse comprise (GitHub Pages respecte la casse, Windows non) ;
   - règle d'ancres : celle de VitePress 1.6 (`slugify` de `@mdit-vue/shared`), préfixe `_` d'un titre qui commence par un chiffre, suffixe `-1`, `-2`… d'un titre en double, ancre explicite `{#id}` ;
3. une skill appelle les commandes `atelier` dont elle dépend : les tests de cette nature déjà présents restent ou sont regroupés, jamais retirés (`atelier review-ids` dans `review`, `sign` et `build` ; `atelier check-commits` dans `review` et `close` ; `atelier base --parent` dans `new` ; `atelier checks` dans `build` ; `atelier follow-ups` dans `new` et `atelier follow-ups --json` dans `follow-ups` ; l'appel exact de `atelier agent-settings` dans `sign`, `review`, `build` et `plan`, sans `--args` pour `overfit-checker`) ;
4. chaque option de `userConfig` de `plugin.json` et chaque clé de `DEFAULT_CONFIG` figurent dans `site/reference/configuration.md` : leur nom y apparaît entre backticks, n'importe où dans la page (`status_footer` n'est cité qu'en prose) ; faiblesse assumée, une ligne de tableau retirée passe si le nom reste cité ailleurs.

**Contrats du même ordre, gardés** (décision de cadrage du 2026-12-08 : ils comparent un texte à une valeur du code, pas une formulation). Ils lisent les valeurs dans le code, jamais dans une copie écrite dans le test :
- modèle et effort par défaut de chaque sous-agent de `AGENT_DEFAULTS` (`lib/agent-settings.mjs`), `planner` compris : options de `plugin.json` (« recommandé (<défaut>) » en tête d'une liste fermée égale à `MODELS` ou `EFFORTS`), en-tête de l'agent et tableau de `site/agent/modes.md` égaux à ces défauts ;
- outils déclarés en en-tête des agents, propriété de sécurité de l'agent plutôt que contrat avec le code (`planner` en lecture seule : `Read`, `Grep`, `Glob` exactement ; `implementer` peut éditer) ;
- chaque template de `templates/` est inclus par `site/reference/templates.md` (règle de `CLAUDE.md`) ;
- le template `report.md` porte les sections que le code lit (`VOCABULARY.followUps.assumedDebt` et `VOCABULARY.followUps.section`).

**Retraits et renommages.** Dans `docs.test.mjs`, `docs-follow-ups.test.mjs`, `docs-placement.test.mjs`, `docs-process.test.mjs`, `agent-settings.test.mjs` et `agent-settings-docs.test.mjs` : retrait des tests des catégories A, C et D (EPIC-55 §4) qui ne tiennent aucun contrat ci-dessus, chacun listé dans le bilan avec sa catégorie ; un test qui vérifie un contrat entre deux textes (une skill qui attend une phrase rendue par un agent, comme « Arrêt : test à revoir ») part en C ; renommage des tests et `describe` nommés par l'histoire d'un chantier ; les tests de comportement (résolution des réglages d'agent, `check-process`, `template process`, commande `agent-settings`) restent. Les nouveaux tests de contrat vont dans un fichier de leur domaine, de 400 lignes au plus.

**Garde-fous** (EPIC-55 §4). Recensement refait sur `main` au début du chantier ; un cas douteux reste, listé au bilan avec sa raison. Avant de modifier un fichier de `test/`, vérifier qu'aucune branche d'un chantier ouvert ne le touche (`git diff main...<branche> -- <fichier>`) ; sinon attendre sa fusion ou laisser ce fichier : un fichier laissé est listé au bilan avec ses tests à retirer ou à renommer, et ce solde part au lot 6 d'EPIC-55 ou en suite `Fn`. Au 2026-12-08, `feat/FEAT-53-detecter-adr` modifie `docs-process.test.mjs` et `lib/cli.mjs`. La règle vaut aussi pour `review.test.mjs`, que touche `FEAT-47/F2`.

**Hors périmètre.** Les tests A et D des autres fichiers (lots 3 et 6 d'EPIC-55) ; la règle sur les tests de chantier dans les skills et les agents (lot 5) ; un contrat entre deux textes (une skill qui attend une phrase rendue par un agent) ; les liens du `README.md` vers le site publié ; la construction du site (`npm run build`), vérifiée à la main ; le sens inverse du contrat 1 (une commande de la table absente de `site/reference/commandes.md`) ; les commandes appelées par `hooks/hooks.json` par le chemin de `bin/atelier`, qui ne commencent pas par `atelier `.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Aucun comportement visible : le plugin ne change pas, hors l'export de la table des commandes.
- Les contrats peuvent révéler des erreurs existantes (commande citée qui n'existe plus, lien ou ancre mort) : elles se corrigent dans ce chantier, dans les textes concernés.
- Pour les autres développeurs : reformuler une skill ou une page ne casse plus de test ; citer une commande inexistante, casser un lien ou oublier une option dans la page de configuration en casse un.
- La suite perd quelques dizaines de tests de lecture de fichiers : gain de durée négligeable.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné les skills, les agents, les templates, le site et le `README.md`, quand un de ces textes cite une commande `atelier <nom>` absente de la table exportée par `lib/cli.mjs`, ou une variable `${user_config.x}` absente de `userConfig`, alors `npm test` échoue en nommant le fichier, la ligne et la commande ou la variable.
- AC-2 : Étant donné le site, quand un lien interne mène à une page absente, ou porte une ancre qui ne correspond à aucun titre de la page cible selon la règle de VitePress, alors `npm test` échoue en nommant la page source et le lien ; le calcul des ancres est vérifié sur des titres réels du site (accents, apostrophe typographique, code en ligne, titre qui commence par un chiffre), plus des cas construits pour un titre en double et une ancre explicite `{#id}`, absents du site.
- AC-3 : Étant donné `plugin.json` et `DEFAULT_CONFIG`, quand une option de `userConfig` ou une clé de configuration manque à `site/reference/configuration.md`, alors `npm test` échoue en la nommant.
- AC-4 : Étant donné les tests d'appel de commandes et les contrats gardés du §3, quand le chantier est fusionné, alors chacun est toujours vérifié par la suite (regroupé ou non) ; vérifié en revue.
- AC-5 : Étant donné les six fichiers du §3 à la fin du chantier, quand on les relit, alors aucun test ne cherche une formulation, l'absence d'une forme retirée ou les valeurs d'un instantané, aucun test ni `describe` n'est nommé par l'histoire d'un chantier, et le bilan liste chaque test retiré ou renommé avec sa catégorie (A, C, D ou renommage) ; font exception, listés au bilan avec leur raison, les cas douteux gardés et les tests d'un fichier laissé en vertu du garde-fou des branches ouvertes, avec la destination de ce solde ; vérifié en revue.
- AC-6 : Étant donné chaque contrat des AC-1 à AC-3, quand on le casse volontairement pendant le chantier (commande inventée dans une skill, variable `${user_config.x}` inventée dans une skill, lien vers une page inexistante, ancre faussée dans une page, option retirée de `configuration.md`), alors le test correspondant échoue ; résultat consigné dans le bilan, sabotage annulé avant le commit ; vérifié en revue.
- AC-7 : Étant donné `docs.test.mjs` et `review.test.mjs`, quand on les lit, alors ils n'ont plus d'import inutilisé ni d'import `node:fs` en double (`FEAT-47/F2`) ; `npm test` passe et chaque fichier de test touché compte 400 lignes au plus.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Revert de la PR : seuls les tests et l'export de la table des commandes changent, aucune donnée ni aucun format.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-08 : contrat 2, forme de lien relative `../x` ajoutée ; contrat 3, appel `atelier checks` de la skill `build` ajouté aux appels gardés. Manques relevés à la conception : `../x` porte la majorité des liens et des ancres entre dossiers ; `atelier checks` est un appel dont `build` dépend.
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
