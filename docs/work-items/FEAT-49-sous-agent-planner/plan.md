# Plan : FEAT-49 Sous-agent planner et site recentré sur la méthode

## Approche
Le planner suit le modèle de `spec-critic` / `/atelier:sign` : une entrée dans `AGENT_DEFAULTS` et deux options dans le manifeste suffisent pour qu'`atelier agent-settings planner` le résolve, sans nouvelle commande. `/atelier:plan` résout ses réglages, le lance (spec, `decisions.md`, `plan.md` existant, tranche en cours), présente sa proposition, gère la relance et écrit `plan.md` comme aujourd'hui. Le site est mis à jour dans la même tranche pour le planner, puis le ménage fait l'objet d'une tranche de texte vérifiée en revue.

## Fichiers et couches touchés
- `plugins/atelier/lib/agent-settings.mjs` : `planner` (`opus` / `high`) dans `AGENT_DEFAULTS`.
- `plugins/atelier/.claude-plugin/plugin.json` : options `planner_model`, `planner_effort` ; version (tranche 2).
- `plugins/atelier/agents/planner.md` : nouvel agent, lecture seule.
- `plugins/atelier/skills/plan/SKILL.md` : résolution, lancement, relance, plus de mode plan.
- `plugins/atelier/test/agent-settings.test.mjs` (ligne `opusplan` retirée) et nouveau `plugins/atelier/test/agent-settings-docs.test.mjs` (scission par sous-domaine en tranche 2, RD2, RD7).
- `site/agent/modes.md`, `site/reference/commandes.md`, `site/reference/configuration.md`, `site/cycle/conception.md` (tranche 1).
- Pages du ménage, `site/.vitepress/config.mjs`, renvois et glossaire (tranche 2).

## Tranches
1. Le planner et sa documentation — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5 — TDD : oui
2. Ménage du site et version — AC couverts : AC-6, AC-7, AC-8 — TDD : non

## Risques et points d'attention
- Consigne de relance du planner floue : AC-4 en vérifie le texte, relecture ligne à ligne de `skills/plan/SKILL.md` et `agents/planner.md`.
- Ligne `opusplan` du test figé FEAT-27 AC-14 : retirée pendant l'écriture des tests de la tranche 1, seul moment où elle se modifie sans réouverture.
- Version en concurrence avec FEAT-47 : montée dans la dernière tranche, à la mineure suivant celle de la branche par défaut juste avant la fusion.
- Liens morts après le ménage : `npm run build` dans `site/` (AC-7).
