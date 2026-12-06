# Plan : REF-41 Identifiants du code en anglais

## Approche
Renommage par script et par table, versionnés dans le dossier du chantier et rejouables. La table est générée par règles de segment (pluriel avant singulier : chantiers → workItems, chantier → workItem, avec les casses `Chantier` / `CHANTIER` ; revue → reviewText ; bilan → report ; tranche → slice), puis complétée à la main pour chaque homonyme : le script refuse un nom nouveau déjà présent dans le fichier au lieu de l'écraser. Il ne touche que les jetons `code` de `readSource` et, dans les commentaires, les mots entiers égaux à un identifiant ancien de la table. Un second script fait la comparaison de l'AC-3 (et la recherche de l'AC-5), sur les commits notés dans `decisions.md` (« commits de la preuve de l'AC-3 »). Les « chantier » nus des commentaires passent à la main en dernière tranche.

## Fichiers et couches touchés
- `plugins/atelier/test/helpers.mjs` : `readSource` ajoute `line` à chaque jeton (ajout, les lecteurs actuels n'utilisent que `type` et `text`).
- `plugins/atelier/test/architecture-identifiers.test.mjs` : nouveau ; détection des identifiants français (AC-1), assertion sur le dépôt (AC-2, tranche 2).
- `docs/work-items/REF-41-identifiants-anglais/rename.mjs`, `rename-table.json`, `compare.mjs` : scripts du chantier.
- `plugins/atelier/lib/**/*.mjs`, `plugins/atelier/test/*.mjs` : renommage ; `lib/chantier-facts.mjs` → `lib/work-item-facts.mjs` (`git mv`).
- `plugins/atelier/lib/cli/next-step.mjs` : clés `workItem` et `workItemSource` de `status --json` (par la table).
- `plugins/atelier/skills/new/SKILL.md` : `workItemSource`.
- `plugins/atelier/test/architecture-old-names.test.mjs` : `chantierSource` ajouté à `OLD_NAMES` (ajout de valeur dans une liste).
- Commentaires de `lib/`, `bin/`, `test/` : « chantier » → « work item », etc. (tranche 3).
- `CLAUDE.md` : convention « identifiants en anglais » ; `plugins/atelier/.claude-plugin/plugin.json` : 0.11.1.

## Tranches
1. Analyseur des identifiants : `readSource` avec numéro de ligne, fonction de détection et ses tests unitaires, au vert — AC couverts : AC-1 — TDD : non
2. Renommage par script : table, `rename.mjs`, `compare.mjs`, code et tests renommés, module renommé, clés JSON, `new/SKILL.md`, `OLD_NAMES`, assertion du test d'architecture sur tout le dépôt — AC couverts : AC-2, AC-3, AC-4 — TDD : non
3. Commentaires en anglais, convention de `CLAUDE.md`, version 0.11.1 — AC couverts : AC-5, AC-6 — TDD : non

## Risques et points d'attention
- Homonymes : le script refuse au lieu d'écraser ; chaque arbitrage est une ligne de la table, relue en revue.
- Diff de la tranche 2 (environ 75 fichiers) : la revue lit la table, les scripts et la sortie de `compare.mjs`, puis échantillonne le diff.
- `main` qui bouge pendant le chantier : aucune fusion prévue avant la clôture ; si elle devient nécessaire, la preuve est refaite et consignée dans `decisions.md` (voir l'entrée « commits de la preuve de l'AC-3 »).
- Hook de fin : chaque tranche reste au vert (l'assertion sur le dépôt n'arrive qu'avec le renommage).
- Branches ouvertes : EPIC-40 ne touche que de la doc, pas de conflit attendu.
