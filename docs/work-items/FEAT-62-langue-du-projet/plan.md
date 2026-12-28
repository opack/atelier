# Plan : FEAT-62 Langue du projet

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Le vocabulaire est passé en paramètre, plutôt que par des lecteurs fabriqués pour chaque langue : les modules s'appellent entre eux et une commande traite souvent deux langues (`list`, fermeture d'une suite, ADR remplacé), ce que des fabriques rendraient lourd.
- Une fonction qui reçoit un chantier lit la langue dans son en-tête ; une fonction qui reçoit un texte brut prend un dernier paramètre `vocabulary`, français par défaut, ce qui garde les tests existants valables. Les expressions régulières sont compilées une fois par vocabulaire (`perVocabulary`) et restent privées à leur module.
- Un oubli du paramètre lirait en français sans rien dire : une règle d'architecture l'exige à chaque appel dans `lib/`, et la pseudo-langue (AC-15) le montre.
- `lib/language.mjs` (nouveau, pur) donne la langue d'un chantier, du projet et d'un ADR, et la consigne ; une langue inconnue est une erreur, jamais un repli. La langue du projet n'est validée que par les commandes qui s'en servent, jamais dans `resolveConfig`.
- Les templates français restent dans `templates/`, les anglais vont dans `templates/en/` ; `atelier template` prend une liste fermée de noms.
- La cause d'un chantier illisible est calculée une seule fois, dans `versionFacts`. La consigne de langue est engendrée depuis les deux vocabulaires, jamais écrite à la main.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/vocabulary.mjs` : `VOCABULARIES` (`fr`, `en`) ; les libellés de `supervision`, texte affiché, en sortent.
- `lib/language.mjs` (nouveau) : règles de langue et consigne.
- `lib/` `common`, `spec`, `slices`, `tdd`, `review`, `review-points`, `review-points-validation`, `review-sections`, `follow-ups`, `epic-lots`, `adr`, `pointer-move`, `docs` : lecture et écriture par langue.
- `lib/write-guard.mjs` : `language` figé après signature, amendements et ADR dans leur langue.
- `lib/` `work-item-facts`, `list`, `overview`, `overview-page`, `close`, `next-step` : langues mêlées, `unreadable`, valeurs renommées.
- `lib/cli/` `common`, `identifiers`, `docs`, `adr`, `spec`, `review`, `tdd`, `write-guard`, `relations`, `next-step`, `pointer-use`, `follow-ups` : transmission de la langue, options, messages.
- `types/overview.d.ts` : code `unreadable`, code renommé, `schemaVersion`.
- `templates/en/` : 13 templates.
- Skills `new`, `init`, `plan`, `sign`, `adr`, `write-tests`, `use`, `build`, `review`, `close` : consigne transmise, choix de la langue, valeurs renommées.
- `site/`, `CLAUDE.md` : documentation, annonce de la rupture.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non
Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) se termine par « — sans livrable de code » (forcément « TDD : non ») :
2. <tranche> — AC couverts : AC-3 — TDD : non — sans livrable de code -->
1. Socle : vocabulaires `fr` et `en`, `lib/language.mjs`, `perVocabulary`, tests d'architecture durcis — AC couverts : AC-1, AC-16 — TDD : oui
2. Spec et amendements par langue : `check-spec`, `sign`, titres distingués, espace facultatif, pseudo-langue — AC couverts : AC-1, AC-4, AC-5, AC-6, AC-15 — TDD : oui
3. Templates anglais et test de parité (à couper en deux si la relecture dépasse 15 minutes) — AC couverts : AC-7 — TDD : oui
4. Plan, tranches, gel, réouverture et `set-tdd` par langue — AC couverts : AC-5, AC-6, AC-15 — TDD : oui
5. Revue par langue : points, sections, validation, `set-reviewed` — AC couverts : AC-4, AC-5, AC-6, AC-15 — TDD : oui
6. Bilan, suites, décisions (`atelier move`) et `close-check` par langue — AC couverts : AC-4, AC-5, AC-6, AC-10, AC-15 — TDD : oui
7. ADR par langue : création, liste, acceptation, rejet — AC couverts : AC-4, AC-5, AC-6, AC-11, AC-15 — TDD : oui
8. Garde d'écriture : `language` figé, amendements et ADR anglais protégés — AC couverts : AC-3, AC-18 — TDD : oui
9. Langues mêlées et étape `unreadable` : `list`, `overview`, `follow-ups`, `list --ready`, lots d'EPIC — AC couverts : AC-3, AC-4, AC-5, AC-6, AC-9, AC-15 — TDD : oui
10. `atelier template --language`, langue du projet, `/atelier:new` et `/atelier:init` — AC couverts : AC-2, AC-3, AC-8 — TDD : oui
11. Section Process : rendu, `check-process`, compagnon — AC couverts : AC-19 — TDD : oui
12. Consigne de langue (CLI et skills) et parcours anglais de bout en bout — AC couverts : AC-5, AC-12 — TDD : oui
13. Site, `CLAUDE.md` et annonce de la rupture — AC couverts : AC-17 — TDD : non
14. Valeurs techniques renommées (`work-item`, `work-item-review`, portée de `review-ids`), `schemaVersion` incrémenté, skills, correction des specs du dépôt — AC couverts : AC-13, AC-14 — TDD : oui
15. Intégration de `main` : fusion, ruptures sans conflit, vocabulaire et templates anglais ajoutés, 8 specs closes, site et `CLAUDE.md` — AC couverts : AC-1, AC-5, AC-7, AC-13, AC-14, AC-17 — TDD : non
    - Sans TDD : la phase « tests d'abord » interdirait de résoudre les conflits, et le gel refuserait les lignes de test reprises de `main`.
    - Un commit par sujet : fusion seule (`git show --remerge-diff`), remise au vert, vocabulaire et templates, tests de `main` renommés, 8 specs (un commit chacune, exception RD20), site et `CLAUDE.md`.
    - Provisoire : le dossier de décisions et l'historique restent en français, par un vocabulaire français explicite.
