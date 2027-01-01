---
id: FEAT-134
type: FEAT
title: Modèle et effort par tranche dans le plan
status: done
branch: feat/FEAT-134-modele-effort-dans-plan
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-23
rel_depends_on: FEAT-81, FEAT-99, FEAT-125, FEAT-82, FEAT-147
spec_reviewed_at: 2026-12-23
slice_tdd: 
adrs_reviewed: 0062
tests_reviewed_at: 2026-12-31
tests_commit: 4ca5ffe
slice: work-item
overfit_checked_at: 
slice_base: 29b8f7216929adfc2254d2ce5d4104f378547471
last_slice: 8
slice_supervision: full
reviewed_commit: 03b349cad050770fba110407bec5c010289cb486
done_at: 2027-01-01
---

# FEAT-134 Modèle et effort par tranche dans le plan

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

L'utilisateur ne veut pas penser au bon modèle au bon moment, et compte utiliser l'autopilote. Aujourd'hui, le modèle et l'effort d'un sous-agent viennent de l'argument de la commande, puis de l'option du plugin, puis du défaut. Or l'autopilote n'accepte aucun modèle, et une option vaut pour tous les projets : rien ne permet de dire « cette tranche est délicate, prends plus fort » ou « celle-ci est triviale, prends moins cher ».

Le bon moment pour ce choix est la conception, quand on voit la difficulté de chaque tranche. Mais une tranche tient sur une seule ligne du plan, déjà longue et peu lisible : y ajouter des réglages la rendrait illisible. Ce chantier change donc d'abord la forme des tranches.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Forme du plan.** Dans la section « Tranches », chaque tranche devient une sous-section : un titre `### N. <titre>`, un tableau de configuration juste dessous, puis un texte libre. Une sous-section facultative `### Revue du chantier` règle la revue finale.

```markdown
### 1. Décision pure à deux niveaux

| Champ               | Valeur           | Détail                 |
|---------------------|------------------|------------------------|
| AC couverts         | AC-2, AC-3       |                        |
| TDD                 | oui              |                        |
| Supervision         | full             | règle délicate         |
| Agent `implementer` | `fable` / `high` | cœur de la règle       |
| Agent `reviewer`    | `opus`           | à relire ligne à ligne |

- Texte libre de la tranche.

### Revue du chantier

| Champ            | Valeur           | Détail           |
|------------------|------------------|------------------|
| Agent `reviewer` | `fable` / `high` | vue transversale |
```

| Champ | Valeur | Présence |
|---|---|---|
| AC couverts | identifiants séparés par des virgules | si la tranche en couvre |
| TDD | oui, non | toujours |
| Supervision | full, light, minimal | toujours |
| Livrable | sans code | tranche qui ne livre que des documents du chantier ; remplace le segment « — sans livrable de code » |
| Agent `<nom>` | `<modèle>` / `<effort>`, ou l'un des deux | facultatif, une ligne par sous-agent |

- « Revue du chantier » n'admet que des champs « Agent » : son niveau de supervision est le plus strict du plan (ADR 0073).
- « Détail » est un texte libre qu'atelier n'interprète pas. Il porte deux raisons que le plan doit donner : sur la ligne « TDD », celle d'une tranche qui livre du code sans TDD (ADR 0071), que le dossier de décisions recopie telle quelle (AC-22) ; sur la ligne « Supervision », celle d'un niveau qui s'écarte du niveau souhaité.
- Est en `code` ce qui se tape tel quel dans une commande. C'est une règle d'écriture : atelier lit la valeur avec ou sans accents graves, et ignore l'alignement des colonnes.

**Sous-agents réglables** : `implementer`, `overfit-checker`, `reviewer`, `test-writer`, `test-reviewer`. Les autres sont refusés : `planner` et `spec-critic` passent avant le plan, `step-runner` est lancé hors d'une étape.

**Résolution.** Modèle et effort se résolvent séparément : argument de la commande, plan, option du plugin, défaut. Le plan lu est celui de la tranche en cours du chantier actif, ou de « Revue du chantier » pendant cette revue. La source annoncée est `plan`. Quand le plan l'emporte sur une option réglée à une autre valeur, un avertissement le dit : qui reprend le chantier voit que sa préférence ne s'applique pas. L'autopilote n'a rien à faire de plus, ses étapes appellent déjà la commande.

