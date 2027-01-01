# Bilan : FEAT-134 Modèle et effort par tranche dans le plan

## 1. Résumé
Le plan d'un chantier règle désormais, tranche par tranche, le modèle et l'effort des sous-agents, autopilote compris. Chaque tranche devient une sous-section avec un tableau « Champ, Valeur, Détail ».
Livré avec la CLI, les hooks, les skills, les agents, l'ADR 0062 et le site. C'est une rupture de format : l'ancienne forme n'est plus lue, et les plans ouverts se reprennent à la main selon « Mise à jour vers 0.60 » du site.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1, AC-2 | Livré | `slices-plan.test.mjs`, `[FEAT-134 AC-1]`, `[FEAT-134 AC-2]` |
| AC-3, AC-4 | Livré | `plan-form.test.mjs`, `slices-language.test.mjs`, `[FEAT-134 AC-3]`, `[FEAT-134 AC-4]` |
| AC-5 | Livré | `plan-form.test.mjs`, `[FEAT-134 AC-5]` |
| AC-6 | Livré | `plan.test.mjs`, `[FEAT-134 AC-6]` |
| AC-7 | Livré | `plan-unreadable.test.mjs`, `plan-supervision.test.mjs`, `agent-settings-plan.test.mjs`, `decisions-proofs.test.mjs`, `stop-hook-language.test.mjs`, `title-command.test.mjs`, `[FEAT-134 AC-7]` |
| AC-8, AC-9 | Livré | `plan-unreadable.test.mjs`, `[FEAT-134 AC-8]`, `[FEAT-134 AC-9]` |
| AC-10 à AC-16 | Livré | `agent-settings-plan.test.mjs`, `[FEAT-134 AC-10]` à `[FEAT-134 AC-16]` |
| AC-17, AC-18 | Livré | Revue de la tranche 6, revue du chantier |
| AC-19 | Livré | Revue de la tranche 7, revue du chantier ; rupture annoncée au §1, plans ouverts en F1 |
| AC-20 | Livré | ADR 0062 accepté le 2026-12-28, ADR 0032 rangé dans `superseded/` |
| AC-21 | Livré | Essai sous l'autopilote rejoué après la fusion de FEAT-147 (`decisions.md`, 2026-12-31, RD15) |
| AC-22 | Livré | `decisions-slices.test.mjs`, `[FEAT-134 AC-22]` |

Écarts :
- FEAT-147, fusionné pendant ce chantier, a fait de « Supervision » un champ obligatoire et limité l'arrêt aux plans acceptés (amendement de la spec, 2026-12-31).
- Tests existants : ceux qui citaient l'ancienne forme ont été repris en tranche 1, puis pendant la fusion (`decisions.md`, 2026-12-28 et 2026-12-31).
- `spec.md` : 3800 mots pour 1350, parce qu'une spec signée ne se raccourcit pas et qu'elle porte huit tranches et deux séries d'amendements.
- `decisions.md` : 3483 mots pour 1000, parce que chaque entrée porte une option écartée qui n'est écrite nulle part ailleurs.
- `review.md` : 2402 mots pour 800, parce qu'il porte quatorze revues.
- `plan.md` : 774 mots pour 500, parce qu'il décrit huit tranches.

## 3. Choix techniques
- ADR 0062 : le plan d'un chantier peut remplacer les modèles et efforts de l'utilisateur (remplace l'ADR 0032).
- Une sous-section et un tableau par tranche, plutôt qu'un tableau unique ou une ligne de plus (`decisions.md`, 2026-12-23).
- Un seul problème de forme rend le plan illisible ; la couverture des critères reste à `check-plan` (`decisions.md`, 2026-12-28).
- Les commandes refusent un plan illisible pour tout chantier qui n'est plus un brouillon ; `status` et les hooks ne s'arrêtent que sur un chantier signé (`decisions.md`, 2026-12-29).
- La vue d'ensemble n'expose qu'un code, `plan-unreadable`, sans la cause (`decisions.md`, 2026-12-30).

## 4. Éléments de code principaux
- `lib/slices-plan.mjs` : `planForm`, seul lecteur du plan (tranches, choix de « Revue du chantier », problèmes de forme). À lire en premier.
- `lib/common-tables.mjs` : lecture de tableau, partagée avec `lib/epic-lots.mjs`.
- `lib/agent-settings.mjs` : `resolveAgentSettings` (argument, plan, option, défaut) et `PLAN_AGENTS`, les cinq sous-agents réglables.
- `lib/cli/language.mjs` : `requireReadablePlan` (refus des commandes) et `activeUnreadable` (arrêt de `status`, des hooks et de l'autopilote).
- `skills/plan/SKILL.md`, `agents/planner.md`, `templates/plan.md` : forme du plan et choix proposés.
- `site/cycle/conception.md`, `site/reference/configuration.md` : la forme et « Plan illisible », pour l'utilisateur.

## 5. Dette assumée
- Un plan accepté qui perd son titre « Tranches » est lu sans message comme une tranche unique (RD16).
- Une seconde « Revue du chantier » ou une seconde section « Tranches » est perdue sans message (RD3).
- `check-plan` accepte une « tranche 0 » et une tranche sans titre (OD4).
- Un commentaire HTML ouvert en milieu de ligne et fermé plus bas n'est pas ignoré (OD3).
- L'accord de l'utilisateur pour changer un modèle en cours de chantier est une consigne de skill, pas une barrière (ADR 0004).

## 6. Suites
- F1 : reprendre à la nouvelle forme les plans ouverts : FEAT-110 (accepté, illisible dès la fusion) et FEAT-152 (pas encore accepté, à l'ancienne forme), plus ceux du projet client en compagnon, à relever par `atelier list`.
- F2 : éprouver les choix du plan sous l'autopilote en mode `step-runner`, indisponible en session cloud ; seul le mode `direct` l'a été.
- F3 : dire dans `CLAUDE.md` que, pour éprouver la branche par `--plugin-dir`, le `bin/` de la branche doit être en tête du `PATH` : une commande `atelier` déjà installée l'emporte sinon.
- F4 : ne plus compter les `|` des tableaux dans le seuil de mots de `plan.md`, que la nouvelle forme gonfle.

## 7. Verdict de revue
Points et traitements : `review.md`.
- RD3 accepté en exception : seconde « Revue du chantier » ou seconde section « Tranches » perdue sans message, cas improbable.
- RD16 accepté en exception : plan accepté sans titre « Tranches » lu comme une tranche unique, correction disproportionnée.

- Verdict :
- Validé par :
- Date :
