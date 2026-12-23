---
id: FEAT-81
type: FEAT
title: Règle des tests de chantier
status: draft
tdd: no
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-81-regle-tests-chantier
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-55
rel_depends_on: TEC-76, FEAT-79
spec_reviewed_at: 2026-12-23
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
3. **Lancée une dernière fois**, puis **retirée** dans la dernière tranche, avant sa revue. Le journal (`decisions.md`) reçoit alors la preuve, le commit où elle figurait et le résultat de ce lancement, pour que le bilan ne dépende d'aucune mémoire de session.
4. **Citée** au bilan, avec la PR qui garde le commit après une fusion par squash.

**Qui décide du retrait.** Dernière tranche en TDD : le retrait passe par la réouverture des tests. En `full`, l'utilisateur est sollicité pour rouvrir, même si le plan nomme la preuve. En `light` et `minimal`, l'agent rouvre sans question et l'annonce. Dernière tranche « TDD : non » : `implementer` retire la preuve avec le code. À tous les niveaux, retirer un test que ni le plan ni la spec ne nomme reste une décision de l'utilisateur.

**La revue** signale en `RD` un test de chantier qui n'est ni un invariant positif ni une preuve nommée, et en `RB` une preuve encore présente à la revue de la dernière tranche (ou à celle du chantier).

**Hors périmètre.**
- Tout code nouveau dans la CLI ou les hooks : ni commande, ni contrôle, ni terme lu par atelier (EPIC-55 §4).
- `templates/process.md` et la section Process des `CLAUDE.md` : écart au plan d'EPIC-55, voir `decisions.md`.
- Reprendre les tests existants (lots 3, 4 et 6, livrés) ou les chantiers déjà clos.
- Les `SPIKE` (leur code et leurs tests sont tous retirés avant la clôture) et les `EPIC` (chaque enfant applique la règle).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **Skills** : `write-tests`, `build`, `plan`, `close`, et `review` si le mandat du relecteur l'exige. **Agents** : `implementer`, `planner`, `reviewer`, `test-writer`, `test-reviewer`. **Templates** : `plan.md`, `report.md`, `spec-ref.md`, `spec-tec.md` (les migrations sont souvent des `TEC`).
- **Site** : `cycle/tests.md` porte la règle ; `cycle/conception.md`, `cycle/implementation.md`, `cycle/revue.md` et `cycle/cloture.md` disent ce qui les concerne et y renvoient ; `reference/glossaire.md` définit « preuve ponctuelle » et « test de chantier ». Registre de l'ADR 0049.
- **Sans mécanisme nouveau**, vérifié dans `lib/tdd.mjs` et `lib/cli/tdd.mjs` : `reopen-tests` est refusée dans une tranche « TDD : non », où rien n'est gelé ; `freeze-tests` accepte un commit qui ne fait que supprimer un fichier de test. La réouverture efface les traces de `test-reviewer` et d'`overfit-checker` : les deux repassent après le retrait.
- **PR** : en projet, la PR se crée après le commit de clôture. Son lien s'ajoute donc au bilan ensuite, comme `close` le fait déjà en compagnon (`report pr`).
- `test-writer.md` cite « EPIC-55 » dans un titre, un identifiant propre à ce dépôt et livré chez les utilisateurs du plugin : à retirer.
- Ajouts localisés dans les textes d'EPIC-68 (risque du plan d'EPIC-55). Au 2026-12-23, aucune branche distante comparable à `main` ne modifie ces skills, agents, templates ou pages.
- ADR à créer au plan (EPIC-55 §4, « ADR »), limites comprises : après un squash, le commit cité n'est gardé que par la PR.
- Le plugin livré change : montée de version avant la fusion.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- À trancher au plan : l'ordre exact dans `build` pour une dernière tranche en TDD (commit du code, dernier lancement, réouverture et retrait, `overfit-checker`), pour que le commit cité contienne la preuve et le code qu'elle vérifie, sans passer deux fois `overfit-checker` pour rien.
- À trancher au plan : la forme sous laquelle le plan nomme une preuve (section à part ou ligne sous la tranche). Atelier ne la lit pas.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
Tous vérifiés en revue, par lecture des textes : un test sur leur formulation est interdit par la règle elle-même.

