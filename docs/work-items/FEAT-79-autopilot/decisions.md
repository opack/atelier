# Décisions : FEAT-79 Autopilot

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : chaque étape dans un sous-agent neuf, et l'autopilot reprend seul après une réponse
- Contexte : l'agent ne peut pas lancer `/clear` ; l'utilisateur veut une sous-discussion par étape, qui garde l'historique au niveau principal. Un sous-agent ne peut pas interroger l'utilisateur.
- Écarté : skills d'étape exécutées dans la session principale avec `/clear` en parade, parce que seul l'utilisateur peut le lancer ; se débrayer à chaque question, parce que cela coûte une relance par décision sans rien protéger.
- Conséquence : sous-agent `step-runner` qui rend ses sollicitations ; EPIC-68 amendé le 2026-12-10 (b809085).

## 2026-12-10 : supervision et autopilot sont deux axes indépendants
- Contexte : la métaphore du product owner décrit `minimal`, pas l'autopilot.
- Écarté : réserver l'autopilot à un niveau de supervision.
- Conséquence : l'autopilot lance les commandes, jamais ne répond à la place de l'utilisateur ; il se cumule avec chaque niveau.
- Portée : projet, ADR 0046

## 2026-12-10 : une commande d'étape n'enchaîne jamais la suivante
- Contexte : avec l'autopilot, chaque skill d'étape pourrait lancer la suivante elle-même.
- Écarté : l'enchaînement par chaque skill, parce que l'utilisateur ne pourrait plus mener une étape seule et que la règle d'arrêt se disperserait.
- Conséquence : contrat de fin d'étape commun ; relecture de la spec : l'ADR d'origine mêlait deux décisions, scindé en 0043 et 0046.
- Portée : projet, ADR 0043

## 2026-12-10 : l'autopilot garde un peu d'état en mémoire, contrairement au cadre d'EPIC-68
- Contexte : EPIC-68 (§4) dit que l'autopilot « ne garde aucun état en mémoire » ; repérer une étape sans effet exige l'état d'avant, et reprendre un sous-agent exige son identifiant.
- Écarté : aucun état, parce qu'une étape sans effet relancerait la même étape sans fin.
- Conséquence : l'autopilot garde l'empreinte, l'identifiant du sous-agent en attente et les comptes rendus, jamais sur le disque ; une compaction qui les perd coûte au pire une étape relancée.

## 2026-12-10 : « mettre en pause » l'autopilot, pas le « débrayer »
- Contexte : « débrayage » désigne déjà `/atelier:off` (contournement d'urgence de la garde) ; l'amendement d'EPIC-68 du 2026-12-10 emploie « débrayer » pour l'autopilot.
- Écarté : réamender l'EPIC pour un mot.
- Conséquence : la spec, la skill et le site disent « pause » (`/atelier:autopilot stop`) ; le « débraye » de l'EPIC se lit comme une pause.

## 2026-12-10 : rien pour une version de Claude Code trop ancienne
- Contexte : relecture de la spec, point sur un `step-runner` qui ne peut pas invoquer une skill ou un sous-agent.
- Écarté : une consigne d'arrêt pour ces versions, parce qu'atelier n'a pas d'autre utilisateur et que l'ADR 0011 exclut ce cas.
- Conséquence : seule la version minimale est documentée.

## 2026-12-10 : une commande `atelier autopilot` plutôt que la lecture directe de `nextCommand`
- Contexte : l'EPIC (§4) fait lire `nextCommand` par la skill ; les arrêts propres à l'autopilot (ADR proposé, revue du chantier, SPIKE sans TDD, étape sans effet) sont des règles.
- Écarté : les écrire dans la skill, contraire à l'ADR 0026.
- Conséquence : la CLI décide `run` ou `stop` et rend l'empreinte ; elle réutilise `nextAction`.

## 2026-12-10 : ADR 0043 précisé à la relecture
- Contexte : relecture de l'ADR avant son acceptation : AD1 (règle limitée à la commande lancée à la main), AD2 (« continue » de l'utilisateur), AD3 (enchaîneur lancé par un agent), AD4 (commande nommée au lieu de la propriété), AD5 (commande d'étape non définie).
- Écarté : garder la règle limitée à `/atelier:autopilot` lancé à la main, parce qu'un sous-agent d'étape ou un « continue » la contournerait en sautant les arrêts de la CLI.
- Conséquence : la skill `autopilot` porte `disable-model-invocation: true` ; les skills d'étape traitent un « continue » en proposant l'autopilot quand il vise plusieurs étapes.

## 2026-12-10 : ADR 0043 acceptée par Claude

## 2026-12-11 : ADR 0046 précisé à la relecture
- Contexte : relecture de l'ADR avant son acceptation : AB1 (un sous-agent d'étape pouvait lancer un amendement accepté par relais), AD1 (vocabulaire de l'ADR 0043), AD2 (règle attribuée à tort aux ADR 0012 et 0013), AD3 (arrêt avant la revue du chantier sans raison), AD4 (alternatives manquantes), AD5 (indépendance d'avec la supervision rangée en conséquence), AD6 (réponse relayée à un sous-agent neuf).
- Écarté : garder l'arrêt avant la revue du chantier en lui donnant une raison (AD3), parce que l'autopilot gère tout sauf la signature, l'acceptation d'un ADR et la clôture, et qu'un lancement qui n'engage aucune décision n'a rien à protéger.
- Conséquence : l'autopilot lance la revue du chantier et en pose la validation ; EPIC-68 et la spec amendés le 2026-12-11 ; l'ADR énonce en propre la règle « un accord exigé ne transite jamais par un relais ».

