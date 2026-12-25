# Bilan : FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

## 1. Résumé
`/atelier:use X` amène maintenant sur la branche officielle de X au lieu de refuser un chantier absent de l'arbre courant ; `use X --here` mène X dans son coin (un fork), sans rien changer pour les autres.
`/atelier:move X [branche]` est la seule commande qui change un `branch:` rempli, avec une entrée dans `decisions.md` ; une seule règle désigne la branche officielle (ADR 0050), en mode classique comme en compagnon.
9 tranches et une fusion de `main` (RD48), version 0.39.0 (0.38.0, puis 0.39.0 après la fusion de FEAT-122 sur `main`) ; en local, 2 688 tests : 2 685 verts, 3 ignorés, aucun échec (`npm test`, 2026-12-17) ; CI : lancée à l'ouverture de la PR.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Tenu | `pointer-use-switch.test.mjs` |
| AC-2 | Tenu | `pointer-use-switch.test.mjs` |
| AC-3 | Tenu, avec le remède `git branch --track` ou `--set-upstream-to` pour une ref écartée (RD8, OD6) | `pointer-use-remote.test.mjs`, `pointer-official.test.mjs` |
| AC-4 | Tenu | `pointer-use-switch.test.mjs` |
| AC-5 | Tenu | `pointer-use-guards.test.mjs` |
| AC-6 | Tenu | `pointer-use-guards.test.mjs`, `pointer-use-remote.test.mjs` |
| AC-7 | Tenu | `pointer-use-guards.test.mjs` |
| AC-8 | Tenu | `pointer-use-guards.test.mjs` |
| AC-9 | Tenu | `pointer-use-guards.test.mjs` |
| AC-10 | Tenu ; refs écartées citées (OD4) | `pointer-use-guards.test.mjs`, `pointer-use-remote.test.mjs` |
| AC-11 | Tenu | `pointer-use-switch.test.mjs` |
| AC-12 | Tenu | `pointer-use-guards.test.mjs` |
| AC-13 | Tenu ; l'avertissement accompagne aussi l'avance rapide de `--here` (OD11) | `pointer-use-guards.test.mjs`, `pointer-use-here.test.mjs` |
| AC-14 | Tenu | `pointer-use-switch.test.mjs` |
| AC-15 | Tenu | `pointer-use-switch.test.mjs`, `pointer-use-here.test.mjs`, `pointer.test.mjs` |
| AC-16 | Tenu | `pointer-use-here.test.mjs`, `pointer-use-here-refusals.test.mjs`, `pointer-companion.test.mjs` |
| AC-17 | Tenu | `pointer-use-here.test.mjs` |
| AC-18 | Tenu, amendé deux fois (OD10, RD10) | `pointer-use-here-refusals.test.mjs`, `pointer-companion.test.mjs` |
| AC-19 | Tenu, amendé (OD13) | `next-step-fork.test.mjs`, `band.test.mjs` |
| AC-20 | Tenu, amendé (OD16, OD19, OD20) | `pointer-move.test.mjs`, `pointer-move-refusals.test.mjs` |
| AC-21 | Tenu | `pointer-move.test.mjs` |
| AC-22 | Tenu, amendé (OD18) | `pointer-move.test.mjs`, `pointer-move-refusals.test.mjs` |
| AC-23 | Tenu, amendé (RB2) | `pointer-move.test.mjs`, `pointer-move-refusals.test.mjs` |
| AC-24 | Tenu | `pointer-official.test.mjs` |
| AC-25 | Tenu, amendé (OD22, OD25, RD19, OD27) | `pointer-move-unfound.test.mjs`, `pointer-official.test.mjs`, `pointer-companion-move.test.mjs` |
| AC-26 | Tenu, amendé (RB3, RD20) | `pointer-companion.test.mjs` |
| AC-27 | Tenu | `pointer-companion.test.mjs` |
| AC-28 | Tenu, amendé (RD21) | `pointer-companion-move.test.mjs` |
| AC-29 | Tenu, amendé (RB4, RD22) : skills `use`, `move`, `new`, `plan`, `close` | Vérifié à la revue (tranche 8 et chantier) |
| AC-30 | Tenu | Vérifié à la revue (tranche 9 et chantier) et par `npm run build` dans `site/` (build vert à la revue du chantier) |
| AC-31 | Tenu | `pointer-use-switch.test.mjs`, `pointer-use.test.mjs` |
| AC-32 | Tenu ; le premier test étiqueté AC-32 (tranche 1) ne couvre que l'absence de plantage, le test complet vient de la tranche 2 (RD6) | `pointer-use-behind.test.mjs` |

