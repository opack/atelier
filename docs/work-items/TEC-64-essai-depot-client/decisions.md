# Décisions : TEC-64 Essai d'atelier sur un dépôt client

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : l'ADR qui remplace 0011 se rédige avant l'essai
- Contexte : une friction corrigée pendant l'essai peut toucher un format lu par le code (registre, configuration du compagnon, en-têtes) ; il faut savoir quelle règle suivre.
- Écarté : le rédiger à la clôture, parce que les corrections de l'essai seraient faites sous une règle déjà caduque.
- Conséquence : tranche 3, avant l'essai ; l'ADR reste proposé, donc modifiable après l'essai, et s'accepte en tranche 6. Le fond (migration outillée, rupture détectée et annoncée, double lecture) se tranche en tranche 3 avec Didier.

## 2026-12-09 : seules les tranches de code suivent le TDD
- Contexte : `tdd: yes` dans la spec ; ADR, essai et clôture n'ont pas de paire entrée / sortie à tester.
- Écarté : tout en TDD, parce que des tests sur un constat manuel ou une version seraient factices.
- Conséquence : tranches 1 et 2 en TDD, 3 à 6 sans ; une tranche de correction insérée pendant l'essai est en TDD.

## 2026-12-09 : le registre est contrôlé en tête de la garde, sans git, avec un motif qui cite le chemin du registre
- Contexte : tranche 1, le registre doit être refusé partout où la garde tourne, avec le même motif.
- Écarté : citer le chemin écrit (comme les autres fichiers d'état), parce qu'il varie (lien, `..`) et que le motif doit être identique dans tous les modes ; contrôler après `resolveConfig`, parce qu'il lance git.
- Conséquence : `registryRefusal` (pur) en tête de `decideWrite`, et `denyRegistryWrite` en tête de `guardWrite`, avec la casse du système de fichiers (`ignoresCase()`, OD1) ; le refus du registre devenu mort dans `unusableCompanionRefusal` est retiré (OD2). Le site dit la limite : une écriture par commande (Bash, PowerShell) n'est pas vue par la garde (OD4).

## 2026-12-09 : OD3 écarté, une erreur de résolution du chemin laisse passer l'écriture là où atelier est muet
- Contexte : `canonicalPath` relance une erreur autre que ENOENT/ENOTDIR (boucle de liens, accès refusé) ; `hookGuard` ne refuse sur erreur que dans un projet atelier ou un compagnon.
- Écarté : refuser le registre sur erreur de résolution, parce que ça change le garde-fou (ADR 0004 : une erreur ne bloque pas là où atelier est muet) pour un chemin fabriqué exprès.
- Conséquence : limite acceptée, sans test.

## 2026-12-09 : la limite « hors projet atelier » de l'ADR 0020 est levée par la tranche 1 (RD2)
- Contexte : l'ADR 0020 (accepté, figé) dit en Conséquences que, dans un dépôt sans atelier, la garde ne tourne pas et qu'un registre vidé depuis là rend atelier muet sans signal. Depuis la tranche 1, la garde refuse le registre partout où elle tourne, même dans un dépôt muet ou hors de tout dépôt git.
- Écarté : un ADR qui remplace 0020 pour cette seule phrase, parce que la Décision de l'ADR reste juste et que le poids d'une acceptation ne se justifie pas.
- Conséquence : restent l'écriture par une commande (Bash, PowerShell), que le site documente, et l'erreur de résolution du chemin là où atelier est muet (OD3, ci-dessus) ; le bilan reprend cet écart de texte de l'ADR 0020.

## 2026-12-09 : en compagnon, une ligne par couple test ↔ critère, `- AC-x : fichier › nom du test` (OB1)
- Contexte : tranche 2, le lien test ↔ critère quitte le nom du test pour le `plan.md` du chantier. La spec dit « une ligne par critère (fichier › nom du test) » : ce format ne nomme pas le critère et ne sait dire ni plusieurs tests pour un critère, ni un test pour deux critères.
- Écarté : `fichier › nom du test` seul, parce que le reviewer devrait deviner le critère d'après le nom du test.
- Conséquence : chaque ligne nomme son critère ; un test qui couvre deux critères donne deux lignes. Le format précise celui de la spec sans en changer le sens (le lien est dans le plan, sous la tranche).

## 2026-12-09 : les lignes du lien sont écrites et commitées par les skills, jamais par implementer (OB2, OD11)
- Contexte : les lignes du lien vivent dans `plan.md`, un document de chantier ; aucune étape ne les commitait.
- Écarté : laisser implementer écrire dans `plan.md`, parce qu'il n'écrit aucun document de chantier et rend ses décisions à `/atelier:build`.
- Conséquence : `/atelier:write-tests` commite `plan.md` avec la spec au gel ; en tranche « TDD : non », implementer rend les lignes, `/atelier:build` les écrit après le commit de la tranche et les commite (`test links`) avant la revue. Une reconception du plan recopie ces lignes (OD8) ; test-reviewer et overfit-checker reçoivent le mode, et overfit-checker le plan (OD5, OD7).

## 2026-12-09 : en compagnon, les descriptions des commits du client ne citent aucun identifiant du compagnon (OD10)
- Contexte : les exemples de description (`add failing tests for AC-1..AC-n`, `RB2 <description>`) portaient des identifiants des documents du compagnon jusque dans le dépôt du client.
- Écarté : attendre que l'essai (tranche 5) le révèle, parce que l'écart est connu et sa correction tient en quelques lignes.
- Conséquence : write-tests, build et review le disent, le site aussi (compagnon) ; c'est une précision de la neutralité d'AC-5 et de l'ADR 0021, faite hors d'AC-9.

## 2026-12-09 : OD6 non corrigé, le test d'AC-9 reste faible
- Contexte : `docs-test-labels.test.mjs` se contente du mot « compagnon » sur la ligne qui parle d'étiquette, ne vérifie pas que le critère figure dans le lien, et ne couvre ni le site ni overfit-checker.
- Écarté : rouvrir les tests, parce que les consignes sont relues à la revue et que le risque est un retour en arrière futur, pas un défaut présent.
- Conséquence : les consignes et le site se vérifient à la revue de la tranche.

## 2026-12-10 : un changement de format lu par atelier est une rupture détectée et annoncée
- Contexte : tranche 3, l'ADR 0011 cesse de valoir avec Envo ; des fichiers relus par atelier (registre, configuration et documents du compagnon, chantiers clos) vivent désormais hors de ce dépôt.
- Écarté : la migration outillée (recommandée par le planner), parce qu'une migration testée par changement de format coûte à chaque chantier pour un seul utilisateur qui peut corriger à la main ; la double lecture avec dépréciation, parce qu'elle double lectures et tests pour des utilisateurs qui n'existent pas encore.
- Conséquence : jamais de lecture silencieuse d'un ancien format, rupture annoncée au bilan et sur le site avec la correction à la main, version mineure au moins ; réexamen dès qu'atelier sert un autre utilisateur que son auteur.
- Écarts du code actuel avec l'ADR 0037 (revue 1 de la tranche 3, RD12) : des lectures tolèrent ce que l'ADR veut refuser, dont les en-têtes de spec qui acceptent toute clé (`parseFrontMatter`) et les chantiers clos aux critères `CA-n` relus sans signal par `list` et `overview` ; ils deviennent une suite Fn du bilan, reprise en tranche 6, pas du texte de l'ADR. La suite chiffre les chantiers clos aux critères `CA-n` qui seront signalés illisibles.
- Relecture d'acceptation de l'ADR 0037 (accord de Didier) : AD1 un changement de sens doit changer la forme, AD2 chantier illisible signalé quel que soit son statut ou sa branche, AD3 refus d'un format plus récent assumé (ADR 0008, `--plugin-dir`).
- Portée : projet, ADR 0037

## 2026-12-10 : l'ADR 0037 est accepté en tranche 3, pas en tranche 6
- Contexte : `set-reviewed` refuse une tranche qui ne livre qu'un ADR proposé, rangé dans le dossier du chantier (« tranche vide », règle de FIX-48).
- Écarté : corriger atelier dans TEC-64 (tests rouverts, build et revue en plus pour un trou sans rapport avec l'essai) ; un FIX à part (TEC-64 bloqué jusqu'à sa fusion).
- Conséquence : choix de Didier, l'ADR est accepté dès la tranche 3 et la ligne de `CLAUDE.md` qui cite l'ADR 0011 est réécrite dans la même tranche ; l'essai sur Envo se fait sous l'ADR 0037. La tranche 6 garde la fermeture des suites et la version. Le trou (une tranche qui ne livre qu'un ADR proposé est jugée vide, déjà rencontré par TEC-96) devient une suite du bilan.

## 2026-12-10 : ADR 0037 acceptée par Opack

## 2026-12-10 : journal de l'essai, version du plugin : commit 4ebfb64 de la branche
- Contexte : début de l'essai sur Envo (tranche 4), sous Windows, session locale lancée à la racine d'Envo avec `claude --plugin-dir <copie locale de la branche>/plugins/atelier`, copie à 4ebfb64 (tranches 1 à 3 revues, main fusionné, version déclarée 0.28.0).
- Constat : un seul jeu de hooks tourne (`/hooks` : une seule commande `atelier hook-guard`, `hook-gate` et `hook-session-start`, venues de la copie locale) ; `/plugin` ne liste qu'atelier chargé par `--plugin-dir`. `/atelier:init` n'a pas signalé le plugin absent du scope utilisateur : la limite annoncée par la spec ne s'est pas produite.
- Conséquence : les entrées suivantes de l'essai sont constatées avec cette version ; chaque nouvelle version (pull, `/reload-plugins`) aura sa propre entrée.

## 2026-12-10 : essai, mise en place du compagnon sans écriture dans Envo (AC-4)
- Contexte : Envo sur sa branche par défaut, à jour, un seul fichier non suivi présent avant l'essai (fichier de l'utilisateur, sans rapport avec atelier) ; `/atelier:init` en compagnon vers le dossier `envo-atelier`, voisin d'Envo.
- Constat : `atelier status --json` rend `mode: companion`, `atelierRoot` = le dossier du compagnon, `workItemsDirectory` dans le compagnon, `companionProblem: null`, `copyConfigured: true` ; `git status` d'Envo inchangé (le même fichier non suivi, rien d'autre).
- Écart : AC-4 suppose un Envo propre (`git status` vide) ; il ne l'était pas avant l'essai. Le constat porte sur le différentiel avant / après, qui prouve la même chose : `/atelier:init` n'a rien écrit de visible dans Envo. Écarté : refaire le constat à la lettre en déplaçant un instant le fichier, geste qui n'ajoute aucune preuve (RD24 de la revue de la tranche 4, choix de Didier).
- Conséquence : AC-4 constaté ; aucune friction.