## 2026-12-11 : ADR 0046 acceptée par Claude

## 2026-12-11 : ordre des arrêts de l'autopilot
- Contexte : plusieurs arrêts peuvent s'appliquer ensemble (EPIC avec un ADR proposé, brouillon avec un ADR proposé, chantier clos avec un ADR proposé) ; seul AC-4 fixait une partie de l'ordre.
- Écarté : laisser l'ordre aux tests de la tranche 1, parce qu'il les fige.
- Conséquence : `not-installed` > `companion` > `no-work-item` > `no-spec` > `closed` > `epic` > `spike-without-tdd` > `supervision-invalid` > `adr-to-accept` > `reserved-command` > `run` ; `no-progress` ne remplace qu'un `run` à empreinte identique.

## 2026-12-11 : sortie de `atelier autopilot`
- Contexte : la spec ne fixe ni l'empreinte d'un arrêt sans chantier lisible, ni le code de sortie de `stop`, ni l'appel sans `--json`.
- Écarté : une sortie JSON implicite sans `--json`, parce qu'une sortie implicite est un piège ; une empreinte calculée sans chantier.
- Conséquence : `fingerprint` vaut `null` pour `no-work-item`, `not-installed`, `companion`, `no-spec` ; code 0 pour `run` et `stop`, 2 pour une empreinte illisible ; sans `--json`, erreur d'usage.

## 2026-12-11 : l'empreinte est un JSON canonique encodé en base64url
- Contexte : AC-6 exige qu'une empreinte illisible fasse sortir la commande en erreur.
- Écarté : un sha256 tronqué, parce que « illisible » s'y réduirait à un contrôle de format.
- Conséquence : module pur sans import ; décodage ou forme invalide donne le code 2.

## 2026-12-11 : ni débrayage ni fichier ADR non reconnu ne sont traités par l'autopilot
- Contexte : `/atelier:off` actif ; un fichier du dossier `adr/` dont le nom n'est pas celui d'un ADR.
- Écarté : un arrêt dédié au débrayage, parce que l'utilisateur l'a déclenché et que `status` le signale ; un arrêt sur un nom inconnu, parce que `close-check` le refuse déjà.
- Conséquence : seuls les fichiers qui passent `isAdrFileName` comptent comme ADR proposés.

