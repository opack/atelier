---
id: FEAT-114
type: FEAT
title: Monter la version à la clôture
status: done
branch: feat/FEAT-114-monter-version-cloture
created_at: 2026-12-10
signed_by: Opack
signed_at: 2026-12-10
adrs_reviewed: 0045
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: ac7c27357fea704261eb635ec0d8c8632acadc6a
last_slice: 5
reviewed_commit: 7e49c50232a0a631dfc1a78b52215bc111ecca0f
done_at: 2026-12-23
---

# FEAT-114 Monter la version à la clôture

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Sur ce dépôt, chaque chantier monte la version du plugin avant sa fusion (`npm run version:patch` ou `version:minor`, CLAUDE.md), parce que Claude Code ne récupère une nouvelle version d'un plugin que si son numéro change. Atelier n'en sait rien : la règle vit dans CLAUDE.md et dans la mémoire de l'agent, et sa mise en œuvre bute sur trois écueils constatés :

- **La montée de version périme la revue.** `plugin.json` est du code : le monter après la revue du chantier rend la revue obsolète et `close-check` refuse. Contournement actuel : monter la version dans la dernière tranche (avant la revue), ou relancer une revue éclair (FEAT-21).
- **Les chantiers parallèles se disputent le numéro.** Une version choisie en tranche est souvent déjà prise quand la PR fusionne (FEAT-77 et FEAT-88 tous deux en 0.28.0, FEAT-98 et FEAT-77 en 0.27.0) : il faut la remonter, et la revue se périme de nouveau.
- **Une fusion avant `/atelier:close` impose une seconde PR.** Le bilan, le statut `done` et, avec ce chantier, la montée de version arrivent après la fusion : c'est déjà arrivé. Le processus le dit (« clôturer avant la fusion ») mais rien ne l'empêche.

Enfin, la montée de version par chantier n'est pas la norme de tous les projets : un projet versionne par release, un autre pas du tout. Atelier doit donc laisser le projet déclarer sa politique, et l'utilisateur la contredire pour un chantier, dans les deux sens.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Déclarer où vit la version et la politique du projet.** Une clé `version` de `.claude/atelier.json` :

```json
"version": {
  "onClose": "patch",
  "command": "node scripts/bump-version.mjs {level}",
  "files": ["plugins/atelier/.claude-plugin/plugin.json"]
}
```

- `onClose` : la politique, `patch`, `minor`, `major` ou `none` (pas de montée à la clôture).
- `command` : la commande du projet qui monte la version ; elle doit contenir `{level}`, remplacé par `patch`, `minor` ou `major`. Atelier ne calcule pas la version d'un projet (npm, Cargo, pyproject, fichier maison) : il délègue au projet.
- `files` : tableau non vide des fichiers que la commande a le droit de modifier, chemins relatifs littéraux à la racine du dépôt de code (ni motif, ni `..`), hors de `.claude/` et du dossier des chantiers.
- Clé invalide : la validation tourne partout où la revue est jugée, hooks compris ; tant que la clé est invalide, aucun commit n'est jugé neutre (voir plus bas). L'erreur n'est signalée que par `bump-version` (refus), `atelier status` et `close-check`, jamais par un hook.

**Choisir à la clôture.** `/atelier:close [patch|minor|major|none]` : l'argument remplace la politique pour ce chantier, dans les deux sens (monter alors que le projet dit `none`, ne rien monter ou monter d'un cran différent alors qu'il dit `patch`). Sans argument, la politique s'applique telle quelle, sans question.

