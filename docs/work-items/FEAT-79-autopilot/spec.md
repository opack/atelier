---
id: FEAT-79
type: FEAT
title: Autopilot
status: draft
tdd: yes
supervision: light   # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-79-autopilot
created_at: 2026-12-06
signed_by:
signed_at:
rel_parent: EPIC-68
rel_depends_on: FEAT-77
rel_origin: FEAT-74/F1
---

# FEAT-79 Autopilot

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 3 d'EPIC-68. Les lots 1 et 2 (FEAT-74, FEAT-77, fusionnés) ont livré le niveau de supervision, la prochaine étape structurée (`nextCommand` de `atelier status --json`) et la supervision `light` : en `light`, une revue de tranche sans point qui attend l'humain se valide sans lui, et le commit de `build` aussi. Mais l'utilisateur doit encore relancer chaque étape à la main : un chantier de cinq tranches demande une vingtaine de commandes, alors qu'en `light` la plupart ne lui posent aucune question. Il reste l'aiguilleur d'une chaîne qui pourrait avancer seule jusqu'à la prochaine décision qui lui revient.

Ce chantier livre l'enchaînement, sans changer qui décide : les décisions restent dans les skills d'étape, l'autopilot ne fait que relancer. AC d'EPIC-68 visés : AC-5, AC-6, AC-9 (partie autopilot), AC-11. AC-5 et AC-6 sont vérifiés sur le lot 4, mené par `/atelier:autopilot` après la fusion de ce chantier (plan d'EPIC-68) : ce chantier ne peut pas s'éprouver lui-même (ADR 0008).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**`/atelier:autopilot`.** Lancée par l'utilisateur sur le chantier actif, la skill enchaîne les étapes (`plan`, `write-tests`, `build`, `review` d'une tranche) jusqu'au prochain moment qui revient à l'humain. Avant chaque étape, elle demande à la CLI quoi faire (`atelier autopilot --json`), puis confie l'étape que la CLI désigne à un **sous-agent d'étape** neuf (`step-runner`), qui invoque la skill d'étape et lance lui-même ses sous-agents (implementer, reviewer, test-writer…). La session principale ne fait que diriger : elle garde, pour chaque étape, le compte rendu du sous-agent, ce qui forme l'historique du chantier relisible après coup, et le transcript complet de chaque sous-agent reste consultable. Elle ne garde aucun état en mémoire, sinon l'empreinte rendue par la CLI à l'étape précédente : relue sur le disque à chaque tour, elle survit à une compaction et reprend dans une session neuve.

**Questions à l'utilisateur.** Un sous-agent ne peut pas interroger l'utilisateur : quand la skill d'étape doit le solliciter, le sous-agent d'étape s'arrête et rend la sollicitation telle quelle (options, recommandation, conséquences). L'autopilot la pose à l'utilisateur, puis reprend le même sous-agent, avec tout son historique, en lui transmettant la réponse ; l'étape se termine, et l'autopilot continue seul. Il lance les commandes à la place de l'utilisateur, jamais ne répond à sa place : la supervision (`full`, `light`, `minimal`) décide quelles questions lui reviennent, l'autopilot seulement qui relance. Les deux se cumulent : autopilot en `full`, l'utilisateur répond à tout sans taper une commande ; autopilot en `minimal`, il ne fait plus que le product owner.

**Débrayer.** Dans sa réponse, l'utilisateur peut demander à débrayer, en langage naturel ou par `/atelier:autopilot stop`. L'autopilot s'arrête alors sans reprendre le sous-agent : l'utilisateur échange aussi longtemps qu'il le veut, puis relance `/atelier:autopilot`, qui reprend d'après l'état du disque (l'étape interrompue est relancée par un sous-agent neuf).

**Arrêts.** L'autopilot rend la main, en disant pourquoi et quelle commande lancer ensuite, et se débraye :
- quand une skill d'étape sollicite l'utilisateur (décision au niveau effectif, amendement, assertion figée, plan à valider en `full` et `light`), le temps qu'il réponde, comme décrit ci-dessus ;
- quand la CLI répond « arrêt » : prochaine commande réservée à l'utilisateur (`sign`, `close`, acceptation d'un ADR), revue du chantier (l'utilisateur la lance), EPIC (refusé), projet non initialisé, supervision illisible, compagnon inutilisable, chantier clos ;
- quand une étape s'est terminée sans faire avancer l'état du chantier sur le disque (même empreinte avant et après) : l'étape attend l'humain, ou a échoué.

**Commande d'étape lancée à la main.** Elle fait son étape et s'arrête en indiquant la suivante, sans l'enchaîner, qu'elle soit lancée dans une session neuve ou après un arrêt de l'autopilot (contrat de fin d'étape commun à `plan`, `write-tests`, `build`, `review`).

