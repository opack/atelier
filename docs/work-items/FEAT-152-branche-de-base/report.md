# Bilan : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

## 1. Résumé
La branche dont part un chantier, contre laquelle il est revu, que vise sa PR et où sa livraison est jugée se choisit désormais : `branchBase` pour un projet, `branch_base` pour un chantier ou un EPIC, `epic_delivery` pour livrer un EPIC lot par lot ou d'un bloc. Sans réglage, rien ne change.
Livré avec la CLI, les skills, huit ADR et le site. C'est une rupture de format : `integration_branch` disparaît, et toute clé d'en-tête inconnue rend une spec illisible, close ou non (« Mise à jour vers 0.61 » du site).

## 2. Livré vs spécifié
Les tests portent l'étiquette `[FEAT-152 AC-x]`.

| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `integration-base-project`, `problems-epic-plans-base` |
| AC-2 | Livré | `integration-base-project` |
| AC-3 | Livré | `integration-base-project`, `delivery-base`, `delivery-proof-base`, `overview-base`, `branches-base`, `problems-epic-plans-base`, `history-companion-command`, `close` |
| AC-4 | Livré | `integration-base-companion`, `overview-base`, `delivery-proof-base`, `history-companion-command` |
| AC-5 | Livré | `integration-base-work-item`, `integration-base-companion`, `problems-epic-plans-base` |
| AC-6, AC-7 | Livré | `integration-base-work-item` |
| AC-8, AC-9 | Livré | `spec-branch-base` |
| AC-10 | Livré | `write-guard-epic-delivery` |
| AC-11 | Livré | `integration-base-work-item`, `remote-protected` ; skill vérifiée en revue (tranche 7) |
| AC-12 | Livré | `integration-base-whole-epic`, `integration-close`, `ready-integration`, `problems-epic-plans-base`, `check-merge` |
| AC-13 | Livré | `integration-base-whole-epic` |
| AC-14 | Livré | `integration-base-whole-epic`, `problems-epic-plans-base`, `integration` |
| AC-15 | Livré | `integration-close`, `check-merge` |
| AC-16 | Livré | `integration`, `header`, `header-command` |
| AC-17 | Livré | `remote-protected`, `pointer-protected`, `follow-ups-close-command` |
| AC-18, AC-27 | Livré | `remote-protected` |
| AC-19 | Livré | `delivery-base`, `delivery-proof-base` |
| AC-20, AC-26 | Livré | `branches-base` |
| AC-21 | Livré | `delivery-base` |
| AC-22 | Livré | `integration-base-whole-epic`, `integration-close`, `merged-code` |
| AC-23 | Livré | `spec-fields`, `header`, `header-command`, `write-guard-epic-delivery`, `integration-base-work-item`, `delivery-base`, `delivery-proof-base`, `branches-base`, `check-merge` |
| AC-24 | Livré | Lecture des 121 specs à la revue du chantier : aucune clé inconnue |
| AC-25 | Livré | Revues de la tranche 8 et du chantier, site construit |
| AC-28 | Livré | `delivery-base`, `delivery-proof-base`, `branches-base` |
| AC-29 | Livré | `delivery-base`, `delivery-proof-base`, `branches-base`, `overview-contract`, `overview-html` |
| AC-30 | Livré | `integration-base`, `review-measures` ; skills vérifiées en revue (tranche 7) |

Écarts :
- En compagnon, un chantier clos dont la base a disparu reste en attente de livraison jusqu'à sa déclaration, pour ne pas oublier un chantier jamais fusionné (`decisions.md`, 2027-01-01, ADR 0089).
- `check-merge` refuse une PR de code dont une spec modifiée porte une clé inconnue, ce que la spec ne disait pas (`decisions.md`, 2026-12-30).
- Tests antérieurs : ceux qui décrivaient les anciennes règles ont été adaptés dans des réouvertures tracées aux amendements de la spec.

