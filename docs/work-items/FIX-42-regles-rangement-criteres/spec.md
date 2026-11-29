---
id: FIX-42
type: FIX
title: Règles de rangement des tests et du code, critères des TEC et REF
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
created_at: 2026-11-29
source: EPIC-17, lot 3 (AC-3, AC-4, AC-6 de l'EPIC)
rel_parent: EPIC-17
signed_by:
signed_at:
---

# FIX-42 Règles de rangement des tests et du code, critères des TEC et REF

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : les règles de rangement d'EPIC-17 ne tiennent dans ce dépôt que par ses tests d'architecture (400 lignes, `describe` sans identifiant, étiquettes). Chez un utilisateur du plugin, rien ne les porte :
  - `/atelier:write-tests` donne l'étiquette `[<ID> AC-x]` pour FEAT (et FIX, « par son étiquette »), mais ne dit pas où ranger un test : il suit les conventions existantes, donc reconduit le fichier unique ou crée un fichier par chantier. Rien pour un framework qui refuse les crochets dans un nom de test.
  - `/atelier:build` et l'agent `implementer` ne disent ni où ranger le code, ni où ranger les tests ajoutés dans une tranche « TDD : non ».
  - L'agent `reviewer` lit le diff, jamais la taille du fichier qu'il allonge : `test/core.test.mjs` a atteint 2067 lignes et `lib/core.mjs` 1388 lignes sans qu'aucune revue ne le signale (EPIC-17, section Pourquoi).
  - `atelier check-spec` n'exige un critère numéroté que pour FEAT et FIX (`VOCABULARY.criteria`, `plugins/atelier/lib/vocabulary.mjs:57-60`) : une spec TEC ou REF se signe sans aucun `AC-x`, alors que le cadre d'EPIC-17 et les templates (TEC-37) en demandent.
- Attendu : les AC-3, AC-4 et AC-6 d'EPIC-17 tenus : consignes de rangement et d'étiquetage dans `write-tests`, `build` et `implementer`, alerte du reviewer sur la taille et le mélange de domaines, `AC-x` exigé pour TEC et REF.
- Impact : tous les projets qui utilisent le plugin. Sans correction, chaque chantier allonge les mêmes fichiers, et les TEC et REF restent sans critère vérifiable, donc sans étiquette possible. Gravité moyenne : rien ne casse, la dette s'accumule en silence.
- Source : spec et plan d'EPIC-17 (lot 3), état vérifié sur `main` (0.11.1, d9932f4) le 2026-11-29.


## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local : oui.
1. Écrire une spec TEC complète dont la section « Vérification » ne contient que « - Lancer les tests. » (sans `AC-x`), puis `atelier check-spec <chemin>` : aucun problème signalé, la signature passerait. Idem pour une spec REF dont la section « Critère de fin » n'a pas d'`AC-x`.
2. Lire `plugins/atelier/skills/write-tests/SKILL.md` §1, `plugins/atelier/skills/build/SKILL.md`, `plugins/atelier/agents/implementer.md` et `plugins/atelier/agents/reviewer.md` : aucune consigne de rangement par domaine, aucun repli de l'étiquette, aucune vérification de taille de fichier.


## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte.
- `check-spec` : `CRITERIA_SECTIONS` (`plugins/atelier/lib/spec.mjs:23-25`) est calculé depuis `VOCABULARY.criteria`, qui ne liste que `FEAT` et `FIX`. Les clés de section existent déjà (`sections.TEC.verification`, `sections.REF.endCriterion`).
- Skills et agents : les règles de rangement ont été écrites pour ce dépôt (CLAUDE.md, tests d'architecture de REF-16 et REF-29) ; EPIC-17 a prévu de les porter dans les consignes au lot 3, qui n'était pas encore fait.


## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Corrige la cause : les consignes et le vocabulaire, pas les fichiers déjà trop longs des projets.

1. **Critères des TEC et REF** : ajouter `TEC: 'verification'` et `REF: 'endCriterion'` à `VOCABULARY.criteria`. `check-spec`, la signature et `atelier status` (qui listent les problèmes de spec du chantier actif) en héritent sans autre code. SPIKE et EPIC ne changent pas.
2. **`/atelier:write-tests`** (§1) : tout test issu d'un critère porte l'étiquette, quel que soit le type de chantier ; il se range dans le fichier de tests de son **domaine** ; repli de l'étiquette en commentaire.
3. **`/atelier:build` et `implementer`** : le code se range dans le module de son domaine ; un test ajouté dans une tranche « TDD : non » suit les règles de `write-tests`. `build` transmet la consigne à `implementer`, qui la porte aussi dans sa propre définition (c'est lui qui écrit).
4. **`reviewer`** (revue d'une tranche) : pour chaque fichier de code ou de tests touché par le diff, compare son nombre de lignes à la base (`git show <base>:<fichier> | wc -l`, 0 pour un fichier créé) et dans `HEAD` ; signale « à discuter » un fichier qui passe de 400 lignes ou moins à plus de 400, ou qui reçoit du code ou des tests d'un autre domaine que le sien.
5. **Site** : `cycle/tests.md`, `cycle/implementation.md`, `cycle/revue.md`, `cycle/signature.md` et `fondations/types.md` disent les mêmes règles. Version du plugin montée dans la dernière tranche.

Définitions reprises du cadre d'EPIC-17, pour tout projet :
- **Domaine** : le comportement observable ou la partie du code qu'un test vérifie (ou qu'un module porte), selon le rangement déjà en place dans le projet ; jamais le chantier qui l'a écrit. Un domaine qui dépasserait 400 lignes se scinde en sous-domaine.
- **Fichier de code ou de tests** : ni Markdown, ni JSON, ni fichier généré. Seuil fixe de 400 lignes.

Écarté : une commande `atelier` qui calculerait les fichiers passés au-delà du seuil. Le reviewer a Bash et `git`, deux commandes suffisent ; une commande ajouterait un concept, des tests et une page de doc pour un calcul trivial, et le mélange de domaines resterait de toute façon un jugement.

Tests existants touchés par le point 1 (la règle change, ils sont faux, pas affaiblis) : le corps TEC « complet » de `test/helpers.mjs` reçoit un `AC-1` dans sa section « Vérification » ; le `deepEqual` de `VOCABULARY.criteria` dans `test/vocabulary.test.mjs` reçoit les deux clés. Essai fait : sans ces deux retouches, 4 tests échouent.


## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné une spec TEC dont la section « Vérification » ne contient aucun critère numéroté, quand `atelier check-spec` la vérifie, alors il signale « Section « Vérification » : aucun critère numéroté » et sort en erreur ; avec un `- AC-1 : …` dans cette section, ce problème n'est plus signalé.
- [ ] AC-2 : Étant donné une spec REF dont la section « Critère de fin » ne contient aucun critère numéroté, quand `atelier check-spec` la vérifie, alors il signale « Section « Critère de fin » : aucun critère numéroté » et sort en erreur ; avec un `- AC-1 : …` dans cette section, ce problème n'est plus signalé.
- [ ] AC-3 : Étant donné un chantier de n'importe quel type, quand `/atelier:write-tests` écrit ses tests, alors ses consignes disent de ranger chaque test dans le fichier de tests de son domaine (créé s'il n'existe pas), jamais dans un fichier propre au chantier, et de terminer le nom de tout test issu d'un critère par l'étiquette `[<ID> AC-x]`, ou, quand le framework n'admet pas de crochets dans un nom de test, de mettre cette étiquette dans un commentaire sur la ligne qui précède le test.
- [ ] AC-4 : Étant donné une tranche, quand `/atelier:build` la fait implémenter, alors ses consignes et celles de l'agent `implementer` disent de ranger le code dans le module de son domaine, et de ranger et d'étiqueter un test ajouté dans une tranche « TDD : non » selon les règles de AC-3.
- [ ] AC-5 : Étant donné une tranche qui fait passer un fichier de code ou de tests de 400 lignes ou moins à plus de 400, ou qui y ajoute du code ou des tests d'un second domaine, quand le reviewer relit la tranche, alors ses consignes lui font signaler un point « à discuter » ; un fichier qui dépassait déjà 400 lignes à la base de la tranche ne déclenche pas cette remarque.

AC-3, AC-4 et AC-5 portent sur des consignes d'agents : aucun test automatique ne prouve qu'un agent les suit, et un test qui chercherait des mots dans un fichier Markdown serait de complaisance. Ils se vérifient en revue, à la lecture des consignes.


## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Correspondance avec EPIC-17 : AC-1 et AC-2 → AC-6 de l'EPIC ; AC-3 et AC-4 → AC-3 ; AC-5 → AC-4.
- TDD proposé : tranche 1 « TDD : oui » (AC-1, AC-2) ; tranche 2 « TDD : non » (AC-3 à AC-5, site, version).
- Hors périmètre :
  - Les specs TEC et REF déjà closes sans `AC-x` (TEC-1 à TEC-33, REF-16 à REF-36) : `check-spec` ne relit que la spec du chantier actif, elles restent telles quelles.
  - L'EPIC : son cadre numérote ses critères globaux, mais AC-6 d'EPIC-17 ne vise que TEC et REF. L'ajouter coûterait une ligne ; à décider à la relecture.
  - Le gel qui tolère un test déplacé (AC-5 d'EPIC-17) : lot 4, chantier séparé. Le reviewer y reçoit une autre consigne.
  - Signaler à chaque tranche un fichier déjà trop long, ou le scinder : on ne corrige pas les projets existants.
  - Un seuil configurable, un test d'architecture chez les utilisateurs (hors périmètre d'EPIC-17).


## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