Écarts à la spec (amendements) :
- 2026-12-13 : version non commitée de la branche courante (AC-31), AC-11 limité à une branche officielle introuvable, `--here` sur la branche officielle et sur une divergence, `r/b` seule porteuse de la version (AC-32), cible extraite ailleurs (AC-23), pointe de `b` en compagnon. Raison : la conception a relevé des cas que la spec laissait indéfinis, dont un `/atelier:new` relancé que AC-10 aurait refusé.
- 2026-12-15 : AC-18, `use EPIC --here` équivaut à `use EPIC` pour un EPIC sans branche d'intégration (OD10). Raison : `--here` refusait sur la branche par défaut ce que `use` accepte.
- 2026-12-15 : AC-18, sur sa branche officielle, même la branche par défaut, `use X --here` équivaut à `use X` (RD10). Raison : AC-16 et AC-18 se contredisaient.
- 2026-12-15 : l'ADR proposé est renuméroté de 0048 en 0050. Raison : 0048 était déjà pris sur `main` et 0049 était réservé par TEC-71.
- 2026-12-15 : AC-19, un chantier clos n'est jamais affiché comme un fork (OD13). Raison : l'avertissement « fork » trompait sur un chantier livré.
- 2026-12-15 : AC-20 et AC-22. `move` garde les garde-fous de `use` (OD16). Il n'oriente pas vers `/atelier:branches` quand l'ancienne branche est la branche par défaut (OD19). `--reason` est contrôlé (OD20). Une cible seulement sur un remote non désigné est refusée (OD18). Raison : vérification de surapprentissage de la tranche 5.
- 2026-12-15 : AC-23, `move` refuse un EPIC sans branche d'intégration et renvoie à `/atelier:use` (RB2). Raison : ce changement contredisait l'ADR 0050.
- 2026-12-16 : AC-25, chemin introuvable. « Existe encore » n'est dit que si la branche déclarée porte X (OD22). Les refs écartées sont refusées comme en AC-3 (OD25). Un avertissement est donné pour chaque autre branche où X est clos (RD19, OD27). Raison : messages faux, et réouverture silencieuse d'un chantier clos.
- 2026-12-16 : §2 « En compagnon », AC-26 et AC-28. Une divergence est refusée aussi par `use` et `--here` (RB3). Un identifiant absent du compagnon reçoit un refus propre (RD20). Les textes de `move` ne parlent plus d'en-tête périmé ni de `/atelier:branches` (RD21). Raison : contraire à l'ADR 0050, ou conseils inapplicables en compagnon.
- 2026-12-17 : §3 et AC-29. `plan` passe par `move` pour la branche d'intégration d'un EPIC (RB4). `close` s'arrête sur une bascule rendue par `use` (RD22). Raison : `use` ne réécrit plus un `branch:` rempli.

Hors spec : `site/projet/compagnon.md` ajoutée à la tranche 9, parce que la page taisait le comportement propre au compagnon. `origin/main` a été fusionnée avant la revue du chantier (RD48).

