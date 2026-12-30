# Bilan : TEC-75 Mesurer et accélérer la suite de tests

## 1. Résumé
Lot 2 d'EPIC-55. Un script durable (`npm run measure:tests`) mesure la suite par fichier (durée, `git` des tests, `git` de la CLI, `node`) et en médiane de 3 `npm test`. Deux leviers sont appliqués : `maintenance.auto false` pour les dépôts de test, et des dépôts modèles copiés par `fs.cpSync`. Résultat : `git` des tests de 10 038 à 6 518 (−35 %), médiane de 123 à 113 s. Ce gain de durée est de l'ordre du bruit. Constat principal : la CLI (9 478 `git`) pèse désormais plus que les tests ; c'est le levier du lot 7.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | script lancé sur la suite : sortie par fichier et totaux dans `measure-baseline.json`, `measure-after-maintenance.json`, `measure-after-templates.json`, `measure-final.json` (sorties `--json` brutes) |
| AC-2 | livré | mesure de départ, `decisions.md` (2026-12-07, « mesure de départ ») : médiane 123 s (130, 122, 123), commit `03ea450`, Node v22.23.1, git 2.45.1.windows.1, Windows_NT 10.0.26300, 12 cœurs, machine au repos ; classements des fichiers les plus lents et des plus gros lanceurs |
| AC-3 | livré | vérifié en revue (tranche 2) et par fichier : `init` de 682 à 202 ; dans chaque fichier, la baisse des `git` des tests est au moins 3 fois celle des `init`, sauf `helpers.test.mjs`, qui gagne des `git` par le test de l'AC-4 |
| AC-4 | livré | `helpers.test.mjs` : « copies of a template repository start clean on the same HEAD and stay independent » `[TEC-75 AC-4]` |
| AC-5 | livré | mesure finale, `decisions.md` (2026-12-07, « mesure finale ») : 6 518 `git` des tests (seuil 6 550), médiane 113 s (118, 113, 108 ; seuil 115 s), mêmes conditions que l'AC-2 (commit `8cf9b53`), CI verte sous Linux et Windows, Node 22 et 24 (run 47908331155 sur `ae78939`) |
| AC-6 | livré | `git diff main... --stat -- plugins/atelier/test/` : seul `helpers.test.mjs` (test de l'AC-4) parmi les `*.test.mjs` ; 1 076 tests au départ, 1 077 à la fin |

Écarts à la spec signée, tous par amendement :
- Premier amendement, après la mesure de départ : référence ramenée de 269 à 123 s, `maintenance.auto false` en premier levier, `companionRepository` hors périmètre, dépôts modèles sous condition de gain.
- Second amendement : seuil de garde des modèles abaissé de 1 500 à 1 400 `git`, et seuil de l'AC-5 relevé de 6 500 à 6 550. La mesure donnait 1 418 `git` de moins pour un coût bien plus bas que prévu. Déplacement de cible assumé après le résultat, sur décision d'Opack. L'amendement dit « 28 lignes » ; le code en compte 27 (`decisions.md`, corrigé en revue, RD11).

Mesures, de la référence à la fin (par fichier, en série ; durées en médiane de `npm test`) :

| Mesure | `git` des tests | `git` de la CLI | `node` | `init` | Médiane |
|---|---|---|---|---|---|
| Départ (`03ea450`) | 10 038 | 9 522 | 1 141 | 682 | 123 s |
| Après `maintenance.auto false` | 7 934 | 9 478 | 1 141 | 682 | non comparable (machine chargée) |
| Après dépôts modèles | 6 516 | 9 478 | 1 141 | 202 | non comparable (machine chargée) |
| Fin (`8cf9b53`) | 6 518 | 9 478 | 1 141 | 202 | 113 s |

## 3. Choix techniques
- Mesure par `GIT_TRACE2_EVENT` (un fichier par processus `git`) et par un module préchargé par `NODE_OPTIONS` (un fichier par processus `node`) ; les `git` lancés sous `bin/atelier` sont rangés à part, pour séparer tests et CLI.
- Mode `--suite` qui lance `npm test` lui-même par le shell : la médiane mesure exactement la commande de référence.
- `maintenance.auto false` seul, sans `gc.auto 0`, qui ne supprime pas le processus `git maintenance run --auto`.
- Copie des modèles par `fs.cpSync` : aucun processus, copie autonome par construction (ni `clone --shared`, ni `alternates`).
- Un modèle par clé et par processus de test, créé à la première demande : `repository:<defaultBranch>` pour `makeRepository`, `client` pour `clientRepository` ; supprimé à `process.on('exit')`.
- Pas de montée de version du plugin : aucun fichier livré de `plugins/atelier/` hors `test/` ne change.

## 4. Éléments de code principaux
- `scripts/measure-tests.mjs` : lanceur de la mesure, par fichier (`--json` pour la sortie brute) ou en médiane (`--suite`) ; à lire en premier pour toute mesure future.
- `scripts/measure-tests-node-counter.mjs` : compteur `node` préchargé, qui redirige les traces `git` de `bin/atelier` vers `cli/`.
- `plugins/atelier/test/helpers-templates.mjs` : `copyOfTemplate(key, build, directory)`, le cache de modèles.
- `plugins/atelier/test/helpers.mjs` (`makeRepository`) et `plugins/atelier/test/helpers-companion.mjs` (`clientRepository`) : copient un modèle, signatures inchangées.
- `scripts/git-test-env.gitconfig` : `maintenance.auto false`.

## 5. Pistes écartées
- `git clone --no-hardlinks` pour copier les modèles : ajoute un remote `origin` qui casse les tests compagnon, pour 2 processus économisés.
- Modèle pour `companionRepository` : son unique commit dépend des arguments du test, le modèle n'y gagnerait qu'un processus.
- Scission de `test/helpers.mjs` prévue au plan d'EPIC-55 : 311 lignes, sous la limite ; un nouveau fichier suffit (SD7, consigné dans `EPIC-55/decisions.md`).
- Retirer les modèles comme le voulait le seuil de 1 500 `git` : le coût réel (27 lignes, aucun test existant touché) ne justifiait plus le seuil.
- TDD pour l'AC-4 : le gel des `testPaths` bloquerait l'implémentation, qui vit sous `test/`, et l'invariant était déjà vrai avec l'ancien code.
- Mesurer le gain en CI : durées des jobs Windows de 6 à 9 min avant comme après, trop bruitées.

## 6. Dette assumée
- Le script de mesure n'a pas de test (SD8) : il est relancé et relu au lot 7 et à la clôture d'EPIC-55.
- Sa séparation tests / CLI suppose `bin/atelier` lancé dans son propre processus : faussée au lot 7, limite consignée dans `EPIC-55/decisions.md` (RD19).
- Un modèle à moitié construit reste dans le dossier temporaire si sa construction échoue (RD12, exception acceptée) : cas limité à une suite déjà en échec.
- Le gain de durée (−10 s) n'est pas acquis : il est de l'ordre de la dispersion entre lancements (8 à 10 s). Seul le gain en comptes l'est.
- Les mesures ont été prises machine au repos ; la marge sous charge, enjeu du §2 de la spec, n'a pas été mesurée (voir F3).
- La ligne de `CLAUDE.md` sur `measure:tests` cite « EPIC-55 : lots 2 et 7, clôture » : à revoir à la clôture d'EPIC-55.

## 7. Suites
- F1 : réduire les `rev-parse` des utilitaires de test (`writeWorkItem`, `pointTo`, environ 1 842 `git`, première sous-commande des tests après ce chantier), par exemple en lisant `.git/HEAD` : à ouvrir en TEC ou à rattacher au lot 7 d'EPIC-55 (RD18).
- F2 : `check-plan` accepte une tranche « sans code » que `atelier set-reviewed` refuse comme tranche vide ; à corriger dans atelier, en acceptant une tranche de mesure ou de documents déclarée au plan, ou en la refusant dès le plan (`decisions.md`, passage à la revue du chantier fait à la main).
  - faite le 2026-12-30 : réglée par TEC-64 : une tranche déclarée au plan « — sans livrable de code » est acceptée par set-reviewed dès qu'un document du dossier du chantier est commité.
- F3 : mesurer la marge sous charge au lot 7 d'EPIC-55 : un `npm test` a pris 314 s pendant la revue du chantier, machine non au repos, au-dessus des 300 s de `checkTimeoutSeconds`.

## 8. Verdict de revue
Revues de tranche : tranche 1 en 3 revues, tranche 2 en 2, tranche 3 en 3 ; revue du chantier en 1 revue (commit revu 287f8d2, revue enregistrée au commit 440482c). Aucun point bloquant sur tout le chantier.

| Point | Traitement |
|---|---|
| RD1 | exception acceptée (Opack) : commit 6f186a5 d'une décision d'EPIC-55 sous l'identifiant du parent |
| RD2 | corrigé (ce26587) : `measure-baseline.json` |
| RD3 | corrigé (ce26587) : constats chiffrés tirés des données |
| RD4 | spec amendée (4fdd71d) : référence 123 s, maintenance en premier levier, modèles sous condition, seuils de l'AC-5 |
| RD5 | corrigé (c375cd4) : conditions de mesure en mode par fichier |
| RD6 | corrigé (c375cd4) : fragilités du script |
| RD7 | corrigé (1c43cc0) : estimation présentée comme ordre de grandeur |
| RD8 | corrigé (1c43cc0) : mesure de départ gardée, justification écrite |
| RD9 | corrigé (ac7d903) : test de l'AC-4 sur l'état complet du modèle |
| RD10 | sans objet : `main` non fusionnée depuis la mesure de départ |
| RD11 | corrigé (bfc79e0) ; commit unique 36f38cc : exception acceptée (Opack) |
| RD12 | exception acceptée (Opack) : modèle à moitié construit si `build` échoue |
| RD13 | corrigé (1274930) : gain de durée non acquis, dit |
| RD14 | corrigé (1274930) : durées de CI trop bruitées, dit |
| RD15 | corrigé (ced0a9b) : comptes de la CLI datés et attribués |
| RD16 | corrigé (ced0a9b) : fermeture de RD10 |
| RD17 | corrigé (440482c) : conséquences de la mesure consignées dans `EPIC-55/decisions.md` |
| RD18 | reporté : suite F1 |
| RD19 | corrigé (440482c) : limite du script consignée dans `EPIC-55/decisions.md` |
| RD20 | exception acceptée (Opack) : commit 440482c sous l'identifiant EPIC-55 |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-08