**La commande `atelier bump-version [patch|minor|major|none]`** porte toute la règle ; la skill lui passe l'argument reçu, tel quel :
- sans argument, elle applique `onClose` ; sans clé `version`, elle répond « rien à monter » (code 0) ; avec `none` (argument ou politique), elle ne fait rien et le dit (code 0) ;
- un niveau sans clé `version` est refusé, avec la clé à déclarer ;
- la politique ne vaut que pour un chantier qui livre du code : pour un `SPIKE` ou un `EPIC`, sans argument, rien à monter ; un niveau explicite est refusé ;
- elle refuse si un fichier de `files` est déjà modifié dans l'arbre ou l'index ; les autres modifications de l'arbre (le verdict dans `report.md`) sont laissées intactes ;
- elle lance `command` avec un délai maximal (`checkTimeoutSeconds`), vérifie que seuls des fichiers de `files` ont changé et que le changement est neutre (règle ci-dessous), commite ces seuls chemins et rend la nouvelle version ; sinon elle ne restaure que ce que la commande a touché, ne commite rien et sort en erreur en nommant le fichier ou la ligne fautifs, ou avec la sortie de la commande si elle échoue ou ne change rien ;
- si la commande du projet a commité elle-même (`npm version` le fait par défaut), elle sort en erreur en nommant ce commit, sans le défaire ni rien restaurer : l'ancienne version réapparaîtrait par-dessus ce commit ;
- un niveau hors de `patch`, `minor`, `major`, `none` est refusé, sans lancer la commande du projet ;
- sur un chantier pas encore `done`, si un commit neutre du chantier suit déjà le commit revu, elle répond « déjà montée en X » (code 0), sans relancer la commande : une relance de la clôture après un refus de `set-status done` ne monte pas deux fois ; une montée reçue par fusion de la branche par défaut ou de la branche d'intégration est celle d'un autre chantier et ne compte pas ;
- elle est refusée sur un chantier `draft` ou `abandoned`, même avec `none` ;
- elle est acceptée sur un chantier `done` (remontée, voir plus bas).

**Monter au dernier moment.** La montée se fait quand plus rien du chantier ne s'écrira ensuite, hors les commits de clôture : après le verdict « accepté » et un `close-check` vert, juste avant `atelier set-status done`, qui refait les vérifications, neutralité comprise. Une relance de `/atelier:close` après un refus de `close-check` ne monte donc pas deux fois. Le bilan, écrit et relu avant le verdict, ne cite pas la version : elle se lit dans le commit de montée.

**Une montée de version ne périme pas la revue.** Un commit postérieur au commit revu est neutre, et ne compte pas comme du code pour juger la revue, quand :
- ce n'est pas un commit de fusion : une fusion se juge toujours sur sa résolution, même si celle-ci ne change que le numéro de version ;
- il ne touche que des fichiers de `files` ;
- dans chaque bloc de son diff, les lignes retirées et ajoutées sont en même nombre et se répondent une à une, chaque ligne ajoutée étant sa ligne retirée où une ou plusieurs occurrences de l'ancienne version sont remplacées par la nouvelle, sans autre différence ;
- l'ancienne et la nouvelle version sont des numéros de version (motif `\d+(\.\d+)+(-[0-9A-Za-z.-]+)?`), différents, et les mêmes pour tout le commit.

`bump-version` lit la nouvelle version avec la même fonction. L'exclusion vaut pour le seul jugement de la revue (`reviewState` de `atelier status`, `close-check`, `set-status done`) ; la détection d'une tranche vide, la garde TDD et l'étape suivante continuent de voir ce commit comme du code. Toute autre modification de ces fichiers (autre champ de `plugin.json`) reste du code et périme la revue. Limite acceptée (ADR 0045) : la règle ne reconnaît pas la version du projet, donc un commit qui ne change que le numéro de version d'une dépendance dans un fichier de `files` passe pour neutre ; déclarer de préférence un fichier sans dépendances.

**Remonter après la fusion d'un autre chantier.** Si la branche par défaut a pris le numéro entre-temps (chantiers parallèles), la remontée se fait après `done` : fusion de la branche par défaut, puis `atelier bump-version <level>`. Une fusion en conflit sur la ligne de version périme la revue (ADR 0045 : un conflit résolu compte comme code) ; c'est sans effet après `done`, que `check-merge` ne lit que par le statut.

