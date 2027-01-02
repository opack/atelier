---
id: FEAT-126
type: FEAT
title: L'autopilot ne réclame un ADR proposé qu'avant la clôture
status: done
branch: claude/beautiful-wozniak-chr0ox
created_at: 2026-12-22
signed_by: Opack
signed_at: 2026-12-22
rel_origin: FEAT-79
spec_reviewed_at: 2026-12-22
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 43d359ee7160f00e99aa81851946a2060072d657
last_slice: 2
reviewed_commit: e5e144319402eeeb477dba7babe2d2eddfad70ad
done_at: 2026-12-22
---

# FEAT-126 L'autopilot ne réclame un ADR proposé qu'avant la clôture

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
`atelier autopilot --json` rend `stop` / `adr-to-accept` dès que le dossier `adr/` du chantier contient un ADR proposé, quelle que soit la prochaine commande. C'est la règle voulue par FEAT-79 (AC-4), pas un bug : ce chantier la change.

Or un ADR peut rester proposé longtemps à dessein : le plan prévoit de l'accepter en dernière tranche pour qu'il reste ajustable jusque-là. Ce chantier-là ne peut jamais utiliser l'autopilot. Cas réel : TEC-71 (branche `tec/TEC-71-ton-documentation-site`), tranche 3 sur 9, ADR 0049 à accepter en tranche 9. L'utilisateur doit accepter l'ADR trop tôt, et un ADR accepté ne se modifie plus (ADR 0014), ou mener les six tranches restantes à la main.

La clôture protège déjà l'essentiel : `atelier close-check` refuse un ADR encore proposé. L'arrêt précoce garantit en plus que l'ADR est tranché avant la revue du chantier ; ce chantier y renonce, et l'utilisateur en est averti au moment de choisir (SD1).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Règle.** Un ADR proposé se tranche de préférence avant le code qui s'appuie dessus, mais il ne bloque plus l'autopilot tant qu'il reste une étape à lancer (`plan`, `write-tests`, `build`, `review`). L'arrêt `adr-to-accept` ne vaut plus que lorsque la prochaine commande est `/atelier:close`, avec `/atelier:adr NNNN` pour le plus petit numéro proposé. Une fois tous les ADR acceptés ou rejetés, l'arrêt suivant est `reserved-command` avec `/atelier:close`, comme aujourd'hui.

