---
id: EPIC-40
type: EPIC
title: Auditer un projet existant
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
integration_branch: no
created_at: 2026-11-29
signed_by:
signed_at:
rel_depends_on: EPIC-14
---

# EPIC-40 Auditer un projet existant

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-40` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
Un développeur qui arrive sur un projet existant, fait ou non avec atelier (mission chez un client, reprise d'un projet, vérification d'un projet atelier), ouvre un chantier de type `AUDIT` et obtient, en suivant le cycle habituel (spec, plan, build, revue, clôture) :

- un **rapport** (le bilan du chantier) qui dit dans quel état est le projet : un tableau récapitulatif façon contrôle technique (« 15 points : 11 conformes, 2 défauts mineurs, 1 majeur, 1 critique »), puis une section par point évalué (constat et emplacement, verdict et raison, piste, références) ;
- des **suites** `AUDIT-n/Fx`, une par piste, qu'on ouvre plus tard à tête reposée avec `/atelier:new` ;
- les **questions** que le code ne permet pas de trancher, à poser au client ;
- des **propositions** prêtes à installer : CLAUDE.md (avec glossaire métier), description de l'architecture, décisions découvertes ;
- des **mesures de référence**, pour qu'un audit ultérieur sur la même grille montre l'évolution point par point.

L'audit peut être général, ou porter sur un domaine fonctionnel, une partie de l'application ou un aspect (sécurité, observabilité…). On reconnaît que c'est fini quand un audit général d'atelier lui-même, mené avec la grille `general`, est publié sur le site comme exemple.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- En arrivant sur un projet existant, rien dans atelier n'aide à comprendre ce qu'on reprend : on commence des chantiers sans savoir où sont les risques, et sans CLAUDE.md ni décisions pour guider l'agent.
- Un audit fait « à la main » par l'agent est une opinion datée : non reproductible, sans preuve systématique, sans moyen de mesurer l'évolution, et ses pistes se perdent faute de lien avec les chantiers qui les traitent.
- En faire un type de chantier réutilise ce qui existe déjà : spec signée (le périmètre est validé avant de fouiller), tranches, revue indépendante (les verdicts sans preuve sont écartés), bilan versionné et suites (EPIC-14 pour le dépôt compagnon, FEAT des suites pour `Fx`).
- Un ensemble plutôt qu'un chantier : type de chantier, agents, grilles, propositions, mesures et documentation sont des livrables séparables, de natures différentes (code, contenu des grilles, site) ; réunis, ils feraient un diff trop gros pour une revue utile.

Cadrage complet : discussion du 2026-11-28, résumée dans le §4.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné un projet installé avec atelier, quand on lance `/atelier:new` pour un audit, alors un chantier `AUDIT-n` est créé avec une spec d'audit (périmètre, grilles et version, profondeur, commandes autorisées, questions de départ), en `tdd: no`, et suit ensuite `sign`, `plan`, `build`, `review` et `close` sans commande dédiée.
- AC-2 : Étant donné un chantier `AUDIT` signé, quand l'agent tente de modifier un fichier du projet hors du dossier du chantier pendant une tranche d'évaluation, alors la garde le refuse ; seule une tranche « Installation » prévue au plan peut écrire dans le projet.
- AC-3 : Étant donné un audit avec la grille `general`, quand il est clos, alors son bilan contient un tableau récapitulatif avec un verdict par point de la grille (conforme, défaut mineur, défaut majeur, défaut critique, non évalué), les stats par verdict, et une section par point ; `atelier close-check` refuse un point sans verdict, un « non évalué » sans raison et un point en défaut sans piste.
- AC-4 : Étant donné un audit clos dont des points portent une piste, quand on liste les suites ouvertes, alors chaque piste y figure sous la forme `AUDIT-n/Fx`, défauts critiques en tête, y compris les pistes d'un point conforme ; un chantier ouvert avec `rel_origin: AUDIT-n/Fx` la ferme.
- AC-5 : Étant donné une tranche d'audit, quand le relecteur la contre-vérifie, alors tout verdict sans preuve vérifiable (`fichier:ligne`, commande et sortie) est signalé et doit être prouvé, reclassé en hypothèse ou passé en « non évalué ».
- AC-6 : Étant donné deux audits clos du même projet avec la même grille dans la même version, quand le second est clos, alors son bilan montre l'évolution point par point et celle des mesures de référence ; avec une grille ou une version différente, aucune comparaison n'est faite et le bilan dit pourquoi.
- AC-7 : Étant donné un audit dont le plan prévoit une tranche « Installation », quand on la mène, alors les propositions retenues (CLAUDE.md, architecture, décisions au statut « constatée ») sont copiées ou fusionnées dans la racine atelier (le projet, ou le dépôt compagnon s'il est enregistré), jamais dans un dépôt client géré par compagnon.
- AC-8 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit et contient une page « Auditer un projet », le catalogue des grilles, l'identifiant `C` dans la page Nomenclature, et l'audit d'atelier par la grille `general` en exemple.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
**Un type de chantier, pas une commande.** `AUDIT` rejoint FEAT, FIX, REF, TEC, SPIKE et EPIC. Pas de `/atelier:audit` : `new`, `plan`, `build` et `review` s'adaptent au type. `SPIKE` ne convient pas (code jetable, alors qu'un audit n'écrit pas de code). `/atelier:init` propose un audit à la fin quand il trouve un projet existant (du code, un historique) sans CLAUDE.md ni décisions, jamais sur un projet neuf.

**Cycle, sans TDD.**
- Spec : périmètre (général, domaine fonctionnel, partie de l'application, aspect), grilles et leur version, profondeur, commandes autorisées (lancer les tests, le build, un audit de dépendances), questions de départ. Les AC d'un audit portent sur l'audit lui-même (chaque point a un verdict et une preuve, chaque défaut a sa piste), jamais sur l'état du projet.
- Plan : une tranche par groupe de points ; points sans objet écartés avec leur raison ; échantillonnage pour un gros dépôt ; tranche finale « Installation » facultative.
- Build : chaque tranche évalue ses points et écrit dans le dossier du chantier seulement. Le code du projet est en lecture seule (garde), hors tranche « Installation ».
- Revue : contre-vérification des preuves.
- Clôture : le bilan seulement, aucune écriture dans le projet.

**Le bilan est le rapport.** Synthèse courte ; tableau récapitulatif (un point par ligne, verdict, renvoi à sa section, stats ; évolution si un audit précédent a la même grille et la même version) ; une section par point (`### C12 · …`), concise, longueur selon ce qui a été trouvé : **Constat** (quoi et où), **Verdict et raison** (quel problème, dans quel cas), **Piste** (amélioration, type de chantier pressenti, effort), **Références** (facultatives ; les références génériques d'un point vivent dans la grille). Un point conforme sans piste tient en une ou deux lignes avec sa preuve. Puis les pistes hors grille, les questions restées ouvertes, et les suites. Pas de note globale.

