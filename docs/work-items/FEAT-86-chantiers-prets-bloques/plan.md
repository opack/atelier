# Plan : FEAT-86 Chantiers prêts et bloqués dans atelier list

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Trois couches (ADR 0002). **Index enrichi sans appel git de plus** : `workItemIndex` ajoute `HEAD:<workItemsDir>` au `cat-file --batch` existant et range la version commitée de la branche courante dans un champ à part (`head`), les appelants actuels inchangés ; il expose aussi les refs lues (existence des refs d'intégration sans `rev-parse`). **Projection pure** `projectIndex(index, { ref, currentBranch })` dans `lib/relations.mjs` : `here` = version de la ref ou `null` ; `branches` = autres versions, plus la version commitée de la branche courante sous son nom, plus la version du disque (si elle diffère du commit ou sans commit) sous ce même nom avec `uncommitted: true` ; `herePath` à `null`. `describeRelation`, `relationCloseProblems`, `childrenOf` s'appliquent sans nouvelle règle (seul ajout : dédoublonner les noms de branches dans `describeRelation`). **Module pur** `lib/ready.mjs` (prêts, bloqués, causes, limite, tri, sortie texte depuis les codes) ; `lib/cli/ready.mjs` fait toutes les lectures git (référence, `origin/HEAD` résolu, choix local / distant des branches d'intégration en cache, une projection par base distincte).

Écarté : la version du disque dans un champ à part (option B), parce que `describeRelation` dirait introuvable un chantier qui n'existe que sur le disque (amendement du 2026-12-07).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/relations.mjs` : entrée `head` dans `buildWorkItemIndex`, `projectIndex`, dédoublonnage des branches dans `describeRelation` ; scinder en `relations-projection.mjs` au-delà de 400 lignes.
- `plugins/atelier/lib/integration.mjs` : `workItemBase` rend aussi `fallback: { reason, parent }` ; `integrationRefChoice` rend `reason: 'missing' | 'diverged'` avec son `error`.
- `plugins/atelier/lib/ready.mjs` (nouveau) : non commencés / commencés, causes, `wip`, validation de `wipLimit` et `epicPriority`, tri, forme JSON, sortie texte ; scinder en `ready-output.mjs` au-delà de 400 lignes.
- `plugins/atelier/lib/list.mjs` : `--ready` dans `parseListArguments`, refus des combinaisons, `USAGE`.
- `plugins/atelier/lib/cli/relations.mjs` : HEAD dans les lots existants, refs exposées (`readWorkItemIndex` rend `{ index, refs }`, `workItemIndex` en enveloppe).
- `plugins/atelier/lib/cli/identifiers.mjs` : cible d'`origin/HEAD` (variante de `defaultBranchName` qui garde le remote).
- `plugins/atelier/lib/cli/ready.mjs` (nouveau) : bases réelles, projections, avertissements sur stderr, sortie.
- `plugins/atelier/lib/cli/list.mjs` : aiguillage vers `--ready`.
- `plugins/atelier/test/relations-projection.test.mjs`, `ready.test.mjs`, `ready-git.test.mjs`, `ready-integration.test.mjs`, `ready-companion.test.mjs` (nouveaux) ; réutiliser les helpers et montages existants (`integration-git.test.mjs`).
- `plugins/atelier/skills/list/SKILL.md` : demandes « prêts / bloqués / quoi prendre ensuite », demande filtrée, ligne « par dépendance ».
- `site/reference/commandes.md`, `site/reference/configuration.md` : `--ready`, causes, `wipLimit`, `epicPriority`.
- `docs/decisions/00NN-…md` (nouveau) : ADR qui précise l'ADR 0001 ; numéro à vérifier contre les autres branches (0014 et 0015 absents ici).
- Inchangés : `DEFAULT_CONFIG`, `VOCABULARY`, `FIXED_NAMES`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. Projection de l'index sur une ref : entrée `head` (HEAD lu dans les lots existants), refs exposées, `projectIndex`, dédoublonnage dans `describeRelation` ; tests purs par combinaison de versions (présent / absent de la ref, commité seulement sur la branche courante, disque identique ou différent du commit, disque seul, ref = branche courante, union des liens), `describeRelation` et `relationCloseProblems` sur l'index projeté, index brut inchangé, plus un test git (HEAD lu sans appel de plus). Relecture ligne à ligne. — AC couverts : AC-17 — TDD : oui
2. Cœur pur de `--ready` et arguments : `lib/ready.mjs` sur des bases fournies en données (non commencés / commencés, EPIC exclus, dépendances par union des versions, parent de la version montrée, causes dans l'ordre, `uncommitted`, `base-unavailable`, `wip.count`, tri par numéro, forme JSON exacte, sortie texte et sections vides) ; `parseListArguments --ready` et refus. — AC couverts : AC-1, AC-2, AC-3, AC-13, AC-14, AC-15 — TDD : oui
3. Commande, branche de référence et compagnon : `lib/cli/ready.mjs` et aiguillage ; `origin/HEAD` résolu, ref de suivi préférée, branche locale sans remote, arbre commité de HEAD quand la référence est la branche courante, `no-reference-branch` en liste partielle (code 0), compagnon (HEAD du compagnon, configuration du compagnon, aucun `defaultBaseRef` du projet, rien d'écrit) ; cas de bout en bout de AC-1, AC-2, AC-3, AC-13. Relecture ligne à ligne. — AC couverts : AC-5, AC-6, AC-7, AC-16 — TDD : oui
4. Branches d'intégration et repli : choix local / distant par `integrationRefChoice` (existence lue dans les refs de l'index, branche courante tenue pour locale existante, au plus 2 `isAncestor` en cache), `diverged` et `missing` avec l'action en texte, arbre commité de HEAD quand la branche d'intégration est la branche courante, `base-fallback` et ses codes. Relecture ligne à ligne. — AC couverts : AC-4, AC-5, AC-8 — TDD : oui
5. Configuration et documentation : validation de `wipLimit` et `epicPriority` (casse, doublon, `[]`, EPIC inconnu ou pas EPIC, liste invalide), rang du premier EPIC ancêtre avec arrêt sur un cycle, « limite atteinte » ; skill `list`, site, ADR (rédigé « proposé », accepté par l'utilisateur, ADR 0013). — AC couverts : AC-9, AC-10, AC-11, AC-12, AC-18, AC-19 — TDD : oui

## Risques et points d'attention
<!-- - risque : parade -->

- Projection (tranche 1) : les lots 3 et 6 de l'EPIC-73 en dépendent. Parade : un test par combinaison de versions, index brut inchangé (tests `list-versions` verts), relecture ligne à ligne.
- « Disque différent du commit » : comparaison des en-têtes lus, pas du corps ; un ordre de clés différent marque à tort « non commitée », sans gravité.
- Règles git (tranches 3 et 4) : une base mal choisie annonce livré ce qui ne l'est pas. Parade : jamais la branche locale quand une ref de suivi existe, jamais le disque pour la branche courante, aucun repli sur la référence pour une branche d'intégration divergée ou manquante ; une fixture par cas du §7 de la spec.
- Coût git : HEAD lu dans les lots existants, `isAncestor` en cache par branche, `defaultBaseRef` appelé une fois ; vérifié en revue (Non-fonctionnel).
- Régression de `atelier list` : `--ready` passe par un chemin séparé ; tests existants intouchés, `parent` en chaîne gardé dans `list --json`.
- Architecture : identifiants en anglais, `ready.mjs` n'importe pas `lib/cli/`, pas de cycle `relations.mjs` / `integration.mjs`.
- Tests : doubler `\b`, `\d`, `\|` dans les expressions régulières écrites en chaînes.
- Version : `npm run version:minor` avant la fusion (nouvelle option de la CLI).
