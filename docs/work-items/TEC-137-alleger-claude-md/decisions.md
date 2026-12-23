# Décisions : TEC-137 Alléger le CLAUDE.md du dépôt

## 2026-12-23 : sources des informations retirées (AC-1)
- Contexte : chaque information retirée ou raccourcie depuis `41c3ec3` doit rester écrite ailleurs dans le dépôt. Sources relues une par une.

| Élément | Information retirée | Source vérifiée |
|---|---|---|
| Mod du bandeau | JavaScript pur | en-tête de `plugins/atelier/hooks/band.mjs` |
| | affiche `atelier status --band` | ADR 0026, « Décision » ; `band.mjs` (`refresh`) |
| | pied de l'option `status_footer` ajouté aux réponses finales | en-tête de `band.mjs` |
| CI des tests | Node 22 et 24 | `.github/workflows/tests.yml` (`matrix.node`) |
| | quatre jobs sous Windows, `--test-shard` passé par `NODE_OPTIONS` | `tests.yml` (`matrix.shard`, `NODE_OPTIONS`) et ses commentaires |
| CI du site | `scripts/check-site.mjs` | `site/package.json` (`postbuild`) ; en-tête du script |
| | workflow « Site » à chaque PR qui touche le site, sans déploiement | `.github/workflows/site.yml` (`pull_request.paths`, `if` du job `deploy`) |
| Mesure | `git` et `node` comptés par fichier, `git` des tests et de la CLI | en-tête et code de `scripts/measure-tests.mjs` |
| | médiane de 3 `npm test`, conditions de mesure | en-tête et fonction `suite` de `measure-tests.mjs` |
| | usage par EPIC-55 (lots 2 et 7, clôture) | en-tête de `measure-tests.mjs` |
| Ruptures de format | le signalement nomme le fichier et l'élément | ADR 0037, « Décision » |
| | formes concernées : clé, section, colonne, domaine de valeurs | ADR 0037, « Décision » |
| | réexamen dès qu'atelier sert un autre utilisateur | ADR 0037, « Décision » ; l'idée reste dans `CLAUDE.md` (« tant qu'atelier ne sert que son auteur ») |
| Appel de la CLI dans les tests | cas de bout en bout | ADR 0033, « Décision » |
| | noms des commandes concernées | `refusedCommands`, `plugins/atelier/test/helpers-cli.mjs` |