**Suites.** Chaque piste a sa suite `AUDIT-n/Fx`, quel que soit le verdict, conforme compris. Mécanisme du FEAT des suites, sans exception : le bilan reste la seule source, `rel_origin` ferme la suite.

**Grilles (« contrôle technique »).**
- Versionnées dans le plugin (`general`, `security`, `observability`…), composables (`general` + `web` + `node`) ; un projet peut ajouter les siennes dans sa racine atelier. Chaque point dit quoi chercher, comment le prouver, et ses références génériques. La grille `general` définit ce qu'est un projet « en bon état » : sa rédaction est un livrable à part entière.
- Point de contrôle : identifiant stable `C-n` (C = Check), cité `AUDIT-n/C12`. Ce n'est pas un AC : un AC dit ce que le chantier doit livrer, un point évalue le projet. Un point qui change de sens change d'identifiant.
- Verdicts : **conforme** (rien à corriger, piste possible), **défaut mineur** (à améliorer, sans urgence), **défaut majeur** (à corriger, à planifier), **défaut critique** (à traiter avant tout autre chantier), **non évalué** (raison obligatoire : accès, sans objet, hors échantillon, attente d'une réponse). Le verdict mesure l'état, la piste est une information distincte : pas de verdict « conforme mais améliorable ».
- Comparaison entre deux audits seulement à grille et version identiques.

**Questions.** Celles de départ se posent à la spec. Celles qui apparaissent pendant une tranche sont présentées à sa validation ; une réponse obtenue est exploitée avant la tranche suivante. Sans réponse, le point est « non évalué (attente de la réponse Qn) » et la question reste ouverte dans le bilan.

**Propositions et décisions découvertes.** Écrites dans `proposals/` du dossier du chantier : `CLAUDE.md` (avec glossaire métier), `architecture.md` pour un audit général ou `architecture-<périmètre>.md` (nom tiré de la spec), `decisions/NNNN-….md`. Une décision découverte a le statut « constatée », cite sa preuve (fichiers, commits), et dit « raison introuvable » plutôt que d'inventer une raison plausible. L'installation se fait dans la tranche « Installation », fichier par fichier, en fusionnant avec l'existant ; en compagnon, dans le compagnon seulement, la proposition au client passant par une PR dans un chantier dédié.

**Mesures de référence.** `baseline.json` dans le dossier du chantier : tests lancés et résultat, temps de build, dépendances obsolètes ou vulnérables, fichiers les plus modifiés. Seules les commandes autorisées par la spec sont lancées.

**Agents.** Un seul agent `auditor` (lecture seule), une instance par tranche, en parallèle quand les tranches sont indépendantes : l'expertise vit dans la grille, pas dans un personnage d'expert. Un agent `audit-verifier` (lecture seule) pour la revue, distinct du `reviewer` centré sur le code. Les deux ont leurs réglages de modèle et d'effort avec une valeur `recommandé (…)` (FEAT-27).

**Vocabulaire et nomenclature.** Verdicts, titres de sections et colonnes lus par le code viennent de `VOCABULARY` (REF-34). `C` s'ajoute à la page Nomenclature.

**Documentation.** Chaque enfant met à jour le site dans sa PR ; un enfant dédié présente l'audit dans son ensemble (page guide, catalogue des grilles inclus au build depuis le plugin, exemple réel d'audit d'atelier par la grille `general`, README).

**Ordre.** Après EPIC-14 (dépôt compagnon) et le FEAT des suites (`Fx`, pas encore ouvert : à déclarer en dépendance dès qu'il a un identifiant), avant l'EPIC du tableau de bord des chantiers.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Une note globale du projet.
- La configuration d'atelier (`.claude/atelier.json`) : rôle de `/atelier:init`.
- La correction des défauts trouvés : chaque suite devient son propre chantier.
- L'installation dans un dépôt client géré par compagnon : PR proposée au client dans un chantier dédié.
- Des agents spécialisés par domaine (« expert sécurité ») : l'expertise passe par les grilles.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
