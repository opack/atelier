# Plan : FIX-54 Livrables d'un SPIKE perdus faute de fusion

## Approche
La base d'un SPIKE (merge-base avec `baseRefOf`) et son diff net se calculent dans `lib/cli/integration.mjs`, partagé par `cli/close`, `cli/review` et `cli/tdd` sans cycle d'import. La règle de livraison est pure, dans `lib/close.mjs` : `closeProblems` reçoit la livraison du SPIKE (fichiers du diff net, base, erreur, branche) et refuse code, tests et autres fichiers hors du dossier du chantier et du dossier des ADR. Le dossier des ADR se lit en un seul endroit dans la configuration (`decisionsDir`, `adrDir` après FEAT-53). Pour un SPIKE seulement, les fichiers ramenés à la base sortent des fichiers qui périment la revue et des tests figés modifiés : `close-check`, `status`, `tests-changed`, `set-reviewed` et le Stop hook en héritent.

## Fichiers et couches touchés
- `plugins/atelier/lib/close.mjs` : `isSpike`, règle pure de livraison (classement code et tests / autres fichiers, message avec le hash de la base), garde dans `closeProblems`, commentaires « never merged ».
- `plugins/atelier/lib/cli/integration.mjs` : `netDiffOf` : base (merge-base) et diff net du SPIKE (erreur si base introuvable ou branche d'intégration divergée).
- `plugins/atelier/lib/cli/close.mjs` : collecte de la livraison, branche courante comparée au `branch:` du SPIKE et aux autres chantiers (`readSpecHeaders`), message de suite de `close-check`.
- `plugins/atelier/lib/cli/review.mjs` : filtre des fichiers ramenés à la base dans `reviewFacts` (SPIKE dont la revue du chantier est enregistrée, voir `decisions.md`, OB1 de la tranche 2).
- `plugins/atelier/lib/cli/tdd.mjs` : même filtre dans `testFilesChangedSince` (même condition, repli sans filtre si la base est introuvable ou est `HEAD`).
- `plugins/atelier/lib/cli/slices.mjs` : `sliceDeliveredFiles` réutilise `netDiffOf` (optionnel).
- `plugins/atelier/templates/spec-spike.md` : `tdd: no`, commentaires d'en-tête et de `tdd`.
- `plugins/atelier/skills/new`, `close`, `review`, `build` : SPIKE fusionné sans son code, retrait avant le bilan, pas de question TDD.
- `site/fondations/types.md`, `site/guide/vue-ensemble.md`, `site/cycle/revue.md`, `site/cycle/cloture.md`, `site/reference/commandes.md`, `site/reference/glossaire.md` : « le code n'est jamais fusionné, le chantier l'est ».
- `plugins/atelier/test/close.test.mjs` (SPIKE existants avec un commit de retrait), `test/close-spike.test.mjs` (nouveau, tests du retrait après la revue compris : `close-check`, `tests-changed` et Stop hook), `test/spec.test.mjs` (AC-11).

## Tranches
1. Garde du diff net d'un SPIKE, branche comprise — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-10, AC-13 — TDD : oui
2. Retrait après la revue sans péremption — AC couverts : AC-8, AC-9, AC-10 — TDD : oui
3. Template et skills — AC couverts : AC-11, AC-12 — TDD : non
4. Site — AC couverts : AC-12 — TDD : non

## Risques et points d'attention
- Garde de clôture et filtres post-revue (zone critique, relue ligne à ligne) : un filtre trop large rendrait aveugle la détection des tests figés modifiés ; filtre conditionné au type SPIKE, testé en négatif (AC-9, AC-10).
- Base fausse au moment de la fusion (AC-4) : `defaultBaseRef` préfère `origin/HEAD` puis `origin/main` ; un `main` local non poussé fusionné dans le SPIKE donnerait des fichiers signalés à tort : refus sûr, le message cite la base, `/atelier:close` le documente.
- Stop hook pendant le retrait : entre `git checkout <base> -- …` et le commit, un test figé restauré non commité est signalé : le skill `close` fait retrait et commit dans la même étape (on compare à `HEAD`, pas à la copie de travail).
- Coût et erreurs du Stop hook : un merge-base et un diff par fin de tour, SPIKE en TDD seulement ; repli sans filtre en cas d'erreur, jamais d'échec du hook.
- Conflits avec FEAT-53 (skill `close`, pages du site, clé du dossier des ADR) : clé lue en un seul endroit, tranches de documentation en dernier et limitées au nécessaire ; le chantier fusionné en second adapte.
- Tests d'architecture : identifiants anglais, aucun nom fixe en dur, pas de cycle (`cli/tdd` et `cli/review` importent `../close.mjs` pur, jamais l'inverse).
- `close.test.mjs` (229 lignes) dépasserait 400 lignes avec les nouveaux tests : ils vont dans `close-spike.test.mjs`.
