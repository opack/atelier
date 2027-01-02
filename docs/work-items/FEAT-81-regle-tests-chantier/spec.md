---
id: FEAT-81
type: FEAT
title: Règle des tests de chantier
status: done
branch: feat/FEAT-81-regle-tests-chantier
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-55
rel_depends_on: TEC-76, FEAT-79
spec_reviewed_at: 2026-12-23
slice_tdd: 
adrs_reviewed: 0058
slice: work-item
slice_base: e8a2f63d79647b65eb270922678c1a7a23352966
tests_commit: 
tests_reviewed_at: 
overfit_checked_at: 
last_slice: 4
reviewed_commit: ea81f216e4e436ac304745a0f3209673de1c3306
done_at: 2026-12-23
---

# FEAT-81 Règle des tests de chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 5 d'EPIC-55. La suite de tests a été nettoyée des tests qui ne prouvaient qu'un chantier passé (TEC-76, TEC-78, TEC-80), mais presque rien n'empêche d'en remettre.

La règle d'EPIC-55 (§4) n'est écrite en entier que dans l'agent `test-writer`, posée par FEAT-79. `test-reviewer`, `write-tests` et la page « Tests d'abord » du site ne parlent que du retrait d'une preuve ponctuelle, sans dire ce que c'est. `implementer` (tests d'une tranche « TDD : non »), `build`, `plan`, `planner`, `reviewer`, `close` et les templates n'en disent rien. Trois textes la contredisent même :
- `write-tests` et le site : on ne supprime un test que si un critère a disparu ;
- `build` : les tests des tranches précédentes ne se modifient pas, sans exception pour une preuve à retirer ;
- `reviewer` : tout `AC` doit être couvert par un test qui passe, donc un `AC` prouvé par une preuve retirée serait bloquant.

Si on ne fait rien, chaque migration ou `REF` remet des tests morts dans la suite, et un agent qui applique la règle se heurte aux autres. AC d'EPIC-55 visés : AC-4, AC-5, AC-6, AC-7.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**La règle.** Un test du projet protège un comportement durable. Un test qui ne sert qu'à valider le chantier qui l'écrit (migration, renommage, forme retirée absente, valeurs d'avant un `REF`) est un test de chantier. Il se réécrit en invariant positif durable (« on ne lit que X ») et reste ; à défaut, c'est une **preuve ponctuelle**, nommée d'avance et retirée. S'y ajoutent les quatre règles du §4 d'EPIC-55 : forme retirée sans test et forme interdite testée, garde-fou en liste blanche, test de texte limité au contrat avec le code, nom de test par le comportement.

**Le parcours d'une preuve ponctuelle.**
1. **Nommée** à la conception : le `planner` la propose, l'utilisateur la valide avec le plan. Le plan dit ce qu'elle prouve et son test ; sans plan, la spec le dit. Une preuve découverte en route est une décision de l'utilisateur, puis s'inscrit au plan (ou à la spec, par amendement).
2. **Écrite** comme un test ordinaire : emplacement habituel, framework du projet, lancée par les contrôles, gelée en TDD.
3. **Lancée une dernière fois**, puis **retirée** dans la dernière tranche qui livre du code (une tranche « sans livrable de code » ne compte pas), avant sa revue. Le journal (`decisions.md`) reçoit alors la preuve, le commit où elle figurait et le résultat de ce lancement, pour que le bilan ne dépende d'aucune mémoire de session. Si une correction ultérieure touche ce que la preuve vérifiait, l'agent la rejoue depuis ce commit sur le code corrigé, sans la remettre dans la suite, et complète la trace (SD5).
4. **Citée** au bilan, avec la PR qui garde le commit après une fusion par squash.

**L'ordre du retrait.**
- Dernière tranche de code en TDD : code vert et pas encore commité, dernier lancement, réouverture, retrait, relecture et regel, `overfit-checker`, puis validation et commit du code. Le commit cité est celui des tests figés où la preuve figurait : il ne contient pas le code final, mais la preuve se rejoue en y reprenant son fichier. Le code se commite après le regel parce que la CLI compte le code livré depuis le dernier gel : dans l'ordre inverse, elle désignerait `/atelier:build` sans fin (SB1).
- Dernière tranche de code « TDD : non » : deux commits, exception à « un commit par tranche ». Le premier porte le code et la preuve ; après le dernier lancement, une seconde mission d'`implementer` retire la preuve, commitée à part (SB2).