16. Dossier de décisions et historique dans la langue du chantier — AC couverts : AC-4, AC-5, AC-6, AC-9, AC-12, AC-15 — TDD : oui
    - Points de la revue de la tranche 15 à traiter : RD21 (lecture dans la langue du chantier, `DECISIONS_VOCABULARY` et `SLICES_HEADING` retirés) et RD23 (`atelier decisions` refuse un chantier illisible, code 2, avec un test AC-4 et la mention dans `site/reference/commandes.md`).

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Paramètre `vocabulary` oublié, lecture en français sans message : règle d'architecture et pseudo-langue.
- Bilan : annoncer qu'un ADR accepté dont aucun titre de section n'est reconnu (« Context and Problem Statement », par exemple) est signalé par `adr list` et ne peut plus être remplacé ; donner le remède, corriger ses titres à la main.
- Clôture : reprendre les écarts OD26, OD30 et celui de `## Amendements` en brouillon (tranche 8) dans « Livré vs spécifié » du bilan, à la ligne d'AC-6.
- Clôture : reprendre l'écart OD39 (termes écartés de la consigne) à la ligne d'AC-12.
- À relire ligne à ligne : `lib/write-guard.mjs`, `lib/cli/write-guard.mjs`, `parseAmendments`, `versionFacts`.
- Titres proches : `checkSpecParts` compare par préfixe (« Contexte » passerait pour « Context ») : exiger une frontière de mot.
- `test/docs.test.mjs` exige que chaque entrée de `templates/` soit incluse par le site : le limiter aux fichiers `.md` dès la tranche 1.
- Tranche 16 : elle doit rester en TDD et la dernière. La garde de `main` lit `slice: work-item` comme un nombre invalide et refuserait tout code pendant la revue d'ensemble si `tests_commit` était vide.
- Dès la fin de la tranche 16 : les commandes passent par la CLI de la branche (chemin à donner aux sous-agents), mais les hooks restent ceux de `main` : le bandeau et la prochaine étape afficheront une tranche fausse, à ignorer.
- Après la fusion : les chantiers d'autres branches et des compagnons qui portent `slice: chantier` sont `unreadable` jusqu'à correction à la main : annonce au site et au bilan.
- Avant la fusion de la PR : la version annoncée sur le site (0.49) doit être celle que donne `/atelier:close minor`, avec la recette de la skill de la branche et sa CLI ; `atelier check-merge` reste rouge en CI jusqu'à la clôture ; `main` ne doit pas avoir ramené de spec à `slice: chantier`.
- Clôture : `ATELIER_USER` doit être réglé par l'utilisateur dans l'environnement cloud (ADR 0065) ; l'agent ne propose pas de nom.
- Tranche 15, ruptures sans conflit déjà vues : `configFileLabel` importé de `spec.mjs` par `cli/version-bump.mjs` ; `pluginRoot`, `reserveNumber` et `requireUserName` dans `cli/adr.mjs` ; vocabulaire à transmettre à `postponedPoints`, `waitingPoints` et `sliceCriteria` ; `gitUserName` et le test de `unknown` à retirer. Lancer la suite juste après la fusion.
- Tranche 15, à relire ligne à ligne : `review-points-validation.mjs`, `write-guard.mjs`, `slices.mjs`, `cli/adr.mjs`.
- Ne pas refusionner `main` entre le gel et la validation de la tranche 16.
- Clôture : reprendre à la ligne d'AC-6 l'écart des titres français « Preuves ponctuelles » et « Contestation de » laissés dans un document anglais, que rien ne signale ; y ajouter OD44 (ligne d'OB hors forme et en français, omise du dossier de décisions).
- Un module qui dépasse 400 lignes se scinde.