- [ ] AC-1 : Étant donné `write-tests`, `build`, `test-writer`, `implementer`, `reviewer` et la page « Tests d'abord » du site, quand on les lit, alors chacun énonce la règle du §2 (test du projet ou test de chantier, forme retirée ou interdite, liste blanche, test de texte limité au contrat, nom par le comportement) ou, pour une skill, renvoie à l'agent qu'elle lance et qui l'énonce ; aucun de ces textes ne contredit un autre, et aucun texte livré du plugin ne cite EPIC-55.
- [ ] AC-2 : Étant donné un chantier qui doit prouver une migration, un renommage, une forme retirée ou les valeurs d'avant un `REF`, quand `/atelier:plan` le conçoit, alors le `planner` propose un invariant positif durable ou, à défaut, une preuve ponctuelle ; le plan validé nomme chaque preuve (ce qu'elle prouve, son test) et la tranche qui la retire, la dernière. Les templates `plan.md`, `spec-ref.md` et `spec-tec.md` y invitent, et `spec-ref.md` distingue le test de caractérisation (durable) des valeurs figées d'avant le `REF` (preuve ponctuelle).
- [ ] AC-3 : Étant donné un test de chantier que ni le plan ni la spec ne nomme, quand `test-writer` ou `implementer` pense devoir l'écrire, alors il ne l'écrit pas et le rend comme une décision ; si l'utilisateur l'accepte, la preuve est inscrite au plan (ou à la spec, par amendement, sans plan) avant d'être écrite.
- [ ] AC-4 : Étant donné une preuve nommée et une dernière tranche en TDD, quand le code de la tranche est vert, alors la preuve est retirée avant la revue par la réouverture existante, sa raison citant la preuve : en `full` après l'accord de l'utilisateur, en `light` et `minimal` sans question, par `reopen-tests --ai`, et annoncée. `write-tests` et le site citent ce cas parmi les suppressions permises.
- [ ] AC-5 : Étant donné une preuve nommée et une dernière tranche « TDD : non », quand `/atelier:build` la mène, alors `implementer` retire la preuve, même écrite dans une tranche précédente, sans « Arrêt : test à revoir » ; tout autre test d'une tranche précédente reste protégé comme aujourd'hui.
- [ ] AC-6 : Étant donné une preuve sur le point d'être retirée, quand elle est lancée une dernière fois, alors `decisions.md` reçoit avant la revue son fichier et son nom, le commit de la branche qui contient la preuve et le code vérifié, et le résultat ; si elle échoue, elle n'est pas retirée et l'échec se traite comme celui de tout test.
- [ ] AC-7 : Étant donné le `reviewer`, quand il relit une tranche ou le chantier, alors il signale en `RD` un test de chantier qui n'est ni un invariant positif ni une preuve nommée, et en `RB` une preuve encore présente à la revue de la dernière tranche ou du chantier ; il ne signale ni une preuve nommée présente dans une tranche antérieure, ni son retrait, ni un `AC` couvert par la seule preuve retirée quand `decisions.md` en porte la trace (AC-6).
- [ ] AC-8 : Étant donné un chantier qui a eu une preuve ponctuelle, quand il est clos, alors son bilan cite chaque preuve, le commit, le résultat du dernier lancement et la PR ; la PR créée après le commit de clôture est ajoutée au bilan par un commit de documents. Sans PR, le bilan le dit et ne garantit pas que le commit survive. Le template `report.md` prévoit cette place, et un chantier sans preuve n'a rien à y écrire.
- [ ] AC-9 : Étant donné un chantier en compagnon, quand il a une preuve ponctuelle, alors la même règle vaut : la preuve vit dans la suite du projet puis en est retirée ; son nom, son commit et son résultat ne sont écrits que dans les documents du compagnon ; ni le test, ni le commit de retrait, ni la PR ne citent le chantier.
- [ ] AC-10 : Étant donné le dossier des ADR, quand le chantier est clos, alors un ADR accepté par l'utilisateur consigne la règle, ses alternatives rejetées et sa limite (commit gardé par la seule PR après un squash), et `CLAUDE.md` le cite par son numéro.
- [ ] AC-11 : Étant donné la branche du chantier, quand on lance `npm test`, `npm run build` dans `site/` et `claude plugin validate`, alors tout passe, sans changement dans `plugins/atelier/lib/`, `plugins/atelier/bin/` ni `plugins/atelier/hooks/` ; vérifié par la CI et par ces commandes.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la règle n'élargit pas ce qu'un agent peut supprimer seul : uniquement une preuve nommée dans un document validé par l'utilisateur. La garde et le gel ne changent pas.
- Performance : une réouverture de plus, avec un passage de `test-reviewer` et d'`overfit-checker`, seulement pour un chantier qui a une preuve et finit par une tranche en TDD. Aucun coût pour les autres.
- Accessibilité : N/A, aucune interface ; les pages du site gardent leur structure de titres.
- Données personnelles : N/A, aucune donnée traitée.
- Compatibilité : aucun format lu par atelier ne change ; un chantier en cours n'a rien à migrer. La règle s'applique une fois la version fusionnée et active (ADR 0008).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
