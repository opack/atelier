# Plan : TEC-64 Essai d'atelier sur un dépôt client

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Deux corrections du plugin d'abord, testées ici : la garde refuse le registre des compagnons partout où elle tourne (`decideWrite` appelle le refus du registre dans tous les modes, avant `relativePath === null`, les `freePaths` et le débrayage, avec un motif propre qui ne cite pas `/atelier:off` ; côté CLI, le fichier est comparé au registre sans appel git), et les consignes ne demandent plus d'étiquette `[<ID> AC-x]` en compagnon (lien test ↔ critère dans le plan du compagnon). Puis l'ADR qui remplace 0011 est rédigé, pour que les corrections de frictions sachent quelle règle suivre. Puis l'essai sur Envo, sous Windows, avec `claude --plugin-dir` sur une copie locale de cette branche (tranches 1 à 3 revues) ; chaque friction bloquante devient une tranche de correction insérée par reconception. La clôture fait accepter l'ADR et monte la version.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/write-guard.mjs` : refus du registre dans tous les modes, motif propre au registre.
- `plugins/atelier/lib/cli/write-guard.mjs` : `guardWrite` compare au registre dans tous les modes (mode muet et hors dépôt compris), `unusableCompanionRefusal` reprend le même motif, casse par `ignoresCase()` hors compagnon.
- `plugins/atelier/test/write-guard-registry.test.mjs` (nouveau) : AC-1, AC-2 ; `write-guard-companion.test.mjs` : assertion du motif si le texte change (ajout de lignes, pas de modification d'un test figé sans réouverture).
- `plugins/atelier/skills/write-tests/SKILL.md`, `skills/build/SKILL.md`, `agents/implementer.md`, `agents/reviewer.md`, `agents/test-reviewer.md` : exception du compagnon pour l'étiquette, lien test ↔ critère dans le plan.
- `plugins/atelier/test/docs-test-labels.test.mjs` (nouveau) : AC-9.
- `site/projet/compagnon.md`, `site/reference/configuration.md` : registre ; `site/cycle/tests.md`, `site/cycle/implementation.md`, `site/reference/glossaire.md`, `site/reference/nomenclature.md`, `site/fondations/chantier.md` : étiquette.
- `docs/work-items/TEC-64-essai-depot-client/adr/` : ADR proposé `Remplace : 0011` ; `CLAUDE.md` : ligne 0011 des Conventions (clôture).
- `docs/work-items/TEC-64-essai-depot-client/decisions.md` : journal de l'essai.
- `plugins/atelier/.claude-plugin/plugin.json` : version (clôture).
- Hors de ce dépôt : le compagnon `envo-atelier` et le chantier du bug n° 444, menés par leur propre cycle.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Garde du registre partout où elle tourne, et pages du site sur le registre — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
2. Pas d'étiquette d'atelier dans les tests du projet en compagnon, et pages du site sur l'étiquette — AC couverts : AC-9, AC-3 — TDD : oui
3. ADR proposé qui remplace l'ADR 0011 — AC couverts : AC-8 — TDD : non
4. Essai, mise en place du compagnon sur Envo (init, status, next-id, tête du journal) — AC couverts : AC-4, AC-6, AC-7 — TDD : non
5. Essai, bug n° 444 d'Envo mené de bout en bout dans le compagnon — AC couverts : AC-5, AC-7 — TDD : non
6. Clôture : acceptation de l'ADR, `CLAUDE.md`, fermeture des suites, version minor — AC couverts : AC-8, AC-10 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Garde (tranche 1), zone critique : le refus du registre passe avant le débrayage et avant `relativePath === null` ; une exception de `canonicalPath` en mode muet laisse passer l'écriture (garde-fou, ADR 0004) : à écrire dans `decisions.md`. Relire ligne à ligne.
- Casse sous Windows : la CI Linux ne l'éprouve pas par le hook ; test sur la fonction pure avec `ignoreCase: true`, et écriture du registre tentée volontairement pendant la tranche 4.
- Deux plugins actifs (scope utilisateur de `main` et `--plugin-dir`) : vérifier avant la tranche 4 qu'un seul jeu de hooks tourne, et le noter dans le journal.
- Version utilisée pour l'essai : commit contenant les tranches 1 à 3 revues ; après chaque correction, pull de la copie locale, `/reload-plugins`, nouveau commit noté dans le journal. `/atelier:init` signale à tort le plugin absent avec `--plugin-dir` : limite connue, à noter.
- Journal dans un dépôt public : ni code, ni nom de fichier, ni détail métier d'Envo ; relire journal et bilan.
- Neutralité chez le client (ADR 0021) : avant chaque push vers Envo, contrôler branche, sujets, corps et trailers des commits, noms et contenus des tests, PR.
- Tranche 5 longue, sur plusieurs fils : reprise côté compagnon par `/atelier:use` ; les tranches de correction insérées prennent les numéros suivants.
- Le lien test ↔ critère dans le plan du compagnon (tranche 2) : vérifier que `atelier check-plan` accepte des lignes sous une tranche.
- Contenu de l'ADR (tranche 3) à trancher avec Didier : migration outillée, rupture détectée et annoncée, ou double lecture avec dépréciation ; sous-questions : relecture des chantiers clos, version requise des outils, lien version ↔ rupture, condition du prochain réexamen.
