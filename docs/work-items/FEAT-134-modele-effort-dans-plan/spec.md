---
id: FEAT-134
type: FEAT
title: Modèle et effort par tranche dans le plan
status: draft
tdd: yes
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-134-modele-effort-dans-plan
created_at: 2026-12-23
signed_by:
signed_at:
rel_depends_on: FEAT-81, FEAT-99, FEAT-125
spec_reviewed_at: 2026-12-23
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
| Livrable | sans code | tranche qui ne livre que des documents du chantier ; remplace le segment « — sans livrable de code » |
| Agent `<nom>` | `<modèle>` / `<effort>`, ou l'un des deux | facultatif, une ligne par sous-agent |

- « Revue du chantier » n'admet que des champs « Agent ».
- « Détail » est un texte libre qu'atelier n'interprète pas.
- Est en `code` ce qui se tape tel quel dans une commande. C'est une règle d'écriture : atelier lit la valeur avec ou sans accents graves, et ignore l'alignement des colonnes.
- « TDD » reste un libellé : il remplace, pour la tranche, le champ `tdd` de la spec. Le template et le site le disent.

**Sous-agents réglables** : `implementer`, `overfit-checker`, `reviewer`, `test-writer`, `test-reviewer`. Les autres sont refusés : `planner` et `spec-critic` passent avant le plan, `step-runner` est lancé hors d'une étape.

**Résolution.** Modèle et effort se résolvent séparément : argument de la commande, plan, option du plugin, défaut. Le plan lu est celui de la tranche en cours du chantier actif, ou de « Revue du chantier » pendant cette revue. La source annoncée est `plan`. Quand le plan l'emporte sur une option réglée à une autre valeur, un avertissement le dit : qui reprend le chantier voit que sa préférence ne s'applique pas. L'autopilote n'a rien à faire de plus, ses étapes appellent déjà la commande.

**Conception.** Le `planner` propose un choix seulement quand le défaut ne convient pas, avec sa raison en « Détail ». L'utilisateur le valide avec le plan.

**Changement en cours de chantier.** On modifie la ligne du plan et on ajoute une entrée à `decisions.md`, avec l'accord de l'utilisateur à tous les niveaux de supervision. Le changement vaut au lancement suivant de la commande. Pour déroger une seule fois, l'argument de `/atelier:build` ou `/atelier:review` suffit, sans toucher au plan.

**Rupture de format** (ADR 0037). L'ancienne forme n'est plus lue, ni convertie. Un chantier signé dont le plan est à l'ancienne forme est signalé, et son plan se reprend à la main. Le plan d'un chantier clos n'est pas concerné : atelier n'en lit pas les tranches.