**Conception.** Le `planner` propose un choix seulement quand la valeur recommandée ne convient pas, avec sa raison en « Détail ». Il compare à la valeur recommandée, et non aux options de l'utilisateur, car le plan est commité et vaut pour tous (SD2). Qui valide le plan valide ses choix : l'utilisateur en `full` et `light`, l'IA en `minimal` (ADR 0073), qui les consigne alors dans `decisions.md` avec `(Claude)` (SB1).

**Changement en cours de chantier.** On modifie la ligne du plan et on ajoute une entrée à `decisions.md`. L'IA ne le fait jamais sans l'accord de l'utilisateur, à aucun niveau de supervision : ce n'est pas un écart au plan, et elle n'a pas à s'arrêter pour le proposer (SB1). Le changement vaut au lancement suivant de la commande. Pour déroger une seule fois sans toucher au plan, l'argument de `/atelier:build` règle `implementer` et celui de `/atelier:review` règle `reviewer` ; les trois autres sous-agents n'ont pas d'argument (SD9).

**Rupture de format** (ADR 0037). L'ancienne forme n'est plus lue, ni convertie : le plan se reprend à la main. Un plan est **illisible** s'il a une section « Tranches » avec au moins un problème de forme : aucune tranche, sous-section, tableau, champ ou valeur fautifs (AC-3, AC-4), TDD ou supervision absents, numérotation trouée ou en double. Il l'est aussi, avec ou sans cette section, si un commentaire HTML ou un bloc de code n'y est jamais refermé, car il masque toute la suite. Un seul problème suffit : une tranche mal titrée ou masquée disparaîtrait sinon en silence (SB2, RD1). La couverture des AC n'en fait pas partie, `check-plan` seul la contrôle. Tant que `check-plan` n'a pas accepté le plan, illisible ou non, la prochaine étape reste `/atelier:plan`. L'étape et le texte affichés pour un chantier clos ne changent pas ; sa tranche en cours, s'il a été abandonné, ne s'affiche plus.

