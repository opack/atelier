---
id: FEAT-126
type: FEAT
title: L'autopilot ne réclame un ADR proposé qu'avant la clôture
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/beautiful-wozniak-chr0ox
created_at: 2026-12-22
signed_by:
signed_at:
rel_origin: FEAT-79
---

# FEAT-126 L'autopilot ne réclame un ADR proposé qu'avant la clôture

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
`atelier autopilot --json` rend `stop` / `adr-to-accept` dès que le dossier `adr/` du chantier contient un ADR proposé, quelle que soit la prochaine commande. C'est la règle voulue par FEAT-79 (AC-4), pas un bug : ce chantier la change.

Or un ADR peut rester proposé longtemps à dessein : le plan prévoit de l'accepter en dernière tranche pour qu'il reste ajustable jusque-là. Ce chantier-là ne peut jamais utiliser l'autopilot. Cas réel : TEC-71 (branche `tec/TEC-71-ton-documentation-site`), tranche 3 sur 9, ADR 0049 à accepter en tranche 9. L'utilisateur doit accepter l'ADR trop tôt, et un ADR accepté ne se modifie plus (ADR 0014), ou mener les six tranches restantes à la main.

L'arrêt précoce ne protège rien que la clôture ne protège déjà : `atelier close-check` refuse un ADR encore proposé.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Règle.** Un ADR proposé n'arrête plus l'autopilot tant qu'il reste une étape à lancer (`plan`, `write-tests`, `build`, `review`). Il est réclamé une seule fois, quand la prochaine commande est `/atelier:close` : arrêt `adr-to-accept`, avec `/atelier:adr NNNN` pour le plus petit numéro proposé. Une fois tous les ADR acceptés ou rejetés, l'arrêt suivant est `reserved-command` avec `/atelier:close`, comme aujourd'hui.

**Signalement.** Tant qu'un ADR reste proposé, la CLI donne son numéro dans sa réponse, `run` compris. L'autopilot le dit à l'utilisateur sans s'arrêter ni rien lui demander, une fois par lancement et de nouveau si la liste change : l'ADR est encore proposé, il sera réclamé avant la clôture, et `/atelier:adr NNNN` permet de le trancher plus tôt.

**ADR qui conditionne la conception ou le code.** Il n'arrête pas l'autopilot non plus, et aucun marqueur ne le distingue. L'utilisateur qui veut le trancher d'abord met l'autopilot en pause et lance `/atelier:adr NNNN` : le signalement, donné dès l'étape qui suit la création de l'ADR, lui en laisse l'occasion. Conséquence assumée : un ADR rejeté en fin de chantier peut obliger à reprendre du code déjà écrit.

**Brouillon à signer avec un ADR proposé** (créé au cadrage). La prochaine commande, `/atelier:sign`, est rendue telle quelle (`reserved-command`), avec le signalement : l'ADR ne passe plus avant la signature.

**Dernière tranche qui contient l'acceptation.** Aucun traitement particulier dans la CLI : l'étape est lancée ; arrivée à l'acceptation, la skill d'étape s'arrête et indique `/atelier:adr NNNN`, qu'elle n'a pas le droit de lancer (contrat de FEAT-79, ADR 0046) ; l'utilisateur accepte, puis relance `/atelier:autopilot`. Si l'étape l'oublie, l'arrêt avant la clôture le rattrape.

**Inchangé.** Un ADR ne s'accepte ou ne se rejette que par `/atelier:adr`, sur accord explicite (ADR 0013, 0014) ; l'autopilot ne lance jamais cette commande. Les arrêts `epic`, `spike-without-tdd`, `closed` et `supervision-invalid` restent prioritaires. `atelier close-check` continue de refuser un ADR proposé.

