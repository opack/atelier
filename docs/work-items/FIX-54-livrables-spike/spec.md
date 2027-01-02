---
id: FIX-54
type: FIX
title: Livrables d'un SPIKE perdus faute de fusion
status: done
branch: fix/FIX-54-livrables-spike
created_at: 2026-12-02
source: discussion avec Didier, 2026-12-02 (site, page Fondations > Types, section SPIKE)
signed_by: Opack
signed_at: 2026-12-02
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: bfd5ba911f9c7c61d483a30148a949d9de243067
last_slice: 4
reviewed_commit: 7746ef0571219e4c4ced7cce2f6848640ec2bfc3
done_at: 2026-12-03
---

# FIX-54 Livrables d'un SPIKE perdus faute de fusion

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : le site (`site/fondations/types.md`, `site/guide/vue-ensemble.md`, `site/cycle/revue.md`) et le template `spec-spike.md` disent qu'un SPIKE n'est « jamais fusionné », tout en faisant de sa réponse (bilan), de ses décisions (ADR) et de ses suites (`Fn`) le livrable. Si l'on suit le site, ces documents restent sur une branche jamais fusionnée, puis disparaissent avec elle. À l'inverse, `/atelier:close` propose la PR d'un SPIKE comme celle de tout chantier, sans rien retirer : si l'on suit l'outil, le code jetable est fusionné.
- Attendu : un SPIKE modifie temporairement du code pour arriver à des conclusions. On conserve le contexte (la spec) et les conclusions (bilan, `decisions.md`, ADR), et on jette le code. La PR du SPIKE est fusionnée et n'apporte que ces documents.
- Impact : tout projet qui mène un SPIKE. Sans fusion : `atelier follow-ups` ne voit pas ses suites sur la branche par défaut, un chantier qui en découle avec `rel_origin: <SPIKE>/Fn` est refusé à la signature (suite introuvable dans l'arbre courant), l'ADR proposé n'arrive jamais, et l'identifiant du SPIKE redevient libre une fois sa branche supprimée. Avec fusion telle quelle : du code d'exploration non revu atteint la branche par défaut.
- Source : discussion avec Didier le 2026-12-02.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en lecture du code et de la documentation :
1. Ouvrir un SPIKE, modifier du code, écrire le bilan avec une suite `F1`, `atelier close-check` : accepté, alors que le diff de la branche contient du code.
2. Ne pas fusionner (consigne du site), revenir sur la branche par défaut, ouvrir un chantier avec `rel_origin: <SPIKE>/F1` : `atelier check-spec` le refuse (`relationProblems`, `lib/relations.mjs` : la suite doit exister dans le bilan de l'arbre courant).

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
La règle « jamais fusionné » confond le code et le chantier. Rien dans l'outil ne la porte : `closeProblems` (`lib/close.mjs`) ne regarde pas le contenu du diff d'un SPIKE, et `/atelier:close` §3.4 propose la PR sans exception. Confiance : forte.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Règle : **un SPIKE se fusionne toujours, et ne fusionne que ses documents.**

**Base du SPIKE** (SB2) : `git merge-base <réf> HEAD`, recalculée à chaque appel, où `<réf>` est la base du chantier telle que la résout `baseRefOf` (la branche par défaut, ou la branche d'intégration de l'EPIC le plus proche). Le diff est **net** : `git diff --name-only --no-renames <base> HEAD`. Une fusion de la branche par défaut dans le SPIKE en cours de route n'y ajoute donc rien. Base introuvable ou branche d'intégration divergée : la clôture est refusée avec un message qui le dit, jamais sautée ni plantée.

**Garde de clôture** : `atelier close-check` (et donc `atelier set-status done`) refuse un SPIKE dont ce diff net contient un fichier hors du dossier du chantier et du dossier des ADR de la configuration (sous-dossiers compris ; clé `decisionsDir` aujourd'hui, `adrDir` si FEAT-53 est fusionné avant). Le message distingue (SD3) :
- le code et les tests (tout fichier hors des chemins non-code de la configuration, `package.json` compris), à retirer par un commit avant la clôture (commande de retrait donnée par `/atelier:close`) ;
- les autres fichiers (documentation, fichiers non-code, `README.md`, `CLAUDE.md`, bilan d'un autre chantier), à ne pas jeter sans réfléchir : ce qu'ils apportent devient une suite `Fn` du bilan, puis ils sont ramenés à la base.

**Branche partagée** (SB1) : si un autre chantier déclare la branche courante (`branch:`), la clôture du SPIKE est refusée : un SPIKE se clôt sur sa propre branche, sinon la garde prendrait le travail de l'autre chantier pour le sien. De même, la clôture est refusée si la branche courante n'est pas celle que déclare le `branch:` du SPIKE (sur la branche par défaut, le diff net serait vide et la garde ne verrait rien).

**Retrait après la revue** (SB3, SD1) : pour un SPIKE seulement, un fichier dont le contenu à `HEAD` est identique à celui de la base (ou absent des deux) ne compte plus, comparé à l'**état net** et non commit par commit :
- dans les fichiers de code depuis la revue qui la périment (`reviewFacts`, `lib/cli/review.mjs`) ;
- dans les tests figés modifiés depuis leur gel (`testFilesChangedSince`, `lib/cli/tdd.mjs`), donc pour `atelier tests-changed`, `set-reviewed` et le Stop hook (`lib/stop-hook.mjs`).
Tout autre type garde la règle actuelle : un FEAT qui retire du code revu a une revue périmée.

**TDD** : le template `spec-spike.md` porte `tdd: no` par défaut ; `/atelier:new` ne pose pas la question TDD pour un SPIKE, mais dit que `tdd: yes` reste possible (process complet : tranches, gel, revues).

**Ordre dans `/atelier:close` pour un SPIKE** (SD5) : au §1, retrait du code et des tests (`git checkout <base> -- <fichiers modifiés>`, `git rm` des fichiers ajoutés), commité avec un sujet de `atelier conventions commit` au prefix de code (`chore`, scope du domaine touché), puis `atelier close-check` **avant** le bilan. Pour un SPIKE en TDD, la revue du chantier précède le retrait. La PR du SPIKE est ensuite fusionnée comme les autres.

**Historique** (SD4) : selon le mode de fusion, le code d'exploration reste atteignable dans l'historique de la branche cible (commit de fusion) ou disparaît (squash). C'est accepté : seul l'arbre compte. Pas d'étiquette git pour garder le code : le bilan se suffit à lui-même ; un extrait de code utile à la conclusion y est recopié.

**Documentation** (vouvoiement du lecteur pour le site) : « jamais fusionné » devient « le code n'est jamais fusionné, le chantier l'est » dans `site/fondations/types.md`, `site/guide/vue-ensemble.md`, `site/cycle/revue.md`, `site/cycle/cloture.md`, `site/reference/commandes.md`, `site/reference/glossaire.md`, le template `spec-spike.md` (commentaire d'en-tête, et commentaire de `tdd` qui ne dit plus « obligatoire avant signature »), les skills `new`, `close`, `review` et `build` (§3.3, « puis /atelier:close »), et les commentaires de `lib/close.mjs` (SD7).

**Fichiers touchés** : `lib/close.mjs`, `lib/cli/close.mjs`, `lib/cli/review.mjs`, `lib/cli/tdd.mjs`, `lib/stop-hook.mjs` (ou les modules purs qu'ils appellent, selon le plan), `templates/spec-spike.md`, `skills/new/SKILL.md`, `skills/close/SKILL.md`, `skills/review/SKILL.md`, `skills/build/SKILL.md`, les pages du site ci-dessus, tests dans `plugins/atelier/test/`.

**Tests existants à adapter** (SD2) : `test/close.test.mjs` clôt un SPIKE avec du code dans son diff (le SPIKE sans TDD, et le SPIKE en TDD `[FEAT-7 AC-25]`) ; ils reçoivent un commit de retrait avant `close-check`. Ce n'est pas un affaiblissement : la règle change.

**Données à réparer** : aucune ; aucun SPIKE n'a été mené dans ce dépôt.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un SPIKE signé, bilan conforme, dont le diff net depuis sa base contient un fichier de code hors du dossier du chantier et du dossier des ADR, quand on lance `atelier close-check`, alors la clôture est refusée et le message nomme ce fichier comme code à retirer.
- [ ] AC-2 : Étant donné un SPIKE signé, bilan conforme, dont le code ajouté pendant l'exploration a été retiré par un commit, et qui ajoute un ADR dans un sous-dossier du dossier des ADR configuré, quand on lance `atelier close-check`, alors la clôture est acceptée.
- [ ] AC-3 : Étant donné un SPIKE dont le diff net contient un fichier hors code (par exemple `README.md`) hors du dossier du chantier et du dossier des ADR, quand on lance `atelier close-check`, alors la clôture est refusée et le message le désigne comme à reporter en suite, pas comme du code à jeter.
- [ ] AC-4 : Étant donné un SPIKE parti de la branche par défaut, dans lequel la branche par défaut, qui a avancé, a été fusionnée, et dont son propre code a été retiré, quand on lance `atelier close-check`, alors les fichiers apportés par cette fusion ne sont pas signalés.
- [ ] AC-5 : Étant donné un SPIKE enfant d'un EPIC à branche d'intégration, dont la branche d'intégration porte du code de ses frères, quand on lance `atelier close-check`, alors seuls les fichiers du SPIKE sont comparés (base = branche d'intégration), et le code des frères n'est pas signalé.
- [ ] AC-6 : Étant donné un SPIKE dont la base est introuvable (ni branche par défaut résolue, ni branche d'intégration), ou dont la branche d'intégration a divergé de son remote, quand on lance `atelier close-check`, alors la clôture est refusée avec un message qui le dit.
- [ ] AC-7 : Étant donné une branche à laquelle un autre chantier est rattaché en plus du SPIKE, quand on lance `atelier close-check` pour le SPIKE, alors la clôture est refusée et le message dit qu'un SPIKE se clôt sur sa propre branche.
- [ ] AC-8 : Étant donné un SPIKE en TDD, revu, dont un commit postérieur à la revue ramène du code et des tests figés à leur état de la base, quand on lance `atelier close-check`, `atelier tests-changed` et le Stop hook, alors la revue n'est pas jugée périmée, aucun test figé n'est signalé et le hook ne bloque pas.
- [ ] AC-9 : Étant donné un SPIKE en TDD, revu, dont un commit postérieur à la revue modifie du code ou un test figé autrement qu'en le ramenant à la base, quand on lance `atelier close-check` et `atelier tests-changed`, alors la revue est jugée périmée et le test est signalé, comme aujourd'hui.
- [ ] AC-10 : Étant donné un FEAT revu dont un commit postérieur à la revue ramène du code à son état de la base, quand on lance `atelier close-check`, alors la revue est jugée périmée, et la garde du SPIKE ne s'applique pas à un FEAT dont le diff contient du code.
- [ ] AC-11 : Étant donné `atelier template spec-spike`, quand on lit son en-tête, alors `tdd` vaut `no`.
- [ ] AC-12 : Étant donné le site, le template `spec-spike.md`, les skills `new`, `close`, `review` et `build` et les commentaires de `lib/close.mjs`, quand on les relit, alors aucun ne dit plus qu'un SPIKE n'est « jamais fusionné » sans préciser que seul son code ne l'est pas, `/atelier:close` décrit le retrait du code avant le bilan (après la revue en TDD) et la fusion de la PR, et `/atelier:new` ne pose pas la question TDD pour un SPIKE. Vérifié en revue.
- [ ] AC-13 : Étant donné un SPIKE dont la branche courante n'est pas celle que déclare son `branch:` (par exemple la branche par défaut), quand on lance `atelier close-check`, alors la clôture est refusée et le message dit qu'un SPIKE se clôt sur sa propre branche.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Ordre avec FEAT-53 (dossier des ADR renommé `docs/adr/`, clé `adrDir`, sous-dossiers `rejected/` et `superseded/` ; ADR proposés dans le dossier du chantier) : pas de dépendance déclarée. La garde lit le dossier des ADR dans la configuration, jamais en dur ; le chantier fusionné en second reprend le nom de la clé.
- Hors périmètre : conserver le code d'un SPIKE (étiquette, branche d'archive), écarté avec Didier le 2026-12-02 ; un SPIKE abandonné (SD8) ; tronquer un message de garde très long (SD6) : aucun cas réel.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-02 : ajout d'AC-13 (un SPIKE se clôt sur la branche que déclare son `branch:`) et précision du classement « code et tests » / « autres fichiers » (code = tout fichier hors des chemins non-code de la configuration), pourquoi : à la conception, un SPIKE mené sur la branche par défaut a un diff net vide et la garde ne voyait rien ; et `package.json` passait pour de la configuration alors que c'est du code au sens des chemins non-code.
- 2026-12-02 : tests rouverts (gel quitté : 6ae982b) : OD8 de la tranche 2 : couvrir OB1, un SPIKE en TDD qui supprime ou annule un test figé avant la revue du chantier reste signalé
- 2026-12-02 : tests regelés : d5e2e53
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
