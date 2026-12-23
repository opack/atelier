# Bilan : TEC-64 Essai d'atelier sur un dépôt client

## 1. Résumé
Premier usage réel d'atelier en mode compagnon : le bug n° 444 d'Envo (échéances mensuelles qui débordent sur les mois courts) a été mené de `/atelier:new` à `done` dans le compagnon `envo-atelier`, sans débrayage et sans trace d'atelier dans Envo hors l'identifiant que porte la convention choisie à l'init. Avant et pendant l'essai, trois corrections du plugin : la garde refuse le registre des compagnons partout où elle tourne, les tests du projet ne portent plus l'étiquette `[<ID> AC-x]` en compagnon, et une tranche déclarée « sans livrable de code » n'est plus jugée vide hors compagnon. L'ADR 0037 remplace l'ADR 0011. Version 0.37.0 ; six frictions ou écarts deviennent des suites.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Tenu | `test/write-guard-registry.test.mjs` (7 tests `[TEC-64 AC-1]`, dont 2 de casse sautés hors Windows et macOS) ; casse vérifiée sous Windows par le hook pendant l'essai (journal du 2026-12-10) |
| AC-2 | Tenu | `test/write-guard-registry.test.mjs` (5 tests `[TEC-64 AC-2]`) |
| AC-3 | Tenu | Vérifié à la revue (tranches 1, 2 et revue du chantier) : `site/projet/compagnon.md`, `site/reference/configuration.md`, pages de l'étiquette |
| AC-4 | Tenu, avec écart | Constaté au journal (2026-12-10) : `mode: companion`, `atelierRoot` = compagnon ; Envo n'était pas propre au départ (un fichier non suivi de l'utilisateur), le constat porte sur le différentiel avant / après (RD24) |
| AC-5 | Tenu | Constaté au journal (2026-12-15), confirmé par Didier : branche et commits d'Envo sans atelier, compagnon, `AC-x` ni point de relecture ; l'identifiant `FIX-444` vient de la convention `<ID>` gardée à l'init (exception de l'ADR 0021), voir F3 |
| AC-6 | Tenu | Constaté au journal (2026-12-10) : `next-id FIX` = `FIX-1` sur la branche par défaut et sur `feature/JIRA-9999` |
| AC-7 | Tenu | Journal de `decisions.md` : version en tête de chaque phase (4ebfb64, puis 2d554d5), une entrée datée par friction, frictions non corrigées en suites F2 et F4 |
| AC-8 | Tenu | ADR 0037 accepté en tranche 3 (`Remplace : 0011`), 0011 dans `docs/adr/superseded/`, ligne des Conventions de `CLAUDE.md` réécrite |
| AC-9 | Tenu | `test/docs-test-labels.test.mjs` (8 tests `[TEC-64 AC-9]`, dont celui de `agents/test-writer.md` ajouté pour RD29 ; test faible assumé, voir Dette) |
| AC-10 | Tenu | Ce bilan, fin de la section 2 ; fermeture effective par `rel_origin` à `done` |
| AC-11 | Tenu | `test/slices-no-code.test.mjs` (15 tests) et `test/docs-slices-no-code.test.mjs` (7 tests), `[TEC-64 AC-11]` |

Écarts par rapport à la spec :
- AC-4 constaté sur un Envo qui n'était pas propre : le différentiel prouve la même chose (RD24, choix de Didier).
- Lien test ↔ critère en compagnon : la spec dit « une ligne par critère », le livré écrit une ligne par couple `- AC-x : fichier › nom du test` (OB1), qui nomme le critère et sait dire plusieurs tests par critère ; précision consignée dans `decisions.md`, sans amendement.
- L'ADR 0037 et la ligne de `CLAUDE.md` sont faits en tranche 3, pas en tranche 6 comme le plan l'annonçait : sans AC-11, une tranche qui ne livrait qu'un ADR proposé était jugée vide.
- AC-11, ajouté par amendement pendant l'essai (friction bloquante), est limité au mode projet ; le compagnon reste une suite (F6).