## 2026-12-11 : TDD par tranche
- Contexte : la spec porte `tdd: yes` ; deux tranches n'ont rien à tester.
- Écarté : forcer des tests sur du texte de skill ou du site.
- Conséquence : TDD aux tranches 1, 2, 3 et 5 ; pas de TDD à la tranche 4 (contrat de fin d'étape) ni à la tranche 6 (site), vérifiées par revue.

## 2026-12-11 : matrice du site en phrases, sans la ligne `minimal`
- Contexte : AC-12 demande une matrice supervision × avec ou sans autopilot.
- Écarté : lister les commandes par case, parce que la matrice doit rester synthétique ; une ligne `minimal` assortie d'une note « se comporte comme `light` », parce qu'elle serait réécrite au lot 4.
- Conséquence : une phrase par case (ce qu'on tape, ce qu'on décide) ; lignes `full` et `light`, `minimal` ajoutée au lot 4 ; AC-12 à amender avant la tranche 6.

## 2026-12-11 : matrice du site avec ses trois lignes, sans note
- Contexte : retour sur l'entrée précédente ; FEAT-82 (supervision `minimal`) suit de près et l'utilisateur est seul à lire le site.
- Écarté : retirer la ligne `minimal` (amendement d'AC-12 inutile) ; une note « se comporte comme `light` », réécrite au lot 4.
- Conséquence : lignes `full`, `light`, `minimal` conformes à AC-12 ; la ligne `minimal` décrit le comportement visé, en avance de quelques jours sur FEAT-82.

## 2026-12-11 (Claude) : forme des faits de l'autopilot et test de propriété, aux tests de la tranche 1
- Contexte : écriture des tests de la tranche 1 ; le plan prévoit un test de propriété sur les `CASES` de `test/next-step-command.test.mjs`, non exportés et figés ; la relecture des tests demande un test par la CLI d'un chantier actif sans spec.
- Écarté : exporter `CASES` (réouverture d'un test figé pour un mot) ; le test par la CLI du chantier sans spec, parce que `resolveActiveWorkItem` ne désigne qu'un chantier qui a une spec : le cas ne se produit pas par la CLI.
- Conséquence : `autopilotDecision(facts)` reçoit le résumé de `atelier status --json` plus `proposedAdrs` (noms des fichiers d'ADR proposés, filtrés par `isAdrFileName`) ; le test de propriété énumère toutes les valeurs de `nextCommand`, hors liste comprises ; `no-spec` n'est testé que sur la fonction pure.

## 2026-12-11 : commande hors liste blanche et erreur d'usage de `atelier autopilot`
- Contexte : implémentation de la tranche 1 ; la spec ne nomme pas le code d'une commande ni réservée ni d'étape (`/atelier:new` d'un chantier signé, `/atelier:autopilot`…), ni le code de sortie sans `--json`.
- Écarté : un code propre aux commandes inconnues, absent des codes de la spec ; le code 1 pour l'erreur d'usage (celui de `main` pour une commande inconnue).
- Conséquence : toute commande hors liste blanche donne `stop` / `reserved-command` avec cette commande ; sans `--json`, usage et code 2, comme une empreinte illisible.

## 2026-12-11 : OD1, l'aide `facts()` des tests de la tranche 1 est corrigée, la règle « `nextCommand` vide → `no-work-item` » retirée
- Contexte : overfit-checker, tranche 1 ; `facts({ workItem: null })` étalait le FEAT-20 par défaut, et `implementer` avait ajouté une règle qui ne sert qu'à ce test et rend une raison fausse.
- Écarté : garder la règle documentée (branche morte qui ment) ; une erreur interne pour un chantier lisible sans commande (plante là où un arrêt suffit).
- Conséquence : réouverture des tests (`/atelier:write-tests`), aide corrigée sans changer d'assertion ; un chantier lisible sans commande donne `stop` / `reserved-command`, `command: null`, avec l'empreinte.

## 2026-12-11 : OD2, « SPIKE sans TDD » se lit sur le `tdd` de la spec, pas sur `testDrivenPhase`
- Contexte : overfit-checker, tranche 1 ; `testDrivenPhase` vaut aussi `none` pour un SPIKE `tdd: yes` sur une tranche « TDD : non » ou à sa revue du chantier sans tests figés, que l'autopilot arrêtait à tort.
- Écarté : l'heuristique `slice == null` (signal indirect, un cas reste faux) ; ne rien faire.
- Conséquence : la CLI ajoute aux faits le `tdd` de la spec ; arrêt `spike-without-tdd` si SPIKE et `tdd` différent de `yes` ; même réouverture des tests qu'OD1, cas SPIKE de la table complétés et test ajouté pour un SPIKE en TDD sur une tranche sans TDD.

## 2026-12-11 : le `tdd` de la spec est lu par `lib/cli/autopilot.mjs`, pas ajouté au résumé de `status --json`
- Contexte : correction d'OD2 ; l'autopilot a besoin du `tdd` brut de la spec, absent du résumé.
- Écarté : une clé `tdd` dans le résumé de `lib/cli/next-step.mjs`, parce qu'elle changerait la sortie de `atelier status --json` sans besoin.
- Conséquence : la commande lit `spec.data.tdd` sur le chantier brut que rend `readStatus` et l'ajoute aux faits sous `workItem.tdd`. Relance de l'overfit-checker : aucun point.

## 2026-12-11 (Claude) : `isSpikeWithoutTdd` normalise lui-même la casse du type
- Contexte : RD1 de la revue de la tranche 1 ; `sliceState` passe le type brut de la spec, `autopilotDecision` un type déjà en majuscules.
- Écarté : normaliser chez chaque appelant, parce que la règle se dédoublerait encore.
- Conséquence : le prédicat de `lib/slices.mjs` met `type` en majuscules avant de comparer.

## 2026-12-11 : l'arrêt `no-progress` donne la commande de l'étape restée sans effet
- Contexte : relecture des tests de la tranche 2 (test-reviewer) ; la spec veut que chaque arrêt dise quelle commande l'utilisateur lance, sans fixer `command` pour `no-progress`.
- Écarté : `command: null`, parce que la skill devrait alors formuler la reprise elle-même (règle hors de la CLI) ; ne rien fixer.
- Conséquence : `command` d'un arrêt `no-progress` vaut la commande d'étape qui aurait été lancée ; les tests l'assertent.

## 2026-12-11 : un test de progrès hors de la liste d'AC-6 (tests regelés pendant `build`)
- Contexte : relecture des tests de la tranche 2 ; une empreinte réduite à l'identifiant, la tranche et la commande passerait tous les tests, alors que §3 y met `testsCommit` et les autres faits.
- Écarté : s'en tenir aux progrès énumérés par AC-6, parce qu'un fait manquant arrêterait l'autopilot à tort.
- Conséquence : test pur d'un regel pendant `build` (`testsCommit` change, commande inchangée).

## 2026-12-11 (Claude) : tests de `--after` dans `test/autopilot-progress.test.mjs`, `facts()` dans `test/helpers-autopilot.mjs`
- Contexte : le plan prévoyait la scission de `test/autopilot.test.mjs` en `autopilot-command.test.mjs` au-delà de 400 lignes ; les tests de `--after` forment leur propre sous-domaine.
- Écarté : déplacer les tests par la CLI de la tranche 1 dans `autopilot-command.test.mjs`, parce qu'ils sont répartis dans tous les `describe` du fichier.
- Conséquence : nouveau fichier du sous-domaine `--after` ; l'aide `facts()`, partagée par les deux fichiers, déplacée à l'identique dans `helpers-autopilot.mjs` ; `autopilot.test.mjs` reste sous 400 lignes.

## 2026-12-11 : l’empreinte passée à `--after` est vérifiée avant toute décision, sur son jeu exact de clés
- Contexte : implémentation de la tranche 2 ; les tests exigent le code 2 même quand la décision est un arrêt.
- Écarté : ne vérifier l'empreinte que pour un `run`, parce qu'une empreinte forgée passerait sur un arrêt ; accepter tout objet JSON, parce qu'un objet étranger ou incomplet serait pris pour une empreinte.
- Conséquence : `assertReadableFingerprint` (pur, lève une erreur) ; la CLI la convertit seule en code 2.

## 2026-12-11 : OD3, l'empreinte doit être exactement sa forme canonique
- Contexte : overfit-checker, tranche 2 ; le décodage base64url de Node ignore les bits de fin, donc une empreinte au dernier caractère altéré ou suivie d'un `A` passait le contrôle et manquait `no-progress`.
- Écarté : comparer la chaîne sans ré-encodage, parce qu'elle ne couvre pas ces bits ignorés.
- Conséquence : la valeur décodée est ré-encodée par la même fonction que `fingerprintOf` (`encodeFingerprint`) et doit redonner `after`. Corrigé sans test ajouté : la table des empreintes illisibles reste celle des tests figés.

## 2026-12-11 : OD4, seule la lecture de l'empreinte donne le code 2
- Contexte : overfit-checker, tranche 2 ; le `try` de la CLI englobait toute la décision, donc un bogue futur aurait été présenté comme une empreinte illisible.
- Écarté : une classe d'erreur dédiée, plus lourde pour le même effet.
- Conséquence : la CLI appelle `assertReadableFingerprint` seule dans le `try`, puis `autopilotDecision` hors du `try` (qui la revérifie, contrat de la fonction pure) ; commentaire de `autopilotDecision` corrigé.

## 2026-12-12 : OD5, `atelier autopilot` refuse toute option inconnue
- Contexte : overfit-checker, tranche 2 ; `--after=<empreinte>` et les options inconnues étaient ignorés en silence (décision rendue, code 0), soit le repli qu'AC-6 interdit : une coquille dans la skill de la tranche 5 ferait boucler l'autopilot sur une étape sans effet.
- Écarté : accepter aussi `--after=…`, parce qu'une seconde syntaxe à maintenir laisserait toute autre option mal écrite ignorée ; ne rien faire.
- Conséquence : seuls `--json` et `--after <valeur>` sont acceptés ; tout autre mot (y compris `--after` répété ou sans valeur) donne l'usage et le code 2, avant la lecture de l'état. Test ajouté par réouverture des tests.

## 2026-12-13 : RD7, une empreinte mal recopiée mais bien formée reste acceptée
- Contexte : revue 1 de la tranche 2 ; une altération au milieu de l'empreinte donne souvent un JSON valide aux bonnes clés, lu comme un autre état (`run` au lieu de `no-progress`).
- Écarté : contrôler le type des valeurs (ne détecte qu'une partie des altérations) ; une somme de contrôle (change un surcoût d'une étape en arrêt de l'autopilot).
- Conséquence : la limite est écrite dans le commentaire d'`assertReadableFingerprint` ; une recopie fautive coûte au pire une étape relancée, comme une empreinte perdue.

## 2026-12-13 (Claude) : la règle d'EPIC-55 sur les preuves ponctuelles rédigée dans `test-writer`
- Contexte : implémentation de la tranche 3 ; la règle n'est énoncée dans aucune skill ni aucun agent, ni sur la branche ni sur `main` (seules deux phrases sur le retrait d'une preuve) ; l'overfit-checker la juge fidèle à EPIC-55 §4 et AC-4.
- Écarté : renvoyer à une règle de skill qui n'existe pas ; laisser `test-writer` sans règle.
- Conséquence : `agents/test-writer.md` porte la règle ; une preuve ponctuelle n'est écrite que si le plan la nomme, sinon elle est rendue comme décision. Le manque d'EPIC-55 AC-6 dans `write-tests`, `build` et `implementer` reste antérieur à ce chantier.

## 2026-12-13 : OB1, `test-writer` exécute une modification de test figé décidée par l'utilisateur
- Contexte : overfit-checker, tranche 3 ; `test-writer` s'interdisait toute modification d'un test figé et la skill ne les touche plus : une réouverture qui change une assertion (après amendement) ou le retrait d'une preuve ponctuelle tournait en boucle, ou la session principale réécrivait le test elle-même.
- Écarté : amender AC-10 (lu comme « jamais de sa propre initiative ») ; une exception réduite aux seules décisions nommées, qui ferait passer chaque retrait de preuve par une décision ; ne rien faire.
- Conséquence : exception bornée. L'agent modifie ou retire un test figé seulement quand un point à traiter du brief porte la décision de l'utilisateur sur ce test (avec son identifiant), ou pour retirer une preuve ponctuelle nommée au plan, lors d'une réouverture qui en donne la raison ; la skill transmet la décision comme point à traiter.

## 2026-12-13 (Claude) : OD6 et OD7, toute correction de tests passe par un `test-writer` neuf
- Contexte : overfit-checker, tranche 3 ; en `full`, la skill corrigeait encore elle-même après la relecture, et deux consignes se contredisaient (« lancé une seule fois » contre « relancé neuf »).
- Conséquence : corrections directes. Les retours de relecture en `full` et le choix de l'utilisateur sur une décision rendue passent par un `test-writer` neuf, en points à traiter ; le choix est consigné dans `decisions.md` s'il change quelque chose ; l'agent est lancé neuf à chaque passage.

## 2026-12-13 : OD8, `test-writer` seule source des règles d'écriture des tests
- Contexte : overfit-checker, tranche 3 ; les règles des étapes 1 et 2 étaient en double dans la skill et dans l'agent, et la copie de l'agent avait déjà perdu quatre détails.
- Écarté : garder les deux copies et les réaligner (deux textes à tenir synchrones) ; ne rien faire (la dérive grandit).
- Conséquence : les règles vivent dans `agents/test-writer.md` (avec la phrase d'EPIC-55 sur la moitié négative d'un test) ; la skill ne garde que ce qu'elle vérifie au retour de l'agent, et ce qu'un test y exige.

## 2026-12-13 : OD9, question ouverte sur la raison d'une réouverture, reportée à la tranche 4
- Contexte : overfit-checker, tranche 3 ; `write-tests` demande la raison d'une réouverture sans options ni recommandation (AC-13). Le défaut est antérieur au chantier.
- Écarté : corriger dans la tranche 3 ; l'accepter comme exception.
- Conséquence : traité à la tranche 4, qui retouche `write-tests` pour AC-13 : on y proposera une raison tirée du contexte en recommandation, avec l'option « ne pas rouvrir ».

## 2026-12-13 (Claude) : OD10 à OD12, suites de la correction d'OB1 et d'OD8
- Contexte : overfit-checker, relance sur la tranche 3.
- OD10 : une décision de l'utilisateur sans identifiant (argument, conversation, retour de relecture en `full`) n'autorisait pas `test-writer`, et rien ne la distinguait d'une correction directe du relecteur. Corrigé : elle passe en point à traiter marqué « décision de l'utilisateur », avec l'identifiant de la décision rendue ou un identifiant attribué par la skill (`U1`…), qui cite le test et l'option choisie ; seul un point ainsi marqué, ou le retrait d'une preuve ponctuelle, autorise l'agent.
- OD11 : un renvoi vers « Scission » à l'étape 1, cassé par OD8, renvoie désormais à `agents/test-writer.md`.
- OD12 : le contrôle au retour avait perdu ses exceptions (caractérisation d'un REF, comportement déjà en place) : elles sont rétablies. Les deux détails perdus par OD8 (étiquette d'un REF, critère TEC vérifié hors test) sont rendus à `test-writer`.
- Un retour du relecteur (`OD…`) ne porte jamais le marqueur « décision de l'utilisateur », même s'il propose de modifier un test figé : c'est écrit dans la skill et dans l'agent. La règle générale de la preuve ponctuelle garde « le plan (ou la spec, sans plan) », plus précise que la forme alignée ailleurs.

## 2026-12-13 : RD12, limite du contrôle des tests figés écrite dans `write-tests`, contrôle par la CLI en suite
- Contexte : revue 2 de la tranche 3 ; après RB1, `write-tests` disait que `freeze-tests` protège les tests figés, alors qu'il ne compare rien en tranche 1 (pas de `slice_base`) et accepte tout pendant une réouverture ; `new-tests` ne liste pas les tests existants modifiés.
- Écarté : rétablir la comparaison en prose dans la skill (contraire à RB1 et à l'ADR 0026) ; ne rien faire (texte faux) ; corriger la CLI dans ce chantier (hors périmètre).
- Conséquence : la skill écrit la limite exacte (cf16c0a). Suite à porter dans « Suites » du bilan : un chantier TEC où `new-tests --json` rend les tests existants modifiés depuis le point de départ et où `freeze-tests` compare aussi en tranche 1.

## 2026-12-13 (Claude) : contrat de fin d'étape en une section identique dans les quatre skills
- Contexte : implémentation de la tranche 4 (AC-9).
- Écarté : une règle répartie dans chaque « Suite », ou un texte propre à chaque skill, parce qu'il divergerait et serait plus long à relire.
- Conséquence : section `## Fin d'étape` identique en fin de `plan`, `write-tests`, `build` et `review` ; chaque « Suite » dit « sans la lancer » et y renvoie ; `/atelier:close` et `/atelier:adr` y sont interdits avec `amend` et `sign` (ADR 0046) ; `step-runner` y est nommé avant d'exister (tranche 5).

## 2026-12-13 (Claude) : OD9 traité, la raison d'une réouverture se propose
- Contexte : report d'OD9 (tranche 3) ; AC-13 en tranche 4.
- Écarté : une raison libre sans proposition (question ouverte).
- Conséquence : `write-tests` propose de rouvrir pour une raison tirée du contexte, pour une autre que l'utilisateur donne, ou de ne pas rouvrir, avec recommandation et conséquences ; sans raison choisie, pas de réouverture. AC-13 appliqué aussi à `plan` (paragraphe « Sollicitations », validation du plan et relance du planner en options) et à `review` (renommage des points sans identifiant).

## 2026-12-13 (Claude) : RD16, l'interdiction d'enchaîner sous `step-runner` se reprend dans l'agent
- Contexte : revue 1 de la tranche 4 ; RD16 corrigé dans le contrat de fin d'étape (« à la main seulement »).
- Conséquence : `agents/step-runner.md` (tranche 5) dit aussi qu'il n'exécute que la commande confiée, sans lancer l'étape suivante ; à vérifier en revue de la tranche 5.

## 2026-12-13 (Claude) : préalable de la tranche 5, capacités de Claude Code vérifiées
- Contexte : plan, tranche 5 ; essai dans une session cloud (Claude Code 2.1.346) et doc officielle (code.claude.com/docs/en/sub-agents).
- Constaté : un sous-agent invoque une skill (`atelier:status` lancée par un sous-agent) et se reprend par son identifiant avec son historique (`SendMessage`). Un sous-agent n'a pas eu l'outil `Agent` : la session cloud fixe `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`. La doc dit l'imbrication active par défaut jusqu'à trois niveaux, coupée par `1`, et qu'un agent dont `tools` omet `Agent` ne lance aucun sous-agent ; l'outil s'appelle `Agent` depuis 2.1.63 (`Task` avant).
- Écarté : amender la spec (la capacité existe dans Claude Code, seul cet environnement la coupe) ; un repli sans imbrication (ADR 0011).
- Conséquence : `step-runner` déclare `Skill` et `Agent` dans `tools` (test d'AC-8) ; le site (tranche 6, limites) documente l'exigence `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` ≥ 2 (défaut 3) en plus de la version minimale, et le fait que les sessions cloud de ce type la coupent ; l'imbrication à deux niveaux reste à éprouver en local au lot 4.

## 2026-12-13 (Claude) : `step-runner` se règle seulement par ses options, `/atelier:autopilot` n'accepte que `stop`
- Contexte : tranche 5, implementer ; le test d'AC-7 exige l'appel d'`agent-settings step-runner` sans `--args`.
- Écarté : un argument `[modèle] [effort]` à `/atelier:autopilot`, sans objet sans `--args`.
- Conséquence : tout autre argument est refusé, avec `stop` et `/plugin configure atelier` cités. L'interdiction de `sign`, `close`, `adr`, `amend` et `autopilot` est écrite dans l'agent et dans la skill, pour que chaque texte tienne seul.

## 2026-12-13 (Claude) : OD13, OD14, OD15 corrigés (corrections directes, overfit-checker, tranche 5)
- OD13 : un sous-agent qui ne peut pas être repris ne relance pas le même brief ; l'autopilot oublie l'empreinte et relit `atelier autopilot --json` (AC-7, sans exception).
- OD14 : l'autopilot relaie options, recommandation et conséquences telles que le sous-agent les a rendues, sans recommandation à lui (ADR 0046).
- OD15 : une réponse qui demande `sign`, `close` ou `adr` arrête l'autopilot sans reprendre le sous-agent, comme l'amendement.

## 2026-12-13 : OB2, `step-runner` refuse l'étape sans l'outil `Agent`
- Contexte : overfit-checker, tranche 5 ; avec `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` (sessions cloud), `step-runner` ferait lui-même le travail d'`implementer` ou du relecteur, et une revue `light` se validerait sans relecteur indépendant, en silence.
- Écarté : documenter seulement la limite au site (tranche 6), qui laisse l'échec silencieux.
- Conséquence : sans `Agent`, `step-runner` s'arrête dès le départ sur `Arrêt :` en citant la cause ; l'étape se lance à la main. Un refus, pas un repli (ADR 0011).

## 2026-12-13 : OD16, le `message` d'un arrêt est affiché tel quel, jamais interprété
- Contexte : la spec (§3) dit le `message` « jamais lu par la skill » ; l'intention est qu'aucune décision n'en dépende.
- Écarté : ne citer que `reason` et `command` (code brut pour l'utilisateur, ou traduction qui doublerait la CLI).
- Conséquence : la skill décide sur `action`, `reason`, `command` seulement, et affiche `message` tel quel.

## 2026-12-13 : OD17, `atelier status --json` une fois par lancement de l'autopilot
- Contexte : la skill lit les chemins du chantier par `status --json`, sans dire quand.
- Écarté : ajouter `directory` à `atelier autopilot --json` (contrat changé, test et amendement).
- Conséquence : appel unique par lancement, chemins réutilisés d'une étape à l'autre.

## 2026-12-13 : RD22, l'imbrication des sous-agents s'éprouve en local avant la revue du chantier
- Contexte : revue 1 de la tranche 5 ; le préalable n'a constaté que l'appel d'une skill et la reprise par identifiant, la session cloud coupant l'imbrication.
- Décidé : l'utilisateur fait un essai local (plugin de la branche) pendant la tranche 6 ; résultat consigné ici, RD22 traité à la revue de la tranche 6.
- Conséquence : si l'essai échoue, `/atelier:amend`, jamais un contournement (plan, risques).

## 2026-12-13 (Claude) : page de l'autopilot dans « Travailler avec l'agent », tranche 6
- Contexte : implémentation de la tranche 6 (site, AC-12) ; le plan ne fixe pas la place de la page.
- Écarté : une page dans `site/cycle/`, parce que l'autopilot est une manière de mener le cycle, pas une de ses étapes.
- Conséquence : `site/agent/autopilot.md`, après « Les sous-agents ». Pour les arrêts sans commande, la page dit quoi faire : `spike-without-tdd`, l'étape à la main ; `epic`, un chantier enfant. Après `/clear`, la page dit qu'une étape en cours est relancée par un sous-agent neuf, déduit de la mémoire de l'autopilot (§2 de la spec) sans être écrit tel quel dans la skill. Les options `step_runner_*` et `test_writer_*` étaient déjà dans `configuration.md` : seul un paragraphe de résolution est ajouté.

## 2026-12-13 : RD22, imbrication des sous-agents éprouvée en local par l'autopilot lui-même
- Contexte : revue 1 de la tranche 6 ; l'essai local décidé pour RD22 n'était pas consigné, et `site/reference/limites.md` annonçait l'imbrication comme non éprouvée.
- Constaté : session locale sous Windows, Claude Code 2.1.346, `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` non défini (3 par défaut), plugin de la branche (skills chargées depuis `plugins/atelier` du dépôt ; `/atelier:autopilot` n'existe que sur la branche). `/atelier:autopilot` a lancé `step-runner`, qui a invoqué les skills `review` puis `build` et lancé lui-même `reviewer` et `implementer` par l'outil `Agent` (deuxième niveau) ; repris par son identifiant (`SendMessage`) avec la réponse de l'utilisateur, il a poursuivi l'étape avec son historique.
- Écarté : un essai manuel séparé, qui n'éprouverait rien de plus ; `/atelier:amend`, l'essai ayant réussi.
- Conséquence : la limite du site dit l'imbrication et la reprise éprouvées en 2.1.346 ; RD22 corrigé, AC-12 complet.

## 2026-12-13 : mode direct de l'autopilot quand l'imbrication est coupée (amendement, tranche 7)
- Contexte : en session cloud, `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` : `step-runner` refuse chaque étape (OB2), l'autopilot y est inutilisable. Essai cloud du 2026-12-13 (Claude Code 2.1.346), sur une branche jetable dont `.claude/settings.json` porte `"env": {"CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH": "3"}` : une session neuve voit la variable à 3 et un sous-agent y lance un sous-agent ; sans ce réglage, elle vaut 1. La CLI hérite des variables de Claude Code.
- Décidé : la CLI rend `mode` (`direct` sous 2) ; en mode direct l'autopilot invoque la skill d'étape dans la session principale, ses sous-agents restant neufs. L'étape elle-même n'a pas de contexte neuf (précisé dans la spec).
- Écarté : le refus en cloud (autopilot inutilisable dans l'usage principal de l'utilisateur) ; documenter seulement le réglage `env` (non documenté par Claude Code, impossible en compagnon, ADR 0021) ; un paramètre qui force le mode (aucun cas réel, ADR 0011).
- Revient sur : « skills d'étape exécutées dans la session principale » (2026-12-10), écarté pour l'isolation, qui reste celle du mode par défaut ; « un repli sans imbrication » (préalable de la tranche 5, OB2) : OB2 refusait qu'un `step-runner` fasse le travail d'un relecteur ; en mode direct chaque relecture reste faite par un sous-agent neuf, et le cas cloud est réel.
- Pas d'ADR : l'ADR 0043 exige déjà qu'une commande d'étape fonctionne lancée à la main ; le mode direct est ce cas, la commande étant tapée par l'enchaîneur.

## 2026-12-13 : tranche 7, points laissés ouverts par l'amendement (plan)
- Étape qui s'arrête d'elle-même en mode direct (amendement, test à revoir, échec) : l'autopilot s'arrête comme sur `Arrêt :` ; couvert par §2 (« arrêts … ceux du mode `step-runner` »). Écarté : un second amendement d'AC-15, simple paraphrase.
- « Fin d'étape » de `plan`, `write-tests`, `build`, `review` : une ligne identique pour le mode direct, compatible avec AC-9.
- Entier : `/^-?\d+$/`, sans espaces ; toute autre valeur (vide, ` 1`, `+1`, `1.0`) compte comme absente, donc 3 et `step-runner`.
- `atelier agent-settings step-runner` : lancé au premier `run` en mode `step-runner` seulement, pour ne pas annoncer un modèle inutilisé.
- Option A : `mode` calculé dans `autopilotDecision` (module pur). Écarté : B, qui mettrait « `null` sur un arrêt » dans `lib/cli/`.
- Hors chantier : `env` dans `.claude/settings.json` de ce dépôt.

## 2026-12-13 : tranche 7, choix d'implémentation du mode direct
- `stepMode(rawDepth)` reste dans `lib/autopilot.mjs` (108 lignes), sans scission ; option A du plan (mode calculé dans le module pur).
- « Fin d'étape » des quatre skills d'étape : une ligne minimale (sollicitations posées directement, ni suite ni commande à accord direct, rend la main). Écarté : y décrire le comportement de l'autopilot, déjà porté par sa skill.
- Site : le refus `Arrêt :` d'un `step-runner` sans imbrication est conservé, présenté comme un cas hors autopilot, puisque l'autopilot passe alors en mode direct.
- AC-15 vérifié par revue seulement : la première exécution réelle du mode direct est à consigner au bilan.

## 2026-12-13 : OD18 et OD19, corrections directes du contrôle de surapprentissage (tranche 7)
- OD18 : la condition de `--after` dans la boucle de l'autopilot ne citait que `Étape terminée :` ; elle couvre aussi la « Fin d'étape » atteinte en mode direct. Corrigé.
- OD19 : skill autopilot (`stop`, « Mémoire ») et site (`agent/autopilot.md` : lancement, pause, limite de contexte, version ; `reference/limites.md` ; `reference/commandes.md`) décrivaient le seul mode `step-runner` ; mode précisé à chaque passage, version minimale du mode direct (un niveau, Claude Code 2.1.346) ajoutée. Corrigé.

## 2026-12-13 : OD20, hook de fin de tour pendant une étape en mode direct
- Contexte : en mode direct, la skill d'étape et l'autopilot partagent la session ; l'autopilot disait « rappelle l'étape et arrête-toi », `build` « relance `implementer` ».
- Décidé : pendant une étape en mode direct, le hook se traite selon la skill d'étape, sans jamais corriger soi-même ; la règle de l'autopilot vaut en mode `step-runner` et entre deux étapes. Corrigé.
- Écarté : garder l'arrêt (chaque contrôle rouge casserait l'enchaînement en cloud) ; ne rien faire (comportement laissé à l'interprétation).

## 2026-12-13 : OD21, « Arrêt : test à revoir » en mode direct
- Contexte : en mode direct, `build` pose lui-même sa question à trois options, alors que l'autopilot doit s'arrêter.
- Décidé : arrêt de la boucle, comme en mode `step-runner` (spec) ; l'autopilot ne laisse pas `build` poser sa question, il donne la raison et la commande à lancer. Corrigé.
- Écarté : traiter l'arrêt comme une sollicitation de l'étape (écart à la spec) ; ne rien faire (consignes contradictoires).

## 2026-12-13 : seuil du mode direct gardé à 2
- Contexte : question de l'utilisateur à la validation de la tranche 7. Observé : à 1 (cloud), un sous-agent n'en lance pas d'autre ; à 3 (local, défaut), `step-runner` lance les sous-agents de l'étape. `step-runner` est à la profondeur 1, ses sous-agents à la profondeur 2, aucun ne va plus loin : 2 suffit.
- Écarté : monter le seuil à 3 (amendement d'AC-14 pour un réglage sans usage réel) ; éprouver 2 avant le commit (branche jetable pour ce même cas).
- Conséquence : la valeur 2 n'est pas éprouvée ; à consigner au bilan. Une erreur sur ce point se verrait (`Arrêt :` de `step-runner`), elle ne serait pas silencieuse.

## 2026-12-14 : revue du chantier, RB2 : « test à revoir » relayé comme une sollicitation (revient sur OD21)
- Contexte : en mode direct, l'autopilot empêchait `build` de poser sa question à trois options sur un « Arrêt : test à revoir » d'`implementer`, et `step-runner` le rangeait sous `Arrêt :`. OD21 l'avait décidé en croyant suivre la spec ; or la spec ne range pas ce cas parmi les arrêts et dit qu'une sollicitation n'en est pas un, et l'ADR 0046 exige que la question arrive telle quelle.
- Décidé : option A. Dans les deux modes, c'est une sollicitation de `build` : posée par `build` en mode direct, rendue en `Sollicitation :` par `step-runner`. Une demande d'amendement dans la réponse arrête l'autopilot, comme avant. Corrigé (08c99cf).
- Écarté : B, garder l'arrêt en rendant la question entière (l'utilisateur relance à la main sans raison) ; C, un ADR qui remplace l'ADR 0046 (affaiblit une garantie).
- Revient sur : OD21 (2026-12-13), et la première ligne des points laissés ouverts de la tranche 7 (2026-12-13).

## 2026-12-14 : revue du chantier, RD38 : regel du 2026-12-14 sans `test-reviewer`
- Contexte : la réouverture du 2026-12-14 annonçait des traces ajoutées aux fixtures ; le commit 2230e71 ajoute aussi deux tests, et le regel (9b66e62) s'est fait sans `test-reviewer` (ADR 0035, 0036), le plugin installé dans l'environnement (0.30.0) étant antérieur à la garde de FEAT-109.
- Décidé : option B, exception acceptée ; la revue du chantier tient lieu de relecture des deux tests, jugés justes ; l'écart est à noter au bilan avec sa cause.
- Écarté : A, rouvrir et regeler (un test touché pour rien, revue du chantier rendue obsolète) ; C, amender la spec (même coût).

## 2026-12-14 : revue du chantier, RD39 : contrat de fin d'étape du mode direct
- Contexte : en mode direct, une commande d'étape invoquée par l'enchaîneur dans sa session pose ses sollicitations, ne lance ni la suite ni une commande à accord direct, et rend la main. Cette règle s'impose à toute future commande d'étape ; l'entrée du 2026-12-13 (mode direct) disait « Pas d'ADR » en assimilant ce cas au lancement à la main, ce qu'il n'est pas (la suite demandée par l'utilisateur n'y est pas lancée).
- Décidé : option A, un ADR proposé, complément de l'ADR 0043, sans le remplacer.
- Écarté : B, une portée « chantier » (l'ADR 0043 resterait incomplet pour l'auteur d'une prochaine commande d'étape) ; ne rien faire.
- Revient sur : « Pas d'ADR » de l'entrée du 2026-12-13 (mode direct).
- Portée : projet, ADR 0048

## 2026-12-14 : relecture de l'ADR 0048 avant acceptation
- Contexte : deux passages de `spec-critic` en mode ADR.
- Décidé (par l'utilisateur) : AB2, arrêt, pause ou commande à accord direct arrêtent l'enchaîneur (ADR 0046) ; AD7, une seule règle « comme à la main, sans jamais enchaîner », titre aligné ; AD8, rapport avec la dernière règle de l'ADR 0043 et son exception « traiter un point » ; AD9, conséquences propres à la règle (détection par la conversation, suite demandée passant par la CLI), contexte présenté comme hérité du mode direct ; AD10, l'enchaîneur ne lance que l'étape que la CLI désigne et s'arrête si elle en désigne une autre ; AD11, la commande lancée pour traiter un point suit la même règle.

## 2026-12-14 : ADR 0048 acceptée par Claude
