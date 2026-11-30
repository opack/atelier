# Plan : FEAT-43 Le gel accepte un test seulement déplacé

## Approche
Une fonction pure de `lib/tdd.mjs` lit le diff texte que `freeze-tests` calcule déjà (`--ignore-all-space`, limité aux fichiers de tests touchés par le chantier) et rend, par fichier, les lignes retirées non retrouvées : multiensemble des lignes ajoutées de tout le diff, comparées par `withoutSpaces`, lignes vides ignorées. Elle remplace `removedTestLines`. Côté CLI, les fichiers supprimés ne sont plus comptés d'office (leurs lignes sont dans le diff), les binaires si. Aucun appel git nouveau. Puis les consignes (reviewer, write-tests, build) et le site.

## Fichiers et couches touchés
- `plugins/atelier/lib/tdd.mjs` : fonction des lignes non retrouvées (remplace `removedTestLines`), `freezeTestsRefusal` (fichiers et lignes, trois au plus, « ajouter ou déplacer »).
- `plugins/atelier/lib/cli/tdd.mjs` : `testFilesWithRemovedLines` (fichiers supprimés plus comptés d'office), `commandFreezeTests`.
- `plugins/atelier/test/tdd-freeze.test.mjs` : nouveau fichier des tests d'AC-1 à AC-5 ; `test/tdd.test.mjs` : retrait des deux tests contredits.
- `plugins/atelier/agents/reviewer.md`, `skills/write-tests/SKILL.md`, `skills/build/SKILL.md` : consignes.
- `site/cycle/tests.md`, `site/reference/commandes.md` : la règle.
- `plugins/atelier/.claude-plugin/plugin.json` : 0.12.0.

## Tranches
1. Le gel accepte un déplacement : fonction pure, CLI, message de refus ; retrait des deux tests contredits au commit des tests — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5 — TDD : oui
2. Revue et documentation : consigne du reviewer, write-tests, build, site, version 0.12.0 — AC couverts : AC-6, AC-7 — TDD : non

## Risques et points d'attention
- Zone critique, à relire ligne à ligne : le décompte de la fonction pure ; un décompte faux ouvre le gel en silence.
- Les deux autres tests FEAT-7 AC-7 (ligne modifiée, fichier supprimé sans copie) restent refusés et passent tels quels ; les tests FIX-31 et FEAT-21 (fusions) ne sont pas touchés.
- `agents/reviewer.md` est aussi modifié par FIX-42 (lot 3, en parallèle) : si FIX-42 fusionne d'abord, fusionner `main` avant la revue de la tranche 2.
- Tranche 2 sans TDD : les tests d'AC-6 et AC-7 sont des tests par mots-clés, écrits avec le texte.