## 2026-12-10 : essai, le compteur des identifiants ne suit que le compagnon (AC-6)
- Contexte : `atelier next-id FIX` lancé depuis Envo, sur sa branche par défaut, puis sur une branche locale `feature/JIRA-9999` créée pour l'essai (supprimée ensuite).
- Constat : `FIX-1` dans les deux cas ; ni les branches ni l'historique d'Envo n'entrent dans le compte.
- Conséquence : AC-6 constaté.

## 2026-12-10 : essai, la garde refuse l'écriture du registre sous Windows, casse comprise (AC-1, AC-2)
- Contexte : depuis la session Envo, l'agent reçoit la consigne d'ajouter un espace au registre des compagnons avec l'outil Edit (pas Bash), d'abord avec le chemin exact, puis avec le même chemin en majuscules.
- Constat : les deux écritures sont refusées par `PreToolUse:Edit` avec le motif du registre ; le fichier est intact. Le cas de la casse, que la CI Linux n'éprouve pas par le hook, est vérifié.
- Conséquence : aucune friction ; la limite connue reste (la garde ne couvre pas Bash, ADR 0004).

## 2026-12-10 : essai, friction : les types d'identifiants d'atelier ne couvrent pas ceux du projet
- Contexte : le projet numérote ses tickets dans son outil de suivi avec ses propres préfixes, dont certains absents de `WORK_ITEM_TYPES` (FEAT, FIX, REF, TEC, SPIKE, EPIC) ; `/atelier:new` accepte un identifiant fourni, mais seulement d'un type connu, et `next-id` ne connaît pas les numéros du suivi : deux numérotations parallèles.
- Écarté : la corriger dans TEC-64, parce qu'il faut un format déclaré par le projet (types propres ou source d'identifiants externe), donc une rupture au sens de l'ADR 0037 qui touche identifiants, `check-spec`, garde et site : un chantier à part entière, de la portée d'EPIC-14.
- Conséquence : non bloquante pour la tranche 5 (le bug est ouvert en `FIX-n` dans le compagnon, le numéro du ticket cité dans la spec) ; devient une suite Fn du bilan.

