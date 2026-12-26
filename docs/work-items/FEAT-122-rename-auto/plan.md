# Plan : FEAT-122 Rendre le titre de session à atelier par /rename auto

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Tout tient dans la fonction pure `shouldWriteTitle` (`lib/title.mjs`), avec une constante `AUTO_TITLE = 'auto'` voisine de `OFF` (pas dans `VOCABULARY` : un mot reçu de Claude Code, pas un terme de document ; ADR 0051). Le test du mot réservé vient en dernier, après « titre encore celui d'atelier » (SD1) : `if (shown === normalizeTitle(last)) return normalizeTitle(expected) !== shown`, puis `return shown.toLowerCase() === AUTO_TITLE`. Rien ne change dans `titleHookAnswer` ni dans `lib/cli/title-hook.mjs` : AC-3 à AC-6 sont tenus par le code existant et se vérifient en non-régression. Deux tranches plutôt que trois : la scission de `title.test.mjs`, simple déplacement, se fait au début de la tranche 1 dans un commit à part (voir `decisions.md`).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/title.mjs` : constante `AUTO_TITLE`, ordre des tests de `shouldWriteTitle`, son commentaire.
- `plugins/atelier/test/title.test.mjs` : scindé ; la partie format y reste (test `isOff` compris, faute d'accord de FEAT-107/F3 corrigée).
- `plugins/atelier/test/title-session.test.mjs` (nouveau) : les blocs « session title: … » déplacés sans changement, puis la matrice de `shouldWriteTitle` et `titleHookAnswer` pour `auto`.
- `plugins/atelier/test/title-hook.test.mjs` : un scénario de bout en bout (AC-1, AC-3, AC-4) ; `title-hook-auto.test.mjs` s'il dépasse 400 lignes.
- `plugins/atelier/test/title-hook-cloud.test.mjs` : AC-5 et AC-6 de bout en bout.
- `site/reference/configuration.md` : section « Titre de session » (ligne ~340) et tableau `.atelier/` (ligne ~364, la suppression de `session-titles.json` n'est plus le seul moyen).
- `site/reference/limites.md` : « Le titre de session » (lignes ~114, ~117, ~124), version éprouvée.
- `docs/work-items/FEAT-122-rename-auto/decisions.md` : essai d'AC-8.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->
1. Mot réservé `auto` dans `shouldWriteTitle` : scission de `title.test.mjs` d'abord (déplacement pur, commit à part), puis tests purs (matrice `auto`, `Auto`, ` AUTO `, `auto-export`, `mode auto`, cas SD1) et deux ou trois scénarios de bout en bout — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 — TDD : oui
2. Essai réel en session cloud noté dans `decisions.md` avec la version de Claude Code, puis pages du site (configuration, limites) avec cette version — AC couverts : AC-7, AC-8 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Ordre des tests dans `shouldWriteTitle` (SD1) : à relire ligne à ligne ; le cas SD1 d'AC-2 le garde. Dernier titre `auto` puis titre courant `AUTO` : une seule réécriture, pas une boucle (accepté).
- AC-8 dépend de Claude Code (`auto` reçu tel quel dans `session_title`) : essai avant la fusion selon le mode opératoire de FIX-121 (titre lu dans l'entrée `custom-title` du transcript, hook de la branche lancé à la main avec le vrai `session_id`) ; le hook de `main`, actif (ADR 0008), se tait sur `auto` : attendu, à noter.
- Le hook ne bloque jamais : logique pure sous le `try` existant, budget de 300 ms inchangé.
- Coût de la CI : peu de scénarios de bout en bout, la matrice reste en tests purs.
- Version : `npm run version:minor` avant la fusion (fonctionnalité nouvelle ; pas une rupture de format au sens de l'ADR 0037).