**Qui décide du retrait.** Nommer la preuve dans le plan ou la spec validés est la décision que demande la table de l'ADR 0036 pour retirer une assertion figée. En `full`, l'utilisateur donne en plus son accord à la réouverture. En `light` et `minimal`, l'agent rouvre sans question et l'annonce. Pour un test que ni le plan ni la spec ne nomme, la table de l'ADR 0036 s'applique telle quelle (tant que FEAT-82 n'est pas livré, `minimal` suit `light`) (SB3).

**La revue** signale en `RD` un test de chantier qui n'est ni un invariant positif ni une preuve nommée, et en `RB` une preuve encore présente à la revue de la dernière tranche qui livre du code (ou à celle du chantier). Ce `RB` se corrige par le même retrait, avec la même trace (SD2).

**Hors périmètre.**
- Tout code nouveau dans la CLI ou les hooks : ni commande, ni contrôle, ni terme lu par atelier (EPIC-55 §4).
- `templates/process.md` et la section Process des `CLAUDE.md` : écart au plan d'EPIC-55, voir `decisions.md`.
- Reprendre les tests existants (lots 3, 4 et 6, livrés) ou les chantiers déjà clos.
- Les `SPIKE` (leur code et leurs tests sont tous retirés avant la clôture) et les `EPIC` (chaque enfant applique la règle).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **Skills** : `write-tests`, `build`, `plan`, `close`, et `review` si le mandat du relecteur l'exige. **Agents** : `implementer`, `planner`, `reviewer`, `test-writer`, `test-reviewer`, `overfit-checker`. **Templates** : `plan.md`, `report.md`, `spec-ref.md`, `spec-tec.md` (les migrations sont souvent des `TEC`).
- **Site** : `cycle/tests.md` porte la règle ; `cycle/conception.md`, `cycle/implementation.md`, `cycle/revue.md` et `cycle/cloture.md` disent ce qui les concerne et y renvoient ; `fondations/supervision.md` porte l'exception au retrait d'une assertion figée ; `reference/glossaire.md` définit « preuve ponctuelle » et « test de chantier ». Registre de l'ADR 0049.
- **Sans mécanisme nouveau**, vérifié dans `lib/tdd.mjs` et `lib/cli/tdd.mjs` : `reopen-tests` est refusée dans une tranche « TDD : non », où rien n'est gelé ; `freeze-tests` accepte un commit qui ne fait que supprimer un fichier de test. La réouverture efface les traces de `test-reviewer` et d'`overfit-checker` : les deux passent après le retrait, une seule fois pour `overfit-checker` avec l'ordre du §2.
- **Passages à aligner** (SD4) : `build` (« Arrêts, à tous les niveaux », « un commit par tranche », tests des tranches précédentes), `write-tests` (§0, `--ai` réservé à un test ajouté, « Supprimer un test »), `review` (§3), et les mêmes règles dans `fondations/supervision.md`, `cycle/revue.md`, `cycle/implementation.md` et `cycle/tests.md`.
- **Limite connue** : une preuve retirée seulement à la revue du chantier, code déjà commité, peut laisser `atelier status` désigner une mauvaise étape après le regel (FIX-48/F1, portée par FIX-58).
- **PR** : en projet, la PR se crée après le commit de clôture. Son lien s'ajoute donc au bilan ensuite, comme `close` le fait déjà en compagnon (`report pr`).
- `test-writer.md` cite « EPIC-55 » dans un titre, un identifiant propre à ce dépôt et livré chez les utilisateurs du plugin : à retirer.
- Ajouts localisés dans les textes d'EPIC-68 (risque du plan d'EPIC-55). Au 2026-12-23, aucune branche distante comparable à `main` ne modifie ces skills, agents, templates ou pages.
- ADR à créer au plan (EPIC-55 §4, « ADR »), limites comprises : après un squash, le commit cité n'est gardé que par la PR.
- Le plugin livré change : montée de version avant la fusion.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Tranché à la relecture : l'ordre du retrait (§2, SB1 et SB2).
- À trancher au plan : la forme sous laquelle le plan nomme une preuve (section à part ou ligne sous la tranche). Atelier ne la lit pas.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
Tous vérifiés en revue, par lecture des textes, sauf AC-11 (CI et commandes) : un test sur leur formulation est interdit par la règle elle-même.

