# Plan : TEC-76 Contrats entre textes et CLI

## Approche
Ajouter d'abord les contrats génériques (commandes et `${user_config.x}`, options de configuration, liens et ancres), puis réécrire les contrats gardés pour qu'ils lisent les valeurs dans le code, puis seulement retirer les tests A, C et D devenus inutiles, enfin renommer. Cet ordre garantit qu'un retrait n'est fait que lorsque le contrat qui le couvre est déjà sur la branche (par exemple « configuration.md liste les options » couvert par le contrat 4, les ancres de `revue` par le contrat 2).

- `lib/cli.mjs` : `const commands` devient `export const commands`, rien d'autre (conflit minimal avec FEAT-53).
- Contrat 1 : texte brut (blocs de code et commentaires des templates compris) ; code en ligne découpé sur les backticks, `^atelier ([a-z][a-z-]*)` sur les segments de code ; `^\s*atelier …` sur les lignes des blocs ; `/\$\{user_config\.(\w+)\}/g` partout. Recensement préalable : 378 citations et 10 variables, toutes existantes.
- Contrat 4 : chaque clé de `userConfig` et de `DEFAULT_CONFIG` citée entre backticks dans `site/reference/configuration.md`.
- Contrat 2 : `visibleLines`, chemins résolus par `path.posix`, page cherchée dans le listing de son dossier (casse) ; `slugify` d'après `@mdit-vue/shared` (NFKD, diacritiques retirés, caractères spéciaux → `-`, tirets fusionnés et rognés, `_` devant un chiffre, minuscules), doublons `-1`, `-2`, ancre explicite `{#id}`.
- Contrats gardés : lisent `AGENT_DEFAULTS`, `MODELS`, `EFFORTS`, `VOCABULARY.followUps.*` ; la copie `DEFAULTS` disparaît ; les doublons propres à `planner` se fondent dans les boucles ; « chaque template inclus » couvre les 13 templates (`readdirSync`).
- Contrat 3 : chaque test reste dans son fichier, réduit à l'appel de commande (plus la formulation autour).

## Fichiers et couches touchés
- `plugins/atelier/lib/cli.mjs` : export de la table des commandes.
- `plugins/atelier/test/docs-contracts.test.mjs` (nouveau) : contrats 1, 2, 4 et `slugify` ; au-delà de 400 lignes, contrats 1 et 4 dans `docs-contracts-commands.test.mjs`.
- `plugins/atelier/test/agent-settings-docs.test.mjs` : reçoit tous les contrats texte-code de `agent-settings`.
- `plugins/atelier/test/agent-settings.test.mjs` : comportement seul (résolution, commande).
- `plugins/atelier/test/docs.test.mjs`, `docs-follow-ups.test.mjs`, `docs-process.test.mjs` : retraits A/C/D, renommages.
- `plugins/atelier/test/docs-placement.test.mjs` : supprimé (FIX-42/F4).
- `plugins/atelier/test/review.test.mjs` : imports `node:fs` fusionnés (FEAT-47/F2).
- `site/**`, skills : corrections des liens, ancres ou citations mortes révélées par les contrats.
- `plugins/atelier/.claude-plugin/plugin.json` : `npm run version:patch` avant la fusion.

## Tranches
1. Export de la table, contrats 1 et 4 — AC couverts : AC-1, AC-3, AC-6, AC-7 — TDD : non
   - Avant tout : contrôle des branches ouvertes (`git diff main...<branche>` sur les six fichiers et `review.test.mjs`) et recensement sur `main`, au journal.
   - Sabotages : commande inventée, variable inventée, option retirée de `configuration.md`.
2. Contrat 2 : liens et ancres — AC couverts : AC-2, AC-6, AC-7 — TDD : non
   - `slugify` et ses cas (réels du site, construits pour doublon et `{#id}`) ; liens de `site/**/*.md` (formes `./x`, `../x`, `/x`, `#x`), frontmatter de `site/index.md`, `link: '…'` de `config.mjs`.
   - Obligatoire, une fois : `npm run build` dans `site/`, comparaison des `id` des titres du HTML produit aux ancres calculées ; résultat au journal puis au bilan, rien de commité.
   - Correction des liens ou ancres morts révélés. Sabotages : page inexistante, ancre faussée.
3. `agent-settings*.test.mjs` — AC couverts : AC-4, AC-5, AC-7 — TDD : non
   - Tableau test → catégorie au journal en tête de tranche.
   - Contrats texte-code regroupés dans `agent-settings-docs.test.mjs`, lisant `AGENT_DEFAULTS`, `MODELS`, `EFFORTS` ; fusion des doublons `planner` ; outils déclarés gardés ; appel exact d'`agent-settings` dans `sign`, `review`, `build`, `plan`, `overfit-checker` sans `--args` ; `atelier checks` dans `build` gardé, réduit à l'appel.
   - Retraits A/C (consignes en phrases, `opusplan`, « mode plan », lignes de `commandes.md`, `argument-hint`, `limites.md`, renvoi vers `modes`) ; les deux « configuration.md liste » absorbés par le contrat 4 ; renommages.
4. `docs.test.mjs`, `docs-placement.test.mjs`, imports de `review.test.mjs` — AC couverts : AC-4, AC-5, AC-7 — TDD : non
   - Tableau test → catégorie au journal en tête de tranche.
   - Gardés : `review-ids` (`review`, `sign`, `build`), `check-commits` (`review`, `close`), `base --parent` (`new`), tous les templates inclus.
   - Retirés : « tour », préfixe `CA`, sections du `README` (A) ; FEAT-30, FEAT-43, FEAT-45 site, TEC-15 pages, nomenclature, glossaire (C) ; `docs-placement.test.mjs` supprimé.
   - Imports morts retirés, import `node:fs` fusionné dans `review.test.mjs`.
5. `docs-follow-ups.test.mjs` et `docs-process.test.mjs` — AC couverts : AC-4, AC-5 — TDD : non
   - Tableau test → catégorie au journal en tête de tranche.
   - `docs-follow-ups` : sections de `report.md` lues dans `VOCABULARY` ; `follow-ups` dans `new`, `follow-ups --json` dans `follow-ups`, réduits à l'appel.
   - `docs-process` : renommages seuls ; si FEAT-53 n'est pas fusionné, fichier laissé et solde listé pour le lot 6.

## Risques et points d'attention
- Un vrai contrat classé à tort A/C/D et retiré : tableau test → catégorie au journal en tête des tranches 3 à 5, vérifié ligne à ligne en revue.
- `slugify` différent de celui de VitePress : comparaison au HTML construit, obligatoire en tranche 2.
- Titres inclus par `@include` dans `templates.md` invisibles du contrat 2 : aucun lien ne les vise aujourd'hui ; limite écrite au bilan.
- Faux positif du contrat 1 (ligne de bloc commençant par « atelier ne… ») : reformuler le texte ; limite assumée.
- Conflit avec FEAT-53 : une ligne de `lib/cli.mjs` ; `docs-process.test.mjs` traité en dernier, sous le garde-fou des branches ouvertes.
- Windows : découpage sur `\r?\n`, casse vérifiée par le listing du dossier, pas par `existsSync`.
- Cas douteux gardés et listés au bilan : `(repris)`, `(ex-…)`, `reporté`, `requalifié` dans les textes de revue, `integration_branch`, `baseBranch`, format `- F1 :` de `report.md`.
- Lancements `atelier:implementer` / `atelier:planner` dans les skills : contrat entre deux textes, retirés (C).