## 3. Choix techniques
- ADR 0050 : la branche officielle d'un chantier se lit dans sa version auto-déclarée et ne change que par `atelier move`.
- Trois commandes pour trois intentions : `use` (bascule), `use --here` (fork), `move` (branche officielle).
- Règle de la version officielle : version de X sur une branche = dernier commit qui touche son dossier ; `b` et `r/b` forment une seule branche, `r` étant le remote suivi par `b` selon la règle du remote (RB1, ADR 0028) ; la ref qui contient l'autre est gardée, sinon la branche est « divergente ».
- La règle pure interroge la contenance par des fonctions injectées (`contains`, `independent`) ; `merge-base --independent` n'est lancé que si plusieurs commits sont en concurrence.
- Le fork se lit dans le pointeur seul : `--here` n'écrit jamais `branch:`, même vide, et `forkOf` ne lit que l'en-tête de l'arbre courant (aucun git de plus pour `status` et le bandeau).
- `move` est la seule commande qui change un `branch:` rempli ; `use` n'écrit qu'un `branch:` vide.
- `move` est un rattachement : il garde les garde-fous de `use`, partagés par `leavingGuard` (OD16).
- `disable-model-invocation: true` sur la skill `move` : c'est une décision d'équipe, et son entrée de `decisions.md` ne porte pas `(Claude)` (RD23).
- Retard d'une branche locale (AC-6) lu sur les pointes de branche, sans fast-forward automatique.
- En compagnon, la divergence de `b` et `r/b` est refusée par `use`, `--here` et `move` (RB3).
- La skill `plan` porte elle-même la recette de `move` pour la branche d'intégration d'un EPIC, l'agent ne pouvant plus charger `/atelier:move` (RB4, RD30).
- La skill `close` s'arrête quand `use` rend une bascule (chantier mené en fork) et renvoie à la fusion du fork ou à `/atelier:move` (RD22).
- En compagnon, `move` pousse la branche du projet avant de commiter et pousser le compagnon (RD29).
- Un `move` relancé avant son commit est refusé (« déjà la branche officielle ») avec une invitation à commiter la spec et `decisions.md` (RD15).
- Raison d'un `move` : demandée par la skill, facultative pour la CLI (`--reason ''` accepté).

## 4. Éléments de code principaux
- `lib/pointer-official.mjs` : la règle pure de la branche officielle (`groupVersions`, `officialBranch`, `splitRemoteRef`, `discardedRefs`, `discardedCause`, `discardedOnlyRefusal`). À lire en premier.
- `lib/pointer.mjs` : `decideUse`, les constructeurs d'actions (`switchAction`, `trackAction`, `fastForwardAction`, `actionsText`), les refus partagés, `leavingGuard`, `forkOf`, `officialRuleApplies`.
- `lib/pointer-move.mjs` : `decideMove` et `decideUnfoundMove` (chemin introuvable), `moveEntry` (entrée de `decisions.md`), `officialSource`, `moveRuleApplies`.
- `lib/pointer-companion.mjs` : `companionOfficialBranch` et les refus propres au compagnon.
- `lib/cli/pointer-official.mjs` : lecture des faits git (`readOfficialBranch`, `readCompanionOfficial`, `ancestryFacts`, `tipOf`).
- `lib/cli/pointer-use.mjs` : `commandUse` (`--here`, sortie `{ id, actions }`, commandes affichées sans `--json`).
- `lib/cli/pointer-move.mjs` : `commandMove`, entrée `move` de `lib/cli.mjs`.
- `lib/cli/pointer.mjs` : `writeBranchAndPointer`, partagé par `use` et `move`.
- Fork dans `status` : `lib/cli/next-step.mjs` (`workItem.fork`, ligne « Fork : … ») et `lib/band.mjs` (segment « fork de … »).
- `lib/vocabulary.mjs` : `VOCABULARY.decisionEntry`.
- Skills : `skills/use`, `skills/move` (nouvelle), `skills/plan` (§7, recette `move`), `skills/close`, `skills/new`.
- Site : `reference/commandes.md`, `fondations/chantier.md`, `reference/configuration.md`, `reference/limites.md`, `projet/compagnon.md`, `cycle/conception.md`, `cycle/intention.md`.

## 5. Pistes écartées
- Une commande `/atelier:switch` à côté de `use` : c'est la même intention.
- Amener le chantier sur la branche courante par défaut : cela multiplie les branches d'un chantier.
- Faire changer `branch:` par `use --here` : le fork n'aurait plus de commande.
- Un EPIC en quatre lots : tout repose sur une seule règle et un seul ADR.
- Un fast-forward automatique d'une branche locale en retard : `use` ne modifie pas une branche sans que l'utilisateur le voie.
- Une raison obligatoire dans la CLI : un appel par script n'a personne à qui la demander.
- Un seul remote pour toutes les branches : contraire à l'ADR 0028 (RB1).
- En compagnon, créer la cible depuis HEAD quand la branche officielle est introuvable : on déplacerait le chantier vers un code que rien ne vérifie.
- Un ADR pour les actions git non destructives : seules `use` et `move` en rendent.
- Retirer l'orientation vers `/atelier:branches` après un `move` : la spec la prévoit.
- Un succès idempotent pour un `move` relancé avant son commit : il fallait amender AC-23.
- Un refus, et non un avertissement, quand X est clos sur une autre branche (RD19) : cela dépassait AC-25.
- Limiter à `move` le refus de divergence en compagnon par un ADR qui remplace 0050 (RB3).
- `move` invocable par le modèle avec un accord exigé en prose (RD23).
- Fusionner `main` à la clôture, ou rebaser : la revue du chantier aurait été périmée, ou les commits revus n'auraient plus été des ancêtres (RD48).

