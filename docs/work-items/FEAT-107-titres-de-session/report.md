# Bilan : FEAT-107 Titres de session configurables

## 1. Résumé
Avant chaque prompt, atelier donne à la conversation un titre calculé à partir du chantier actif et d'un format choisi par l'utilisateur (option `session_title_format`, par défaut `{?[E{epic}{? L{lot}}] }{id} {progress} · {title}`). Hors session de Projet, le titre est posé par `sessionTitle`, sans écraser un `/rename`. En session de Projet, l'agent reçoit le titre attendu sous forme de contexte. `atelier title` permet d'essayer un format.

État final : les 19 critères sont tenus. 2333 tests sont verts. Le titre a été éprouvé dans Claude Code 2.1.347, sauf `{lot}`, qui n'a pas été observé en vrai. Deux ADR ont été acceptés (0031, 0032). La version passe à 0.36.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : `[E55 L6] TEC-80 2/4 · …`, comparaison exacte de l'identifiant dans la cellule | tenu | `title-command.test.mjs` (leurre `FEAT-200`), `title-hook.test.mjs` (titre posé par le hook) |
| AC-2 : groupe du lot supprimé, pas de crochets sans EPIC | tenu | `title-command.test.mjs` |
| AC-3 : chaque placeholder, vide quand la donnée manque | tenu | `title.test.mjs`, `title-command.test.mjs` |
| AC-4 : mots de `{step}`, `{progress}` hors tranche numérotée, `5/4` | tenu | `title.test.mjs` |
| AC-5 : groupes imbriqués, valeur faite d'espaces, espaces du résultat | tenu | `title.test.mjs` |
| AC-6 : format invalide, erreur qui nomme le fautif | tenu | `title.test.mjs`, `title-command.test.mjs` |
| AC-7 : `atelier title`, option, argument, `off`, cas silencieux en code 0 | tenu | `title-command.test.mjs`, `title.test.mjs` (`isOff`) |
| AC-8 : `sessionTitle` quand `session_title` est vide | tenu | `title-hook.test.mjs` |
| AC-9 : `/rename` respecté, différence d'espaces seule | tenu | `title-hook.test.mjs`, `title.test.mjs` |
| AC-10 : première prise en main malgré un titre existant (SB1) | tenu | `title-hook.test.mjs` |
| AC-11 : session de Projet, `additionalContext` seulement au changement | tenu | `title-hook.test.mjs`, `title.test.mjs` |
| AC-12 : sans `CLAUDE_CODE_ENTRYPOINT` ou autre valeur, comportement hors Projet | tenu | `title-hook.test.mjs` |
| AC-13 : cas silencieux du hook | tenu | `title-hook.test.mjs` |
| AC-14 : `systemMessage` une fois par épisode d'erreur | tenu | `title-hook.test.mjs`, `title.test.mjs` |
| AC-15 : erreur inattendue, code 0 sans sortie | tenu | `title-hook.test.mjs` |
| AC-16 : état borné à 50 sessions, rangé dans `.atelier/`, compagnon compris | tenu | `title-hook.test.mjs`, `title.test.mjs` |
| AC-17 : option dans `plugin.json`, entrée `UserPromptSubmit`, `claude plugin validate` | tenu | `title-command.test.mjs`, `title-hook.test.mjs` ; commande passée à la revue |
| AC-18 : pages de configuration et des limites | tenu | relecture aux revues des tranches 5 et 6 et du chantier, `npm run build` dans `site/` |
| AC-19 : `atelier hook-title` sous 300 ms | tenu | mesure, médiane de 10 après une exécution de chauffe. Linux (conteneur cloud, Node 22.23.5) : 121 ms hors Projet, 145 ms en session de Projet, 141 ms avec un EPIC actif, 71 ms dans un dépôt sans atelier. Windows (poste de l'utilisateur, Node 22.23.1), mesure indicative : 219 ms |

Écarts par rapport à la spec :
- Les tranches 5 et 6 ont été inversées : le site est passé avant `{lot}`, parce que FEAT-108 n'était pas encore fusionné.
- AC-14 a été amendé pour dire « une fois par épisode d'erreur » au lieu de « une fois par session » (OD21).
- L'essai réel n'a pas pu observer `{lot}`, faute d'enfant d'EPIC actif sous la main. La page des limites le dit.

## 3. Choix techniques
- ADR 0031 : le format du titre de session est un contrat stable. Ses noms anglais ne sont jamais traduits, et il n'accepte que des ajouts.
- ADR 0032 : un réglage de l'utilisateur va dans les options du plugin, un réglage du projet dans `.claude/atelier.json`. Exception : un réglage que la CLI lit à chaque appel va dans une variable d'environnement (`ATELIER_LANG`).
- Le titre et le hook s'appuient sur un calcul d'état allégé (`activeState` de `lib/cli/next-step.mjs`), qui ne construit l'index de toutes les branches que pour un EPIC actif. `atelier status` complet coûtait 170 à 210 ms.
- Les mots de `{step}` se dérivent de `nextCommand` : aucun nouveau classement des phases.
- La seule source du format par défaut dans la CLI est `plugin.json`.
- La session de Projet est détectée par `CLAUDE_CODE_ENTRYPOINT=remote_projects`, une variable non documentée. Sans elle, le hook retombe sur `sessionTitle`.
- L'état local est rangé dans `.atelier/session-titles.json`. Il garde une entrée `{ title, warned }` par session, ordonnée par écriture. Il est écrit de façon atomique et relu juste avant l'écriture.
- `{lot}` se lit dans le plan de l'EPIC parent de l'arbre courant, modifications non commitées comprises, par les lecteurs de FEAT-108 (`readLotsTable`, `lotCiting`). Si plusieurs lignes citent le chantier, la première l'emporte.

## 4. Éléments de code principaux
- `plugins/atelier/lib/title.mjs` (pur) porte toute la logique :
  - `parseFormat` et `formatError` : grammaire du format ;
  - `renderTitle` : rendu, puis `normalizeTitle` ;
  - `stepWord` et `titleSummary` : passage de l'état au résumé ;
  - `epicIdOf` ;
  - `isOff` ;
  - `titleHookAnswer` : décision du hook (écrire, injecter, prévenir, rien) ;
  - `shouldWriteTitle` et `rememberTitle` : état borné à 50 sessions.
- `plugins/atelier/lib/cli/title.mjs` : la commande `atelier title`. Elle lit l'option ou l'argument (`resolveFormat`), calcule les faits du chantier actif (`activeTitleFacts`) et le lot (`lotOf`).
- `plugins/atelier/lib/cli/title-hook.mjs` : l'entrée `atelier hook-title`. Elle lit l'entrée standard, l'option et `CLAUDE_CODE_ENTRYPOINT`, puis lit et écrit l'état local.
- `plugins/atelier/lib/epic-lots.mjs` : `lotOrderOf`, l'ordre du lot qui cite le chantier.
- `plugins/atelier/lib/cli/next-step.mjs` : `activeState`, partagé par `status`, `readStatus` (autopilot) et `title`.
- `plugins/atelier/hooks/hooks.json` (entrée `UserPromptSubmit`) et `plugins/atelier/.claude-plugin/plugin.json` (option `session_title_format`).
- `site/reference/configuration.md` (section « Titre de session ») et `site/reference/limites.md`.

## 5. Pistes écartées
- Réutiliser `commandStatus` pour le titre : 170 à 210 ms, le budget ne tenait pas sous Windows.
- Rendre à la fois `sessionTitle` et `additionalContext` en session de Projet : doublon. Demander un réglage à l'utilisateur pour la détecter : bruit.
- Mettre la colonne « Chantier » du plan d'EPIC dans FEAT-107 : périmètre mêlé, elle est passée dans FEAT-108.
- Un lecteur provisoire du tableau des lots en tranche 1 : il aurait fait une double lecture du tableau.
- Lire le plan de l'EPIC dans git : contraire à la règle de l'arbre courant, et plus coûteux.
- Traduire les noms des placeholders, ou permettre des alias : voir l'ADR 0031.
- Mettre le format dans `.claude/atelier.json`, ou dans les deux endroits avec priorité à l'utilisateur : voir l'ADR 0032.
- Tolérer un préfixe tronqué de `sessionTitle` : règle pour un cas non observé (titres de moins de 100 caractères).
- Joindre plusieurs arguments de `atelier title` : la commande devinerait l'intention, donc erreur qui demande des guillemets.
- Prévenir une seule fois par session au sens strict : un ou deux avertissements selon l'étape. Remplacé par un avertissement par épisode d'erreur.
- OD8 : éviter l'index des branches pour un enfant d'EPIC. La base du parent change `{step}`, et la mesure tient le budget.

## 6. Dette assumée
- La détection d'une session de Projet repose sur une variable non documentée. Si elle disparaît, les fils de Projet perdent le renommage automatique, sans rien casser.
- En session de Projet :
  - un fil renommé à la main n'est protégé que par le jugement de l'agent ;
  - un titre que l'agent n'applique pas n'est pas redemandé avant le prochain changement.
- Perdre l'état local (suppression, sortie des 50 sessions) fait reprendre un titre donné par `/rename`. Deux hooks concurrents peuvent aussi perdre une entrée (rare).
- `CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT` n'est pas visible des commandes que l'agent lance par l'outil Bash (OD12) : une skill doit passer le format en argument. C'est documenté.
- Un pointeur avec avertissement rend le hook muet, alors que `atelier title` affiche le titre (OD14).
- Un lot inscrit sur une autre branche non fusionnée ne s'affiche pas, puisque le plan est lu dans l'arbre courant.
- Les mots de `{step}` (dont `bilan`, parmi des mots anglais) restent en français et en dur. Leur traduction relève de FEAT-63.
- La spec et `decisions.md` citent l'ADR 0025, remplacé par l'ADR 0041 (même règle).
- Le format n'accepte aucune accolade littérale.

## 7. Suites
- F1 : observer `{lot}` dans une vraie session (enfant d'EPIC actif cité dans le plan de son EPIC), puis retirer de `site/reference/limites.md` la phrase qui le dit non observé.
- F2 : le message de format invalide du hook renvoie à `/plugin configure atelier`, absent d'Orca et des sessions cloud. Il faut renvoyer aussi au réglage par `pluginConfigs`.
- F3 : à la prochaine réouverture de `plugins/atelier/test/title.test.mjs` (391 lignes, à scinder au prochain ajout), corriger la faute d'accord du nom du test de `isOff` (« quelle que soit la casse et les espaces »).
- F4 : le plugin installé par le script d'installation de l'environnement cloud (0.32.1) est en retard sur `main`. Le script doit suivre la version de `main` (ADR 0008).
  - écartée le 2026-12-15 : le script réinstalle bien le plugin de main ; le retard venait d'un conteneur créé avant les fusions suivantes, couvert par l'ADR 0008
- F5 : `atelier adr accept` signe l'acceptation dans `decisions.md` avec le nom de l'utilisateur git. Dans un conteneur cloud, ce nom est celui de l'agent (« acceptée par Claude »), pas celui de la personne qui a accepté. Corrigé à la main pour les ADR 0031 et 0032 de ce chantier. La signature doit venir de la personne qui décide.

## 8. Verdict de revue
Revues de tranche :
- Tranche 1 : revue 1, RD1 et RD2 ; revue 2, aucun point.
- Tranche 2 : revue 1, RD3 et RD4.
- Tranche 3 : revue 1, RD5 et RD6 ; revue 2, aucun point.
- Tranche 4 : revue 1, RD7 et RD8 ; revue 2, RD9.
- Tranche 5 : revue 1, RD10 à RD16 ; revue 2, aucun point.
- Tranche 6 : revue 1, RD16 repris, RD17 et RD18 ; revue 2, aucun point.

Revue du chantier :
- Revue 1 : RB1, puis RD19 à RD25.
- Revue 2 (ee3e070) : aucun point.

| Point | Traitement |
|---|---|
| RB1. `commandTitle` lance le binaire, contre l'ADR 0033 | test ajouté (470b0a9) : helper passé à `atelierWithEnv`, assertions inchangées |
| RD1. `{slice}` et `{slices}` remplis pour un chantier clos | corrigé (6129a47, test 0f6cedb) |
| RD2. Donnée absente de l'AC-3 non testée pour `{id}` et `{progress}` | test ajouté (0f6cedb) |
| RD3. Statut par défaut recalculé au lieu de `specStatus` | exception acceptée (Didier) : seul un `status:` vide diffère, et la CLI n'en écrit jamais |
| RD4. Branche d'erreur morte dans `commandTitle` | corrigé (651a88f) |
| RD5. Décision du hook hors du module pur | corrigé (5ee5405) : `titleHookAnswer` |
| RD6. `OPTION_VARIABLE` exporté sans import | corrigé (38318bb) |
| RD7. Titre vide testé en double, `warned` jamais effacé | corrigé (c8f6e44, test addc2a5) |
| RD8. AC-14 « une fois par session » contre le code | spec amendée (4070634) |
| RD9. `plan.md` en retard sur AC-14 | corrigé (4d4b644) |
| RD10. Avertissement décrit « une seule fois » | corrigé (f9635e6) |
| RD11. Perte de l'état local non documentée | corrigé (f9635e6) |
| RD12. « Format vide » ambigu | corrigé (f9635e6) |
| RD13. Exemples `[E55 L6]` dans le plan | corrigé (9eb82c8) : chantier fictif `[E7 L3]` |
| RD14. Phrase de version mal construite | corrigé (f9635e6) |
| RD15. Aucun réglage sans `/plugin` | corrigé (f9635e6) : renvoi à `pluginConfigs` |
| RD16. Aucun essai réel dans Claude Code | corrigé (052b56a) : essai avec la 2.1.347, `{lot}` non observé et dit tel quel (suite F1) |
| RD17. Règle « quel parent est l'EPIC » écrite deux fois | corrigé (7b2b5ec) : `epicIdOf` partagé |
| RD18. Trace de l'overfit-checker absente | corrigé (023173f) |
| RD19. Description de `hooks.json` sans le titre | corrigé (7494bbf) |
| RD20. Commentaire « warns once » faux | corrigé (7494bbf) |
| RD21. Normalisation des espaces écrite deux fois | corrigé (7494bbf) |
| RD22. `isOff` dans `lib/cli/` | corrigé (7494bbf, test 470b0a9) |
| RD23. En-tête et noms de tests périmés | test ajouté (470b0a9) : noms alignés, assertions inchangées |
| RD24. ADR 0031 tranche la langue des valeurs | corrigé (e7ef215) |
| RD25. Mesure Windows d'AC-19 non faite | corrigé (5edb8c8) : 219 ms |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-15
