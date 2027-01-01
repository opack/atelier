---
id: FEAT-79
type: FEAT
title: Autopilot
status: done
branch: feat/FEAT-79-autopilot
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-10
rel_parent: EPIC-68
rel_depends_on: FEAT-77
rel_origin: FEAT-74/F1
slice_tdd: 
tests_commit: 2230e71
slice: work-item
slice_base: 03c200e06083f8b18e66b48cddc4c2c0289ea61f
last_slice: 7
reviewed_commit: 0dfaf24148862fc439b2872a4b561b6a7b9e2529
done_at: 2026-12-14
---

# FEAT-79 Autopilot

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 3 d'EPIC-68. Les lots 1 et 2 (FEAT-74, FEAT-77, fusionnés) ont livré le niveau de supervision, la prochaine étape structurée (`nextCommand` de `atelier status --json`) et la supervision `light` : en `light`, une revue de tranche sans point qui attend l'humain se valide sans lui, et le commit de `build` aussi. Mais l'utilisateur doit encore relancer chaque étape à la main : un chantier de cinq tranches demande une vingtaine de commandes, alors qu'en `light` la plupart ne lui posent aucune question. Il reste l'aiguilleur d'une chaîne qui pourrait avancer seule jusqu'à la prochaine décision qui lui revient.