- [ ] AC-1 : Étant donné `write-tests`, `build`, `test-writer`, `implementer`, `reviewer` et la page « Tests d'abord » du site, quand on les lit, alors chacun énonce la règle du §2 (test du projet ou test de chantier, forme retirée ou interdite, liste blanche, test de texte limité au contrat, nom par le comportement) ou, pour une skill, renvoie à l'agent qu'elle lance et qui l'énonce ; aucune skill, aucun agent, aucun template et aucune page cités au §3 ne contredit cette règle ni un autre de ces textes, et aucune skill, aucun agent ni aucun template du plugin ne cite EPIC-55.
- [ ] AC-2 : Étant donné un chantier qui doit prouver une migration, un renommage, une forme retirée ou les valeurs d'avant un `REF`, quand `/atelier:plan` le conçoit, alors le `planner` propose un invariant positif durable ou, à défaut, une preuve ponctuelle ; le plan validé nomme chaque preuve (ce qu'elle prouve, son test) et la tranche qui la retire, la dernière qui livre du code. Les templates `plan.md`, `spec-ref.md` et `spec-tec.md` y invitent, et `spec-ref.md` distingue le test de caractérisation (durable) des valeurs figées d'avant le `REF` (preuve ponctuelle).
- [ ] AC-3 : Étant donné un test de chantier que ni le plan ni la spec ne nomme, quand `test-writer` ou `implementer` pense devoir l'écrire, alors il ne l'écrit pas et le rend comme une décision ; si l'utilisateur l'accepte, la preuve est inscrite au plan (ou à la spec, par amendement, sans plan) avant d'être écrite.
- [ ] AC-4 : Étant donné une preuve nommée et une dernière tranche de code en TDD, quand le code de la tranche est vert, alors la preuve est retirée avant le commit du code et la revue, dans l'ordre du §2, par la réouverture existante, sa raison citant la preuve : en `full` après l'accord de l'utilisateur, en `light` et `minimal` sans question, par `reopen-tests --ai`, et annoncée. `write-tests` et le site citent ce cas parmi les suppressions permises. Une preuve signalée en `RB` à la revue du chantier se retire de la même façon.
- [ ] AC-5 : Étant donné une preuve nommée et une dernière tranche de code « TDD : non », quand `/atelier:build` la mène, alors le code et la preuve sont commités, puis, après le dernier lancement, `implementer` retire la preuve dans un second commit, même écrite dans une tranche précédente, sans « Arrêt : test à revoir » ; tout autre test d'une tranche précédente reste protégé comme aujourd'hui. Il en va de même pour une preuve signalée en `RB` à la revue du chantier.
- [ ] AC-6 : Étant donné une preuve sur le point d'être retirée, quand elle est lancée une dernière fois, alors `decisions.md` reçoit avant la revue son fichier et son nom, le commit de la branche où elle figurait, et le résultat ; si elle échoue, elle n'est pas retirée et l'échec se traite comme celui de tout test. Une correction ultérieure qui touche ce qu'elle vérifiait la fait rejouer et compléter la trace.
- [ ] AC-7 : Étant donné le `reviewer`, quand il relit une tranche ou le chantier, alors il signale en `RD` un test de chantier qui n'est ni un invariant positif ni une preuve nommée, et en `RB` une preuve encore présente à la revue de la dernière tranche qui livre du code ou du chantier ; il ne signale ni une preuve nommée présente dans une tranche antérieure, ni son retrait, ni un `AC` couvert par la seule preuve retirée quand `decisions.md` en porte la trace (AC-6). `overfit-checker` a la même exception pour cet `AC`.
- [ ] AC-8 : Étant donné un chantier qui a eu une preuve ponctuelle, quand il est clos, alors son bilan cite chaque preuve, le commit, le résultat du dernier lancement et la PR ; la PR créée après le commit de clôture est ajoutée au bilan par un commit de documents. Sans PR, le bilan le dit et ne garantit pas que le commit survive. Le template `report.md` prévoit cette place, et un chantier sans preuve n'a rien à y écrire.
- [ ] AC-9 : Étant donné un chantier en compagnon, quand il a une preuve ponctuelle, alors la même règle vaut : la preuve vit dans la suite du projet puis en est retirée ; son nom, son commit et son résultat ne sont écrits que dans les documents du compagnon ; sa ligne `- AC-x : fichier › nom du test` du plan est annotée « preuve retirée, voir decisions.md » ; ni le test, ni le commit de retrait, ni la PR ne citent le chantier.
- [ ] AC-10 : Étant donné le dossier des ADR, quand le chantier est clos, alors un ADR accepté par l'utilisateur consigne la règle, ses alternatives rejetées et ses limites (commit gardé par la seule PR après un squash ; code qui peut changer après le dernier lancement) et son accord avec la table de l'ADR 0036 (§2), et `CLAUDE.md` le cite par son numéro.
- [ ] AC-11 : Étant donné la branche du chantier, quand on lance `npm test`, `npm run build` dans `site/` et `claude plugin validate`, alors tout passe, sans changement dans `plugins/atelier/lib/`, `plugins/atelier/bin/` ni `plugins/atelier/hooks/` ; vérifié par la CI, par ces commandes et par un `git diff --stat` de ces trois dossiers contre la base.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la règle n'élargit pas ce qu'un agent peut supprimer seul : uniquement une preuve nommée dans le plan ou la spec validés selon la table de l'ADR 0036. La garde et le gel ne changent pas.
- Performance : une réouverture de plus, avec un passage de `test-reviewer` et, en `full`, la relecture de l'utilisateur, seulement pour un chantier qui a une preuve et finit par une tranche en TDD. `overfit-checker` ne passe qu'une fois. Sans TDD, un commit de plus. Aucun coût pour les autres.
- Accessibilité : N/A, aucune interface ; les pages du site gardent leur structure de titres.
- Données personnelles : N/A, aucune donnée traitée.
- Compatibilité : aucun format lu par atelier ne change ; un chantier en cours n'a rien à migrer. La règle s'applique une fois la version fusionnée et active (ADR 0008).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2027-01-01 : `tdd: no` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