**Sous-agent `test-writer`.** `write-tests` lui confie l'écriture des tests et la vérification qu'ils échouent pour la bonne raison (étapes 1 et 2), à tous les niveaux. La skill garde la réouverture, la relecture (humaine ou `test-reviewer`), les décisions, le commit et le gel. Il part d'un contexte vierge ; son brief ne porte que des chemins, la tranche, ses AC et la raison d'une réouverture.

**Limite de contexte.** Le travail lourd vit dans les sous-agents : la session principale ne reçoit que des comptes rendus et des sollicitations. Si elle se remplit malgré tout sur un très long chantier, la parade documentée est `/clear` (que seul l'utilisateur peut lancer) puis `/atelier:autopilot`, l'état étant sur le disque.

**Version de Claude Code.** L'autopilot exige des sous-agents qui invoquent des skills, lancent leurs propres sous-agents (deux niveaux sous la session principale) et se reprennent avec leur historique : la version minimale de Claude Code qui le permet est documentée, sans repli pour une version antérieure (ADR 0011).

**Hors périmètre** (EPIC-68 §5) : lancer des sessions sans l'utilisateur (`claude -p`), piloter les enfants d'un EPIC, une file de décisions commune à plusieurs chantiers, une notification propre à atelier, un seuil de contexte qui arrête l'autopilot (suite possible), `minimal` (lot 4).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- CLI (ADR 0026, la CLI porte les règles) : `lib/autopilot.mjs` (décision pure : lancer telle commande ou s'arrêter, avec raison et commande de reprise ; empreinte de l'état), `lib/cli/autopilot.mjs` (lecture de l'état comme `status --json`), entrée dans `lib/cli.mjs`. Réutilise `nextAction` (`lib/next-step.mjs`) : aucune seconde règle de la prochaine étape.
- Empreinte : faits de `status --json` qui changent quand une étape aboutit (statut, présence de `plan.md`, tranche, `testDrivenPhase`, `testsCommit`, état de la revue, `codeCommitted`, `nextCommand`), rendue opaque ; `--after <empreinte>` la compare.
- Agents : `agents/step-runner.md` (exécute une skill d'étape, rend une sollicitation au lieu de la poser, compte rendu final court) et `agents/test-writer.md`. Profondeur d'imbrication : autopilot → step-runner → implementer, reviewer, test-writer… (2 niveaux, la valeur par défaut de Claude Code en autorise 3).
- Skills : nouvelle `skills/autopilot/SKILL.md` ; contrat de fin d'étape dans `plan`, `write-tests`, `build`, `review` ; `write-tests` délègue à `agents/test-writer.md`. `sign`, `close`, `adr` restent `disable-model-invocation: true` (ADR 0013) : l'autopilot ne peut pas les invoquer.
- Réglages : modèle et effort de `test-writer` et de `step-runner` comme les autres sous-agents (`agent-settings`, `plugin.json`).
- Site : page de l'autopilot, `fondations/supervision.md`, `reference/commandes.md`, `cycle/tests.md` (test-writer), limite de contexte dans `reference/limites.md`.
- FEAT-109 (relectures obligatoires) et FEAT-110 (bandeau hors du plugin) touchent les mêmes skills, en parallèle : conflits probables à la fusion.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Reprise après une réponse de l'utilisateur et débrayage à la demande (choix de l'utilisateur, 2026-12-10) : écart au cadre d'EPIC-68 (« se débraye à chaque arrêt », AC-5 « s'arrête à la première décision »), amendé dans l'EPIC le 2026-12-10 (b809085).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier signé (hors EPIC) dont la prochaine commande est `/atelier:plan`, `/atelier:write-tests`, `/atelier:build` ou `/atelier:review` d'une tranche, quand on lance `atelier autopilot --json`, alors la sortie dit de lancer cette commande et porte l'empreinte de l'état courant.
- [ ] AC-2 : Étant donné un chantier dont la prochaine commande est `/atelier:sign` ou `/atelier:close`, quand on lance `atelier autopilot --json`, alors la sortie dit de s'arrêter, avec une raison (commande réservée à l'utilisateur) et la commande à lancer par l'utilisateur.
- [ ] AC-3 : Étant donné un chantier en tranches dont toutes les tranches sont revues (prochaine étape : revue du chantier), quand on lance `atelier autopilot --json`, alors la sortie dit de s'arrêter, avec la raison « revue du chantier, lancée par l'utilisateur » et la commande `/atelier:review`.
- [ ] AC-4 : Étant donné un EPIC actif, un projet non initialisé (`installed: false`), un chantier dont la supervision est illisible, un compagnon inutilisable, un chantier clos ou abandonné, ou aucun chantier actif, quand on lance `atelier autopilot --json`, alors la sortie dit de s'arrêter, avec une raison propre à chaque cas et, quand il y en a une, la commande qui débloque (`/atelier:init` pour un projet non initialisé).
- [ ] AC-5 : Étant donné l'empreinte rendue par un appel précédent, quand on relance `atelier autopilot --json --after <empreinte>` sans que l'état du chantier ait changé, alors la sortie dit de s'arrêter (« l'étape n'a pas fait avancer le chantier ») ; quand une étape a abouti (tests figés, code commité, revue de tranche enregistrée, tranche suivante, plan écrit), elle dit de lancer la commande suivante. Une empreinte illisible est une erreur, jamais un repli.
- [ ] AC-6 : Étant donné la skill `/atelier:autopilot`, quand on la relit, alors elle relit `atelier autopilot --json` avant chaque étape, confie à un sous-agent `step-runner` neuf la seule commande qu'il désigne, avec un brief limité à la commande et aux chemins, s'arrête sur une réponse « arrêt » en citant la raison et la commande de reprise, n'invoque jamais `sign`, `close` ni `adr`, et ne garde en mémoire que l'empreinte et les comptes rendus. Vérifié par revue.
- [ ] AC-11 : Étant donné une étape menée par `step-runner` qui doit solliciter l'utilisateur, quand la skill d'étape arrive à cette sollicitation, alors le sous-agent s'arrête et la rend (options, recommandation, conséquences) sans rien trancher à sa place ; l'autopilot la pose à l'utilisateur, puis reprend le même sous-agent avec la réponse, l'étape se termine selon ce choix et l'enchaînement continue ; si la réponse demande de débrayer (langage naturel ou `/atelier:autopilot stop`), l'autopilot s'arrête sans reprendre le sous-agent, et une relance de `/atelier:autopilot` repart de l'état du disque. `step-runner` n'invoque que des skills d'étape (`plan`, `write-tests`, `build`, `review`). Vérifié par revue.
- [ ] AC-7 : Étant donné les skills `plan`, `write-tests`, `build` et `review`, quand on les relit, alors chacune se termine par le même contrat de fin d'étape : elle indique l'étape suivante sans l'enchaîner, et, lancée par l'autopilot, lui rend la main. Vérifié par revue.
- [ ] AC-8 : Étant donné `/atelier:write-tests`, quand elle écrit les tests d'une tranche ou d'une réouverture, alors elle confie l'écriture et la vérification de l'échec au sous-agent `test-writer`, dont le brief ne porte que des chemins, la tranche, ses AC et la raison d'une réouverture ; l'agent n'écrit aucune implémentation, ne commite pas, ne modifie aucun test figé, applique la règle d'EPIC-55 sur les preuves ponctuelles nommées au plan, et ses modèle et effort se règlent comme ceux des autres sous-agents. Vérifié par revue, et par test pour les réglages.
- [ ] AC-9 : Étant donné le site, quand on le lit, alors l'autopilot y est décrit (lancement, arrêts, reprise, commandes d'étape à la main, sous-agents d'étape et historique, limite de contexte et parade `/clear`, version minimale de Claude Code), ainsi que `test-writer` ; la référence des commandes cite `/atelier:autopilot` et `atelier autopilot`. Vérifié par revue.
- [ ] AC-10 : Étant donné les skills modifiées par ce chantier, quand on les relit, alors chaque sollicitation de l'utilisateur présente options, recommandation et conséquence, et aucune n'attend un simple « ok » (AC-11 d'EPIC-68). Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : l'autopilot ne franchit aucun accord réservé à l'utilisateur (ADR 0013) : `sign`, `close`, `adr` restent non invocables par l'agent, et la CLI ne désigne jamais ces commandes à lancer.
- Performance : `atelier autopilot --json` coûte au plus un `atelier status --json`.
- Accessibilité : N/A, sortie texte et JSON en terminal.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : Node ≥ 22, aucune dépendance ; pas de repli pour une ancienne version (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts jetables des tests existants (`test/helpers.mjs`) : chantier signé sans plan, en tranches à chaque phase, toutes tranches revues, EPIC, projet non initialisé.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