**Hors périmètre** : les règles de la supervision et du TDD par tranche, posées par FEAT-147, dont seule l'écriture au plan change ; le plan d'un EPIC et ses lots ; un argument de modèle pour `/atelier:autopilot` ; un choix déduit du type ou du contenu d'une tranche ; un réglage pour tout le chantier d'un coup ; la reprise des plans ouverts.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Lecture** : `lib/slices.mjs` (`sliceEntries`, `planSlices`, `sliceDeclaredNoCode`, `noCodeSlices`, `planSliceCount`, `planProblems`) et `lib/decisions-slices.mjs` (`sliceTddReasons`, qui a sa propre expression régulière). La lecture de tableau de `lib/epic-lots.mjs` est à partager plutôt qu'à recopier.
- **Piège** : sans tranche lue, `sliceState` conclut aujourd'hui à un chantier à tranche unique, et le nombre de tranches est le plus grand numéro lu. Un plan à l'ancienne forme, ou mal repris, serait donc lu de travers en silence. Les problèmes de forme que calcule `check-plan` servent à toutes les lectures. Seul un plan sans section « Tranches » (liens test ↔ critère d'un compagnon), et sans commentaire ni bloc de code non refermé, reste un chantier à tranche unique.
- **Résolution** : `resolveAgentSettings` reste pure et reçoit les choix du plan ; `lib/cli/agent-settings.mjs` lit le chantier actif.
- **Vue d'ensemble** : `list` et `overview` partagent un nouveau code d'étape pour un plan illisible ; `types/overview.d.ts` et les libellés de `lib/overview-page-texts.mjs` suivent, sans changer `schemaVersion` (ADR 0024, SD5).
- **Tests existants** : une trentaine de fichiers de `plugins/atelier/test/`, `helpers.mjs` compris, citent l'ancienne forme (relevé du 2026-12-28), quelques-uns seulement dans un nom de test. Leur reprise va avec le changement de lecture, en tranche 1, avant que le gel ne protège leurs lignes ; si possible par un utilitaire commun de `helpers.mjs` (SD10).
- **Vocabulaire** : colonnes, champs, valeurs et titre « Revue du chantier » dans `VOCABULARY` ; les séparateurs de segments en sortent s'ils ne servent plus.
- **Skills** : le moins de prose possible (REF-131 et EPIC-131 vont les alléger). `plan` (§5, forme des tranches), `build`, `review` et `write-tests` (source `plan`, et le plan parmi ce qu'on change si un modèle est refusé), agent `planner`, template `plan.md`. À reprendre aussi pour « sans livrable de code » : les skills `build` et `review`, les agents `implementer`, `reviewer` et `test-writer`, le message de `lib/review.mjs` (SD4) ; et la skill `new`, qui cite aussi l'ancienne forme.
- **Site** : `cycle/conception.md`, `cycle/tests.md`, `cycle/implementation.md`, `cycle/revue.md`, `agent/modes.md`, `reference/commandes.md`, `reference/configuration.md`, `reference/nomenclature.md`, `reference/glossaire.md`, `projet/compagnon.md` ; `reference/mises-a-jour.md` pour la section « Mise à jour » (SD4).
- **ADR** : l'ADR 0032 réserve le coût des sessions aux options du plugin. L'ADR 0062, proposé avec cette spec, le remplace.
- **Plugin actif** : celui de `main` (ADR 0008) lit l'ancienne forme. Le plan de ce chantier s'écrit donc à l'ancienne forme, et le chantier se clôt avant sa fusion. Commencé avant FEAT-147, il est repris au format 0.59 (conduite au plan, plus dans l'en-tête) et se termine avec cette version. L'essai de la nouvelle forme se fait avec `claude --plugin-dir ./plugins/atelier`.
- **Fusion de FEAT-147** : elle met en conflit la lecture du plan, les skills et une vingtaine de fichiers de tests. Les tests venus de `main` passent à la nouvelle forme dans la fusion ; ce que cet amendement ajoute s'écrit ensuite en tests d'abord, pendant la revue du chantier. Le refus de `set-reviewed` quand la tranche suivante ne déclare pas sa conduite (`nextConductRefusal`) devient superflu : un tel plan est illisible.
- **Ordre des chantiers** : FEAT-81, FEAT-82, FEAT-99, FEAT-125 et FEAT-147 sont clos et fusionnés. FEAT-147 remplace FEAT-132.
- **Plans ouverts à reprendre**, relevés le 2026-12-23 : FEAT-62, FEAT-90, FEAT-110, FEAT-114, FEAT-133 et FIX-104, sauf clôture d'ici la fusion. S'y ajoutent ceux du projet client en compagnon, à relever par `atelier list` (SD8). Liste à refaire au bilan.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Forme du plan**
- [ ] AC-1 : Étant donné un plan à la nouvelle forme, quand atelier le lit, alors il en tire le nombre de tranches et, pour chacune, ses AC, son TDD, sa supervision, son éventuel « sans code » et ses choix par sous-agent ; les commentaires HTML, les blocs de code et le texte libre (listes numérotées et tableaux compris) sont ignorés.
- [ ] AC-2 : Étant donné une même configuration écrite avec ou sans accents graves, avec des colonnes alignées ou non, et en majuscules ou en minuscules, quand atelier la lit, alors le résultat est le même ; seule exception, un niveau de supervision s'écrit en minuscules (ADR 0073).
- [ ] AC-3 : Étant donné, sous « Tranches », un titre de niveau 3 qui n'est ni `N. <titre>` ni « Revue du chantier », une sous-section sans tableau de configuration juste sous son titre, ou un en-tête autre que « Champ, Valeur, Détail », quand on lance `atelier check-plan`, alors la commande refuse (code 2) en nommant la sous-section et l'élément fautif ; elle refuse de même un plan où un commentaire HTML ou un bloc de code n'est jamais refermé, où qu'il s'ouvre, en disant lequel des deux et qu'il masque la fin du plan (RD1).
- [ ] AC-4 : Étant donné une ligne du tableau qui n'a pas exactement trois cellules (un `|` dans « Détail » en ajoute une), un champ inconnu ou répété, une valeur vide ou hors domaine (un suffixe après un AC compris, comme « AC-3 (partiel) », ou une raison écrite après un niveau de supervision), un sous-agent inconnu ou non réglable, un modèle ou un effort inconnu, ou un champ autre que « Agent » dans « Revue du chantier », quand on lance `atelier check-plan`, alors la commande refuse en nommant la tranche, l'élément et les valeurs admises.
- [ ] AC-5 : Étant donné une « Revue du chantier » dans un plan à une seule tranche, quand on lance `atelier check-plan`, alors la commande refuse avec la raison.
- [ ] AC-6 : Étant donné un plan à la nouvelle forme, quand on lance `atelier check-plan`, alors les contrôles actuels valent toujours : numérotation trouée ou en double, TDD ou supervision non déclarés, « TDD : oui » sans AC ou sur une tranche sans code, AC absent de la spec ou couvert par aucune tranche ; et le TDD et le niveau de la tranche en cours sont écrits dans l'en-tête, et leurs écarts au plan affichés, comme le veut FEAT-147.
- [ ] AC-22 : Étant donné une tranche « TDD : non » dont la ligne « TDD » a un « Détail », quand on lance `atelier decisions`, alors le dossier donne ce texte tel quel comme raison de la tranche ; sans « Détail », la raison est signalée absente comme avant ce chantier.

**Rupture**
- [ ] AC-7 : Étant donné un chantier signé, hors EPIC, dont le plan accepté est devenu illisible au sens du §2, quand on lance `atelier status`, alors il nomme `plan.md`, la tranche et l'élément fautif, et la prochaine étape est de corriger le plan, sans commande (`nextCommand` vaut `null`) : l'autopilote s'arrête ; `freeze-tests`, `reopen-tests`, `new-tests`, `set-tdd`, `set-supervision`, `set-reviewed`, `record-review`, `review-ids`, `decisions`, `close-check`, `set-status done` et `agent-settings` pour un sous-agent réglable refusent (code non nul) avec le même message, sans rien écrire ni rendre de valeur de repli (SB2, SD1) ; `check-plan`, `commit-docs`, `adr` et `set-status abandoned` restent permis, pour corriger le plan ou abandonner le chantier. `agent-settings` pour un sous-agent réglable refuse de même quand l'en-tête de la spec est illisible. Si le plan illisible n'a jamais été accepté, la prochaine étape est `/atelier:plan`, et ces commandes refusent aussi.
- [ ] AC-8 : Étant donné ce même chantier parmi d'autres, quand on lance `atelier list` ou `atelier overview`, alors son étape est « plan illisible », donnée par un code dans leur modèle, sans numéro de tranche, et les autres chantiers s'affichent normalement (SD5) ; si son plan n'a jamais été accepté, son étape est celle d'un plan à faire.
- [ ] AC-9 : Étant donné un chantier clos dont le plan est à l'ancienne forme, ou un plan sans section « Tranches » ni commentaire ou bloc de code non refermé, quand on lance `atelier list`, `atelier overview` ou `atelier status`, alors l'étape et le texte affichés sont les mêmes qu'avant (SD6), sauf la tranche en cours d'un chantier abandonné, qui ne s'affiche plus ; le nombre de tranches de leur sortie JSON peut changer. `atelier decisions` sur un chantier clos dont le plan est à l'ancienne forme refuse avec le message « plan illisible ».

**Résolution**
- [ ] AC-10 : Étant donné une tranche en cours dont le plan règle `implementer` à `fable` / `high`, quand on lance `atelier agent-settings implementer`, alors il rend ces valeurs avec la source `plan`, même si une option du plugin est réglée ; avec l'argument `opus`, il rend `opus` (source `argument`) et `high` (source `plan`).
- [ ] AC-11 : Étant donné un plan qui ne règle que le modèle, quand on lance la commande, alors l'effort vient de l'option du plugin, ou à défaut de la valeur recommandée.
- [ ] AC-12 : Étant donné une option du plugin réglée à une autre valeur que celle du plan, quand la valeur du plan est retenue, alors un avertissement nomme l'option et les deux valeurs ; si elles sont égales, si l'option n'est pas réglée ou si l'argument l'emporte, il n'y en a pas.
- [ ] AC-13 : Étant donné un choix écrit pour une autre tranche, quand on lance la commande, alors il ne s'applique pas ; pendant la revue du chantier, seuls ceux de « Revue du chantier » s'appliquent ; dans un chantier à tranche unique, ceux de la tranche 1.
- [ ] AC-14 : Étant donné aucun chantier actif, un chantier sans plan, un EPIC, une tranche en cours absente du plan, ou `spec-critic` et `step-runner`, quand on lance la commande, alors elle répond comme avant ce chantier (SD7).
- [ ] AC-15 : Étant donné `atelier agent-settings planner`, quand on lance la commande, alors son modèle et son effort se résolvent comme avant, et elle rend en plus, pour chaque sous-agent réglable par le plan, le modèle et l'effort recommandés, ainsi que les modèles et efforts admis (SD2).
- [ ] AC-16 : Étant donné un projet en compagnon, quand on lance la commande, alors elle lit le plan du compagnon.

**Skills et documentation** (vérifiés en revue, sauf mention contraire)
- [ ] AC-17 : Étant donné les skills, les agents et le template, quand on les relit, alors aucun ne cite l'ancienne forme (SD4) ; la skill `plan` transmet au `planner` les valeurs d'AC-15, et le `planner` ne propose un choix que si la valeur recommandée ne convient pas, avec sa raison, sans copie de ces valeurs dans ses consignes.
- [ ] AC-18 : Étant donné les skills qui écrivent ou modifient le plan, quand on les relit, alors les choix sont validés avec le plan, par l'IA en `minimal` avec une entrée `(Claude)` ; ensuite, l'IA ne change un modèle ou un effort qu'avec l'accord de l'utilisateur, à tous les niveaux, avec une entrée dans `decisions.md` (SB1).
- [ ] AC-19 : Étant donné le site, quand on le lit, alors il décrit la nouvelle forme et l'ordre de résolution, et une section « Mise à jour » annonce la rupture avec la reprise à faire à la main ; à la clôture, le bilan l'annonce aussi, avec la liste des plans ouverts, et la version mineure est montée (SD3).
- [ ] AC-20 : Étant donné l'ADR 0062, quand le chantier se clôt, alors l'utilisateur l'a accepté et il remplace l'ADR 0032 (vérifié à la clôture, SD3).
- [ ] AC-21 : Étant donné un chantier d'essai mené avec `claude --plugin-dir ./plugins/atelier`, dont le plan règle `implementer` et `reviewer`, quand `/atelier:autopilot` mène une tranche, alors les modèles annoncés et lancés sont ceux du plan (essai mené avant la revue du chantier et consigné dans `decisions.md`, SD3).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : un choix du plan peut augmenter le coût d'une session ; en `minimal`, l'IA peut le faire seule à la conception ; l'accord de l'utilisateur est une consigne de skill, pas une barrière (ADR 0004), et git garde la trace du changement.
- Performance : aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : N/A, documents texte et pages de site au gabarit existant.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : rupture du format du plan (ADR 0037) ; Linux et Windows, Node 22 et 24, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Plans de fixture : trois tranches avec et sans choix, revue du chantier réglée ; niveaux de supervision différents d'une tranche à l'autre ; tranche unique ; ancienne forme, chantier signé avec et sans plan accepté, puis clos ; compagnon avec plan complet, et avec les seuls liens test ↔ critère ; un plan fautif par cas des AC-3 à AC-5. Exemple grandeur nature : le plan de FEAT-98 réécrit à la nouvelle forme pendant le cadrage.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-23 : FEAT-82 passe avant ce chantier (§3, `rel_depends_on`), parce qu'il est déjà en cours de réalisation ; plans ouverts relevés de nouveau (§3), parce que FEAT-133 et FIX-104 s'y ajoutent ; l'annonce de la rupture va dans `reference/mises-a-jour.md` (§3), page créée par FEAT-125. Aucun critère ne change.
- 2026-12-28 : manques relevés à la conception, après la fusion de FEAT-82.
  - Raison d'une tranche sans TDD en « Détail » de la ligne TDD (§2, AC-22 ajouté), parce que l'ADR 0063 l'exige en `minimal` et que la nouvelle forme ne lui laissait aucune place.
  - Renvoi à l'ADR 0064 au lieu du 0036 (§2), qu'il remplace.
  - Liste complète des commandes qui refusent un plan illisible et de celles qui restent permises (AC-7), parce qu'elle en oubliait.
  - Affichage inchangé d'un chantier clos limité à l'étape et au texte, et refus de `decisions` (§2, AC-9), parce que l'ancienne forme n'est plus lue.
  - Cas de lecture précisés : nombre de cellules, suffixe après un AC (AC-4), casse (AC-2), en-tête de spec illisible (AC-7).
  - Faits du §3 mis à jour : fichiers concernés, nombre de tests, FEAT-82 clos.
- 2026-12-28 : tests rouverts (gel quitté : 0d0c011) : OD1, comportements du lecteur du plan sans test (AC-1, AC-2) ; OD2, ligne de tableau commentée qui fait perdre les suivantes (AC-1)
- 2026-12-28 : tests regelés : 1cfab4e
- 2026-12-28 : un commentaire HTML ou un bloc de code jamais refermé rend le plan illisible (§2, §3, AC-3, AC-9), parce que les tranches qu'il masque disparaîtraient sans que `check-plan` le dise (RD1, revue 1 de la tranche 1 : reporté en tranche 2).
- 2026-12-29 : tests rouverts (gel quitté : 09c831ae95e77e535129ecf14a84e65ec21158ed) : test de FEAT-82 (AC-5) contredit par AC-7 : « decisions » refuse désormais un plan au commentaire jamais refermé, au lieu de le signaler dans le dossier
- 2026-12-29 : tests regelés : 24841ac
- 2026-12-29 : tests rouverts (gel quitté : 24841ac) : nom du test de FEAT-82 réécrit : une seule étiquette, [FEAT-134 AC-7], que la règle du dépôt exige (REF-29) ; contenu inchangé
- 2026-12-29 : tests regelés : 426f40a
- 2026-12-30 : tests rouverts (gel quitté : 68e1917e774fb93138969d746fc9e18c4fd06574) : le test de FEAT-62 qui fige la liste des étapes d’overview reçoit la nouvelle étape plan-unreadable (AC-8, SD5) ; rien d’autre ne change
- 2026-12-30 : tests regelés : cf8cd6b
- 2026-12-31 : reprise de FEAT-147, fusionné avant ce chantier : chaque tranche y déclare sa supervision, à l'ancienne forme, et tout chantier a un plan.
  - « Supervision » devient un champ obligatoire du tableau (§2, AC-1, AC-4, AC-6), et son « Détail » porte la raison d'un écart de niveau, parce que la nouvelle forme ne lui laissait aucune place ; sa casse compte (AC-2), parce que l'ADR 0073 l'exige. Le sujet sort du hors périmètre.
  - Un plan illisible n'arrête un chantier que si son plan a été accepté (§2, AC-7, AC-8), parce qu'avant l'acceptation FEAT-147 renvoie déjà à `/atelier:plan`, qui le réécrit ; `set-supervision` le refuse aussi (AC-7).
  - Les exceptions pour un `SPIKE` sans TDD disparaissent (AC-5, AC-7, AC-14, §7), parce que ce type suit désormais le cycle commun.
  - La raison d'une tranche sans TDD est due dès que la tranche livre du code (§2), parce que le champ `tdd` de la spec n'existe plus (ADR 0071) ; « TDD » ne remplace donc plus rien (§2).
  - Renvois aux ADR 0071 et 0073 au lieu des 0063 et 0064 (§2) ; faits du §3 mis à jour ; dépendance à FEAT-147 déclarée.
- 2026-12-31 : passage du chantier au format 0.59 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la 0.59 les refuse et que le plan porte désormais la conduite ; le §3 ne dit plus que le chantier se termine avec la 0.55, parce que l'utilisateur a choisi de le finir avec la 0.59. Aucun critère ne change.
- 2026-12-31 : tests rouverts (gel quitté : 29b8f7216929adfc2254d2ce5d4104f378547471) : reste à faire après la fusion de FEAT-147 (decisions.md, 2026-12-31) : set-supervision refuse un plan illisible (AC-7), et cas déjà obtenus sans test (AC-2, AC-7, AC-8, AC-10)
- 2026-12-31 : tests regelés : 4ca5ffe