**Hors périmètre** : un marqueur « ADR bloquant » (dans l'ADR ou le plan), le signalement des ADR proposés dans `atelier status` ou le bandeau, toute modification de `/atelier:adr`, de `close-check` ou des skills d'étape.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/lib/autopilot.mjs`, `autopilotDecision` : l'arrêt `adr-to-accept`, testé aujourd'hui avant `RUNNABLE_COMMANDS`, ne vaut plus que si `nextCommand` est `STEP_COMMANDS.close` ; nouveau champ `proposedAdrs` dans la réponse ; commentaire sur l'ordre des arrêts à jour. `lib/cli/autopilot.mjs` lit déjà les ADR proposés.
- Champ dédié plutôt que `message` : la skill n'exploite jamais `message` et ne l'affiche pas pour un `run`.
- Empreinte inchangée : les ADR proposés n'y entrent pas. Une étape qui n'a fait que proposer un ADR donne donc `no-progress`, et non plus `adr-to-accept`.
- Accepter un ADR après la revue du chantier ne périme pas la revue dans ce dépôt : `docs/adr/` n'est pas du code (`reviewCodeFiles`).
- Tests : `plugins/atelier/test/autopilot.test.mjs` et `autopilot-progress.test.mjs`. Les cas étiquetés `[FEAT-79 AC-4]` portent l'ancienne règle : ils sont à réécrire, pas à compléter.
- Documentation : `plugins/atelier/skills/autopilot/SKILL.md`, `site/agent/autopilot.md` (tableau des arrêts), `site/reference/commandes.md` (sortie de `atelier autopilot`).
- TEC-71 réécrit le site en parallèle (`agent/autopilot.md` en tranche 7, `reference/commandes.md` en tranche 9) : garder ici des retouches courtes ; le chantier fusionné en second résout le conflit.
- Le plugin actif étant celui de `main` (ADR 0008), TEC-71 ne profite du changement qu'une fois ce chantier fusionné et la version incrémentée.
- La spec de FEAT-79 est close et ne change pas ; EPIC-68 (AC-5, AC-10 : arrêt « à l'acceptation d'un ADR ») reste respecté.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier signé (ni EPIC ni SPIKE sans TDD) avec un ou plusieurs ADR proposés, dont la prochaine commande est `/atelier:plan`, `/atelier:write-tests`, `/atelier:build` ou `/atelier:review` (d'une tranche ou du chantier), quand on lance `atelier autopilot --json`, alors `action` vaut `run`, `command` est cette commande et `reason` vaut `null`.
- [ ] AC-2 : Étant donné un chantier avec un ou plusieurs ADR proposés dont la prochaine commande est `/atelier:close`, quand on lance `atelier autopilot --json`, alors `action` vaut `stop`, `reason` vaut `adr-to-accept` et `command` vaut `/atelier:adr NNNN` (le plus petit numéro proposé) ; une fois tous ces ADR acceptés ou rejetés, `reason` vaut `reserved-command` et `command` vaut `/atelier:close`.
- [ ] AC-3 : Étant donné un brouillon avec un ADR proposé, quand on lance `atelier autopilot --json`, alors `action` vaut `stop`, `reason` vaut `reserved-command` et `command` vaut `/atelier:sign`.
- [ ] AC-4 : Étant donné un chantier lisible, quand on lance `atelier autopilot --json`, alors `proposedAdrs` est la liste triée des numéros (4 chiffres) de ses ADR proposés, pour un `run` comme pour un `stop`, dans le projet comme dans un compagnon ; elle est vide sans ADR proposé et ignore les ADR rejetés, les fichiers qui ne sont pas des ADR et les ADR d'un autre chantier. Sans chantier lisible, elle est vide.
- [ ] AC-5 : Étant donné l'empreinte rendue avant une étape qui n'a fait que proposer un ADR, quand on lance `atelier autopilot --json --after <empreinte>`, alors `action` vaut `stop`, `reason` vaut `no-progress`, `command` est l'étape restée sans effet et `proposedAdrs` cite l'ADR.
- [ ] AC-6 : Étant donné un ADR proposé et un EPIC, un SPIKE sans TDD, un chantier clos ou abandonné, ou une supervision illisible, quand on lance `atelier autopilot --json`, alors `reason` reste respectivement `epic`, `spike-without-tdd`, `closed` ou `supervision-invalid`.
- [ ] AC-7 : Étant donné la skill `/atelier:autopilot`, quand on la relit, alors elle signale les ADR de `proposedAdrs` sans s'arrêter ni poser de question, une fois par lancement et de nouveau si la liste change, en citant `/atelier:adr NNNN` ; elle n'invoque jamais `/atelier:adr`. Vérifié par revue.
- [ ] AC-8 : Étant donné le site, quand on lit `agent/autopilot.md` et `reference/commandes.md`, alors ils disent qu'un ADR proposé est signalé en cours de route et réclamé seulement avant la clôture, comment le trancher plus tôt, et décrivent `proposedAdrs`. Vérifié par revue.
- [ ] AC-9 : Étant donné la branche prête à fusionner, quand on compare `plugins/atelier/.claude-plugin/plugin.json` à `main`, alors la version est incrémentée. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : l'acceptation d'un ADR reste réservée à l'utilisateur par `/atelier:adr` (ADR 0013, 0014) ; la CLI ne rend jamais cette commande en `run`.
- Performance : N/A, aucune lecture de plus : le dossier `adr/` est déjà lu à chaque appel.
- Accessibilité : N/A, sortie JSON en terminal.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : `proposedAdrs` s'ajoute à la réponse, aucun champ existant ne change de forme ; Node ≥ 22, aucune dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Utilitaires existants : `facts()` et `adrRepository` (`autopilot.test.mjs`, `helpers-adr.mjs`). Cas à couvrir : chaque commande lançable avec un ADR proposé, clôture avec un puis plusieurs ADR, brouillon, compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