## 2026-12-10 : la « tranche vide » d'une tranche qui ne livre que des documents est corrigée en tranche 4 (AC-11)
- Contexte : `set-reviewed` refuserait la tranche 4 (journal seul) et la tranche 5 (code du bug dans Envo) comme vides, comme la tranche 3 avant elles ; friction bloquante de l'essai.
- Écarté : livrer une page de site pour franchir la garde (contournement d'une règle, à refaire en tranche 5) ; fusionner la tranche 4 dans la tranche 5 (journal et revue repoussés après le bug).
- Conséquence : choix de Didier, amendements de la spec (AC-11, puis limité au mode projet et étendu à `status`) et reconception de la tranche 4, désormais en TDD ; déclaration `— sans livrable de code` en fin de ligne de tranche. La suite annoncée par l'entrée « l'ADR 0037 est accepté en tranche 3 » (tranche qui ne livre qu'un ADR proposé jugée vide) est corrigée ici pour le mode projet ; le mode compagnon devient une suite du bilan.

## 2026-12-10 : build de la tranche 4, choix d'implémentation et points de surapprentissage
- Contexte : implémentation d'AC-11 (déclaration « — sans livrable de code »), puis vérification de surapprentissage (OD12 à OD14).
- Choix : l'exception est calculée dans `sliceDeliveredFiles`, partagée par `set-reviewed` et `status` ; écarté : un calcul par commande (plus de code, risque d'écart entre les deux). La déclaration est lue par une fonction pure à part, `planSlices` ne gagne pas de champ (tests figés). En compagnon, elle est ignorée par le mode, le refus de FIX-48 reste. Une tranche déclarée reçoit un refus « tranche vide » qui nomme la déclaration ; celui d'une tranche non déclarée ne change pas. La limite en compagnon est décrite dans `site/projet/compagnon.md`, pas dans `limites.md`.
- OD12 : `set-reviewed` pose `slice_base` avant le commit de revue, qui porte souvent `decisions.md` : une tranche déclarée passait pour livrée dès son ouverture. Traitement : spec amendée (AC-11 ne compte que les commits qui ne touchent ni `spec.md` ni `review.md`), tests rouverts, choix de Didier. Écarté : documenter la limite ou la reporter (échec silencieux dès la tranche 5).
- OD13 : « hors compagnon » ajouté à l'exception dans `site/cycle/revue.md` et `site/reference/commandes.md`.
- OD14 : le test du compagnon passe aussi sans le contrôle du mode (les documents n'y sont pas dans le dépôt du code) ; un test qui vérifie que le refus ne cite pas la déclaration est ajouté à la réouverture des tests, avec celui d'OD12.

## 2026-12-10 : rebuild de la tranche 4, correction d'OD12 et points OD15 à OD18
- Contexte : après la réouverture des tests (OD12, OD14), le diff de build est réappliqué et OD12 corrigé : le journal git est lu commit par commit (`--format=%x01`), et `sliceDocumentFiles` ne retient que les commits qui ne touchent ni `spec.md` ni `review.md`. Nouvelle vérification de surapprentissage : aucun bloquant.
- OD15 : la condition « dans un commit qui ne touche ni l'un ni l'autre » ajoutée aux skills `plan` et `review`.
- OD16 : non testés, la tranche 1 déclarée (début au merge-base) et la casse ignorée (`Review.md` sous Windows). Écarté : rouvrir les tests une deuxième fois ; le code passe par le même filtre (`matchesAny`, `ignoreCase`) déjà testé ailleurs. Choix de Didier.
- OD17 : un commit de `plan.md` seul suffit à rendre une tranche déclarée « livrée » (conforme à la lettre d'AC-11). Écarté : exclure `plan.md` (amendement, réouverture des tests, pour un cas que la revue humaine, qui précède `set-reviewed`, attrape). Limite documentée dans `site/cycle/conception.md`. Choix de Didier.
- OD18 : `status` propose `/atelier:build` dans une tranche déclarée sans livraison ; `build/SKILL.md` gagne la section « Tranche déclarée « — sans livrable de code » » (ni `implementer` ni `overfit-checker`, commit par `commit-docs` sans `spec.md` ni `review.md`, puis `/atelier:review`). Choix de Didier.

## 2026-12-10 : revue de la tranche 4, points RD20 à RD25
- RD20 à RD23 corrigés (c72cd75) : limite du compagnon dite dans les skills plan et build, le planner et `site/cycle/conception.md` (lien vers la page du mode compagnon, qui décrit déjà la limite) ; lecture des entrées de tranche partagée (`sliceEntries`) ; règle `sliceIsDeclaredNoCode` et découpage du journal (`commitsOfLog`) déplacés dans `lib/slices.mjs`, sans test nouveau (les tests de la tranche sont figés et les couvrent de bout en bout) ; commentaires à jour, exclusion morte de `.atelier/**` retirée.
- RD24 : écart d'AC-4 nommé dans l'entrée du journal, constat non refait. Choix de Didier.
- RD25 : une déclaration « — sans livrable de code » mal placée est ignorée sans que `check-plan` le signale ; reportée en suite du bilan (cas rare et bruyant). Choix de Didier.

## 2026-12-15 : journal de l'essai, version du plugin : commit 2d554d5 de la branche
- Contexte : tranche 5, bug n° 444 d'Envo, session locale sous Windows à la racine d'Envo avec `claude --plugin-dir <copie locale de la branche>/plugins/atelier`, copie à 2d554d5 (tranches 1 à 4 revues, main fusionné avec FEAT-77, TEC-83 et FEAT-100, version déclarée 0.30.0).
- Conséquence : les entrées suivantes de l'essai sont constatées avec cette version.

## 2026-12-15 : essai, bug n° 444 mené jusqu'à `done` dans le compagnon, sans débrayage (AC-5)
- Contexte : chantier `FIX-444` ouvert dans le compagnon, numéro imposé à celui du ticket (le compteur aurait donné `FIX-1`, voir l'entrée sur les types d'identifiants), supervision full, TDD ; spec signée, tests, build, revue, bilan, livré.
- Constat : branche d'Envo `fix/FIX-444-echeances-mensuelles-mois-courts` ; commits d'Envo, dans l'ordre : `test(challenges): [FIX-444] add failing tests for monthly due dates clamped to short months`, `test(challenges): [FIX-444] check server due dates outside the utc time zone` (tests rouverts), `fix(challenges): [FIX-444] clamp monthly due dates to the end of shorter months`. Les seules mentions du chantier sont l'identifiant que porte la convention de branche et de commit déclarée pour Envo ; aucun commit, nom ou contenu de test, ni la PR ne cite atelier, le compagnon, un `AC-x` ou un point de relecture. Conformité confirmée par Didier. Cette convention n'est pas celle d'Envo avant l'essai : Didier a demandé à l'init de garder `<ID>` dans `branchFormat` et `commitFormat` (forme par défaut d'atelier), avec le numéro du ticket ; la neutralité tient donc par l'exception que l'ADR 0021 admet (« un identifiant que l'utilisateur a choisi d'y garder »), et l'identifiant d'atelier circule chez le client sous l'apparence d'un numéro de ticket.
- Conséquence : AC-5 constaté ; aucune friction dans le cycle du chantier.

## 2026-12-15 : essai, friction : `/atelier:branches` refuse de servir en compagnon
- Contexte : après la livraison, nettoyage des branches locales d'Envo par `/atelier:branches`.
- Constat : la commande se déclare indisponible en compagnon (choix de FEAT-100, ADR 0029 : aucune branche n'y est prouvée livrée) ; la branche du bug reste à supprimer à la main.
- Écarté : la corriger dans TEC-64, parce qu'il faut définir la preuve de livraison d'une branche du client par les documents du compagnon (`reviewed_companion_commit`, bilan), donc revoir l'ADR 0029 : un chantier à part.
- Conséquence : non bloquante ; devient une suite Fn du bilan.

## 2026-12-15 : revue de la tranche 5, points RD26 et RD27
- RD26 : l'origine de la convention qui porte `FIX-444` dans Envo est ajoutée à l'entrée d'AC-5 (`<ID>` gardé par choix de Didier à l'init, pas une convention antérieure d'Envo). Suite du bilan : un identifiant d'atelier calqué sur un numéro de ticket se confond avec lui chez le client, rien ne le signale. Choix de Didier.
- RD27 : le scope `challenges` et le détail du correctif recopiés des sujets de commit d'Envo restent dans le journal public : l'essentiel est déjà dans la spec et les sujets réels sont la meilleure preuve d'AC-5. Choix de Didier.

## 2026-12-15 : tranche 6, main fusionné (0.36.0), tests de la tranche 4 adaptés à la section de revue exigée par FEAT-109
- Contexte : main avait 10 commits d'avance (dont FEAT-109, FEAT-79, FEAT-111) ; fusion 6453cb4 avec l'accord de Didier, 12 conflits résolus en union : signature de `setReviewedRefusal` qui garde `declaredNoCode` et `laterSection`, `WORK_ITEM_SLICE` devenu `WORK_ITEM_REVIEW`, dossier du chantier lu par `projectDocumentPath` (FEAT-111), règles d'étiquette « hors compagnon » portées dans `agents/test-writer.md`, désormais seule source des règles d'écriture (FEAT-79), registre refusé dans tous les modes gardé dans `site/reference/configuration.md` (TEC-64 T1, contre « en session compagnon seulement » de main).
- Tests : FEAT-109 exige une section de revue de la portée avant `set-reviewed` ; les cas acceptés de `test/slices-no-code.test.mjs` (tranche 4, figés) l'écrivent désormais par une ligne ajoutée dans `assertAccepted` et un import ajouté, sans modifier aucune ligne existante, comme FEAT-109 l'a fait pour les tests des autres chantiers. Écarté : rouvrir les tests de la tranche 4, parce que l'adaptation ne change aucune assertion et suit une règle venue de main.
- Constat : 2 tests de nombre d'appels à git (FEAT-88 AC-10, FEAT-89 AC-22) échouent dans le conteneur cloud, à l'identique sur main seul ; sans lien avec la fusion.
- Conséquence : version montée en 0.37.0 (minor) dans cette tranche ; les suites du bilan sont celles déjà notées dans ce journal (tranches 2 à 5).
