# Plan : FEAT-87 Vue d'ensemble locale et son contrat JSON

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Trois couches (ADR 0026, qui remplace 0002). **Modèle pur** `lib/overview.mjs` : `overviewModel({ index, versions, ready, referenceBranch, currentBranch, mode, generatedAt })`, une ligne d'assemblage par section (les lots suivants y ajoutent la leur sans conflit) ; `workItemEntry` (code d'étape sans libellé, `slice` par `sliceState` et `null` hors statut `signed` ou à la revue du chantier, `closed` par le statut `done` ou `abandoned` de la version montrée (ADR 0025, RB1), `awaitingDelivery` par la projection de la branche de référence (`projectIndex`), unions de `dependsOn` / `origin` / `replaces` par les fonctions de `lib/ready.mjs` de FEAT-86 et `parent` par `parentsOf` de `lib/relations.mjs`, partagé avec `lib/ready.mjs` (RD1), `origin` normalisé comme `parseRelations`) ; `relationsOf` déduit les relations des seuls champs du modèle (clé de dédoublonnage avec la suite citée, `followUpReference`, `targetKnown` par l'index, tri par numéro) ; `parseOverviewArguments` ; `generatedAt` injecté. **Lectures** `lib/cli/overview.mjs` : une seule construction de l'index (`readWorkItemIndex`), passée à la section `ready` de FEAT-86 sans la reconstruire, avertissements sur stderr par le formateur de FEAT-86, écriture de la page et ouverture par `explorerFor` / `launch`. **Rendu pur** `lib/overview-page.mjs` (une fonction par section, un seul `TEXTS`, `escapeHtml`, `embedJson`, date par les accesseurs UTC) et `lib/overview-graph.mjs` (rangs par plus long chemin parent → enfant et dépendance → dépendant, arc qui ferme un cycle ignoré). **Contrat** `types/overview.d.ts`, un type nommé par niveau.

Écarté : réutiliser les phrases de la sortie texte de FEAT-86 pour les causes et avertissements, parce que la spec veut un seul `TEXTS` ; elles y sont recopiées, un test exige un texte par code.

Dépend des noms annoncés par le plan de FEAT-86, à revérifier en tête de la tranche 1 après sa fusion : `readWorkItemIndex` → `{ index, refs }` ; une fonction de `lib/cli/ready.mjs` qui prend un index construit et rend la section et la branche de référence résolue (sinon, la factoriser sans toucher aux tests de FEAT-86) ; les fonctions d'union des dépendances et de parent de `lib/ready.mjs` ; les listes des codes de cause, d'avertissement et de raison (à exporter pour le test de `TEXTS`) ; le formateur texte des avertissements.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/overview.mjs` (nouveau) : modèle, relations, arguments.
- `plugins/atelier/lib/overview-page.mjs` (nouveau) : rendu, `TEXTS`, échappement ; scinder `TEXTS` en `overview-texts.mjs` au-delà de 400 lignes.
- `plugins/atelier/lib/overview-graph.mjs` (nouveau) : sélection, rangs, SVG.
- `plugins/atelier/lib/cli/overview.mjs` (nouveau) : lectures, écriture, ouverture, sortie.
- `plugins/atelier/types/overview.d.ts` (nouveau) : contrat, `schemaVersion: 1`.
- `plugins/atelier/lib/cli.mjs` : entrée `overview`.
- `plugins/atelier/lib/cli/list-open.mjs` : export de `launch`.
- `plugins/atelier/lib/cli/ready.mjs` (FEAT-86) : fonction sur index fourni, si elle manque.
- `plugins/atelier/lib/list.mjs` : export éventuel des codes d'étape pour le test de `TEXTS`.
- `plugins/atelier/lib/relations.mjs` : `parentsOf`, la règle du parent partagée avec `lib/ready.mjs` (RD1).
- `plugins/atelier/lib/ready.mjs` : prend `parentsOf` au lieu de sa copie de la règle (RD1).
- `plugins/atelier/lib/cli/relations.mjs` : `warnDuplicates`, déplacé de `lib/cli/list.mjs` pour être partagé avec `overview`.
- `plugins/atelier/skills/overview/SKILL.md` (nouveau).
- Tests nouveaux (≤ 400 lignes chacun) : `overview.test.mjs` (modèle pur), `overview-command.test.mjs` (`--json`, `ready`, contrat), `overview-page.test.mjs`, `overview-escape.test.mjs`, `overview-graph.test.mjs`, `overview-html.test.mjs` (`--html`, `--open`, arguments), `overview-companion.test.mjs`.
- Site (vouvoiement) : `site/reference/commandes.md` (`/atelier:overview`, `atelier overview`, options, fichier écrit, contrat et règle de `schemaVersion`), une phrase dans `site/fondations/chantier.md` et dans `site/guide/demarrage-rapide.md`.
- Version : `npm run version:minor` (nouvelle commande), dans la tranche 4.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. Modèle et `atelier overview --json` : revérification des noms de FEAT-86, `overviewModel`, `workItems` (étape, tranche, `closed`, unions, `parent`), `relations` (normalisation d'`origin`, suites citées, `targetKnown`, dédoublonnage, tri), section `ready` sur l'index partagé, `referenceBranch`, `mode`, `unavailable: []`, avertissements sur stderr, `types/overview.d.ts` et test du contrat, absence d'adresse, de chemin absolu et de libellé. — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-8, AC-13 — TDD : oui
2. Page sans graphe : `renderOverviewPage`, `TEXTS` (un texte par code d'étape, de cause et d'avertissement), `escapeHtml`, `embedJson`, en-tête en UTC, tableau « Ouverts » et clos repliés, phrases de vide, « (absente du plan) », libellé de `epic-children`, prêts et bloqués, « non disponible », modèle embarqué relu par `JSON.parse`. Relecture ligne à ligne des deux utilitaires d'échappement. — AC couverts : AC-5, AC-7 — TDD : oui
3. Relations dans la page : liste texte (relations entre deux clos retirées, relation en mots, suite citée), graphe SVG (nœuds montrés, cible introuvable, rangs, cycle sans erreur, colonnes, légende, titre), section vide sans SVG ; textes piégés dans une cible de relation et dans le SVG. — AC couverts : AC-6, AC-7 — TDD : oui
4. `--html`, `--open`, compagnon, skill, site, version : `parseOverviewArguments` et usage, écriture (défaut `.atelier/overview.html`, chemin relatif au dossier courant, dossiers créés, remplacement, dossier existant en code 1, racine du worktree), `--open` sans affichage (test de commande sous Linux seulement, comme `list-open-exit.test.mjs`), compagnon (`--json` puis `--html`, `git status` inchangé dans les deux dépôts), skill, site, `npm run version:minor`. — AC couverts : AC-9, AC-10, AC-11, AC-12, AC-14 — TDD : oui

## Risques et points d'attention
<!-- - risque : parade -->

- Échappement (tranches 2 et 3, relecture ligne à ligne) : en mode injecté (lot 8), la page partagera l'origine du site. Parade : toute interpolation de donnée passe par `escapeHtml` ; test d'architecture léger qui n'admet dans le rendu que des valeurs échappées, des textes de `TEXTS` et des nombres ; textes piégés testés dans chaque section, SVG compris.
- FEAT-86 pas encore fusionné : ses noms peuvent changer, et si `lib/cli/ready.mjs` reconstruit l'index, la contrainte « une seule construction » tombe. Parade : revérification en tête de tranche 1, factorisation sans toucher à ses tests, comparaison profonde à `atelier list --ready --json` (AC-4) ; tests écrits seulement après sa fusion et la montée de sa version (ADR 0008).
- Divergence entre `dependsOn` / `parent` du modèle et ceux de `ready` : réutiliser les fonctions de `lib/ready.mjs`, jamais une seconde implémentation.
- `findProjectRoot` lit d'abord `CLAUDE_PROJECT_DIR` : une session ouverte hors du worktree écrirait la page à la racine du dépôt principal (AC-9). Parade : vérifier en tranche 4 ; au besoin, racine de la copie de travail par `git rev-parse --show-toplevel` du dossier courant, consignée dans `decisions.md`.
- `.atelier/` doit être ignoré dans les fixtures, comme le posent `/atelier:init` et `companion setup`.
- Windows (CI) : aucun test n'ouvre de navigateur ; test de commande de `--open` sauté hors Linux, `explorerFor` testé en pur ; chemins de worktree normalisés.
- Libellés d'étape recopiés dans `TEXTS` : un test exige un texte pour chaque code d'étape.
- Taille des modules et des fichiers de test : ≤ 400 lignes, scission selon la convention.
- Performance : mesurer à la revue `atelier overview --json` contre `atelier list --all --json` (Non-fonctionnel).
- Tests : doubler `\b`, `\d`, `\|` dans les expressions régulières écrites en chaînes.