Documents longs :
- `spec.md` : 3711 mots pour 1350, parce qu'elle porte 30 critères et qu'une spec signée ne se raccourcit pas.
- `plan.md` : 2087 mots pour 500, parce qu'il découpe huit tranches et garde les reports reçus par les dernières.
- `decisions.md` : 6854 mots pour 1000, parce qu'il journalise les choix de huit tranches, sans recopier les ADR.
- `review.md` : 3279 mots pour 800, parce qu'il consigne les revues de huit tranches et du chantier.
- `report.md` : 1088 mots pour 800, parce que le tableau couvre 30 critères et que huit ADR et trois suites y sont cités.

## 3. Choix techniques
- ADR 0080 : spec signée, amendement et rupture de format.
- ADR 0081 : règle du remote et des bases déclarées ; une base introuvable n'est jamais remplacée.
- ADR 0082 : une branche se supprime sur preuve dans la branche où son chantier est livré.
- ADR 0083 : la livraison d'un chantier se juge dans sa base.
- ADR 0084 : la branche officielle d'un EPIC livré d'un bloc donne la base de ses enfants.
- ADR 0085 : une branche qui sert de base est protégée (rattachement, push, suppression).
- ADR 0086 : seule la fusion de la base laisse la revue à jour.
- ADR 0089 : en compagnon, la preuve de livraison se cherche dans la branche de livraison du chantier.
- Les skills lisent la base dans `atelier base --json`, jamais dans `atelier status` (RB2, `decisions.md`, 2027-01-02).
- Une base introuvable se signale à la clôture sans la refuser (`decisions.md`, 2027-01-02).

## 4. Éléments de code principaux
À lire d'abord : `site/fondations/chantier.md` (« La base d'un chantier »), puis, sous `plugins/atelier/` :
- `lib/integration.mjs` et `lib/cli/integration.mjs` : la base d'un chantier, `workItemBase` (règle pure) et `workItemBaseOf` (lecture), et `atelier base --json`.
- `lib/protected-branches.mjs` et `lib/cli/protected-branches.mjs` : l'ensemble des branches protégées.
- `lib/ready.mjs`, `lib/cli/ready.mjs`, `lib/cli/delivery.mjs` : la livraison jugée dans la base.
- `lib/branches.mjs`, `lib/cli/branches.mjs` : la preuve avant suppression.
- `lib/spec-fields.mjs`, `lib/header.mjs` : les clés d'en-tête connues et la spec illisible.
- `lib/pointer-spec.mjs` : sorti de `lib/pointer.mjs` pour la taille.

## 5. Dette assumée
- Les protections restent un garde-fou : avec `push.default=upstream`, un push depuis une branche qui suit une branche protégée l'atteint (OD19, documenté sur le site).
- Après le déplacement d'un EPIC livré d'un bloc, `status` et la vue d'ensemble peuvent montrer l'ancienne base (SD17), et une copie périmée peut lever la protection d'un `branch_base`.
- Sous une spec illisible, le contrôle de fin de tour peut signaler à tort des tests figés modifiés par une fusion de la base (OD15).
- Des commentaires citent encore des ADR remplacés (0002, 0016, 0025 dans `lib/`, d'autres dans les tests).
- `lib/common.mjs` et `lib/cli/next-step.mjs` sont à 400 lignes : le prochain ajout demandera une scission.

## 6. Suites
- F1 : convertir les brouillons EPIC-85 et EPIC-94 une fois ce chantier fusionné : dans la branche de chacun, fusionner `main`, puis remplacer `integration_branch: no` par `epic_delivery: by_lot` (EPIC-94) et `integration_branch` vide par `epic_delivery` vide (EPIC-85).
  - faite le 2027-01-02 : specs d’EPIC-85 (3e207f8) et d’EPIC-94 (fb32d99) converties sur leurs branches, `main` fusionné
- F2 : essayer les trois réglages sur un projet réel qui travaille sur `dev`, avec un hotfix ou des branches de version ; les preuves viennent jusqu'ici de dépôts construits par les tests et la revue (SD12).
- F3 : ouvrir un `FIX` : une ligne d'en-tête mal formée (`clé : valeur`, ligne indentée) échappe au contrôle des clés dans `parseFrontMatter` (RD3, défaut antérieur au chantier).

## 7. Verdict de revue
Points et traitements : `review.md`. Aucun point `RB` ou `RD` accepté en exception, écarté ou traité par un amendement de la spec.

- Verdict : accepté
- Validé par : Opack
- Date : 2027-01-02
