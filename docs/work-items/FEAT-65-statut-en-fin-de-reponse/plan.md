# Plan : FEAT-65 Statut du chantier en fin de réponse

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
La CLI calcule le texte du pied à partir des lignes du bandeau : `bandFooter(lines)` dans `lib/band.mjs`, fonction pure. Elle rend `''` pour des lignes vides, sinon `\n\n---\n\n` + ligne 1 + deux espaces + `\n` + ligne 2. Segments joints par ` · `, `strong` et `warning` en `**…**`, `dim` en `*…*`. `atelier status --band` imprime `{ lines, footer }`, et `{ lines: [], footer: '' }` hors atelier.

Le mod range `{ lines, footer }` dans `$.state` au rafraîchissement : il n'accepte que `lines` tableau et `footer` chaîne. Le dessin lit `value.lines`. `register(on, options)` n'enregistre `turn.step` que si `options.status_footer === true`. Le hook :
- sous-agent (`e.agentId`) : `return yield* next(e)`, rien n'est retenu ;
- sinon, un `engine` qui suit un texte est retenu, et tout autre morceau relâche ceux qui sont retenus ;
- sur `stop` avec `end_turn` et un texte vu, il lit `$.state` dans un `try/catch` (jamais autour d'un `yield`) et place le pied avant les morceaux retenus ;
- en fin de flux, il relâche ce qui reste ; une erreur du flux d'en dessous est attrapée, les morceaux retenus relâchés, puis l'erreur relancée ;
- il ne rend pas de valeur à lui : le résultat reste celui du moteur.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/band.mjs` : `bandFooter` (pur).
- `plugins/atelier/lib/cli/next-step.mjs` : sortie `--band` en objet `{ lines, footer }`, cas « non installé » compris.
- `plugins/atelier/hooks/band.mjs` : forme de l'état, lecture de `options`, hook `turn.step`.
- `plugins/atelier/types/index.d.ts` : `atelier.band: { lines: BandSegment[][]; footer: string }`.
- `plugins/atelier/.claude-plugin/plugin.json` : `userConfig.status_footer` (booléen, `false`), puis la version.
- `plugins/atelier/test/band.test.mjs` : texte du pied, sortie en objet.
- `plugins/atelier/test/band-mod.test.mjs` : adapté à la nouvelle forme, sans changer ce qu'il vérifie ; moteur simulé déplacé.
- `plugins/atelier/test/band-mod-footer.test.mjs` (nouveau) : le hook `turn.step` et l'option.
- `plugins/atelier/test/helpers-mod.mjs` (nouveau) : moteur simulé du mod partagé (`loadModule`, `sessionOf`), passage d'`options`, émetteur de flux `turn.step`, panne injectable de `$.state.get`.
- `site/reference/configuration.md`, `site/reference/limites.md`, `CLAUDE.md` : documentation.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Texte du pied et nouvelle forme de `status --band` — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
   - `bandFooter`, sortie `{ lines, footer }`, mod adapté (validation, stockage, dessin par `value.lines`), contrat de types, tests de FEAT-44 adaptés. Le pied est calculé et rangé, rien ne l'affiche encore.
2. Hook `turn.step` et option `status_footer` — AC couverts : AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-15 — TDD : oui
   - Option dans le manifeste (partie manifeste d'AC-12), enregistrement selon l'option, retenue et insertion, lecture de l'état au `stop`, résistance aux pannes ; `helpers-mod.mjs` et `band-mod-footer.test.mjs`.
   - Cas : réponse finale à un puis deux blocs de texte ; `engine` entre deux blocs et après le dernier texte ; fin par `tool_use`, `max_tokens`, `refusal` ; sous-agent ; sans texte ; flux sans `stop` et flux qui lève une erreur ; état vide, ancien tableau, `footer` non chaîne ; `$.state.get` en panne ; aucune commande lancée pendant le flux ; état modifié en cours de flux (pied lu au `stop`) ; pied sans `ref`, autres morceaux identiques.
3. Essai réel, documentation et version — AC couverts : AC-12, AC-13, AC-14 — TDD : non
   - Essai d'au moins 5 tours dans Orca et le CLI avec le plugin de la branche (plugin installé désactivé), consigné dans `decisions.md` : version de Claude Code, extrait `pluginConfigs`, clé réellement lue et type de la valeur reçue (OD5) ; que `next(e)` rend bien un itérateur asynchrone (RD6) ; qu’aucun appel interne du moteur (résumé de compaction, titre de session) ne reçoit le pied (RD6). Puis `configuration.md`, `limites.md`, `CLAUDE.md` (partie doc d'AC-12), `commandes.md` (sortie `{ lines, footer }` de `status --band`, RD1) et montée de version.

## Risques et points d'attention
<!-- - risque : parade -->
- Morceaux retenus perdus si le hook lève une exception (selon l'API, un hook qui échoue en plein flux est abandonné) : le `try` n'entoure jamais un `yield`, l'erreur d'en dessous est relancée après avoir relâché les morceaux retenus, un test vérifie qu'ils arrivent tous, dans l'ordre, dans chaque cas d'échec.
- « Après un texte » mal évalué : un `engine` qui suit un `tool` ou un `thinking` n'est pas retenu, un `text` relâche les morceaux retenus ; test avec des `engine` entre deux blocs de texte.
- Écart entre le moteur simulé et le vrai (vécu dans FEAT-44) : `claude plugin validate ./plugins/atelier` en tranche 2, puis l'essai réel de la tranche 3.
- Deux `atelier` chargés pendant l'essai (celui de main installé, celui de la branche) : désactiver le plugin installé, consigner la clé d'option réellement lue.
- État au format tableau rangé par la version précédente : pas dessiné jusqu'au prochain rafraîchissement (au démarrage) ; aucun repli (ADR 0011).
- Texte, puis `thinking`, puis `end_turn` : le pied vise un bloc de texte déjà fermé, comportement inconnu ; accepté, observé pendant l'essai.