Ce chantier livre l'enchaînement, sans changer qui décide : les décisions restent dans les skills d'étape, l'autopilot ne fait que relancer. AC d'EPIC-68 visés : AC-5, AC-6, AC-9 (partie autopilot), AC-11. AC-5 et AC-6 sont vérifiés sur le lot 4, mené par `/atelier:autopilot` après la fusion de ce chantier (plan d'EPIC-68) : ce chantier ne peut pas s'éprouver lui-même (ADR 0008).

Mené en `light` après la fusion de FEAT-77, ce chantier est aussi celui où se vérifie AC-3 d'EPIC-68 (revue de tranche en `light` validée sans question) et où le relecteur de tests est éprouvé de nouveau (FEAT-77/F3) : son bilan consigne les deux.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Supervision et autopilot.** Deux réglages indépendants, qui se cumulent : la supervision (`full`, `light`, `minimal`) décide quelles questions reviennent à l'utilisateur ; l'autopilot lance les commandes à sa place, jamais ne répond à sa place (ADR 0046). Autopilot en `full` : l'utilisateur répond à tout sans taper une commande ; en `light`, seulement aux décisions ; en `minimal`, il se comportera en product owner une fois le lot 4 livré (d'ici là, `minimal` se conduit comme `light`).

**`/atelier:autopilot`.** Lancée par l'utilisateur sur le chantier actif, la skill enchaîne les étapes (`plan`, `write-tests`, `build`, `review` d'une tranche) jusqu'au prochain moment réservé à l'utilisateur, revue du chantier comprise : la revue du chantier, y compris la revue unique d'un chantier à tranche unique, est une étape comme les autres, dont la validation lui est posée. Avant chaque étape, elle demande à la CLI quoi faire (`atelier autopilot --json`), puis confie l'étape que la CLI désigne à un **sous-agent d'étape** neuf (`step-runner`), qui invoque la skill d'étape et lance lui-même ses sous-agents (implementer, reviewer, test-writer…). La session principale ne fait que diriger : elle garde, pour chaque étape, le compte rendu du sous-agent, ce qui forme l'historique du chantier relisible après coup, et le transcript complet de chaque sous-agent reste consultable (`/tasks`).

**Mode direct.** Quand la profondeur d'imbrication des sous-agents permise par Claude Code (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, 3 si absente) est inférieure à 2, comme dans les sessions cloud, un `step-runner` ne pourrait pas lancer les sous-agents de l'étape. La CLI le dit (`mode`) et l'autopilot invoque alors lui-même la skill d'étape dans la session principale : la skill lance ses sous-agents (implementer, reviewer, test-writer…), un seul niveau sous la session principale, et pose ses sollicitations directement à l'utilisateur, sans relais. L'étape elle-même ne tourne pas dans un contexte neuf : seuls les sous-agents qu'elle lance le sont. Le travail lourd et les relectures indépendantes y restent isolés ; la session principale garde en plus la coordination de chaque étape (texte de la skill, rapports des sous-agents, tri des points, échanges), avec le souvenir des étapes précédentes. Pour un contexte neuf par étape en cloud, le site documente le réglage `env` du projet (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` dans `.claude/settings.json`), qui ramène au mode `step-runner`. Le choix est automatique, sans paramètre ; la profondeur se lit à chaque appel de la CLI. Pause, arrêts, mémoire et accords réservés sont ceux du mode `step-runner`.

**Mémoire de l'autopilot.** Rien n'est écrit sur le disque par l'autopilot. Il ne garde en mémoire que l'empreinte rendue par la CLI après la dernière étape menée à son terme, l'identifiant du sous-agent qui attend une réponse et les comptes rendus. Il oublie l'empreinte à chaque lancement de `/atelier:autopilot` et avant de relancer une étape interrompue par un sous-agent neuf : seul l'appel qui suit une étape menée à son terme passe `--after`. Sans empreinte (lancement, relance d'une étape interrompue, compaction qui l'a perdue), il lance l'étape que désigne la CLI : au pire une étape est relancée une fois de plus.

**Questions à l'utilisateur.** Un sous-agent ne peut pas interroger l'utilisateur : quand la skill d'étape doit le solliciter, le sous-agent d'étape s'arrête et rend la sollicitation telle quelle (options, recommandation, conséquences), sans rien trancher. L'autopilot la pose à l'utilisateur, puis reprend le même sous-agent, avec tout son historique, en lui relayant la réponse mot pour mot (`Réponse de l'utilisateur : « … »`), sans rien y ajouter ; l'étape se termine selon ce choix, et l'autopilot continue seul. Si le sous-agent ne peut pas être repris (réponse donnée dans une autre session, identifiant perdu), l'autopilot relance l'étape par un sous-agent neuf, d'après le disque, et la question revient.

**Mettre en pause.** Dans sa réponse, l'utilisateur peut demander une pause, en langage naturel ou par `/atelier:autopilot stop`. L'autopilot s'arrête alors sans reprendre le sous-agent : l'utilisateur échange aussi longtemps qu'il le veut, puis relance `/atelier:autopilot`, qui reprend d'après l'état du disque (l'étape interrompue est relancée par un sous-agent neuf).

**Arrêts.** L'autopilot s'arrête, en disant pourquoi et quelle commande l'utilisateur lance ensuite, et se met en pause :
- quand la CLI répond « arrêt » : prochaine commande réservée à l'utilisateur (`/atelier:sign`, `/atelier:close`), ADR proposé à accepter (`/atelier:adr NNNN`), chantier sans spec (`/atelier:new`), EPIC et SPIKE sans TDD (refusés), projet non initialisé (`/atelier:init`), supervision illisible, compagnon inutilisable (`/atelier:init`, comme `atelier status`), chantier clos ou abandonné, aucun chantier actif ;
- quand une étape s'est terminée sans faire avancer l'état du chantier sur le disque (même empreinte avant et après) : l'étape attend l'humain, ou a échoué ;
- quand une étape demande un amendement de la spec : l'amendement exige le « oui » direct de l'utilisateur (ADR 0012, 0013), qu'aucun relais ne remplace ; l'autopilot lui donne la commande `/atelier:amend <quoi, pourquoi>`, puis, en TDD si des critères ont bougé, `/atelier:write-tests <raison>` (la suite que donne l'amendement), puis `/atelier:autopilot` pour reprendre.

Une sollicitation n'est pas un arrêt : l'autopilot la pose et continue avec la réponse.

**Hook de fin de tour.** Sous l'autopilot, le contrôle de fin de tour s'applique à la session principale, pas à la fin de chaque sous-agent. Si ce contrôle la renvoie au travail, la session principale ne corrige jamais le code ni les tests elle-même : elle rappelle l'étape ou la sollicitation en cours et s'arrête. La revue refait les contrôles de chaque tranche ; un contrôle propre à la fin des sous-agents est hors périmètre.

**Commande d'étape lancée à la main.** Elle fait son étape et s'arrête en indiquant la suivante, sans l'enchaîner, qu'elle soit lancée dans une session neuve ou après un arrêt de l'autopilot (contrat de fin d'étape commun à `plan`, `write-tests`, `build`, `review` ; ADR 0043). Lancer une autre skill d'étape pour traiter un point de sa propre étape (rouvrir les tests depuis `build`, faire corriger un point de revue) n'est pas enchaîner.

**Sous-agent `test-writer`.** `write-tests` lui confie l'écriture des tests et la vérification qu'ils échouent pour la bonne raison (étapes 1 et 2), à tous les niveaux de supervision. La skill garde la réouverture, la relecture (humaine ou `test-reviewer`), les décisions, le commit et le gel. Les corrections des tests après la relecture (retours de l'utilisateur en `full`, corrections directes du `test-reviewer` en `light`) passent par un `test-writer` neuf, avec la liste des points à traiter. `test-writer` ne tranche rien : il s'arrête et rend tout ce qui demande une décision (assertion figée, TDD inadapté, amendement). Il part d'un contexte vierge ; son brief ne porte que des chemins, la tranche, ses AC, la raison d'une réouverture et les points à traiter.

**Réglages.** Modèle et effort de `step-runner` et de `test-writer` se règlent comme ceux des autres sous-agents, recommandés `opus` / `high`. L'autopilot lance `atelier agent-settings step-runner` une fois par lancement ; `write-tests` lance `atelier agent-settings test-writer`.

**Limite de contexte.** Le travail lourd vit dans les sous-agents : la session principale ne reçoit que des comptes rendus et des sollicitations. Si elle se remplit malgré tout sur un très long chantier, la parade documentée est `/clear` (que seul l'utilisateur peut lancer) puis `/atelier:autopilot`, l'état étant sur le disque.

**Version de Claude Code.** En mode `step-runner`, l'autopilot exige des sous-agents qui invoquent des skills, lancent leurs propres sous-agents (deux niveaux sous la session principale) et se reprennent avec leur historique ; le mode direct n'exige qu'un niveau : la version minimale de Claude Code qui le permet est documentée, sans aucun traitement d'une version antérieure (ADR 0011).

**Hors périmètre** (EPIC-68 §5) : lancer des sessions sans l'utilisateur (`claude -p`), piloter les enfants d'un EPIC, une file de décisions commune à plusieurs chantiers, une notification propre à atelier, un seuil de contexte qui arrête l'autopilot (suite possible), `minimal` (lot 4), un contrôle de fin propre aux sous-agents, un paramètre qui force l'un des deux modes.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- CLI (ADR 0026, la CLI porte les règles) : `lib/autopilot.mjs` (décision pure : lancer telle commande ou s'arrêter, avec raison et commande de reprise ; empreinte), `lib/cli/autopilot.mjs` (lecture de l'état comme `status --json`, plus les ADR proposés du chantier, détectés comme le fait `close-check`), entrée dans `lib/cli.mjs`. Réutilise `nextAction` (`lib/next-step.mjs`) : aucune seconde règle de la prochaine étape. Une commande dédiée plutôt que la lecture directe de `nextCommand` par la skill, que prévoyait l'EPIC : les arrêts (ADR, SPIKE, empreinte) sont des règles, qui vont dans la CLI.
- Sortie de `atelier autopilot --json` (JSON seulement, pas de sortie texte) : `action` (`run` ou `stop`), `command` (la commande à lancer par l'autopilot pour `run`, par l'utilisateur pour `stop`, ou `null`), `reason` (code stable pour `stop`, `null` pour `run`), `message` (libellé en français, jamais lu par la skill), `fingerprint`, `mode` (`step-runner` ou `direct` pour `run`, `null` pour `stop` ; hors de l'empreinte). Codes : `reserved-command`, `adr-to-accept`, `no-spec`, `epic`, `spike-without-tdd`, `not-installed`, `supervision-invalid`, `companion`, `closed`, `no-work-item`, `no-progress`. Empreinte illisible passée à `--after` : code de sortie 2 et message d'erreur.
- Empreinte : identifiant du chantier et faits qui changent quand une étape aboutit (statut, présence de `plan.md`, tranche, `testDrivenPhase`, `testsCommit`, état de la revue, `codeCommitted`, `nextCommand`), rendue opaque ; `--after <empreinte>` la compare.
- Agents : `agents/step-runner.md` (exécute une skill d'étape, rend une sollicitation au lieu de la poser, compte rendu final court) et `agents/test-writer.md`. Profondeur d'imbrication : autopilot → step-runner → implementer, reviewer, test-writer… (2 niveaux, la valeur par défaut de Claude Code en autorise 3).
- Skills : nouvelle `skills/autopilot/SKILL.md` ; contrat de fin d'étape dans `plan`, `write-tests`, `build`, `review` ; `write-tests` délègue à `agents/test-writer.md`. `sign`, `close`, `adr` restent `disable-model-invocation: true` (ADR 0013) : l'autopilot ne peut pas les invoquer.
- Réglages : `plugin.json` (options de modèle et d'effort), `agent-settings` (valeurs recommandées).
- Site : page de l'autopilot, `fondations/supervision.md`, `reference/commandes.md`, `reference/configuration.md` (réglages), `cycle/tests.md` (test-writer), limite de contexte et version de Claude Code dans `reference/limites.md`.
- FEAT-109 (relectures obligatoires) et FEAT-110 (bandeau hors du plugin) touchent les mêmes skills, en parallèle : conflits probables à la fusion.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier signé (ni EPIC ni SPIKE sans TDD) sans ADR proposé, dont la prochaine commande est `/atelier:plan`, `/atelier:write-tests`, `/atelier:build` ou `/atelier:review` (d'une tranche ou du chantier), quand on lance `atelier autopilot --json`, alors `action` vaut `run`, `command` est cette commande, `reason` est `null` et `fingerprint` est l'empreinte de l'état courant.
- [ ] AC-2 : Étant donné un chantier dont la prochaine commande est `/atelier:sign` ou `/atelier:close`, quand on lance `atelier autopilot --json`, alors `action` vaut `stop`, `reason` vaut `reserved-command` et `command` est cette commande.
- [ ] AC-3 : Étant donné un chantier en tranches dont toutes les tranches sont revues, un chantier à tranche unique arrivé à sa revue unique, ou une revue du chantier devenue obsolète, quand on lance `atelier autopilot --json`, alors `action` vaut `run` et `command` vaut `/atelier:review` : la revue du chantier est lancée comme les autres étapes ; une fois revue à jour, la commande suivante est `/atelier:close`, arrêt `reserved-command` (AC-2).
- [ ] AC-4 : Étant donné un chantier dont le dossier `adr/` contient un ADR proposé, quelle que soit sa prochaine commande, quand on lance `atelier autopilot --json`, alors `action` vaut `stop`, `reason` vaut `adr-to-accept` et `command` vaut `/atelier:adr NNNN` (le plus petit numéro proposé).
- [ ] AC-5 : Étant donné un EPIC actif, un SPIKE sans TDD, un chantier désigné sans spec, un projet non initialisé (`installed: false`), un chantier dont la supervision est illisible, un compagnon inutilisable, un chantier clos ou abandonné, ou aucun chantier actif, quand on lance `atelier autopilot --json`, alors `action` vaut `stop`, avec respectivement `reason` `epic`, `spike-without-tdd`, `no-spec`, `not-installed`, `supervision-invalid`, `companion`, `closed`, `no-work-item`, et `command` vaut `/atelier:new` pour le chantier sans spec, `/atelier:init` pour le projet non initialisé et pour le compagnon inutilisable (comme `atelier status`), `null` sinon.
- [ ] AC-6 : Étant donné l'empreinte rendue par un appel précédent, quand on relance `atelier autopilot --json --after <empreinte>` sans que l'état du chantier ait changé, alors `action` vaut `stop` et `reason` `no-progress` ; quand une étape a abouti (plan écrit, tests figés, code commité, revue de tranche enregistrée, tranche suivante) ou que le chantier actif a changé, la décision est celle d'un appel sans `--after`. Une empreinte illisible fait sortir la commande en erreur (code 2), jamais un repli.
- [ ] AC-7 : Étant donné la skill `/atelier:autopilot`, quand on la relit, alors : elle relit `atelier autopilot --json` avant chaque étape ; en mode `step-runner`, elle confie la seule commande désignée à un sous-agent `step-runner` neuf, avec un brief limité à la commande et aux chemins ; sur `stop`, elle cite la raison et la commande que l'utilisateur lance ; elle n'invoque jamais `sign`, `close`, `adr` ni `amend` ; elle ne garde en mémoire que l'empreinte, l'identifiant du sous-agent en attente et les comptes rendus, et oublie l'empreinte à chaque lancement et avant de relancer une étape interrompue ; face au contrôle de fin de tour, elle ne corrige jamais elle-même et rappelle l'étape ou la sollicitation en cours. Vérifié par revue.
- [ ] AC-8 : Étant donné une étape menée par `step-runner` qui doit solliciter l'utilisateur, quand la skill d'étape arrive à cette sollicitation, alors le sous-agent s'arrête et la rend (options, recommandation, conséquences) sans rien trancher ; l'autopilot la pose à l'utilisateur, reprend le même sous-agent en relayant la réponse mot pour mot, l'étape se termine selon ce choix et l'enchaînement continue. Si la réponse demande une pause (langage naturel ou `/atelier:autopilot stop`), l'autopilot s'arrête sans reprendre le sous-agent ; si le sous-agent ne peut pas être repris, un `step-runner` neuf relance l'étape ; si la réponse demande un amendement, l'autopilot s'arrête et indique `/atelier:amend`, puis, en TDD si des critères ont bougé, `/atelier:write-tests <raison>`, puis `/atelier:autopilot`. `step-runner` n'invoque que des skills d'étape (`plan`, `write-tests`, `build`, `review`). Vérifié par revue.
- [ ] AC-9 : Étant donné les skills `plan`, `write-tests`, `build` et `review`, quand on les relit, alors chacune se termine par le même contrat de fin d'étape : elle indique la prochaine commande du chantier sans la lancer (traiter un point de sa propre étape par une autre skill d'étape n'est pas enchaîner), et, menée par `step-runner`, rend sa sollicitation ou son compte rendu au lieu d'interroger l'utilisateur. Vérifié par revue.
- [ ] AC-10 : Étant donné `/atelier:write-tests`, quand elle écrit ou corrige les tests d'une tranche ou d'une réouverture, alors elle confie l'écriture et la vérification de l'échec à un sous-agent `test-writer` neuf, dont le brief ne porte que des chemins, la tranche, ses AC, la raison d'une réouverture et les points à traiter ; l'agent n'écrit aucune implémentation, ne commite pas, ne modifie aucun test figé, rend sans la trancher toute décision et applique la règle d'EPIC-55 sur les preuves ponctuelles nommées au plan. Vérifié par revue.
- [ ] AC-11 : Étant donné les options du plugin, quand on lance `atelier agent-settings step-runner` ou `atelier agent-settings test-writer` sans réglage de l'utilisateur, alors le modèle et l'effort recommandés sont `opus` et `high`, et un réglage de l'utilisateur l'emporte, comme pour les autres sous-agents.
- [ ] AC-12 : Étant donné le site, quand on le lit, alors l'autopilot y est décrit (indépendance d'avec la supervision, montrée par une matrice niveau de supervision × avec ou sans autopilot, une ligne par niveau `full`, `light`, `minimal`, qui dit pour chaque case ce que l'utilisateur tape et ce qu'il décide, lancement, sous-agents d'étape et historique, questions relayées, mode direct et quand il s'applique, pause et reprise, arrêts, commandes d'étape à la main, limite de contexte et parade `/clear`, version minimale de Claude Code), ainsi que `test-writer` et les réglages des deux sous-agents ; la référence des commandes cite `/atelier:autopilot` et `atelier autopilot`. Vérifié par revue.
- [ ] AC-13 : Étant donné les skills modifiées par ce chantier, quand on les relit, alors chaque sollicitation de l'utilisateur présente options, recommandation et conséquence, et aucune n'attend un simple « ok » (AC-11 d'EPIC-68). Vérifié par revue.
- [ ] AC-14 : Étant donné un chantier pour lequel `atelier autopilot --json` rend `action` `run`, quand `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` est absente, n'est pas un entier ou vaut au moins 2, alors `mode` vaut `step-runner` ; quand elle vaut un entier inférieur à 2, `mode` vaut `direct`. Pour `action` `stop`, `mode` vaut `null`. L'empreinte ne dépend pas du mode.
- [ ] AC-15 : Étant donné la skill `/atelier:autopilot` en mode direct, quand on la relit, alors : elle invoque elle-même la seule commande désignée (outil `Skill`) dans la session principale, sans `step-runner` ; la skill d'étape pose ses sollicitations directement à l'utilisateur ; une fois l'étape terminée (sa « Fin d'étape »), l'autopilot relit `atelier autopilot --json` avec `--after` ; une pause ou un amendement demandés dans une réponse arrêtent l'enchaînement comme en mode `step-runner` ; elle n'invoque jamais `sign`, `close`, `adr`, `amend` ni l'étape suivante d'elle-même hors de la boucle. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : l'autopilot ne franchit aucun accord réservé à l'utilisateur (ADR 0013) : `sign`, `close`, `adr` restent non invocables par l'agent, `amend` n'est jamais lancé par l'autopilot, et la CLI ne désigne jamais ces commandes à lancer (`run`).
- Performance : `atelier autopilot --json` coûte un `atelier status --json` plus la lecture du dossier `adr/` du chantier, par construction (même lecture de l'état).
- Accessibilité : N/A, sortie JSON en terminal.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : Node ≥ 22, aucune dépendance ; version minimale de Claude Code documentée, sans repli (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts jetables des tests existants (`test/helpers.mjs`) : chantier signé sans plan, en tranches à chaque phase, toutes tranches revues, à tranche unique à sa revue, revue du chantier obsolète, ADR proposé dans `adr/`, EPIC, SPIKE sans TDD, chantier sans spec, projet non initialisé.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-11 : l'autopilot lance aussi la revue du chantier (§2 « Arrêts », §3, AC-1, AC-3), au lieu de s'arrêter avant elle ; sa validation reste humaine, posée comme toute sollicitation ; le code d'arrêt `work-item-review` disparaît. Décision de l'utilisateur pendant la relecture de l'ADR 0046 (point AD3) ; EPIC-68 amendé le même jour.
- 2026-12-11 : AC-12, le site montre l'indépendance de la supervision et de l'autopilot par une matrice niveau × avec ou sans autopilot (ce que l'utilisateur tape, ce qu'il décide), demande de l'utilisateur : elle fixe les idées mieux qu'un texte.
- 2026-12-11 : tests rouverts (gel quitté : 104ee00) : OD1 et OD2 (overfit-checker, tranche 1, décisions de l'utilisateur) : aide facts() qui garde workItem null ; fait tdd de la spec dans les faits de l'autopilot, cas SPIKE complétés et SPIKE en TDD sur tranche sans TDD ajouté
- 2026-12-11 : tests regelés : 28da027
- 2026-12-12 : tests rouverts (gel quitté : dc23197) : OD5 : atelier autopilot refuse toute option inconnue, dont --after=<empreinte>, avec l'usage et le code 2 (décision de l'utilisateur)
- 2026-12-12 : tests regelés : 139000b
- 2026-12-13 : mode direct de l'autopilot (§2 « Mode direct », « Version de Claude Code », « Hors périmètre », §3, AC-7, AC-12, AC-14, AC-15 ; tranche 7) : quand la profondeur d'imbrication permise (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`) est inférieure à 2, l'autopilot invoque la skill d'étape dans la session principale au lieu d'un `step-runner` ; choix automatique par la CLI, sans paramètre. Pourquoi : les sessions cloud fixent cette profondeur à 1, `step-runner` y refuse chaque étape et l'autopilot y est inutilisable ; l'essai de RD22 montre qu'un `env` dans `.claude/settings.json` du projet lève la limite, mais ce n'est pas documenté et impossible en compagnon (ADR 0021). Décision de l'utilisateur.
- 2026-12-14 : tests rouverts (gel quitté : 3b96318) : fusion de main avant la revue du chantier : traces de relecture de FEAT-109 (ADR 0035) absentes des fixtures de deux tests d’AC-6 (autopilot-progress.test.mjs), ajoutées sans changer les assertions
- 2026-12-14 : tests regelés : 2230e71
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