Suites d'autres chantiers reprises (`rel_origin`, AC-10) :
- FEAT-52/F1 : faite (tranche 1, garde du registre partout où elle tourne).
- FEAT-53/F4 : faite (tranche 2, plus d'étiquette `[<ID> AC-x]` dans les tests du projet en compagnon).
- TEC-1/F1 : faite par l'essai, mené sur Envo en compagnon plutôt que sur envo-admin, qui est en mode intégré.
- FIX-18/F1 : faite pour le compagnon (AC-6) ; le mode intégré devient la suite F1 (section 7).
- FEAT-21/F2 : écartée, le pointeur est livré par FEAT-46.
- FEAT-52/F5 : faite par l'ADR 0037, qui remplace l'ADR 0011.

## 3. Choix techniques
- Registre contrôlé en tête de la garde, sans git, avec un motif identique dans tous les modes qui cite le chemin du registre et ne propose pas le débrayage ; casse selon le système (`ignoresCase()`).
- Une erreur de résolution du chemin là où atelier est muet laisse passer l'écriture (OD3, garde-fou de l'ADR 0004).
- En compagnon, le lien test ↔ critère vit dans le `plan.md` du chantier ; les lignes sont rendues par les agents et écrites, puis commitées, par les skills (`write-tests` au gel, `build` en tranche sans TDD), jamais par `implementer` ; un `plan.md` nu est créé pour un FIX ou un TEC qui n'en a pas (RB1).
- En compagnon, les descriptions des commits du client ne citent aucun identifiant des documents du compagnon (OD10).
- Déclaration `— sans livrable de code` en fin de ligne de tranche, terme dans `VOCABULARY.plan.noCode`, séparateurs lus dans le vocabulaire (RB2) ; `check-plan` refuse la déclaration avec « TDD : oui ».
- L'exception est calculée une seule fois dans `sliceDeliveredFiles`, partagée par `set-reviewed` et `status` ; seuls comptent les commits qui ne touchent ni `spec.md` ni `review.md` (OD12) ; ignorée en compagnon.
- ADR 0037 : Rupture de format détectée et annoncée (remplace l'ADR 0011).

## 4. Éléments de code principaux
- `plugins/atelier/lib/write-guard.mjs` : `registryRefusal`, motif du registre ; `lib/cli/write-guard.mjs` : `denyRegistryWrite`, en tête de `guardWrite`.
- `plugins/atelier/agents/test-writer.md` (seule source des règles d'écriture des tests depuis FEAT-79), `agents/implementer.md`, `agents/reviewer.md`, `agents/test-reviewer.md`, `skills/write-tests/SKILL.md`, `skills/build/SKILL.md` : exception du compagnon pour l'étiquette et lien dans le plan.
- `plugins/atelier/lib/slices.mjs` : `sliceDeclaredNoCode`, `noCodeSlices`, `sliceDocumentFiles`, `sliceIsDeclaredNoCode`, `commitsOfLog` ; `lib/cli/slices.mjs` : `sliceDeliveredFiles` ; `lib/review.mjs` : `setReviewedRefusal`, refus qui nomme la déclaration.
- `skills/build/SKILL.md`, section « Tranche déclarée « — sans livrable de code » » ; `site/cycle/conception.md`, `site/cycle/revue.md`, `site/reference/commandes.md`.
- `docs/adr/0037-rupture-de-format-detectee-et-annoncee.md`.

## 5. Pistes écartées
- Migration outillée et double lecture avec dépréciation pour remplacer l'ADR 0011 : coût par chantier pour un seul utilisateur qui corrige à la main (ADR 0037).
- Un ADR qui remplace 0020 pour sa seule Conséquence devenue fausse : la Décision reste juste (RD2).
- Pour la tranche vide : une valeur dans le segment TDD (deux décisions mêlées), un champ d'en-tête figé au début de la tranche, une page de site livrée pour franchir la garde, la fusion des tranches 4 et 5.
- Corriger dans TEC-64 les types d'identifiants du projet et `/atelier:branches` en compagnon : chantiers à part entière (F2, F4).
- Exclure `plan.md` des documents qui rendent une tranche déclarée livrée (OD17) : la revue humaine le voit ; limite dite dans `site/cycle/conception.md`.

## 6. Dette assumée
- La garde ne voit pas une écriture du registre par une commande (Bash, PowerShell), ni une erreur de résolution du chemin là où atelier est muet (OD3) ; la Conséquence de l'ADR 0020 sur la limite « hors projet atelier » est devenue fausse et reste dans l'ADR accepté, l'écart est noté dans `decisions.md` (RD2).
- Le test d'AC-9 reste faible : il contrôle ligne par ligne et ne garde ni la clause REF, ni le `mode` reçu, ni les lignes du plan au compte rendu de `test-writer.md` (OD6, RD30) ; `test-reviewer` et le contrôle de neutralité avant push le rattrapent.
- Non testés : la tranche 1 déclarée sans livrable de code (début au merge-base) et la casse ignorée de `Review.md` sous Windows (OD16) ; un commit de `plan.md` seul rend une tranche déclarée livrée (OD17).
- `codeCommitsSince` (`lib/cli/slices.mjs`) dépend du littéral `--format=` de `codeLogArguments`.
- Le journal public recopie les sujets de commit réels d'Envo, scope compris (RD27).

## 7. Suites
- F1 : FIX-18/F1 en mode intégré : un projet atelier intégré chez un client (comme envo-admin) compte encore les identifiants étrangers (`[JIRA-4521]`, `feature/JIRA-123`) dans `next-id` ; liste blanche des préfixes ou compteur limité aux types d'atelier.
- F2 : les types d'identifiants d'atelier (FEAT, FIX, REF, TEC, SPIKE, EPIC) ne couvrent pas ceux de l'outil de suivi du projet, et `next-id` ignore ses numéros : deux numérotations parallèles. Il faut un format déclaré par le projet (types propres ou source d'identifiants externe), rupture au sens de l'ADR 0037 ; portée d'EPIC-14.
- F3 : un identifiant d'atelier calqué sur un numéro de ticket (`FIX-444`) se confond avec lui chez le client quand la convention garde `<ID>`, et rien ne le signale (RD26) ; à traiter avec F2.
- F4 : `/atelier:branches` refuse de servir en compagnon (ADR 0029 : aucune branche n'y est prouvée livrée) ; définir la preuve de livraison d'une branche du client par les documents du compagnon (`reviewed_companion_commit`, bilan), ce qui revoit l'ADR 0029.
- F5 : écarts du code avec l'ADR 0037 (RD12, RD25) : les en-têtes de spec acceptent toute clé (`parseFrontMatter`), les chantiers clos aux critères `CA-n` sont relus sans signal par `list` et `overview` (à chiffrer avant d'en faire des chantiers signalés illisibles), une déclaration « — sans livrable de code » mal placée est ignorée sans que `check-plan` le signale.
- F6 : en compagnon, la déclaration « — sans livrable de code » est ignorée (`slice_base` est un commit du code, les documents vivent dans l'historique du compagnon) : une tranche qui ne livre que des documents du compagnon reste refusée comme vide ; `site/reference/limites.md` (section du compagnon) ne cite pas encore cette limite, détaillée dans `site/projet/compagnon.md`.
- F7 : `atelier set-reviewed --help` n'affiche pas d'aide mais exécute la commande (relevé en revue de la tranche 3).
- F8 : deux tests de nombre d'appels à git (FEAT-88 AC-10, FEAT-89 AC-22) échouent dans le conteneur cloud, à l'identique sur main ; à diagnostiquer.

## 8. Verdict de revue
Tranche 1 : 3 revues, validée le 2026-12-09. Tranche 2 : 3 revues, validée le 2026-12-10. Tranche 3 : 5 revues, validée le 2026-12-10. Tranche 4 : 2 revues, validée le 2026-12-10. Tranche 5 : 2 revues, validée le 2026-12-15. Tranche 6 : 2 revues, validée le 2026-12-15. Revue du chantier : 2 revues, validée le 2026-12-16 (commit revu 7c3946e).

| Point | Traitement |
|---|---|
| RD1 | exception acceptée (Didier, 2026-12-09) : 64b187d, commit de document de l'EPIC parent hors convention, réécriture d'une branche poussée trop coûteuse |
| RD2 | corrigé (7a63e72) : écart de l'ADR 0020 noté dans `decisions.md` |
| RD3 | corrigé (62a87cf) |
| RD4 | corrigé (417f18c) |
| RD5 | corrigé (a46c31a) |
| RB1 | corrigé (3b3ff9e) : `plan.md` nu pour le lien test ↔ critère |
| RD6 | corrigé (3b3ff9e) |
| RD7 | corrigé (bb59043) |
| RD8 | corrigé (17d252b) |
| RD9 | corrigé (9e60d24) |
| RD10 | corrigé (9e60d24) |
| RD11 | corrigé (9e60d24) |
| RD12 | corrigé (9e60d24) : écarts tracés, repris en suite F5 |
| RD13 | corrigé (eb2bcba) |
| RD14 | corrigé (eb2bcba) |
| RD15 | corrigé (eb2bcba) |
| RD16 | corrigé (eb2bcba) |
| RD17 | corrigé (eb2bcba) |
| RD18 | corrigé (c4502f7) |
| RD19 | corrigé (3b57a57) |
| RD20 | corrigé (c72cd75) |
| RD21 | corrigé (c72cd75) |
| RD22 | corrigé (c72cd75) |
| RD23 | corrigé (c72cd75) |
| RD24 | corrigé (5e3b6ee) : écart d'AC-4 nommé au journal, constat non refait |
| RD25 | reporté (suite F5) |
| RD26 | corrigé (2c7ec21) : origine de la convention nommée, suite F3 |
| RD27 | exception acceptée (Didier, 2026-12-15) : les sujets réels restent dans le journal public, meilleure preuve d'AC-5 |
| RD28 | corrigé (f6b0c13) |
| RD29 | test ajouté (2ad840c) |
| RD30 | exception acceptée (Didier, 2026-12-15) : test d'AC-9 faible, limite connue |
| RB2 | corrigé (d4272d3) |
| RD31 | corrigé (2851a6d) |
| RD32 | corrigé (41ad37e) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-16
