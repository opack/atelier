# Bilan : FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

## 1. Résumé

Les agents ont maintenant de quoi écrire et juger un code clair : sept règles de lisibilité, et des fichiers de référence que l'utilisateur pose dans `docs/code-references/`. `implementer` et `test-writer` les suivent ; `reviewer` et `test-reviewer` signalent ce qui s'en écarte, sans jamais bloquer.
À l'essai en aveugle, l'utilisateur a préféré le code de la branche sur les deux tranches, la seconde après un nouvel essai.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : références lues et imitées, ou utilisées pour juger | livré | revue |
| AC-2 : sans références, les règles s'appliquent seules | livré | revue |
| AC-3 : sept règles, formulées pour chaque rôle | livré | revue |
| AC-4 : clarté jugée fonction par fonction, jamais en bloquant | livré, une réserve ci-dessous | revue et essai |
| AC-5 : correction écrite selon les règles et relue, sans passe de plus | livré | revue |
| AC-6 : références de ce dépôt posées par l'utilisateur, non exécutées par `npm test` | livré, CI à constater sur la PR | revue |
| AC-7 : essai comparé à `main`, revue sur défaut placé | livré | essai, ci-dessous |
| AC-8 : pages du site | livré, CI à constater sur la PR | revue et `npm run build` en local |
| AC-9 : chemin du dossier dans `atelier status --json` | livré | `next-step-code-references.test.mjs` |
| AC-10 : écriture refusée aux agents | livré | `write-guard-code-references.test.mjs` |
| AC-11 : chemin transmis par les trois skills | livré | revue |

Essai de l'AC-7 (choix détaillés : `decisions.md`, 2026-12-27, premier et second essais) : branche préférée sur la tranche 1 ; tranche 2 partagée au premier essai, puis branche préférée une fois la tranche refaite avec les règles complétées. `main` n'est jamais préférée. La revue a signalé le défaut placé (`skipCheck`) en correction directe, avec les règles et la réécriture.

| Coût (`build` et `review`) | `main` | Branche |
|---|---|---|
| Deux tranches, premier essai | 587 s, 74 289 jetons produits | 552 s, 71 986 jetons produits |
| Tranche 2 refaite | 326 s, 41 996 jetons produits | 321 s, 42 268 jetons produits |
| Revue sur défaut placé | | 211 s, 27 733 jetons produits |

Écarts :
- Réserve sur l'AC-4 : le style ancien d'un fichier touché par le diff, attendu en information, n'a pas été signalé. Cette règle n'est vérifiée que par lecture.
- La revue sur défaut placé a tourné avant l'ajout des règles 6 et 7 et n'a pas été rejouée.
- Les revues d'essai de la tranche 2 ne sont pas closes, des deux côtés : elles demandaient d'amender la spec d'essai.

Documents trop longs, écrits pour l'essentiel avant les seuils de FEAT-145 :
- `spec.md` : 2 355 mots pour 1 350, parce qu'une spec signée ne se coupe pas.
- `plan.md` : 1 435 mots pour 500, parce qu'il porte le protocole de l'essai et les cas à tester.
- `decisions.md` : 2 163 mots pour 1 000, parce qu'il porte vingt-neuf entrées, dont les résultats des deux essais.
- `review.md` : 1 143 mots pour 800, parce qu'il porte cinq revues.
- `report.md` : 914 mots pour 800, parce que l'AC-7 y fait consigner l'essai et son coût.

## 3. Choix techniques

- Une référence de code est une copie figée, jamais un fichier vivant du projet : ADR 0069.
- Dossier fixe, sans réglage, que l'utilisateur seul écrit (`decisions.md`, 2026-12-24).
- Règles écrites dans chaque agent plutôt que dans un fichier commun (`decisions.md`, 2026-12-26).
- Accolades et autres règles mécaniques laissées au linter du projet (`decisions.md`, 2026-12-27).

## 4. Éléments de code principaux

- `plugins/atelier/agents/reviewer.md`, « Clarté du code » : les règles et le classement des points. À lire en premier.
- `plugins/atelier/agents/implementer.md`, « Lisibilité » ; `test-writer.md` et `test-reviewer.md`, « Lisibilité des tests ».
- `plugins/atelier/lib/write-guard.mjs`, `decideWrite` : le refus, placé avant les chemins libres et le débrayage.
- `plugins/atelier/lib/cli/next-step.mjs`, `codeReferencesDirectory` : le chemin donné aux skills.

## 5. Dette assumée

- Les sept règles vivent en cinq endroits (quatre agents et le site), sans contrôle : une évolution se reporte à la main.
- La garde ne voit pas le shell. En projet, `reviewer` signale la modification ; en compagnon, personne ne la voit (`site/reference/limites.md`).
- L'essai repose sur un seul lancement par version et par tranche, jugé par une seule personne.
- Les skills et les agents gagnent 1 682 mots (57 745 sur `main`, 59 427 ici), à compter dans le lot 3 d'EPIC-131.

## 6. Suites

- F1 : décider si ce dépôt se dote d'un linter pour les règles mécaniques que veut l'utilisateur (accolades partout).
- F2 : constater, sur un premier chantier réel, ce que l'essai n'a pas montré : `test-writer` et `test-reviewer` sur la lisibilité des tests, `reviewer` sur les règles 6 et 7 et sur un défaut antérieur au diff.
- F3 : juger si `planner` doit recevoir les références et les règles (SD11, renvoyé après l'essai).

## 7. Verdict de revue

Points et traitements : `review.md`.
- RD1, exception acceptée : les trois copies de référence apparaissent dans le diff ; Opack confirme les avoir posées et commitées.

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-27