## 6. Dette assumée
- Coûts acceptés par l'ADR 0050 :
  - après un `move`, l'ancienne branche garde un `branch:` périmé ; si on y modifie X, la branche officielle devient ambiguë ;
  - un chantier livré, vu d'une branche qui ne contient pas sa livraison, est « introuvable » si sa branche est supprimée ;
  - si la nouvelle branche est supprimée, l'ancienne redevient officielle en silence ;
  - `move` ne récupère pas le remote : deux `move` concurrents peuvent rendre la branche ambiguë ;
  - un fork perdu ne se retrouve pas : il se refait par `use --here`.
- `list`, `branches` et `overview` ne sont pas soumis à la règle (ADR 0050) : `/atelier:branches` juge « gardée » l'ancienne branche après un `move`.
- Dépôt superficiel : les tests d'ancêtre peuvent mentir. La limite est documentée dans `site/reference/limites.md`, avec le remède `git fetch --unshallow`.
- `lib/pointer.mjs` fait 398 lignes, au bord du seuil de 400.
- `branch.<b>.merge` n'est pas lu : `r/b` est associée à `b` par le nom.
- Une cible locale en retard sur sa distante est basculée sans avertissement ; le push échoue ensuite.
- La cible de `move` n'est pas validée par la CLI : git refuse ensuite un nom invalide.

## 7. Suites
- F1 : `atelier reopen-tests --help` et `atelier set-reviewed --help` ne reconnaissent pas `--help` et exécutent la commande (`lib/cli.mjs` ne traite `--help` nulle part). Pendant ce chantier, `set-reviewed --help`, lancé pour lire l'aide, a validé la tranche 8 (validation que l'utilisateur venait de demander : sans dégât, mais par accident).
- F2 : formaliser les points du relecteur de tests : un identifiant `TD`, numéroté par `atelier review-ids`, à la place des « TRx » ad hoc de ce chantier (TR4 à TR33).
- F3 : `use` et `move` quand la branche locale de la cible est en retard sur sa distante et ne porte pas X. Aujourd'hui, ils renvoient vers une branche où l'on est déjà. À traiter ensemble : fast-forward de `t` sur `r/t` si possible, refus sinon (OD26).
- F4 : retirer le paramètre `companion` d'`officialRuleApplies` à la prochaine réouverture de `pointer.test.mjs`, où un test figé le passe encore (OD30).
- F5 : le refus « introuvable » (AC-10) peut citer la branche par défaut parmi les branches où X existe, alors que `move` y est refusé (AD10 ; revue 1, tranche 2). Revoir le message donné depuis la branche par défaut.
- F6 : rendre `/atelier:branches`, `list` et `overview` conscients de `move`. `branches` juge « gardée » l'ancienne branche d'un chantier déplacé, et `list --problems` (FEAT-89) la signalera en « doublon de branche ».
- F7 : sur le chemin introuvable de `move`, une cible qui porte X clos reçoit la bascule sans l'avertissement « clos » d'OD17. Le refus ne vient qu'à la relance (revue 1, tranche 6).
- F8 : textes de l'entrée de `decisions.md` écrits en dur hors de `VOCABULARY`. Le texte de la ligne `Conséquence` (« existe encore… », « fait foi ») est dans `lib/pointer-move.mjs`, et « aucune branche déclarée » dans `lib/pointer-move.mjs` et `lib/pointer-companion.mjs`. Seul le mot-clé `Conséquence` vient de `VOCABULARY.decisionEntry`.
- F9 : les templates de spec (`plugins/atelier/templates/spec-*.md`) disent « `branch:` rempli par `atelier use` » sans parler de `move`.
- F10 : le refus « déjà la branche officielle » de `move` n'a pas de sortie `--json`, donc le contrôle `ask` de `spec.commit` (RD24) y est sauté.
- F11 : scinder `lib/pointer.mjs` (398 lignes) au prochain ajout, par exemple `decideUse` dans `pointer-use.mjs`.
- F12 : renommer `test/helpers-move.mjs` en `helpers-pointer-move.mjs` et retirer FEAT-119 de son commentaire d'en-tête. Y aligner les copies de `currentOf`, `entriesOfToday` et `refusedMove` que gardent les tests figés `pointer-move.test.mjs` et `pointer-move-refusals.test.mjs`.
- F13 : le commentaire de `test/pointer-official.test.mjs:8` cite « ADR 0048 » au lieu de l'ADR 0050 (à corriger à la prochaine réouverture).
- F14 : terminer le commentaire coupé de `readCompanionOfficial` (`lib/cli/pointer-official.mjs`).
- F15 : `mergeRefusal` et `filesShown` sont exportés mais ne servent qu'à l'intérieur de `lib/pointer.mjs`.

