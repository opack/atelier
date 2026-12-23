# Bilan : FIX-42 Règles de rangement des tests et du code, critères des TEC et REF

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
Lot 3 d'EPIC-17. `atelier check-spec` exige désormais un critère numéroté `AC-x` pour les TEC, REF et EPIC (trois clés dans `VOCABULARY.criteria`). Les consignes des skills et agents portent les règles de rangement chez tout utilisateur du plugin : test dans le fichier de son domaine, étiquette `[<ID> AC-x]` pour tout type de chantier avec repli en commentaire, scission à 400 lignes en `<domaine>-<sous-domaine>`, grille de taille et de domaine pour le reviewer, critère vérifié hors test admis. Site, template FEAT et version 0.12.0 suivent.

Cause réelle, confirmée : celle de la spec (confiance forte). Les règles n'existaient que dans `CLAUDE.md` et les tests d'architecture de ce dépôt ; `VOCABULARY.criteria` ne listait que FEAT et FIX. Même schéma ailleurs : `overfit-checker` et `close/SKILL.md` exigent encore un test par critère (F1).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : TEC sans critère numéroté dans « Vérification » refusée par `check-spec` | livré | `test/spec.test.mjs` `[FIX-42 AC-1]` |
| AC-2 : REF sans critère numéroté dans « Critère de fin » refusée | livré | `test/spec.test.mjs` `[FIX-42 AC-2]` |
| AC-3 : EPIC sans critère numéroté dans « Critères d'acceptation globaux » refusé | livré | `test/spec.test.mjs` `[FIX-42 AC-3]` |
| AC-4 : write-tests range par domaine, scinde à 400 lignes, étiquette pour tout type, repli en commentaire | livré | `test/docs-placement.test.mjs` (3 tests `[FIX-42 AC-4]`) ; respect par les agents : revue |
| AC-5 : build et implementer rangent le code par domaine, même scission ; test ajouté sans TDD rangé et étiqueté | livré | `test/docs-placement.test.mjs` (4 tests `[FIX-42 AC-5]`) ; revue |
| AC-6 : reviewer signale passage des 400 lignes, croissance au-delà, second domaine ; renommages ; scission exemptée ; AC hors test | livré | `test/docs-placement.test.mjs` (3 tests `[FIX-42 AC-6]`) ; revue |
| AC-7 (amendement) : `/atelier:new` et `spec-critic` admettent un critère vérifié hors test par un moyen observable | livré | `test/docs-placement.test.mjs` (2 tests `[FIX-42 AC-7]`) ; revue |

Écarts avec la spec :
- **AC-7 ajouté** par amendement (RD2 de la revue 1, tranche 1) : exiger un AC aux TEC contredisait des consignes qui voulaient un critère « qui devient un test automatique ».
- **Template `spec-feat.md`** ajouté au point 6 de la §4 par amendement (OD6), modifié en tranche 3.
- **Écart assumé avec l'AC-4 d'EPIC-17** (RD21) : un fichier déjà au-delà de 400 lignes est signalé à chaque tranche qui le fait grossir, pour arrêter sa croissance ; un fichier trop long que la tranche ne fait pas grossir ne déclenche rien. À reprendre à la clôture d'EPIC-17.
- Hors §4, ajoutés en revue : `site/cycle/intention.md` (RD11), `site/cycle/amendement.md` et `skills/amend/SKILL.md` (RD1).

## 3. Choix techniques
- Aucun code nouveau hors du vocabulaire : `check-spec`, la signature et `status` héritent des trois clés.
- Consignes protégées par des tests par mots-clés courts (pratique de FEAT-30), dans un fichier de leur domaine (`docs-placement.test.mjs`) pour ne pas faire passer `docs.test.mjs` au-delà de 400 lignes.
- La taille et le domaine des fichiers sont rattachés au point Maintenabilité de la grille du reviewer (huit dimensions gardées, site compris).
- Aucune référence aux chantiers internes du dépôt (FEAT-43…) dans les consignes livrées ni le site : la limite transitoire du gel n'est pas décrite.
- `implementer` ne déplace jamais un test figé ou d'une tranche précédente : s'il faudrait scinder, il ajoute et le signale (OD2).
- Version mineure 0.12.0 : `check-spec` refuse des specs qu'il acceptait.