**Empêcher la fusion avant la clôture.** `atelier check-merge --base <ref>`, lancé par la CI sur chaque PR, la base étant la branche cible de la PR donnée par la CI (historique complet). Il juge les chantiers dont un fichier du dossier change entre la merge-base et `HEAD`, avec leur statut lu dans `HEAD` et non sur le disque, qui fait foi pour agir depuis la branche (ADR 0041) : une PR se juge sur ses commits, et les deux coïncident en CI ; et le code du diff net (fichiers de code au sens de la revue). Il échoue :
- si la PR porte du code et qu'aucun chantier jugé n'est `done` (un `abandoned` seul ne passe que sans code : son code se retire, comme celui d'un SPIKE) ;
- si la PR porte du code et qu'un chantier jugé est encore `signed` (deux chantiers sur une branche, l'un pas clos ; un EPIC à branche d'intégration dont les enfants sont `done` mais qui n'est pas clos lui-même) ; les chantiers `draft` (une suite ouverte en chantier) et `abandoned` (un chantier remplacé) qui accompagnent un `done` sont ignorés ; un EPIC n'est jugé que s'il a une branche d'intégration et que la base de la PR n'est pas cette branche (ses enfants écrivent dans son dossier pendant qu'il est `signed`) ;
- si la PR porte du code sans aucun chantier jugé (« code sans chantier » : une correction tardive passe par un chantier, par exemple un `FIX` avec `rel_origin`) ;
- si la base est introuvable, avec un message qui le dit.

Une PR sans code (spec, plan d'un EPIC, ADR) passe : l'usage de fusionner tôt la spec et le plan d'un EPIC reste possible. Sur ce dépôt, une étape du job `tests` (obligatoire pour fusionner sur `main`) le lance sur les PR seulement ; vers `epic/**`, où le job n'est pas obligatoire, le blocage n'est qu'indicatif. Pour un autre projet, le site explique comment l'ajouter à sa CI, CLI comprise (clone de la marketplace à une version donnée).

**Bonne pratique « un chantier = une PR ».** Le site la présente comme une bonne pratique de la méthode, proposée et non imposée : une seconde PR qui touche le dossier du chantier `done` (bilan, statut, version) passe ; du code seul passe par un nouveau chantier. Le site explique la cause connue des secondes PR, une fusion avant `/atelier:close`, et pourquoi la clôture précède la fusion : le bilan, le statut `done` et la montée de version font partie de la PR du chantier.

**Ce dépôt** déclare `version` avec `onClose: patch` et la commande `node scripts/bump-version.mjs {level}` (qui gère déjà `major`) ; CLAUDE.md remplace sa ligne « Version » par un renvoi à `/atelier:close`. Le plugin actif étant celui de `main` (ADR 0008), FEAT-114 monte sa propre version à sa clôture par la CLI de sa branche : `node plugins/atelier/bin/atelier bump-version minor`, premier usage réel.

**Hors périmètre** :
- Calculer la version à la place du projet, ou lire un format de version.
- Tags git, changelog, publication d'une release.
- Le mode compagnon pour `check-merge` : la CI du client ne voit pas les chantiers et rien d'atelier ne s'écrit chez le client (ADR 0021, 0039). La montée de version, elle, vaut aussi en compagnon (la commande tourne dans le dépôt de code).
- La montée de version d'un EPIC à branche d'intégration à sa clôture : ses enfants suivent la règle commune.
- Rendre neutre la résolution d'un conflit de fusion sur la ligne de version.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Configuration : lecture et validation de la clé `version` ; `resolveConfig` (`lib/cli/common.mjs`) ne valide rien aujourd'hui : la validation est une fonction pure, appelée partout où la neutralité est jugée (`reviewFacts`, donc aussi le hook de démarrage de session via `reviewSummary`) ; seuls `bump-version`, `status` et `close-check` signalent l'erreur.
- Revue périmée : la règle de neutralité est une fonction pure sur le diff (`lib/<domaine>.mjs`) ; l'exclusion se fait dans `reviewFacts` (`lib/cli/review.mjs`) seulement, pas dans `codeFilesSince` (`lib/cli/slices.mjs`), qui sert aussi à la tranche vide, à `tdd.mjs` et à `next-step`.
- `bump-version` : instantané de l'arbre avant et après la commande (`git status`, empreintes des fichiers touchés), restauration ciblée, `git commit -- <files>` avec le sujet de `atelier conventions commit chore release <ID> '<version>'` (`chore(release): [<ID>] <version>` ici).
- `check-merge` : nouveau calcul (le jugement de `close-check` part du commit revu, et seul `netDiffOf` du SPIKE fait un diff depuis une base) ; option `--base` fournie par la CI, ce qui respecte l'ADR 0026 (valeur donnée par l'appelant, pas déduite par une skill).
- Skill `close` : argument, étape de montée entre `close-check` et `set-status done`, phrase « le ménage ponctuel (… montée de version) se fait avant la clôture » à revoir.
- `.github/workflows/tests.yml` : étape dans le job `tests` (checkout `fetch-depth: 0`, setup-node), sous `if: github.event_name == 'pull_request'` ; `.claude/atelier.json`, `CLAUDE.md`, `scripts/bump-version.mjs` (inchangé a priori).
- ADR 0007 : remplacé par l'ADR 0045, qui en reprend les règles et y ajoute l'exception de la montée de version.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Toutes tranchées au cadrage le 2026-12-10 : voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné une clé `version` invalide (`onClose` hors de `patch`, `minor`, `major`, `none` ; `command` absente ou sans `{level}` ; `files` absent, vide, ou avec un motif, un `..`, un chemin sous `.claude/` ou dans le dossier des chantiers), quand on lance `atelier bump-version`, `atelier status` ou `atelier close-check`, alors l'erreur est signalée avec la clé fautive (refus pour `bump-version`), et aucun commit n'est jugé neutre pour la revue.
- [ ] AC-2 : Étant donné une clé `version` valide et un chantier `FEAT`, `FIX`, `REF` ou `TEC`, quand on lance `atelier bump-version` avec `patch`, `minor` ou `major`, alors la commande du projet tourne avec `{level}` remplacé, un seul commit est créé, qui ne contient que les fichiers modifiés par la commande, tous dans `files`, et la nouvelle version est rendue ; un `report.md` modifié et non commité avant l'appel l'est encore après, inchangé et hors du commit.
- [ ] AC-3 : Étant donné une commande du projet qui modifie un fichier hors de `files`, ou une ligne de ces fichiers d'une façon non neutre, quand on lance `atelier bump-version`, alors rien n'est commité, seuls les fichiers touchés par la commande sont restaurés et la commande sort en erreur en nommant le fichier ou la ligne ; étant donné une commande du projet qui commite elle-même, alors `bump-version` sort en erreur en nommant ce commit, qui reste en place, et ne restaure rien.
- [ ] AC-4 : Étant donné une commande du projet qui échoue, ne change rien ou dépasse le délai maximal, quand on lance `atelier bump-version`, alors rien n'est commité et la commande sort en erreur avec la sortie de la commande du projet ou le dépassement.
- [ ] AC-5 : Étant donné un fichier de `files` déjà modifié dans l'arbre ou l'index, quand on lance `atelier bump-version <level>`, alors la commande refuse sans lancer la commande du projet.
- [ ] AC-6 : Étant donné `atelier bump-version` : sans argument avec `onClose: minor`, alors il monte `minor` ; sans argument avec `onClose: none`, ou avec `none` quelle que soit la politique, alors il ne fait rien et le dit (code 0) ; avec un niveau contre `onClose: none`, alors il monte ce niveau ; sans clé `version`, sans argument il répond « rien à monter » (code 0) et avec un niveau il refuse en nommant la clé à déclarer ; avec un argument hors de `patch`, `minor`, `major`, `none`, alors il refuse en citant les valeurs admises, sans lancer la commande du projet.
- [ ] AC-7 : Étant donné un chantier `SPIKE` ou `EPIC`, quand on lance `atelier bump-version` sans argument, alors il répond « rien à monter » (code 0) ; avec un niveau, il refuse en disant que ce type ne livre pas de code.
- [ ] AC-8 : Étant donné un chantier `done`, quand on lance `atelier bump-version <level>`, alors la montée se fait comme pour un chantier ouvert ; étant donné un chantier pas encore `done` dont un commit neutre suit déjà le commit revu, alors elle répond « déjà montée en X » (code 0) sans lancer la commande du projet ; si la seule montée depuis le commit revu a été reçue par fusion de la branche par défaut ou de la branche d'intégration, alors elle monte la version ; étant donné un chantier `draft` ou `abandoned`, alors elle refuse, avec ou sans argument, `none` compris.
- [ ] AC-9 : Étant donné une revue à jour, quand un commit neutre (seuls des fichiers de `files`, lignes appariées où seul le numéro de version change, mêmes ancienne et nouvelle versions dans tout le commit) suit le commit revu, alors `reviewState` reste `current`, et `close-check` et `set-status done` ne refusent pas pour ce commit.
- [ ] AC-10 : Étant donné une revue à jour, quand un commit postérieur change un fichier de `files` autrement : autre champ modifié (`"name": "a"` → `"b"`), ligne ajoutée ou retirée sans vis-à-vis, autre texte changé sur la ligne de la version, deux paires de versions différentes dans le même commit, numéro identique avant et après, ou commit de fusion dont la résolution ne change que le numéro de version, alors la revue est périmée, comme pour tout code.
- [ ] AC-11 : Étant donné un commit neutre après le début d'une tranche, quand on juge la tranche vide, la garde TDD ou l'étape suivante, alors le commit y compte comme du code, comme avant ce chantier.
- [ ] AC-12 : Étant donné une PR et `atelier check-merge --base <ref>` : du code sans aucun chantier jugé `done` (chantier ouvert seul, `abandoned` seul), alors échec en nommant le chantier ; du code sans aucun chantier jugé, alors échec « code sans chantier » ; du code avec un chantier `done` et un autre chantier non-EPIC `signed`, alors échec en nommant ce dernier ; du code avec des chantiers `done` et un EPIC à branche d'intégration encore `signed`, la base n'étant pas cette branche, alors échec en nommant l'EPIC ; une base introuvable, alors échec qui le dit ; du code avec un chantier `done` accompagné d'un EPIC `signed` sans branche d'intégration (son `decisions.md` modifié) ou dont la branche d'intégration est la base, d'une spec `draft` ou d'un chantier `abandoned`, alors succès ; aucun code (documents de chantier et ADR seuls, quel que soit leur statut), alors succès.
- [ ] AC-13 : Étant donné `/atelier:close` avec ou sans argument, quand le verdict est « accepté » et `close-check` vert, alors la skill lance `atelier bump-version` avec l'argument reçu, tel quel, avant `atelier set-status done` ; une relance après un refus de `close-check` ne monte pas la version avant le nouveau `close-check` vert. Vérifié par revue de la skill.
- [ ] AC-14 : Étant donné ce dépôt, quand on ouvre une PR vers `main` ou `epic/**`, alors le job `tests` lance `atelier check-merge --base origin/${{ github.base_ref }}` avec l'historique complet, sur les PR seulement. Vérifié par la CI de la PR de ce chantier (qui passe une fois le chantier clos).
- [ ] AC-15 : Étant donné ce dépôt, quand on lit `.claude/atelier.json` et CLAUDE.md, alors la clé `version` est déclarée (`onClose: patch`, la commande de `scripts/bump-version.mjs`, le fichier `plugin.json`) et CLAUDE.md ne demande plus `npm run version:*` à la main ; la version de `plugin.json` est montée d'un `minor` par `bump-version` à la clôture de FEAT-114. Vérifié par revue.
- [ ] AC-16 : Étant donné le site, quand on lit `reference/configuration.md` (clé `version`), `reference/commandes.md` (`bump-version`, `check-merge`), `reference/limites.md` (limites de la neutralité : numéro pas écrit en clair, dépendance qui change de version dans un fichier déclaré, avec le conseil de déclarer un fichier sans dépendances ; blocage indicatif vers `epic/**`), `cycle/cloture.md` (argument de `/atelier:close`, moment de la montée, bonne pratique « un chantier = une PR », proposée et non imposée, avec la raison de clôturer avant de fusionner) et `projet/installation.md` (ajouter `check-merge` à la CI d'un projet, CLI comprise), alors chacun de ces points y est décrit, dans le ton en vigueur du site. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : `command` est une commande du projet, déclarée dans un fichier versionné du projet, comme les contrôles de `checks` : même niveau de confiance, rien de plus.
- Performance : `bump-version` et `check-merge` lancent quelques commandes git ; le checkout complet de la CI ajoute quelques secondes au job `tests`.
- Accessibilité : N/A, aucune interface graphique.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : Node ≥ 22, sans dépendance ; Linux et Windows (la commande du projet est lancée par le shell, comme `checks`).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables des tests avec un `package.json` ou un `plugin.json` et un script de montée minimal ; cas réels à rejouer : `plugin.json` monté après la revue (FEAT-21), deux chantiers à la même version (FEAT-77 / FEAT-88).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-23 : supervision passée de `full` à `light`, à la demande de l'utilisateur avant la conception.
- 2026-12-23 : un commit de fusion n'est jamais neutre (§2, AC-10) et le site documente qu'une dépendance qui change de version dans un fichier déclaré passe pour neutre (§2, AC-16), pour suivre l'ADR 0045 corrigé à sa relecture (AD2, AB1).
- 2026-12-23 : `check-merge` échoue aussi sur un EPIC à branche d'intégration encore `signed` (§2, AC-12), parce que ses enfants `done` suffisaient à le laisser passer (M1 de la conception) ; les ADR cités sont ceux en vigueur et la lecture du statut dans `HEAD` est justifiée (§2), parce que les ADR 0007, 0016 et 0025 sont remplacés (M2).
- 2026-12-23 : tests rouverts (gel quitté : 3e01959) (Claude) : OD1 : ajouter un test AC-9 où la branche par défaut, fusionnée après la montée, change un fichier déclaré
- 2026-12-23 : tests regelés : 1a71d07
- 2026-12-23 : tests rouverts (gel quitté : 1a71d07) (Claude) : RD1 et RD4 : ajouter un test AC-10 (un fichier absent de tous les commits lus reste compté comme du code), un test AC-1 (chemins ./package.json, a//b et a\b refusés dans files) et un test AC-10 (octet non UTF-8 changé sur la ligne de version)
- 2026-12-23 : tests regelés : b023e37
- 2026-12-23 : si la commande du projet a commité elle-même, `bump-version` sort en erreur en nommant ce commit, sans le défaire ni rien restaurer (§2, AC-3), parce que restaurer ferait réapparaître l'ancienne version par-dessus ce commit ; un niveau hors de `patch`, `minor`, `major`, `none` est refusé sans lancer la commande du projet (§2, AC-6), parce que la skill passe l'argument tel quel et qu'aucun critère ne le disait.
- 2026-12-23 : tests rouverts (gel quitté : aa1dcc4) (Claude) : OD5 : ajouter un test AC-3 où la commande du projet change aussi un fichier suivi mais ignoré par git
- 2026-12-23 : tests regelés : 426a0fe
- 2026-12-23 : tests rouverts (gel quitté : 426a0fe) (Claude) : RD5 : ajouter un test AC-3 où le texte français du refus garde ses accents
- 2026-12-23 : tests regelés : 97f9575
- 2026-12-23 : tests rouverts (gel quitté : 46634c5) (Claude) : OD8 et OD9 : ajouter un test AC-8 (montée reçue de la branche d’intégration d’un EPIC), un test AC-1 (clé invalide avec none et sur un SPIKE) et un test AC-6 (sans argument sur un chantier done)
- 2026-12-23 : tests regelés : 7c108b4
- 2026-12-23 : seul un commit neutre du chantier fait répondre « déjà montée », pas une montée reçue par fusion de la branche par défaut ou de la branche d'intégration ; `bump-version` est refusé sur un chantier `draft` ou `abandoned`, même avec `none` (§2, AC-8), parce que la spec doit dire ce que le code et les tests font déjà (RD6).
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