## 8. Verdict de revue
Revues de tranche : tranches 1, 2, 3, 5, 6, 7, 8 et 9 en 2 revues chacune, tranche 4 en 1 revue. Revue du chantier en 2 revues, la seconde sans point, après la fusion de `origin/main` (RD48). Quatre bloquants, un par revue au plus, tous corrigés sur décision de l'utilisateur : RB1 (tranche 1), RB2 (tranche 5), RB3 (tranche 7), RB4 (tranche 8). Couverture constatée à la revue du chantier : AC-1 à AC-28, AC-31 et AC-32 par des tests étiquetés ; AC-29 et AC-30 vérifiés à la revue, avec un build du site vert. Relectures de l'ADR 0050 : trois relectures (AB1 à AB3, AD1 à AD10) avant son acceptation.

| Point | Traitement |
|---|---|
| RB1 | corrigé (27d891e), tests ajoutés (5d1821b, 8b95826) ; décision de l'utilisateur |
| RB2 | spec amendée (9f9421e) : AC-23 ; test ajouté (221d395, fa3034f) ; corrigé (06f2455) ; décision de l'utilisateur |
| RB3 | test ajouté (58dd917) ; corrigé (7f17474) ; spec amendée (48264e8) : AC-26, §2 ; décision de l'utilisateur |
| RB4 | corrigé (5947cca) ; spec amendée (dbf230e) : AC-29, §3 ; décision de l'utilisateur |
| RD1 | corrigé (27d891e), test ajouté (5d1821b) |
| RD2 | corrigé (27d891e) |
| RD3 | corrigé (27d891e), test ajouté (8b95826) |
| RD4 | corrigé (7237b44), reporté de la tranche 1 à la tranche 2 |
| RD5 | corrigé (d646c5c), reporté de la tranche 1 à la tranche 3 ; décision de l'utilisateur |
| RD6 | corrigé (60fb8db) : limite consignée dans `decisions.md`, test complet d'AC-32 en tranche 2 ; décision de l'utilisateur |
| RD7 | corrigé (bf526ab), test ajouté (4495078) ; décision de l'utilisateur |
| RD8 | corrigé (bf526ab), tests ajoutés (4495078, 864c35e) ; décision de l'utilisateur |
| RD9 | corrigé (8553cc6) ; décision de l'utilisateur |
| RD10 | spec amendée (74f2c32), tests ajoutés (d646c5c, 77970d5), corrigé (cf28970) ; décision de l'utilisateur |
| RD11, RD12 | corrigés (e9c5dc6) |
| RD13 | corrigé (fe1bdf6) : accord explicite de l'utilisateur précisé ; le défaut de la CLI est suivi par FIX-104 ; décision de l'utilisateur |
| RD14 | corrigé (209cecc) |
| RD15 | test ajouté (221d395) ; corrigé (06f2455) ; décision de l'utilisateur |
| RD16 | corrigé (d8d7f4c) |
| RD17, RD18 | corrigés (b2b3254) |
| RD19 | tests ajoutés (16357b6, 26cbfc7) ; corrigé (8e30090) ; spec amendée (04b1d6f) : AC-25 ; décision de l'utilisateur |
| RD20 | test ajouté (58dd917) ; corrigé (7f17474) |
| RD21 | test ajouté (58dd917) ; corrigé (7f17474) ; spec amendée (48264e8) : AC-28, §2 ; décision de l'utilisateur |
| RD22 | corrigé (5947cca) ; spec amendée (dbf230e) : AC-29, §3 ; décision de l'utilisateur |
| RD23 | corrigé (5947cca) ; décision de l'utilisateur |
| RD24 à RD28 | corrigés (5947cca) ; pour RD24, refus « déjà la branche officielle » sans `--json` : suite F10 |
| RD29 | corrigé (5947cca) ; décision de l'utilisateur |
| RD30 | corrigé (cc2a353) ; décision de l'utilisateur |
| RD31 | corrigé (cc2a353) |
| RD32 à RD39 | corrigés (a30dc31) |
| RD40, RD41 | corrigés (e7e63be) |
| RD42, RD43 | corrigés (5ec312e) |
| RD44, RD45, RD46 | corrigés (2dfa730) |
| RD47 | corrigé : version 0.38.0 (0af8df0), puis 0.39.0 après la fusion de FEAT-122 sur `main` (be14837) |
| RD48 | corrigé (5ec312e) : fusion de `origin/main` ; décision de l'utilisateur |
| RD49 | corrigé (1a53316) ; décision de l'utilisateur |
| AB1 | corrigé dans l'ADR 0050 : portée de la règle (`use` et `move` ; `list` et la vue d'ensemble exclues) |
| AB2 | corrigé dans l'ADR 0050 : `branches` exclu de la règle, comme `list` et la vue d'ensemble |
| AB3 | corrigé dans l'ADR 0050 : « divergente », troisième cas distinct de l'ambiguïté |
| AD1 à AD9 | corrigés dans l'ADR 0050 |
| AD10 | corrigé dans l'ADR 0050 ; message du refus d'AC-10 depuis la branche par défaut : suite F5 |
| OD1 | corrigé (correction directe du commentaire de `readOfficialBranch`) |
| OD3 | test ajouté (8b95826) : tests unitaires de `groupVersions` et `officialRuleApplies` |
| OD4 | test ajouté (ed692e3) ; corrigé (7237b44) : refus qui cite les refs écartées |
| OD5 | corrigé (7237b44) : commentaire du dernier refus « absent » |
| OD6 | corrigé (bf526ab), test ajouté (864c35e) : `--set-upstream-to` si la branche locale existe ; décision de l'utilisateur |
| OD7 | corrigé (bf526ab) |
| OD8 | corrigé (bf526ab), test ajouté (864c35e) : `splitRemoteRef` |
| OD9 | test ajouté (79943df) |
| OD10 | spec amendée : AC-18 ; test ajouté (79943df) ; corrigé (c41e88a) ; décision de l'utilisateur |
| OD11 | test ajouté (79943df) ; corrigé (c41e88a) ; décision de l'utilisateur |
| OD12 | test ajouté (77970d5) ; corrigé (cf28970) ; décision de l'utilisateur |
| OD13 | test ajouté (44762e0) ; spec amendée : AC-19 ; corrigé (`forkOf`, cb03f65) ; décision de l'utilisateur |
| OD14 | corrigé (correction directe du commentaire de `forkOf`) |
| OD15 | test ajouté (a92e80a) ; corrigé (correction directe, db29e69) |
| OD16 à OD20 | test ajouté (a92e80a) ; spec amendée : AC-20, AC-22 ; corrigés (db29e69) ; décision de l'utilisateur. OD17 : avertissement absent du chemin introuvable, suite F7 |
| OD21 | test ajouté (fa3034f) : le comportement était déjà en place |
| OD22, OD23, OD24 | tests ajoutés (c1433e1) pour OD22 et OD23 ; corrigés (correction directe, a08eed8) ; règle d'OD22 passée dans le module pur (b2b3254, RD17) |
| OD25 | test ajouté (c1433e1) ; spec amendée : AC-25 ; corrigé (a08eed8) ; décision de l'utilisateur |
| OD26 | reporté : suite F3 |
| OD27 | test ajouté (26cbfc7) ; corrigé (8e30090) ; spec amendée (04b1d6f) : AC-25 |
| OD28 | test ajouté (a6f8479) ; corrigé (22bcc20) ; décision de l'utilisateur |
| OD29 | test ajouté (a6f8479) ; corrigé (correction directe, 22bcc20) |
| OD30 | corrigé : commentaire d'`officialRuleApplies` ; retrait du paramètre `companion` reporté : suite F4 ; décision de l'utilisateur |
| OD31 | corrigé (correction directe, 22bcc20) |

Les points du relecteur de tests (TR4 à TR33) et D1 sont consignés dans `decisions.md`, tous traités par des tests ajoutés ou des corrections directes ; leur formalisation fait l'objet de la suite F2.

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-17
