# Plan : TEC-64 Essai d'atelier sur un dépôt client

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Deux corrections du plugin d'abord, testées ici : la garde refuse le registre des compagnons partout où elle tourne (`decideWrite` appelle le refus du registre dans tous les modes, avant `relativePath === null`, les `freePaths` et le débrayage, avec un motif propre qui ne cite pas `/atelier:off` ; côté CLI, le fichier est comparé au registre sans appel git), et les consignes ne demandent plus d'étiquette `[<ID> AC-x]` en compagnon (lien test ↔ critère dans le plan du compagnon). Puis l'ADR qui remplace 0011 est rédigé, pour que les corrections de frictions sachent quelle règle suivre. Puis l'essai sur Envo, sous Windows, avec `claude --plugin-dir` sur une copie locale de cette branche (tranches 1 à 3 revues) ; chaque friction bloquante devient une tranche de correction insérée par reconception. La clôture ferme les suites et monte la version (l'ADR est accepté en tranche 3).

Reconception du 2026-12-10 (tranche 4) : friction bloquante de l'essai, `set-reviewed` jugeait vide une tranche qui ne livre que des documents (tranches 3, 4 et 5 de TEC-64, TEC-96). Corrigée en tranche 4 (AC-11) : la ligne de tranche se termine au besoin par le segment `— sans livrable de code` (terme dans `VOCABULARY.plan`, casse ignorée) ; dans une tranche déclarée, hors compagnon, un fichier du dossier du chantier autre que `spec.md` et `review.md` commité depuis `slice_base` suffit, tiré de la liste que `codeFilesSince` calcule déjà (mêmes exclusions des fusions, aucun appel git de plus) ; `status` propose alors la revue ; une tranche non déclarée garde le refus de FIX-48 ; en compagnon la déclaration est ignorée. Écartés : une valeur dans le segment TDD (deux décisions mêlées, domaine de valeurs changé), un champ d'en-tête figé au début de la tranche (un état de plus pour une règle lue au seul `set-reviewed`).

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
- Tranche 4 (AC-11) : `lib/vocabulary.mjs` (`plan.noCode`) ; `lib/slices.mjs` (lecture du segment dans `planSlices`, fonction pure des documents livrés par la tranche, problème de `check-plan` pour « sans livrable de code » avec « TDD : oui ») ; `lib/review.mjs` (`setReviewedRefusal`, message de refus qui nomme la déclaration) ; prochaine étape de `status` (là où FIX-48 la calcule) ; `lib/cli/slices.mjs`, `lib/cli/review.mjs` ; `templates/plan.md`, `skills/plan/SKILL.md`, `skills/review/SKILL.md`, `agents/planner.md` ; `test/slices-no-code.test.mjs` (nouveau) ; site : `site/cycle/conception.md`, `site/cycle/revue.md`, `site/reference/commandes.md` (`set-reviewed`, `check-plan`), limite en compagnon (`site/projet/compagnon.md` ou `site/reference/limites.md`).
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
4. Tranche sans livrable de code acceptée par `set-reviewed` hors compagnon, et journal de la mise en place de l'essai sur Envo (init, status, next-id, registre, tête du journal) — AC couverts : AC-11, AC-4, AC-6, AC-7 — TDD : oui
5. Essai, bug n° 444 d'Envo mené de bout en bout dans le compagnon — AC couverts : AC-5, AC-7 — TDD : non — sans livrable de code
6. Clôture : fermeture des suites, `CLAUDE.md` si besoin, version minor — AC couverts : AC-8, AC-10 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Tranche 4, zone critique : `setReviewedRefusal`, l'ordre des refus ne bouge pas (`slice_base` ancêtre avant « tranche vide ») et la règle de FIX-48 reste intacte pour une tranche non déclarée ; relire ligne à ligne. Tester l'exclusion des fusions (fusion de main dans la tranche, comme 4ebfb64).
- Une tranche de code déclarée à tort « sans livrable de code » passe avec un seul document : accepté comme garde-fou (ADR 0004), la revue le voit. La déclaration est lue dans le `plan.md` de la copie de travail au moment de `set-reviewed`, comme le TDD de la tranche suivante.
- Le journal de la mise en place (597ced0) est commité dans la tranche 4 avant ses tests : sans effet sur le gel, les tests ne touchent pas le dossier du chantier.
- Garde (tranche 1), zone critique : le refus du registre passe avant le débrayage et avant `relativePath === null` ; une exception de `canonicalPath` en mode muet laisse passer l'écriture (garde-fou, ADR 0004) : à écrire dans `decisions.md`. Relire ligne à ligne.
- Casse sous Windows : la CI Linux ne l'éprouve pas par le hook ; test sur la fonction pure avec `ignoreCase: true`, et écriture du registre tentée volontairement pendant la tranche 4.
- Deux plugins actifs (scope utilisateur de `main` et `--plugin-dir`) : vérifier avant la tranche 4 qu'un seul jeu de hooks tourne, et le noter dans le journal.
- Version utilisée pour l'essai : commit contenant les tranches 1 à 3 revues ; après chaque correction, pull de la copie locale, `/reload-plugins`, nouveau commit noté dans le journal. `/atelier:init` signale à tort le plugin absent avec `--plugin-dir` : limite connue, à noter.
- Journal dans un dépôt public : ni code, ni nom de fichier, ni détail métier d'Envo ; relire journal et bilan.
- Neutralité chez le client (ADR 0021) : avant chaque push vers Envo, contrôler branche, sujets, corps et trailers des commits, noms et contenus des tests, PR.
- Tranche 5 longue, sur plusieurs fils : reprise côté compagnon par `/atelier:use` ; les tranches de correction insérées prennent les numéros suivants.
- Le lien test ↔ critère dans le plan du compagnon (tranche 2) : vérifier que `atelier check-plan` accepte des lignes sous une tranche.
- Contenu de l'ADR (tranche 3) à trancher avec Didier : migration outillée, rupture détectée et annoncée, ou double lecture avec dépréciation ; sous-questions : relecture des chantiers clos, version requise des outils, lien version ↔ rupture, condition du prochain réexamen.
