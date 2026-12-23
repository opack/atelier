# Plan : FEAT-100 Nettoyer les branches locales des chantiers terminés

## Approche
Une logique pure de verdict (`lib/branches.mjs`), nourrie par des faits lus en un nombre d'appels git constant (ADR 0025) : index des chantiers projeté sur la branche de référence (`projectIndex`), un `for-each-ref` pour les distantes (`[gone]`, avance), un `for-each-ref --merged=<référence>` pour la contenance (règle 4), un `worktree list --porcelain -z`. La primitive « commit de fusion d'un chantier » vit dans son propre domaine (`lib/merge-commit.mjs`) pour que FEAT-90 la reprenne : un seul `git log --first-parent -z <référence> -- <dossier des chantiers>`, puis un `catFileBatch` sur les `spec.md`, le chantier repéré par son identifiant (dossier renommé couvert). La comparaison de contenu fait un `git diff --raw --no-renames -z <référence>...<branche>` par branche `done` (l'exception de l'ADR 0025), puis un seul `cat-file --batch-check` ; la comparaison des blobs est pure. Le remote rendu est celui de la branche de référence, `null` si elle est locale. `--delete` recalcule le verdict puis lance un `git branch -d|-D` par branche, pour rapporter chaque erreur à sa branche (AC-19) ; la sortie d'erreur de git est rapportée telle quelle.

## Fichiers et couches touchés
- `plugins/atelier/lib/branches.mjs` (nouveau, pur) : chantier d'une branche, règles 1 à 10, codes et textes des raisons, tri, arguments, format texte ; textes dans `lib/branches-format.mjs` au-delà de 400 lignes.
- `plugins/atelier/lib/merge-commit.mjs` (nouveau, pur) : commit de fusion d'un chantier, comparaison de contenu.
- `plugins/atelier/lib/cli/branches.mjs`, `plugins/atelier/lib/cli/merge-commit.mjs` (nouveaux) : lectures git, suppression, sortie.
- `plugins/atelier/lib/cli.mjs` : entrée `branches`.
- `plugins/atelier/types/branches.d.ts` (nouveau) : contrat `--json`, `schemaVersion: 1`.
- `plugins/atelier/test/branches.test.mjs`, `branches-git.test.mjs`, `branches-delete.test.mjs`, `merge-commit.test.mjs` (nouveaux) ; fixtures avec les utilitaires de `helpers.mjs`.
- `plugins/atelier/skills/branches/SKILL.md` (nouveau).
- `site/reference/commandes.md` : le skill et la commande.
- `plugins/atelier/.claude-plugin/plugin.json` : 0.26.0.

## Tranches
1. Verdict pur à partir de faits fournis : chantier d'une branche (`branch:` d'abord, puis `branchNameIdentifiers` filtré par les types de chantier), ambiguïté, règles 1 à 10, liste fermée des codes de raison, textes, tri ; `types/branches.d.ts` et un test qui compare ses codes à ceux de `lib/branches.mjs` — AC couverts : AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-16, AC-17 — TDD : oui
2. Commit de fusion et comparaison de contenu sur des dépôts de fixture : squash, commit de fusion, rebase ; commit postérieur à la fusion (modification, ajout, suppression, renommage) ; dossier renommé ; historique superficiel ; nom de fichier accentué — AC couverts : AC-2, AC-3, AC-17 — TDD : oui
3. Commande `atelier branches` en lecture : collecte des faits, sortie texte et `--json` (remote, worktrees `prunable`, distante), `unavailable` (branche de référence introuvable, compagnon) ; bout en bout pour `[gone]` et l'avance, worktree et `prunable`, contenance, `branch:` ou nom de branche, chantier absent — AC couverts : AC-1, AC-4, AC-6, AC-7, AC-8, AC-9, AC-10, AC-12, AC-13, AC-14 — TDD : oui
4. `--delete` et `--delete <branche>…` : refus en bloc, `-d` ou `-D` selon la règle, verdict recalculé, échec de git rapporté — AC couverts : AC-11, AC-12, AC-14, AC-16, AC-19 — TDD : oui
5. Skill `/atelier:branches`, page `site/reference/commandes.md`, montée de version mineure — AC couverts : AC-15, AC-18 — TDD : non

## Risques et points d'attention
- Branche annoncée supprimable à tort, travail perdu par `-D` : règles 9 et 10 (tranche 1), comparaison (tranche 2), choix de `-d` ou `-D` et recalcul du verdict (tranche 4) relus ligne à ligne ; fixtures de commit postérieur à la fusion ; `-D` réservé aux règles 6 et 10 par un test.
- Historique superficiel (le clone cloud l'est) : un commit à la limite de l'historique vaut « introuvable » (règle 8), testé en tranche 2 ; la confrontation au §7 et la mesure des 5 s se font sur un clone complet (poste de Didier, ou après `git fetch --unshallow`).
- Coût : aucune contenance ni base commune calculée branche par branche ; `for-each-ref --merged` et diff à trois points.
- Chemins accentués cités par git (`core.quotepath`) : `-z` partout, nom accentué dans une fixture.
- ADR 0024 (proposé par FEAT-87, pas accepté) : ne s'applique pas à `atelier branches --json`, qui rend un code fermé à côté du texte ; FEAT-91 ne reprendra que les codes.
