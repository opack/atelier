# Bilan : REF-41 Identifiants du code en anglais

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
Les 54 identifiants français du code du plugin (`chantier`, `revue`, `bilan`, `tranche` et leurs composés, environ 1200 jetons dans 68 fichiers) passent en anglais : `workItem`, `reviewText`, `report`, `slice`. Le module `chantier-facts.mjs` devient `work-item-facts.mjs`, les clés `chantier` et `chantierSource` de `status --json` deviennent `workItem` et `workItemSource`, et les commentaires suivent. Un test d'architecture refuse leur retour. Rien de ce que l'utilisateur voit ne change. Version 0.11.1.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : l'analyseur relève les identifiants français (casses, pluriels, chiffres, clés, propriétés, `${…}`), rien dans commentaires, chaînes, gabarits, regex | livré | `test/architecture-identifiers.test.mjs` (5 tests `[REF-41 AC-1]`) |
| AC-2 : aucun identifiant ni nom de fichier français dans `lib/`, `test/`, `bin/atelier`, message fichier:ligne:identifiant | livré | `test/architecture-identifiers.test.mjs` (2 tests `[REF-41 AC-2]`) |
| AC-3 (amendé) : renommage pur prouvé, puis seuls des commentaires changent jusqu'à la fin | livré | `compare.mjs b56b9bf e082ba3 --test-names` et `compare.mjs 0e6b174 8bf3fcc --no-table --test-names` : 0 écart, mêmes noms de tests ; 637 tests verts |
| AC-4 : `status --json` porte `workItem` et `workItemSource` (`null` sans chantier actif), `new/SKILL.md` suit, `chantierSource` dans `OLD_NAMES` | livré | `test/identifiers.test.mjs` (`[REF-41 AC-4]`), `[TEC-6 AC-6]`, `architecture-old-names.test.mjs` |
| AC-5 : plus de « chantier », « revue », « bilan », « tranche » ni d'ancien identifiant dans les commentaires, sauf citation | livré | `compare.mjs --comments` : 0 occurrence (197 au départ) |
| AC-6 : convention dans `CLAUDE.md`, version > 0.11.0 | livré | lecture de `CLAUDE.md`, `plugin.json` en 0.11.1 |

Écarts avec la spec :
- **AC-3 amendé** (RB1) : la comparaison unique contre une référence fixe contredisait les ajouts voulus par AC-2 et AC-4 ; elle devient deux comparaisons à 0 écart.
- **`'chantiersDir'`** : le §1 dit qu'aucune clé entre guillemets ne contient un mot visé ; l'arbitrage de la table en crée une, voulue (le test vérifie que cette ancienne clé est ignorée).
- **Commentaire de `architecture-old-names.test.mjs`** : `chantierSource` n'y est pas ajouté (RD4), l'AC-5 interdisant de citer un ancien identifiant.

## 3. Choix techniques
- **Renommage par script et par table** (`rename.mjs`, `rename-table.json`), jamais par rechercher-remplacer : seuls les jetons `code` de `readSource` changent, plus les chaînes listées (imports du module, trois noms de tests) et les renvois exacts dans les commentaires. Idempotent et rejouable.
- **Table globale** : un seul nom nouveau par ancien ; le script refuse un homonyme tant qu'il n'est pas arbitré (`arbitrated`).
- **Preuve par comparaison de jetons** (`compare.mjs`) : la table appliquée à l'avant doit redonner l'après, commentaires exclus ; plus forte que la suite de tests, qui ne voit pas une propriété renommée d'un seul côté.
- **`readSource` partagé** par le test d'architecture et les scripts, enrichi de `line` et `start`.
- **TDD non**, analyseur au vert en tranche 1 : un test rouge aurait bloqué chaque tour par le hook de fin.
- **Clés JSON de `status --json` renommées dans un REF** : interface interne entre `bin/` et les skills, livrées ensemble.

## 4. Éléments de code principaux
- `plugins/atelier/test/architecture-identifiers.test.mjs` : `segments`, `frenchIdentifiers`, et la garde sur tout le dépôt.
- `plugins/atelier/test/helpers.mjs` : `readSource` (jetons avec `line` et `start`).
- `plugins/atelier/lib/work-item-facts.mjs` (ex-`chantier-facts.mjs`) ; `lib/cli/next-step.mjs` pour les clés de `status --json`.
- `docs/work-items/REF-41-identifiants-anglais/rename.mjs`, `rename-table.json`, `compare.mjs` : l'outillage et la preuve, à relire pour comprendre comment le diff a été produit.

## 5. Pistes écartées
- Rechercher-remplacer sur le texte : il aurait changé des textes affichés (« le chantier »).
- Une seule comparaison contre cd97c5d, ou en excluant les fichiers touchés par AC-2 et AC-4 : contradictoire, ou sans garde pour la tranche 3 (RB1).
- Noms par portée pour les homonymes : hors du script rejouable.
- TDD pour le renommage : les tests figés auraient interdit de renommer dans `test/`.
- 0.12.0 : rien ne change pour l'utilisateur.

## 6. Dette assumée
- La garde ne relève pas un mot collé sans frontière (`mychantier`) ni un chemin entre backticks dont seul un segment intérieur est ancien (`x.revue`) : limites acceptées, aucun cas.
- `compare.mjs` affiche une ligne parasite « TAP version 13 » (import de `helpers.mjs`, qui charge `node:test`) : cosmétique, script jetable.
- Les branches ouvertes qui touchent `lib/` ou `test/` devront rejouer `rename.mjs` après avoir fusionné main (aucune aujourd'hui : EPIC-40 n'a que de la doc).

## 7. Suites
- F1 : la valeur `"chantier"` de `slice` (front matter, `status --json`) et l'étape `chantier-review` de `list --json` restent des valeurs françaises en dur dans `lib/` (`close.mjs`, `list.mjs`, `slices.mjs`) ; elles relèvent du multilingue d'EPIC-14 (passage par `VOCABULARY` ou valeurs machine anglaises).
- F2 : `lib/cli/next-step.mjs` garde `workItem: workItem`, reste mécanique de `chantier: chantier` ; à raccourcir au passage d'un prochain chantier (pas ici : la preuve exigeait l'égalité des jetons).
  - écartée le 2026-12-02 : cosmétique, sans effet sur le comportement.

## 8. Verdict de revue
Tranche 1 : revues 1 et 2 ; tranche 2 : revues 1 et 2 ; tranche 3 : revues 1 et 2 ; revue du chantier sans point (commit revu b2efacd, revue enregistrée au commit 8bf3fcc).

| Point | Traitement |
|---|---|
| RD1 | corrigé (09e073b) |
| RD2 | corrigé (09e073b) |
| RD3 | corrigé (09e073b) |
| RB1 | spec amendée (7a66485), corrigé (0e6b174) |
| RD4 | corrigé (fcdad98), reporté de la tranche 2 ; ajout de `chantierSource` au commentaire écarté (AC-5) |
| RD5 | corrigé (0e6b174) |
| RD6 | corrigé (0e6b174) |
| RD7 | corrigé (9d4014d) |
| RD8 | corrigé (9d4014d) |
| RB2 | corrigé (615d17b) |
| RB3 | corrigé (615d17b) |
| RD9 | corrigé (615d17b) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-11-29
