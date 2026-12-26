# Plan : FEAT-69 Bascule réglable sur la branche créée par /atelier:new

## Approche
La règle vit dans la CLI (ADR 0026) : une commande `atelier switch-after-new` traduit l'option et les paramètres en un mode (`stay`, `return`, `ask`), et la skill `/atelier:new` n'applique que ce mode.
- Un module pur porte la table des valeurs et rend `{ mode, warnings, refusal }` ; le module CLI lit les arguments et écrit `{ mode, warnings }`. Codes de sortie d'`agent-settings` : 2 pour le refus des deux paramètres, 1 avec l'usage pour un argument inconnu ou `--user` sans valeur.
- La détection d'une option non réglée (absente, vide, placeholder littéral) est extraite dans `lib/common.mjs` (`isUnsetOption`) et partagée avec `agent-settings`, qui garde pour lui son cas « recommandé (…) ».
- Dans la skill, le retour vient après le commit et la tentative de push, parce que `project.push` dépend de la branche courante. La branche d'origine est le `project.branch` d'`atelier remote --json`, lu avant la création de la branche, jamais déduite de git.
- Le retour est un `git switch --no-guess` : sans cette option, git recréerait depuis le remote une branche d'origine disparue, au lieu d'échouer (AC-11).

## Fichiers et couches touchés
- `plugins/atelier/lib/switch-after-new.mjs` (nouveau) : résolution pure du mode.
- `plugins/atelier/lib/common.mjs` : `isUnsetOption`, en 4 ou 5 lignes (le fichier en a 390, pour une limite de 400).
- `plugins/atelier/lib/agent-settings.mjs` : `isUnset` appelle `isUnsetOption`.
- `plugins/atelier/lib/cli/switch-after-new.mjs` (nouveau), `plugins/atelier/lib/cli.mjs` : commande et entrée de la table.
- `plugins/atelier/.claude-plugin/plugin.json` : option `switch_after_new`.
- `plugins/atelier/skills/new/SKILL.md` : `argument-hint`, §1 (résolution), §3 (branche d'origine), §7 (rester ou revenir, message de fin), et les phrases que le retour rend fausses (§1 brouillon repris, §3 étape 9, §7 compagnon).
- `plugins/atelier/test/switch-after-new.test.mjs`, `plugins/atelier/test/switch-after-new-docs.test.mjs` (nouveaux).
- `site/reference/configuration.md`, `site/reference/commandes.md`, `site/cycle/intention.md` : option, paramètres, commande et déroulé.

## Tranches
1. Commande `atelier switch-after-new` et détection partagée d'une option non réglée — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5 — TDD : oui
2. Option du plugin, skill `/atelier:new` et documentation — AC couverts : AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13, AC-14 — TDD : non (consignes en prose, configuration et documentation, que la spec fait vérifier par revue, essai manuel et `claude plugin validate`)
    - Deux tests durables quand même, contrats entre texte et code (ADR 0058) : les valeurs de l'option au manifeste sont celles de la table du code, `rester` par défaut (AC-14) ; la skill contient l'appel exact, valeur entre apostrophes et sans `$ARGUMENTS` (AC-13).
    - Non coupée : `docs-contracts.test.mjs` lie la skill, `plugin.json` et `configuration.md`.

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
- Essai manuel d'AC-6 : le plugin actif ici est celui de `main` (ADR 0008). Le mener avec `claude --plugin-dir ./plugins/atelier` dans un dépôt jetable à remote local, avec `--no-switch`, au moins pour un retour normal et un push en échec ; résultat consigné dans `review.md`. Si l'essai est impossible, le dire et ne pas cocher AC-6 sur simple relecture.
- Ordre commit, push, retour : relire le §7 ligne à ligne, compagnon compris ; une erreur laisserait un brouillon non poussé ou la copie de travail sur la mauvaise branche.
- Injection par le shell : seule la valeur de l'option est substituée, arrêt sur une apostrophe ; le nom de la branche d'origine est cité entre apostrophes.
- Régression du mode par défaut (AC-8) : relire le diff de la skill en suivant le seul chemin `stay`.
