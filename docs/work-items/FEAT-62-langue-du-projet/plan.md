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

## Risques et points d'attention
<!-- - risque : parade -->
- Paramètre `vocabulary` oublié, lecture en français sans message : règle d'architecture et pseudo-langue.
- Tranche 13 et bilan : annoncer qu'un ADR accepté dont aucun titre de section n'est reconnu (« Context and Problem Statement », par exemple) est signalé par `adr list` et ne peut plus être remplacé ; donner le remède, corriger ses titres à la main.
- Tranche 12 : des textes affichés en français se servent aussi de `VOCABULARY` (`NO_BRANCH`, `companionTargetRefusal`, `closeRefusal`, `formatCloseProblems`, le mot « ADR » de `write-guard.mjs`) : à prévoir dans le test qui l'interdit. `decisionEntry` contient des morceaux de phrase écrits par la seule CLI : les écarter de la consigne de langue.
- Clôture : reprendre les écarts OD26, OD30 et celui de `## Amendements` en brouillon (tranche 8) dans « Livré vs spécifié » du bilan, à la ligne d'AC-6.
- `VOCABULARY` passé explicitement en attendant la conversion d'un module (tranches 2 à 9) : un test ajouté à la tranche 12 l'interdit dans `lib/`, valeurs par défaut de `parseAmendments` et `appendAmendmentEntry` et `REQUIRED_SECTIONS` comprises.
- Tranche 13 : ajouter `language` aux champs figés (`site/reference/configuration.md`, tableau de la garde ; `site/cycle/signature.md`) et dire que la section d'amendements s'appelle `## Amendments` en anglais (aussi `site/cycle/amendement.md`).
- Tranche 13 : décrire les sorties ajoutées en tranche 9 : étape `unreadable` et sa cause (`list --json`, `overview --json`), `workItem.unreadable` et `languageProblem` (`status --json`), arrêt `unreadable` de l'autopilot (`site/agent/autopilot.md`, `site/reference/commandes.md`), signalements de `follow-ups` et `list --ready`, fin de tour. Pour un chantier illisible, `status --json` ne lit pas la revue (`reviewState` vaut `none`).
- Tranche 13 : décrire `atelier template` (`site/reference/commandes.md`) : `--language <fr|en>`, réservé aux specs ; tout autre argument refusé ; langue de chaque template (spec et `process` : projet ; les autres : chantier actif, sinon projet) ; refus d'une langue inconnue, en code 1 par `template` et `check-process` si elle vient de la configuration, en code 2 par `template` si elle vient du chantier actif.
- Tranche 11 : le démarrage de session en compagnon injecte la section Process en français même si la langue de la configuration est inconnue ; choisir ce qu'il en fait, sans repli.
- Tranche 11 : `/atelier:init` sur un projet déjà installé ajoute les lignes manquantes sans retirer les autres ; après un changement de langue, la section mêlerait les deux au lieu d'être régénérée (SD5).
- Tranche 11 : `init` présente `language` comme la langue des documents des nouveaux chantiers ; y ajouter la section Process.
- Tranche 11, RD14 : déplacer à l'identique dans `companion-language.test.mjs` le test du démarrage de session de `templates-command.test.mjs`, avec `clientOf` et `configurationOf` dans `helpers-companion.mjs`.
- Tranche 13 : le site décrit le point de départ de `new-tests` avec le seul mot-clé « gel quitté ».
- Tranche 13 : dire au site que `new-tests` et `review-ids --json` refusent une langue inconnue en code 2 par un message, sans objet JSON (OD19) ; y décrire aussi `scope` de `review-ids`, donné en français seulement.
- Tranche 12 : `WORK_ITEM_REVIEW` (`lib/slices.mjs`) tire `chantier` du vocabulaire français jusqu'à la tranche 14 ; prévoir une exception au test qui interdit `VOCABULARY`.
- Tranche 14 : le sujet de commit proposé après la revue du chantier (« review chantier ») reprend la valeur d'en-tête, même en anglais.
- À relire ligne à ligne : `lib/write-guard.mjs`, `lib/cli/write-guard.mjs`, `parseAmendments`, `versionFacts`.
- Titres proches : `checkSpecParts` compare par préfixe (« Contexte » passerait pour « Context ») : exiger une frontière de mot.
- `test/docs.test.mjs` exige que chaque entrée de `templates/` soit incluse par le site : le limiter aux fichiers `.md` dès la tranche 1.
- Tranche 14, TDD : elle doit rester en TDD et la dernière. La garde de `main` lit `slice: work-item` comme un nombre invalide et refuserait tout code pendant la revue d'ensemble si `tests_commit` était vide.
- Tranche 14, sessions : les commandes passent par la CLI de la branche (chemin à donner aux sous-agents), mais les hooks restent ceux de `main` : le bandeau et la prochaine étape afficheront une tranche fausse, à ignorer.
- Tranche 14, tests : environ 70 lignes posent `slice: 'chantier'` ; rouvrir les tests avec cette raison.
- Tranche 14, commits : un commit par chantier corrigé, que `atelier check-commits` signalera ; une exception acceptée unique dans `review.md`.
- Après la fusion : les chantiers d'autres branches et des compagnons qui portent `slice: chantier` sont `unreadable` jusqu'à correction à la main : annonce au site et au bilan.
- Tranche 14, clôture d'un EPIC : un enfant illisible ne doit pas la faire planter (`childReviewsOf`, `lib/close.mjs`).
- Tranche 14, chantier illisible : `unreadableCause`, `unreadableText` et le type `key: 'language'` d'`overview.d.ts` ne connaissent que `language` ; les généraliser à `slice`.
- Tranche 14, tests d'OD32 et OD33 : fin de tour d'un chantier illisible en « tests d'abord » (aucun contrôle lancé) ; `atelier title` quand le chantier actif ou son EPIC est illisible ; segment « illisible » du bandeau.
- Performance : `npm run measure:tests` avant la tranche 1 et après la tranche 14.
- Un module qui dépasse 400 lignes se scinde.
