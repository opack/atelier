# Bilan : FEAT-49 Sous-agent planner et site recentré sur la méthode

## 1. Résumé
`/atelier:plan` confie désormais la conception au sous-agent `planner` (lecture seule, `opus` / `high` par défaut, réglable comme les autres sous-agents) ; la session garde le dialogue, la validation et l'écriture de `plan.md`, et ne recommande plus le mode plan. Le site est recentré sur la méthode : sept principes, une page « Projet prêt pour l'IA », une page « Collaborer », « Les sous-agents » à la place des modes, la section Équipe et la gouvernance retirées. Version 0.17.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `agent-settings.test.mjs` : trois tests `[FEAT-49 AC-1]` (valeurs recommandées, ordre argument > option > recommandé, mot ignoré) |
| AC-2 | Livré | `agent-settings.test.mjs` : manifeste `planner_model` / `planner_effort` `[FEAT-49 AC-2]` |
| AC-3 | Livré | `agent-settings.test.mjs` : en-tête de `agents/planner.md` `[FEAT-49 AC-3]` |
| AC-4 | Livré | `agent-settings-docs.test.mjs` : quatre tests `[FEAT-49 AC-4]` (argument-hint, appel et consignes, entrées et relance, plus de mode plan) |
| AC-5 | Livré | `agent-settings-docs.test.mjs` : quatre tests `[FEAT-49 AC-5]` (`modes.md`, `commandes.md`, `configuration.md`, `conception.md`) |
| AC-6 | Livré | Hors test : vérifié en revue contre le tableau du §2 (revues de la tranche 2 et du chantier) |
| AC-7 | Livré | Hors test : `npm run build` dans `site/` réussi, sans lien mort (revues de la tranche 2 et du chantier) |
| AC-8 | Livré | Hors test : 0.17.0, mineure suivant `main` en 0.16.1 au moment de la revue du chantier |

Écart : le plan annonçait un fichier `planner.test.mjs` ; les tests ont fini rangés par sous-domaine dans `agent-settings.test.mjs` et `agent-settings-docs.test.mjs` (RD2, RD7). Le test figé FEAT-27 AC-14 a perdu son assertion `opusplan`, comme prévu par la spec (§3, SD7).

## 3. Choix techniques
- Le planner suit le modèle de `spec-critic` / `/atelier:sign` : une entrée dans `AGENT_DEFAULTS` et deux options suffisent à `atelier agent-settings`, sans nouvelle commande.
- Les critères de conception ne vivent que dans `agents/planner.md` ; la skill présente la proposition telle quelle et donne son avis à part (OD3).
- Relance du planner avec les mêmes entrées et les mêmes `model` / `effort`, plus la remarque, la proposition précédente et les choix tranchés (SD2, RD1).
- Le planner part du `tdd` de la spec et signale chaque tranche qui s'en écarte (OD2) ; en reconception, les tranches commencées gardent leur numéro (SD1).
- Ménage du site selon le tableau validé par Didier ; slugs laissés en français jusqu'à l'i18n.

## 4. Éléments de code principaux
- `plugins/atelier/skills/plan/SKILL.md` : résolution des réglages (§2), lancement et relance du planner (§3), présentation (§4), écriture du plan (§5).
- `plugins/atelier/agents/planner.md` : ce que conçoit et rend le planner (approche, tranches, TDD, risques, manques, EPIC, reconception, relance).
- `plugins/atelier/lib/agent-settings.mjs` (`AGENT_DEFAULTS`) et `plugins/atelier/.claude-plugin/plugin.json` (options `planner_*`).
- `site/agent/modes.md` (« Les sous-agents »), `site/projet/pret-pour-ia.md`, `site/agent/collaborer.md`, `site/.vitepress/config.mjs`.

## 5. Pistes écartées
- Garder `opusplan` / le mode plan comme parade : rien ne l'applique, et le mode plan empêche d'écrire `plan.md`.
- Retirer les worktrees de `agent/sessions.md` : ils y sont décrits dans le cadre d'atelier (Didier).
- Supprimer `claude-md` / `contexte` et toute la section Équipe : un projet prêt pour l'IA est un prérequis de la méthode, et le partage d'artefacts comme le cadre client restent utiles (Didier).
- Slugs en anglais dans ce chantier ou un TEC : Didier les traitera avec l'i18n.
- Séparer le planner de sa doc en deux tranches TDD : aurait exigé de rouvrir le test figé `opusplan`.

## 6. Dette assumée
- Les tests de relance ne vérifient pas « en cas de doute, demande » ni `decisions.md` au lancement (OD4, écarté) : la consigne est relue en revue.
- `DEFAULTS` copié dans deux fichiers de tests, helpers en double et `resolve` du planner isolé dans un bloc `{ … }` (RD6, exception acceptée) : déplacements à l'identique de tests figés.
- Les anciennes adresses du site (`/equipe/*`, `/projet/claude-md`, `/projet/contexte`, `/projet/gouvernance`) renvoient une 404, sans redirection (accepté en spec §6).

## 7. Suites
- F1 : EPIC-50 lot 2 : la consigne « lire les ADR acceptés » de `plan` (AC-7) va dans `plugins/atelier/agents/planner.md`, et la section ADR du site est dans `site/projet/pret-pour-ia.md` (RD8 ; coordination prévenue).

## 8. Verdict de revue
Revues : tranche 1 (revues 1 et 2), tranche 2 (revues 1 et 2), chantier (revue 1). Aucun point bloquant. Contrôle de surapprentissage de la tranche 1 : OD1 à OD3 corrigés, OD4 écarté.

| Point | Traitement |
|---|---|
| RD1 | corrigé (5e2f207) |
| RD2 | corrigé (d193842), reporté de la tranche 1 |
| RD3 | corrigé (5e2f207) |
| RD4 | corrigé (576d47c) |
| RD5 | corrigé (576d47c) |
| RD6 | exception acceptée (Didier, 2026-12-02) |
| RD7 | corrigé (576d47c) |
| RD8 | reporté (suite F1) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-02
