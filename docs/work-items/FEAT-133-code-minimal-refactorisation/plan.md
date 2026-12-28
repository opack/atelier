# Plan : FEAT-133 Code minimal et refactorisation dans le cycle TDD

## Approche

Des textes : agents, skill `build`, site. Ni commande CLI ni option ; une seule retouche de la CLI, sur le calcul de `codeCommitted` (RB2), avec son test. La passe est une sous-section « Passe de refactorisation » à la fin du §1 de `build`, à laquelle « Sans TDD » renvoie, sans renuméroter les étapes. Chaque agent reçoit 1 à 4 lignes propres à son rôle.

Déroulé de la passe :

1. **Premier vert**, constaté par `build` (`atelier checks`) : il vérifie `atelier tests-changed` en TDD, puis commite le code de la tranche, sans question et sans le pousser. `HEAD` est la version verte. Il écrit les décisions déjà rendues dans `decisions.md`, puis note `project.uncommitted` : ces fichiers précèdent la passe.
2. **Passe** : `build` relance `implementer` avec cette seule mission, réduire et clarifier, la clarté l'emportant. Il peut créer un fichier si la lisibilité ou une convention du projet le demande (découpage d'un gros fichier) ; un design pattern n'entre que s'il simplifie le code présent.
3. **Rouge pendant la passe** : `implementer` tente de corriger, deux essais au plus par réduction fautive, puis annule cette réduction seulement et garde les autres.
4. **État rendu rouge, ou rouge constaté ensuite par `build`** : `build` rétablit la version verte en entier, sans relancer la passe, puis relance `atelier checks` :
   - `git restore --staged -- .`, sans quoi un renommage cache son fichier d'origine ;
   - `atelier repo-state --json` : les fichiers à rétablir sont ceux de `project.uncommitted` absents de la liste notée ;
   - `git add -A`, `git restore --source=HEAD --staged --worktree -- <ces fichiers>`, puis `git restore --staged -- .` : les fichiers créés par la passe partent, les entrées en attente de `decisions.md` restent.
5. **Vert** : `overfit-checker` en TDD, résumé, validation habituelle sur la tranche entière, puis second commit (`refactor`, corrections de surapprentissage comprises). Rien n'a changé : pas de second commit. En TDD, la trace d'`overfit-checker` s'enregistre en dernier.

`implementer` compte les lignes : `wc -l` sur les fichiers de code touchés ou créés, hors tests, « avant » lu dans `HEAD` (0 si créé), « après » sur le disque (0 si supprimé). Valeurs indicatives, aucune décision n'en dépend (ADR 0026).

## Fichiers et couches touchés

- `plugins/atelier/skills/build/SKILL.md` : la passe, le renvoi depuis « Sans TDD », le résumé et les deux commits du §3 (« un commit par tranche » disparaît) ; au §2, une suppression qui met un test au rouge est rétablie et devient une décision, point de revue compris
- `plugins/atelier/agents/implementer.md` : ordre de préférence, mission « passe », preuves, compte rendu (retraits avec leur preuve, superflu laissé, lignes)
- `plugins/atelier/agents/` : consigne de rôle des sept autres agents ; classement du code supprimable dans `overfit-checker` et `reviewer`, d'un test redondant dans ces deux-là et `test-reviewer`
- `plugins/atelier/lib/cli/next-step.mjs` : une fois la trace d'`overfit-checker` enregistrée, le code commité se compte depuis le début de la tranche ; test dans `test/next-step.test.mjs`
- `site/fondations/principes.md` : huitième principe
- `site/cycle/implementation.md`, `site/cycle/revue.md`, `site/agent/revue.md`, `site/reference/commandes.md` : la passe, les deux commits, le code supprimable ; dans `commandes.md`, le calcul de `codeCommitted` (RD5)
- `site/cycle/tests.md`, `site/fondations/supervision.md` : classement d'un test redondant ; premier commit sans question ; moment où s'enregistre la trace d'`overfit-checker` (`implementation.md` aussi)
- `site/guide/vue-ensemble.md` : ligne de l'étape 5 ; `site/guide/demarrage-rapide.md` : `build` refactorise
- `plugins/atelier/.claude-plugin/plugin.json` : version mineure, montée à la clôture (`/atelier:close minor`, règle de `main` depuis FEAT-114)

`skills/review/SKILL.md` ne change pas : ses corrections passent par `build`, et le retour en décision y est déjà couvert.

## Tranches

1. Passe de refactorisation : `implementer.md` et `build/SKILL.md` (deux commits, passe, cas sans passe, rétablissement, résumé) — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-10 — TDD : non
2. Consigne des sept autres agents et code supprimable (classement, retour en décision dans `build` §2 et `implementer`) — AC couverts : AC-1, AC-6 — TDD : non
3. Essai, puis site, puis reprise des textes de la tranche 1 (`implementer.md`, `build/SKILL.md`) selon l'amendement sur la clarification, `build` rejoué sur la spec d'essai — AC couverts : AC-2, AC-3, AC-7, AC-8, AC-9, AC-10 — TDD : non

- L'essai ouvre la tranche 3 ; ses résultats vont dans `decisions.md` pour le bilan. Une retouche des textes qu'il révèle se fait dans cette tranche, notée comme écart au plan.
- Après la revue de la tranche 3 et avant celle du chantier : fusion de `main` (neuf conflits, dans des textes déjà revus). La revue du chantier relit les résolutions ligne à ligne.
- Les ADR 0061 et 0066 s'acceptent après l'essai et avant la clôture : un ADR accepté est figé.
- AC-6 de l'EPIC : lancer son `wc -w` avant la tranche 1 et à la fin.

## Risques et points d'attention

- `reviewer` classe en bloquant tout code qui contredit un ADR en vigueur ; une fois les ADR 0061 et 0066 acceptés, un ajout superflu deviendrait un `RB` : écrire dans `reviewer`, `spec-critic` et `planner` qu'une remarque de minimalisme suit son propre classement
- « Dans le doute, classe en décision » contredit « sans preuve : information » : écrire l'exception dans `overfit-checker` et `reviewer`
- Le rétablissement peut ne pas survenir pendant l'essai : l'éprouver à la main dans le projet d'essai (fichier modifié, supprimé, créé, renommé, `decisions.md` en attente)
- Coût du second lancement d'`implementer` : mesuré à l'essai ; s'il est excessif, le choix se rouvre avec ce chiffre
- `docs-test-labels.test.mjs` refuse « étiquette » sans mention du compagnon dans six de ces textes : éviter ce mot dans les ajouts
- À relire ligne à ligne : la définition des preuves, le rétablissement, les conditions de commit en `light`
