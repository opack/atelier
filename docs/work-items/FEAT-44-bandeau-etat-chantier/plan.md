# Plan : FEAT-44 Bandeau d'état du chantier

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

`lib/band.mjs` expose une fonction pure qui prend le résumé déjà produit par `atelier status --json` (`commandStatus`) et rend les lignes de segments ; `atelier status --band` l'imprime en JSON. La plupart des tests portent sur des résumés en mémoire, sans dépôt jetable ; deux seulement passent par la vraie CLI. Le mod (`hooks/band.mjs`, JavaScript pur, sans import) ne fait que lancer la CLI, garder son résultat et le dessiner ; il se teste avec un faux moteur. Plutôt qu'un calcul dans le mod : tout reste couvert par `npm test`, et les mots du bandeau restent des messages de la CLI (futur catalogue d'EPIC-14).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/band.mjs` (nouveau) : lignes de segments à partir du résumé de `status`.
- `plugins/atelier/lib/cli/next-step.mjs` : option `--band` de `commandStatus`.
- `plugins/atelier/test/band.test.mjs` (nouveau) : AC-1 à AC-7.
- `plugins/atelier/hooks/band.mjs` (nouveau) : le mod.
- `plugins/atelier/hooks/hooks.json` : `modules` et description ; hooks inchangés.
- `plugins/atelier/types/index.d.ts` (nouveau) : contrat de l'état du mod.
- `plugins/atelier/.claude-plugin/plugin.json` : `types`, puis version (tranche 3).
- `plugins/atelier/test/band-mod.test.mjs` (nouveau) : AC-8 à AC-13, faux moteur.
- `site/reference/configuration.md`, `site/reference/limites.md`, `CLAUDE.md` : description du bandeau, versions minimales de Claude Code.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. `atelier status --band` : fonction pure `lib/band.mjs`, option de la CLI, tableaux tranche et phase, avertissements, cas limites — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7 — TDD : oui
2. Le mod du bandeau : module, déclaration dans `hooks.json`, contrat de types, rafraîchissement non bloquant, dernier lancement gagnant, délai, premier dessin, source sans texte — AC couverts : AC-8, AC-9, AC-10, AC-11, AC-12, AC-13 — TDD : oui
3. Documentation et version : page Hooks et configuration, `limites.md`, `CLAUDE.md`, montée de version après refusion de main — AC couverts : AC-14 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Le faux moteur peut s'écarter du vrai (rafraîchissement sans bloquer l'outil, `$.state` propre à la session) : `claude plugin validate ./plugins/atelier` en tranche 2, et essai réel par Didier en terminal et dans l'app desktop avant la revue du chantier.
- Version du plugin : FEAT-43 passe en 0.12.0 ; la montée de version se fait en dernier, dans la tranche 3, après refusion de main (une montée après la revue la périmerait).
- Versions minimales de Claude Code : 2.1.287 en terminal, 2.1.286 dans l'app desktop (documentation officielle des mods) ; une version plus ancienne n'a pas de bandeau, sans repli.
- Coût de `atelier status` sur un gros dépôt : le mod ne bloque jamais et abandonne au-delà de 5 s.
