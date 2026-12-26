# Plan : FEAT-126 L'autopilot ne réclame un ADR proposé qu'avant la clôture

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Une seule fonction de décision, `autopilotDecision` : l'arrêt `adr-to-accept` ne vaut plus que si la prochaine commande est `/atelier:close`, et la réponse gagne `proposedAdrs`. La conversion des noms de fichiers en numéros (4 premiers caractères, sans doublon, triés) s'y fait aussi, dès que le chantier est lisible : logique pure et testée (ADR 0026), `lib/cli/autopilot.mjs` et la forme des faits en entrée ne changent pas.

La skill ne porte que la question, posée au tout début d'un `run`, avant l'annonce de la commande et avant le réglage du sous-agent ; « continuer sans » poursuit avec la réponse déjà reçue, sans nouvel appel de la CLI.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/autopilot.mjs` : condition de l'arrêt, champ `proposedAdrs`, paramètres facultatifs de `decision()` regroupés dans un objet, commentaires sur l'ordre des arrêts et les champs rendus. `fingerprintOf` ne change pas.
- `plugins/atelier/test/autopilot.test.mjs`, `autopilot-progress.test.mjs`, `autopilot-mode.test.mjs` : cas de l'ancienne règle réécrits, cas nouveaux.
- `plugins/atelier/skills/autopilot/SKILL.md` : question sur les ADR proposés, mémoire, champs JSON.
- `site/agent/autopilot.md`, `site/reference/commandes.md`, `site/fondations/supervision.md` : retouches courtes.
- `plugins/atelier/.claude-plugin/plugin.json` : version, par `npm run version:minor`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. La CLI ne réclame un ADR proposé qu'à la clôture et rend `proposedAdrs` — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 — TDD : oui
   - Tests de l'ancienne règle à réécrire sous l'étiquette `[FEAT-126 AC-x]` : bloc « proposed ADR » d'`autopilot.test.mjs` (six commandes à répartir entre AC-1, AC-2 et AC-3, ADR seul, lecture du dossier, compagnon) ; ligne « brouillon avec un ADR proposé » du test d'ordre des arrêts, hors de ce bloc ; dernier cas d'arrêt d'`autopilot-progress.test.mjs`, qui devient `no-progress` ; cas « ADR proposé » d'`autopilot-mode.test.mjs`, avec `nextCommand: '/atelier:close'`.
   - AC-1 : les quatre commandes lançables, `review` d'une tranche et du chantier.
   - AC-2 : un puis plusieurs ADR ; un passage par la CLI sur un dépôt à la revue à jour, puis l'ADR retiré du dossier, qui donne `reserved-command`.
   - AC-4 : deux fichiers du même numéro donnent un seul numéro ; liste remplie aussi sur un `stop` ; liste vide pour `no-spec` même avec un dossier `adr/` rempli.
   - AC-5 : par la CLI, un ADR écrit sur le disque entre deux appels avec `--after`.
   - AC-6 : les cinq états, abandonné compris, avec `/atelier:close` comme prochaine commande quand l'état le permet, sinon le test passerait sans prouver la priorité.
2. L'autopilot pose la question, le site la décrit, la version monte — AC couverts : AC-7, AC-8, AC-9 — TDD : non
   - `SKILL.md` : la règle « pas de recommandation propre » vise les sollicitations relayées, la question sur un ADR est celle de l'autopilot ; numéros des ADR évoqués en mémoire, oubliés à chaque lancement ; `proposedAdrs` dans les champs JSON ; question à tous les niveaux et dans les deux modes ; « le plus petit numéro » s'entend parmi les ADR que cite la question ; sur `no-progress` avec un ADR proposé, `/atelier:adr NNNN` cité comme cause possible.
   - `site/agent/autopilot.md` : commandes devant lesquelles l'autopilot s'arrête, mémoire, recommandation propre, tableau des arrêts (`adr-to-accept`, `no-progress`), court paragraphe sur la question. `site/reference/commandes.md` : lignes de `/atelier:autopilot` et de `atelier autopilot`. `site/fondations/supervision.md` : phrase « vous répondez aux mêmes questions ».
   - Version mineure : le comportement visible change.

## Risques et points d'attention
<!-- - risque : parade -->

- Accord réservé à l'utilisateur (ADR 0013, 0046) : relire ligne à ligne le texte de la question, qu'aucun test ne garde (une réponse floue ne vaut jamais « continuer », `/atelier:adr` n'est jamais invoquée), et la condition de l'arrêt ; `RUNNABLE_COMMANDS` reste une liste fermée.
- Tranche 1 seule : l'autopilot continuerait sans poser la question ; ne pas fusionner entre les deux tranches.
- Projet dont le dossier des ADR est hors des `freePaths` : accepter un ADR après la revue du chantier la périme et la fait refaire une fois ; à noter en dette assumée au bilan.
- Conflit avec TEC-71 sur le site : retouches locales, sans réorganiser les pages.
- Taille d'`autopilot.test.mjs` (303 lignes, limite de 400) : réécrire les cas plutôt que les doubler.
- Version : revérifier l'écart avec `main` juste avant la fusion.
