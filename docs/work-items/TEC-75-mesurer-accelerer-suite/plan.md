# Plan : TEC-75 Mesurer et accélérer la suite de tests

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Mesurer d'abord, avec un script durable (`scripts/measure-tests.mjs`) : chaque fichier de test lancé seul, en série, avec `--import ./scripts/git-test-env.mjs` ; `git` comptés par `GIT_TRACE2_EVENT` (un fichier par processus, sous-commande lue dans `cmd_name`), séparés entre ceux des tests et ceux de la CLI (sous-dossier `cli/`) ; `node` comptés par un module préchargé par `NODE_OPTIONS=--import=<URL file://>`. Un mode `--suite` lance 3 `npm test` et donne la médiane et les conditions de mesure : le même outil sert à l'AC-2, à l'AC-5, au lot 7 et à la clôture d'EPIC-55.

Puis arrêt : `/atelier:amend` fixe le seuil de l'AC-5 d'après la mesure de départ, et règle les manques relevés à la conception (voir Risques).

Ensuite, dépôts modèles : `helpers-templates.mjs` garde un modèle par clé et par processus de test, créé à la première demande, copié par `fs.cpSync` (aucun processus, copie autonome par construction). `git clone --no-hardlinks` est écarté : il ajoute un remote `origin` qui casse les tests compagnon, et n'économise que 2 processus.

Le vrai rendement attendu est la mesure : environ 720 `git` en moins pour quelques secondes à quelques dizaines de secondes sur 269 s ; la répartition tests / CLI décide du lot 7 et du REF « moins de git par commande ».

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `scripts/measure-tests.mjs` (nouveau) : lanceur, compte des processus, tableau par fichier, totaux, mode `--suite`.
- `scripts/measure-tests-node-counter.mjs` (nouveau) : préchargé par `NODE_OPTIONS`, écrit un fichier par processus `node` (pid plus aléa) et redirige `GIT_TRACE2_EVENT` vers `cli/` dans le processus de `bin/atelier`.
- `package.json` (racine) : script npm `measure:tests`.
- `CLAUDE.md` : ligne dans les Commandes.
- `plugins/atelier/test/helpers-templates.mjs` (nouveau) : `copyOfTemplate(key, build, directory)`, sans import de `helpers.mjs`.
- `plugins/atelier/test/helpers.mjs` : `makeRepository` copie un modèle par `defaultBranch` ; signatures inchangées ; `makeWorkItemsRepository` et `makeSlicedRepository` en profitent sans changer.
- `plugins/atelier/test/helpers-companion.mjs` : `clientRepository` copie un modèle, remotes ajoutés après la copie.
- `plugins/atelier/test/helpers.test.mjs` : test de l'AC-4 par les vrais utilitaires.
- Rien dans `lib/` ni `bin/`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Script de mesure et mesure de départ : script, compteur, script npm, ligne de `CLAUDE.md` ; mesure sur les tests inchangés (commit noté), consignée dans `decisions.md` du chantier : médiane de 3 `npm test`, conditions, classements, `git` côté tests et côté CLI, nombre d'`init`, part de la création des dépôts. Puis arrêt : `/atelier:amend` avant toute ligne de la tranche 2 — AC couverts : AC-1, AC-2 — TDD : non
2. Maintenance, puis dépôts modèles sous condition (amendement du 2026-12-07) : `maintenance.auto false` dans `scripts/git-test-env.gitconfig`, puis mesure par fichier (comptes seuls, machine au repos non requise), consignée dans `decisions.md` ; puis `helpers-templates.mjs`, `makeRepository` et `clientRepository` sur modèles, test de l'AC-4 dans `helpers.test.mjs`, retouches de tests éventuelles listées avec leur raison, et nouvelle mesure par fichier : modèles gardés si au moins 1 400 `git` des tests de moins (amendement du 2026-12-07, 1 500 auparavant) que la mesure après la maintenance, sinon retirés (AC-3 et AC-4 sans objet) ; AC-3 vérifié par fichier (baisse des `git` des tests au moins 3 fois la baisse des `init`) — AC couverts : AC-3, AC-4, AC-6 — TDD : non
3. Mesure finale, sans code : conditions de l'AC-2 vérifiées (sinon AC-2 refait), médiane et script, comparaison à l'AC-2 et au seuil, CI verte Linux et Windows, `git diff main... --stat -- plugins/atelier/test/` et nombre de tests ; seuil manqué : arrêt, amendement ou tranche ajoutée, sans forcer — AC couverts : AC-5, AC-6 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Gain noyé dans le bruit (261 à 300 s pour la référence) : mesurer machine au repos ; à l'amendement, critère principal sur le nombre de `git` côté tests (constant d'un lancement à l'autre), durée en critère secondaire.
- Indépendance des copies : relue ligne à ligne ; ni `clone`, ni lien, ni `alternates` ; clé = `defaultBranch` ; rien de propre au test dans le cache.
- Copies au même `HEAD` : un test qui compare des `HEAD` entre dépôts changerait de sens ; suite complète et revue de toute retouche.
- Informations de stat de l'index périmées après la copie : la porcelaine rafraîchit l'index ; la CLI n'utilise ni `diff-files` ni `diff-index`.
- Coût de `cpSync` sous Windows (antivirus) : retirer les `hooks/*.sample` du modèle seulement si la mesure le montre.
- `fs.cpSync` stable depuis Node 22.3 seulement : la CI prend la dernière 22.
- La revue de la tranche 1 qui fait corriger le script impose de refaire la mesure (environ 15 min de médiane, 20 à 40 min en série).
- Conflits sur `helpers.mjs` : `git diff main...<branches ouvertes> -- plugins/atelier/test/helpers*.mjs` avant la tranche 2.
- À porter par l'amendement de l'arrêt : retrait de `companionRepository` du périmètre ; critère vérifiable de l'AC-3 (baisse des `git` côté tests au moins 3 fois la baisse des `init`, par fichier) ; seuil de l'AC-5 sur la médiane plus une baisse chiffrée du total de `git` ; pas de montée de version, justifiée ; mesures consignées en route dans `decisions.md` du chantier, reprises au bilan.
- Levier hors périmètre à décider après la tranche 1 : les `rev-parse` de `writeWorkItem` et `pointTo`, qu'une lecture de `.git/HEAD` remplacerait.
