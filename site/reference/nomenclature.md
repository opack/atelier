# Nomenclature des identifiants

Tout ce qu’atelier numérote suit la même règle :

- **une lettre par information**, en initiale anglaise : `R` (*Review*), `B` (*Blocking*), `D` (*to Discuss*)… ;
- **un numéro identifie l’élément** : `RB2` est le deuxième point bloquant de revue du chantier ;
- **les codes ne se traduisent pas** : un projet en anglais comme en français écrit `AC-1` et `RB2`. Seuls leurs libellés (« Critères d’acceptation », « Bloquant ») suivent la langue des documents.

Les numéros des points de relecture sont continus sur tout le chantier : ceux de revue (`RB`/`RD`) ne sont jamais réutilisés ; ceux de spec, de relecture d’ADR et de surapprentissage ne le sont pas tant qu’ils sont cités dans la spec ou `decisions.md`. Le numéro d’un ADR est lui aussi continu sur tout le projet et n’est jamais réutilisé. `atelier review-ids` donne les prochains numéros ; `--after` y ajoute les identifiants déjà attribués dans la session et pas encore écrits. Les revues, elles, sont numérotées dans leur portée.

Dans son propre chantier, un identifiant s’écrit sans préfixe (`AC-2`, `RB3`). Dans un document, il s’accompagne de [ce dont il s’agit](../fondations/trace#une-information-a-un-seul-endroit). Depuis un autre chantier, il est précédé de l’identifiant du chantier et d’une barre oblique : `FEAT-12/AC-2`, `FEAT-12/RB3`.

| Identifiant | Désignation | Emplacement | Citation ailleurs |
|---|---|---|---|
| `TYPE-n` (`FEAT-12`, `FIX-431`) | Un chantier. Le numéro est commun à tous les types, réservé par `atelier reserve` dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs). | En-tête `id` de `spec.md`, nom du dossier `docs/work-items/<ID>-<slug>/` et de la branche | Tel quel : `[FEAT-12]` dans un sujet de commit avec la convention par défaut, à la place de `<ID>` d’une convention déclarée, `FEAT-12` partout ailleurs |
| `AC-n` (*Acceptance Criterion*) | Un critère d’acceptation : une condition de réussite du chantier. | Section de critères de `spec.md` (« Critères d’acceptation », « Critère de non-régression » d’un FIX, « Vérification » d’un TEC, « Critère de fin » d’un REF, critères globaux d’un EPIC) ; champ « AC couverts » de chaque tranche de `plan.md` | `FEAT-12/AC-2` ; dans un nom de test (hors compagnon), l’étiquette finale `[FEAT-12 AC-2]` ou `[FEAT-12 AC-2, AC-3]` ; en compagnon, une ligne `- AC-x : fichier › nom du test` dans `plan.md` |
| `SB` / `SD` (*Spec*, *Blocking* / *to Discuss*) | Un point de relecture de la spec, bloquant ou à discuter (`spec-critic`, avant signature). | La conversation de relecture ; cité dans la spec ou `decisions.md` là où il a changé quelque chose | `FEAT-12/SD3` |
| `AB` / `AD` (*ADR*, *Blocking* / *to Discuss*) | Un point de relecture d’un ADR proposé, bloquant ou à discuter (`spec-critic` en mode ADR, à `/atelier:adr`). | La conversation de relecture ; cité dans `decisions.md` là où il a changé quelque chose | `FEAT-12/AD1` |
| `NNNN` (ADR) | Une décision d’architecture. Numéro à 4 chiffres commun au projet, réservé et donné par `atelier adr new`. | Début du nom du fichier (`0014-<slug>.md`) et du titre (`# 0014. Titre`) | « ADR 0014 », jamais par chemin |
| `OB` / `OD` (*Overfit*) | Un point du contrôle de surapprentissage (`overfit-checker`, à l’implémentation). | Suivi seulement s’il est cité dans la spec ou `decisions.md` | `FEAT-12/OD1` |
| `RB` / `RD` (*Review*) | Un point de revue de code, bloquant ou à discuter, avec son traitement. | Tableaux `### Bloquant` et `### À discuter` de `review.md` | Dans un commit de correction, en tête de la description : `fix(<scope>): [FEAT-12] RB2 …` avec la convention par défaut ; ailleurs : `FEAT-12/RB2` |
| `Fn` (`F1`, `F2`…, *Follow-up*) | Une suite : du travail ou une vérification à faire plus tard, issu d’un chantier clos. | Section « Suites » de `report.md`, une puce `- F1 : …` par suite | `FIX-22/F1`, dans `rel_origin` ou ailleurs ; forme générale `<ID>/Fn` |
| Tranche N | Un morceau du chantier livrable seul, unité du cycle tests, build, revue. | Sous-section `### N. <titre>` de la section « Tranches » de `plan.md` ; tranche en cours dans l’en-tête `slice` de la spec | « tranche 2 de FEAT-12 » ; `reporté (tranche 2)` dans `review.md` |
| Revue N | Un passage du relecteur, numéroté dans sa portée (tranche, chantier, ou ensemble pour la revue d’ensemble d’un EPIC). | Section `## Revue N : <portée> : <date>` de `review.md` | « revue 2 de la tranche 1 de FEAT-12 » |