**Question de l'autopilot.** Avant de lancer une étape, l'autopilot demande à l'utilisateur ce qu'il fait de chaque ADR proposé dont il ne lui a pas encore parlé depuis ce lancement (une seule question s'il y en a plusieurs) :
- **trancher maintenant** (recommandé) : l'autopilot s'arrête sans lancer l'étape et indique `/atelier:adr NNNN`, puis `/atelier:autopilot` pour reprendre ;
- **continuer sans** : l'étape est lancée ; si l'ADR est rejeté plus tard, du code sera peut-être à reprendre ; s'il change ou est rejeté après la revue du chantier, elle n'est pas refaite d'elle-même (SD1) ; il sera exigé avant la clôture.

La question porte sur tous les ADR qu'elle cite, et la réponse vaut pour tous : « trancher maintenant » indique `/atelier:adr NNNN` pour le plus petit numéro et rappelle les autres (SD3). Seul un choix clair de continuer lance l'étape ; toute autre réponse (pause, amendement, rejet de l'ADR, réponse floue) arrête l'autopilot, qui indique la commande à lancer s'il y en a une, sans rien accepter ni rejeter lui-même (SD4). La question est posée à tous les niveaux de supervision, `minimal` compris : trancher un ADR revient toujours à l'utilisateur (ADR 0013), l'autopilot ne choisit jamais de continuer à sa place (SD5).

Un ADR déjà proposé au lancement est donc évoqué tout de suite, et un ADR créé en cours de route avant l'étape suivante. La réponse vaut jusqu'à la fin du lancement et n'est pas enregistrée : au lancement suivant, la question revient.

**Brouillon à signer avec un ADR proposé.** La prochaine commande, `/atelier:sign`, est rendue telle quelle (`reserved-command`), sans question : l'ADR est évoqué après la signature, avant la première étape.

**Tranche qui contient l'acceptation.** Aucun traitement particulier : arrivée à l'acceptation, la skill d'étape s'arrête et indique `/atelier:adr NNNN`, qu'elle n'a pas le droit de lancer (ADR 0046). Si elle l'oublie, l'arrêt avant la clôture le rattrape ; si la tranche ne contenait que l'acceptation, l'état n'a pas bougé et l'arrêt est `no-progress` : l'autopilot cite alors aussi `/atelier:adr NNNN` comme cause possible (SD2).

**Inchangé.** Un ADR ne s'accepte ou ne se rejette que par `/atelier:adr`, sur accord explicite (ADR 0013, 0014) ; l'autopilot ne lance jamais cette commande. Les arrêts `epic`, `spike-without-tdd`, `closed` et `supervision-invalid` restent prioritaires. `atelier close-check` continue de refuser un ADR proposé.

**Hors périmètre** : enregistrer le choix de continuer sans trancher, un marqueur « ADR bloquant », toute question ou tout signalement hors de l'autopilot (commandes d'étape lancées à la main, `atelier status`, bandeau), toute modification de `/atelier:adr`, de `close-check` ou des skills d'étape.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/lib/autopilot.mjs`, `autopilotDecision` : l'arrêt `adr-to-accept`, testé aujourd'hui avant `RUNNABLE_COMMANDS`, ne vaut plus que si `nextCommand` est `STEP_COMMANDS.close` ; nouveau champ `proposedAdrs` dans la réponse ; commentaire sur l'ordre des arrêts à jour. `lib/cli/autopilot.mjs` lit déjà les ADR proposés. Attention au nom : en entrée d'`autopilotDecision`, `proposedAdrs` désigne des noms de fichiers ; dans la réponse, des numéros (SD7).
- Champ dédié plutôt que `message` : la skill n'exploite jamais `message`, et elle a besoin des numéros pour savoir quels ADR elle a déjà évoqués.
- La skill garde en mémoire les ADR évoqués depuis le lancement, en plus de l'empreinte ; une compaction qui les perd fait seulement reposer la question. Sa règle « l'autopilot ne présente pas sa propre recommandation » vise les sollicitations relayées : le texte doit dire que cette question est la sienne.
- Empreinte inchangée : les ADR proposés n'y entrent pas. Une étape qui n'a fait que proposer un ADR donne donc `no-progress`, et non plus `adr-to-accept`.
- Accepter un ADR après la revue du chantier ne périme pas la revue dans ce dépôt : `docs/adr/` n'est pas du code (`reviewCodeFiles`).
- Tests : `plugins/atelier/test/autopilot.test.mjs` et `autopilot-progress.test.mjs`. Les cas étiquetés `[FEAT-79 AC-4]` portent l'ancienne règle : ils sont à réécrire, pas à compléter. `autopilot-mode.test.mjs` a aussi un cas de l'ancienne règle, sous l'étiquette `[FEAT-79 AC-14]` (« ADR proposé » attendu en `stop` sans commande de clôture) : lui donner `nextCommand: '/atelier:close'` (SD6).
- Documentation (SD7) : `plugins/atelier/skills/autopilot/SKILL.md` (boucle, champs JSON de l'étape 2, « Mémoire ») ; `site/agent/autopilot.md` (tableau des arrêts, commandes réservées devant lesquelles l'autopilot s'arrête, ce qu'il garde en mémoire) ; `site/reference/commandes.md` (lignes de `/atelier:autopilot` et de `atelier autopilot`).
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
- [ ] AC-4 : Étant donné un chantier lisible, quand on lance `atelier autopilot --json`, alors `proposedAdrs` est la liste triée et sans doublon des numéros (4 chiffres) de ses ADR proposés, pour un `run` comme pour un `stop`, dans le projet comme dans un compagnon ; elle est vide sans ADR proposé et ignore les ADR rejetés, les fichiers qui ne sont pas des ADR et les ADR d'un autre chantier. Sans chantier lisible, elle est vide.
- [ ] AC-5 : Étant donné l'empreinte rendue avant une étape qui n'a fait que proposer un ADR, quand on lance `atelier autopilot --json --after <empreinte>`, alors `action` vaut `stop`, `reason` vaut `no-progress`, `command` est l'étape restée sans effet et `proposedAdrs` cite l'ADR.
- [ ] AC-6 : Étant donné un ADR proposé et un EPIC, un SPIKE sans TDD, un chantier clos ou abandonné, ou une supervision illisible, quand on lance `atelier autopilot --json`, alors `reason` reste respectivement `epic`, `spike-without-tdd`, `closed` ou `supervision-invalid`.
- [ ] AC-7 : Étant donné la skill `/atelier:autopilot`, quand on la relit, alors, sur un `run` dont `proposedAdrs` contient un ADR pas encore évoqué depuis le lancement, elle pose la question avant de lancer l'étape, dans les deux modes, avec ses deux options, la recommandation et leurs conséquences ; « trancher maintenant » l'arrête sans lancer l'étape en citant `/atelier:adr NNNN` puis `/atelier:autopilot` ; « continuer sans » lance l'étape et la question ne revient pas pour cet ADR pendant ce lancement ; la réponse vaut pour tous les ADR cités, et « trancher maintenant » indique le plus petit numéro en rappelant les autres ; toute réponse autre qu'un choix clair de continuer arrête l'autopilot sans lancer l'étape ; la question est posée à tous les niveaux de supervision ; elle ne l'est pas sur un `stop`, mais un arrêt `no-progress` avec un ADR proposé cite aussi `/atelier:adr NNNN` ; la skill n'invoque jamais `/atelier:adr`. Vérifié par revue.
- [ ] AC-8 : Étant donné le site, quand on lit `agent/autopilot.md` et `reference/commandes.md`, alors ils décrivent la question de l'autopilot et ses deux réponses, l'arrêt `adr-to-accept` réservé au moment de la clôture, et `proposedAdrs`. Vérifié par revue.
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
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