## 4. Éléments de code principaux
- `plugins/atelier/lib/vocabulary.mjs` : `criteria` (TEC `verification`, REF `endCriterion`, EPIC `globalCriteria`).
- `plugins/atelier/skills/write-tests/SKILL.md` §1 : étiquette, rangement, scission, repli.
- `plugins/atelier/agents/implementer.md` (« Ranger le code et les tests ») et `skills/build/SKILL.md`.
- `plugins/atelier/agents/reviewer.md` : paragraphe « Taille et domaine des fichiers », couverture hors test.
- `plugins/atelier/skills/new/SKILL.md`, `agents/spec-critic.md`, `templates/spec-feat.md` : critère vérifiable hors test.
- `plugins/atelier/test/docs-placement.test.mjs` : ce qui protège les consignes.

## 5. Pistes écartées
- Une commande `atelier` pour lister les fichiers au-delà du seuil : deux commandes git suffisent, le mélange de domaines reste un jugement.
- Une neuvième dimension de revue : écart avec la grille de l'agent.
- Une phrase transitoire sur le gel qui refuse les tests déplacés (RD19) : FEAT-43 réécrit la règle.
- Des tests « négatifs » (ancienne formulation absente) : fragiles ; la revue suffit.
- Renforcer les motifs trop faibles (OD8) : rouvrir les tests coûtait un cycle.

## 6. Dette assumée
- Les specs TEC et REF déjà closes sans `AC-x` restent telles quelles (hors périmètre).

## 7. Suites
- F1 : `agents/overfit-checker.md:19` signale comme « non couverts par les tests » des critères vérifiés hors test, et `skills/close/SKILL.md` demande « le test qui couvre » chaque AC (RD22) : petit FIX pour admettre le moyen hors test.
- F2 : RD19 reporté à FEAT-43 : `site/cycle/tests.md` et `skills/write-tests/SKILL.md` autorisent le déplacement d'une scission que le gel refuse encore ; FEAT-43 réécrit ces phrases (remarques transmises à son fil, avec l'exemption déjà livrée dans la grille du reviewer et absente de `site/cycle/revue.md`).
  - faite le 2026-11-30 : par FEAT-43
- F3 : à la clôture d'EPIC-17, tenir l'AC-4 dans l'esprit de RD21 (croissance d'un fichier trop long signalée).
  - faite le 2026-11-30 : par EPIC-17
- F4 : motifs faibles de `docs-placement.test.mjs` (OD8) : `/scind/`, `/hors test/` satisfaits par une seule occurrence, exemption du fichier fourre-tout non protégée ; à renforcer à la prochaine réouverture de ces tests.
  - écartée le 2026-12-02 : test de formulation, que EPIC-55 retire de la suite.

## 8. Verdict de revue
Tranche 1 : revue 1 ; tranche 2 : revues 1 et 2 ; tranche 3 : revues 1 et 2 ; revue du chantier (commit revu 2db2cc6, revue enregistrée au commit 70690b7). Vérification de surapprentissage de la tranche 2 : OB1 et OD1 à OD8 (`decisions.md`).

| Point | Traitement |
|---|---|
| RD1 | corrigé (27c1784), reporté de la tranche 1 ; note de version dans la PR |
| RD2 | spec amendée (d10df03), AC-7 livré en tranche 2 |
| RD3 | corrigé (8a40423) |
| RD4 | corrigé (8a40423) |
| RD5 | corrigé (8a40423) |
| RD6 | corrigé (8a40423) |
| RD7 | corrigé (8a40423) |
| RD8 | corrigé (8a40423) |
| RD9 | corrigé (54096d4) |
| RD10 | corrigé (54096d4) |
| RD11 | corrigé (2b22a8d) |
| RD12 | corrigé (2b22a8d) |
| RD13 | corrigé (2b22a8d) |
| RD14 | corrigé (2b22a8d) |
| RD15 | corrigé (2b22a8d) |
| RD16 | corrigé (2b22a8d) |
| RD17 | corrigé (2b22a8d) |
| RD18 | corrigé (2b22a8d) |
| RD19 | reporté (FEAT-43), voir F2 |
| RD20 | corrigé (2668325) |
| RD21 | corrigé (70690b7), écart consigné, voir F3 |
| RD22 | reporté (« Dette et suites »), voir F1 |
| RD23 | corrigé (70690b7) |
| RD24 | corrigé (4692540) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-11-30
