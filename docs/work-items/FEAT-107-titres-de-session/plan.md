# Plan : FEAT-107 Titres de session configurables

## Approche
Toute la règle dans la CLI (ADR 0026). `lib/title.mjs`, pur : analyse du format (arbre de textes, placeholders et groupes, ou erreur qui nomme le fautif), rendu depuis un résumé `{ id, title, type, epicId, lot, slice, sliceCount, step, branch }`, mot de `{step}` tiré de `nextCommand` (constantes `STEP_COMMANDS` de `lib/next-step.mjs`, exportées), décision du hook (écrire, injecter, prévenir, rien). `lib/cli/title.mjs` : `atelier title [format]` et `atelier hook-title` (entrée du hook, `CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT`, `CLAUDE_CODE_ENTRYPOINT`, état `.atelier/session-titles.json` de la racine du code, écrit de façon atomique, 50 sessions). Le titre s'appuie sur un calcul d'état allégé, extrait de `lib/cli/next-step.mjs`, qui ne construit l'index de toutes les branches que pour un EPIC actif : `atelier status` complet coûte 170 à 210 ms, le budget est de 300 ms. `{lot}` passe le plan de l'EPIC parent (arbre courant, ADR 0025) au lecteur du tableau « Lots » livré par FEAT-108.

## Fichiers et couches touchés
- `plugins/atelier/lib/title.mjs` (nouveau, pur) ; `lib/next-step.mjs` : export de `STEP_COMMANDS`.
- `plugins/atelier/lib/cli/title.mjs` (nouveau ; `title-hook.mjs` au-delà de 400 lignes) ; `lib/cli/next-step.mjs` : calcul d'état partagé ; `lib/cli.mjs` : commandes `title` et `hook-title`.
- `plugins/atelier/hooks/hooks.json` : entrée `UserPromptSubmit` (`timeout: 10`) ; `.claude-plugin/plugin.json` : option `session_title_format`, puis version.
- Tests : `test/title.test.mjs` (pur), `test/title-command.test.mjs`, `test/title-hook.test.mjs` ; `test/band-mod.test.mjs` (FEAT-44 AC-8, compare `hooks.json`) à rouvrir en tranche 3.
- Site : `site/reference/configuration.md` (section), `site/reference/limites.md`, version requise de Claude Code.

## Tranches
1. Moteur pur : grammaire et erreurs, groupes imbriqués, espaces, placeholders depuis un résumé, mots de `{step}`, `{progress}` et `5/4` — AC couverts : AC-3, AC-4, AC-5, AC-6 — TDD : oui
2. Commande `atelier title` : calcul d'état allégé, format de l'option ou en argument, `off` et vide, cas silencieux en code 0, erreur sur format invalide ; option `session_title_format` dans `plugin.json` et paragraphe minimal du site (exigé par TEC-76 AC-3) ; `{lot}` encore vide — AC couverts : AC-2, AC-3, AC-6, AC-7, AC-17 — TDD : oui
3. Hook hors Projet : sondes d'abord (renommage après un `sessionTitle` au premier prompt, troncature), notées dans `decisions.md` ; `hook-title`, décision, état local borné et atomique, compagnon compris, entrée `UserPromptSubmit` ; réouverture de FEAT-44 AC-8 — AC couverts : AC-8, AC-9, AC-10, AC-12, AC-13, AC-15, AC-16, AC-17 — TDD : oui
4. Session de Projet et format invalide : `additionalContext` seulement au changement, phrase fixe ; `systemMessage` une fois par épisode d'erreur — AC couverts : AC-11, AC-14 — TDD : oui
5. Site complet (placeholders, groupes, `off`, limites, version requise), sauf l'exemple avec lot (chantier fictif, par exemple `[E7 L3]`), `npm run build`, `claude plugin validate`, mesure du budget (médiane de 10, Linux, indicative sous Windows) — AC couverts : AC-17, AC-18, AC-19 — TDD : non
6. `{lot}` après la fusion de FEAT-108 (main fusionné dans la branche) : plan de l'EPIC parent lu dans l'arbre courant, lecteur de FEAT-108, comparaison exacte, première ligne ; exemple avec lot du site (chantier fictif, par exemple `[E7 L3]`) ; essai réel dans Claude Code (`claude --plugin-dir ./plugins/atelier` : premier prompt, `/rename`, prompt suivant, `{lot}`), version éprouvée écrite dans les limites (RD16) ; `npm run version:minor` — AC couverts : AC-1, AC-2, AC-3 — TDD : oui

## Risques et points d'attention
- Tests figés à rouvrir : `band-mod.test.mjs` (FEAT-44 AC-8) en tranche 3 ; `docs-contracts.test.mjs` (TEC-76 AC-3) impose la doc de l'option dès la tranche 2.
- Budget de 300 ms : mesurer `hook-title` dès la tranche 3 ; Windows démarre node plus lentement.
- Accès concurrents à l'état local : relire le fichier juste avant le renommage ; une entrée perdue fait écraser un `/rename` (rare, accepté).
- Contrat du hook non vérifié (`session_title`, troncature, héritage de `CLAUDE_CODE_ENTRYPOINT`) : sondes avant le code de la tranche 3 ; un écart passe par `/atelier:amend`.
- Lecteur de FEAT-108 : s'il refuse un plan incohérent au lieu de rendre la première ligne, `{lot}` serait vide ; à vérifier à sa fusion.
- Essai réel sur ce dépôt : `claude --plugin-dir ./plugins/atelier` (ADR 0008).
- Ordre des tranches 5 et 6 inversé le 2026-12-10 (FEAT-108 pas encore fusionné, choix de Didier) : le site passe avant `{lot}`, la version et l'exemple avec lot (chantier fictif) vont avec `{lot}` en dernière tranche.