**Hors périmètre** : le champ « Supervision », que FEAT-132 ajoutera au tableau ; le plan d'un EPIC et ses lots ; un argument de modèle pour `/atelier:autopilot` ; un choix déduit du type ou du contenu d'une tranche ; un réglage pour tout le chantier d'un coup ; la reprise des plans ouverts.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Lecture** : `lib/slices.mjs` (`sliceEntries`, `planSlices`, `sliceDeclaredNoCode`, `noCodeSlices`, `planSliceCount`, `planProblems`). La lecture de tableau de `lib/epic-lots.mjs` est à partager plutôt qu'à recopier.
- **Piège** : sans tranche lue, `sliceState` conclut aujourd'hui à un chantier à tranche unique. Un plan à l'ancienne forme serait donc lu de travers en silence. Seul un plan sans section « Tranches » (liens test ↔ critère d'un compagnon) reste un chantier à tranche unique.
- **Résolution** : `resolveAgentSettings` reste pure et reçoit les choix du plan ; `lib/cli/agent-settings.mjs` lit le chantier actif.
- **Vocabulaire** : colonnes, champs, valeurs et titre « Revue du chantier » dans `VOCABULARY` ; les séparateurs de segments en sortent s'ils ne servent plus.
- **Skills** : le moins de prose possible (REF-131 et EPIC-131 vont les alléger). `plan` (§5, forme des tranches), `build`, `review` et `write-tests` (source `plan`, et le plan parmi ce qu'on change si un modèle est refusé), agent `planner`, template `plan.md`.
- **Site** : `cycle/conception.md`, `cycle/revue.md`, `agent/modes.md`, `reference/commandes.md`, `reference/nomenclature.md`, `reference/glossaire.md`, `projet/compagnon.md`.
- **ADR** : l'ADR 0032 réserve le coût des sessions aux options du plugin. L'ADR 0062, proposé avec cette spec, le remplace.
- **Plugin actif** : celui de `main` (ADR 0008) lit l'ancienne forme. Le plan de ce chantier s'écrit donc à l'ancienne forme, et le chantier se clôt avant sa fusion. L'essai de la nouvelle forme se fait avec `claude --plugin-dir ./plugins/atelier`.
- **Ordre des chantiers** : FEAT-81, FEAT-99 et FEAT-125, déjà à la revue du chantier, se terminent avant celui-ci. FEAT-82, puis FEAT-132, se planifient après sa fusion, directement à la nouvelle forme.
- **Plans ouverts à reprendre**, relevés le 2026-12-23 : FEAT-62 (tranche 1 sur 16), FEAT-90, FEAT-110 et FEAT-114 (aucune tranche validée), sauf clôture d'ici la fusion. Liste à refaire au bilan.
- **FEAT-132** (signée) écrit « Supervision » en segment de la ligne de tranche : à amender dans son propre chantier une fois cette spec signée, avec une dépendance à celui-ci.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Forme du plan**
- [ ] AC-1 : Étant donné un plan à la nouvelle forme, quand atelier le lit, alors il en tire le nombre de tranches et, pour chacune, ses AC, son TDD, son éventuel « sans code » et ses choix par sous-agent ; les commentaires HTML, les blocs de code et le texte libre (listes numérotées et tableaux compris) sont ignorés.
- [ ] AC-2 : Étant donné une même configuration écrite avec ou sans accents graves, et avec des colonnes alignées ou non, quand atelier la lit, alors le résultat est le même.
- [ ] AC-3 : Étant donné, sous « Tranches », un titre de niveau 3 qui n'est ni `N. <titre>` ni « Revue du chantier », une sous-section sans tableau de configuration juste sous son titre, ou un en-tête autre que « Champ, Valeur, Détail », quand on lance `atelier check-plan`, alors la commande refuse (code 2) en nommant la sous-section et l'élément fautif.
- [ ] AC-4 : Étant donné un champ inconnu ou répété, une valeur vide ou hors domaine, un sous-agent inconnu ou non réglable, un modèle ou un effort inconnu, ou un champ autre que « Agent » dans « Revue du chantier », quand on lance `atelier check-plan`, alors la commande refuse en nommant la tranche, l'élément et les valeurs admises.
- [ ] AC-5 : Étant donné une « Revue du chantier » répétée ou dans un plan à une seule tranche, ou un champ « Agent » dans le plan d'un SPIKE sans TDD (dont atelier ne connaît pas la tranche en cours), quand on lance `atelier check-plan`, alors la commande refuse avec la raison.
- [ ] AC-6 : Étant donné un plan à la nouvelle forme, quand on lance `atelier check-plan`, alors les contrôles actuels valent toujours : numérotation trouée ou en double, TDD non déclaré, « TDD : oui » sans AC ou sur une tranche sans code, AC absent de la spec ou couvert par aucune tranche ; et `slice_tdd` est écrit comme avant.

**Rupture**
- [ ] AC-7 : Étant donné un chantier signé (ni EPIC, ni SPIKE sans TDD) dont le plan a une section « Tranches » sans aucune tranche lisible, quand on lance `atelier status`, alors il nomme `plan.md` et ce qui manque ; `freeze-tests`, `set-reviewed`, `close-check` et `agent-settings` pour un sous-agent réglable refusent sans rien écrire ; aucun ne le traite comme un chantier à tranche unique.
- [ ] AC-8 : Étant donné ce même chantier parmi d'autres, quand on lance `atelier list` ou `atelier overview`, alors son plan est signalé illisible, sans numéro de tranche, et les autres chantiers s'affichent normalement.
- [ ] AC-9 : Étant donné un chantier clos dont le plan est à l'ancienne forme, ou un plan sans section « Tranches », quand on lance `atelier list`, `atelier overview`, `atelier follow-ups` ou `atelier status`, alors le résultat est le même qu'avant.

**Résolution**
- [ ] AC-10 : Étant donné une tranche en cours dont le plan règle `implementer` à `fable` / `high`, quand on lance `atelier agent-settings implementer`, alors il rend ces valeurs avec la source `plan`, même si une option du plugin est réglée ; avec l'argument `opus`, il rend `opus` (source `argument`) et `high` (source `plan`).
- [ ] AC-11 : Étant donné un plan qui ne règle que le modèle, quand on lance la commande, alors l'effort vient de l'option du plugin, ou à défaut de la valeur recommandée.
- [ ] AC-12 : Étant donné une option du plugin réglée à une autre valeur que celle du plan, quand la valeur du plan est retenue, alors un avertissement nomme l'option et les deux valeurs ; si elles sont égales, si l'option n'est pas réglée ou si l'argument l'emporte, il n'y en a pas.
- [ ] AC-13 : Étant donné un choix écrit pour une autre tranche, quand on lance la commande, alors il ne s'applique pas ; pendant la revue du chantier, seuls ceux de « Revue du chantier » s'appliquent ; dans un chantier à tranche unique, ceux de la tranche 1.
- [ ] AC-14 : Étant donné aucun chantier actif, un chantier sans plan, un EPIC, ou `planner`, `spec-critic` et `step-runner`, quand on lance la commande, alors elle répond comme avant ce chantier.
- [ ] AC-15 : Étant donné une configuration de la tranche en cours invalide, quand on lance la commande pour un sous-agent réglable, alors elle refuse (code 2) en nommant `plan.md`, la tranche et l'élément, sans valeur de repli.
- [ ] AC-16 : Étant donné un projet en compagnon, quand on lance la commande, alors elle lit le plan du compagnon.

**Skills et documentation** (vérifiés en revue)
- [ ] AC-17 : Étant donné la skill `plan`, l'agent `planner` et le template, quand on les relit, alors ils décrivent la nouvelle forme, le `planner` ne propose un choix que si le défaut ne convient pas, avec sa raison, et les valeurs par défaut qu'il compare lui viennent de la CLI, jamais d'une copie.
- [ ] AC-18 : Étant donné les skills qui peuvent modifier le plan, quand on les relit, alors changer un modèle ou un effort demande l'accord de l'utilisateur à tous les niveaux de supervision et laisse une entrée dans `decisions.md`.
- [ ] AC-19 : Étant donné le site, quand on le lit, alors il décrit la nouvelle forme et l'ordre de résolution, et une section « Mise à jour » annonce la rupture avec la reprise à faire à la main ; le bilan l'annonce aussi, avec la liste des plans ouverts, et la version mineure est montée.
- [ ] AC-20 : Étant donné l'ADR 0062, quand le chantier se clôt, alors l'utilisateur l'a accepté et il remplace l'ADR 0032.
- [ ] AC-21 : Étant donné un chantier d'essai mené avec `claude --plugin-dir ./plugins/atelier`, dont le plan règle `implementer` et `reviewer`, quand `/atelier:autopilot` mène une tranche, alors les modèles annoncés et lancés sont ceux du plan (essai consigné au bilan).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : un choix du plan peut augmenter le coût d'une session ; l'accord de l'utilisateur est une consigne de skill, pas une barrière (ADR 0004), et git garde la trace du changement.
- Performance : aucun appel git ajouté à `atelier status`, aux hooks ni au bandeau.
- Accessibilité : N/A, documents texte et pages de site au gabarit existant.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : rupture du format du plan (ADR 0037) ; Linux et Windows, Node 22 et 24, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Plans de fixture : trois tranches avec et sans choix, revue du chantier réglée ; tranche unique ; SPIKE sans TDD ; ancienne forme, chantier signé puis clos ; compagnon avec plan complet, et avec les seuls liens test ↔ critère ; un plan fautif par cas des AC-3 à AC-5. Exemple grandeur nature : le plan de FEAT-98 réécrit à la nouvelle forme pendant le cadrage.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
