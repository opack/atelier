---
id: FIX-42
type: FIX
title: Règles de rangement des tests et du code, critères des TEC et REF
status: done
created_at: 2026-11-29
source: EPIC-17, lot 3 (AC-3, AC-4, AC-6 de l'EPIC)
rel_parent: EPIC-17
signed_by: Opack
signed_at: 2026-11-29
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 2668325021e9205bb36375a2714e225cc52cb698
last_slice: 3
reviewed_commit: 70690b7482f825f8557d5f99167b83a3106f9ef2
done_at: 2026-11-29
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
Corrige la cause : les consignes et le vocabulaire. On ne reprend pas les fichiers déjà trop longs des projets : on arrête leur croissance au moment où un chantier y touche.

1. **Critères des TEC, REF et EPIC** : ajouter `TEC: 'verification'`, `REF: 'endCriterion'` et `EPIC: 'globalCriteria'` à `VOCABULARY.criteria`. `check-spec`, la signature et `atelier status` (qui listent les problèmes de spec du chantier actif) en héritent sans autre code. SPIKE ne change pas.
2. **`/atelier:write-tests`** (§1) : tout test issu d'un critère porte l'étiquette, quel que soit le type de chantier (les tests de caractérisation d'un REF portent celle de l'AC du « Critère de fin » qu'ils protègent) ; il se range dans le fichier de tests de son **domaine** ; règle de scission ; repli de l'étiquette en commentaire.
3. **`/atelier:build` et `implementer`** : le code se range dans le module de son domaine, avec la même règle de scission ; un test ajouté dans une tranche « TDD : non » suit les règles de `write-tests`. `build` transmet la consigne à `implementer`, qui la porte aussi dans sa propre définition (c'est lui qui écrit).
4. **`reviewer`** (revue d'une tranche) : pour chaque fichier de code ou de tests touché par le diff, compare son nombre de lignes à la base de la tranche et dans `HEAD`. L'ancien chemin d'un fichier renommé ou déplacé se lit dans `git diff --find-renames --name-status <base>...HEAD` ; un fichier créé compte 0 ligne à la base. Signale « à discuter » un fichier qui passe de 400 lignes ou moins à plus de 400, qui grossit alors qu'il dépassait déjà 400 lignes au lieu d'être scindé, ou qui reçoit du code ou des tests d'un autre domaine que le sien. Couverture (revue de tranche et revue du chantier) : un AC dont la spec dit qu'il se vérifie hors test (revue, CI, mesure) se contrôle par ce moyen, sans test exigé.
5. **Site** : `cycle/tests.md`, `cycle/implementation.md`, `cycle/revue.md`, `cycle/signature.md` et `fondations/types.md` (dont la spec TEC minimale, qui gagne un `AC-1`) disent les mêmes règles. Version du plugin montée dans la dernière tranche ; la note de version dit qu'une spec TEC, REF ou EPIC encore en brouillon sans critère numéroté sera refusée à la signature.

6. **`/atelier:new` et `spec-critic`** : un critère que la spec dit vérifié hors test (revue, CI, déploiement, mesure) se vérifie par ce moyen, pourvu qu'il soit observable ; il n'est ni « invérifiable » pour `/atelier:new`, ni « non testable » pour `spec-critic`. Sans cela, l'`AC-x` désormais exigé d'une TEC pousserait à écrire des critères artificiels. Le commentaire du template `spec-feat.md` suit : « Chacun vérifiable », par un test automatique ou par le moyen observable que la spec nomme.

Définitions, pour tout projet :
- **Domaine** : le comportement observable ou la partie du code qu'un test vérifie (ou qu'un module porte) ; jamais le chantier qui l'a écrit. Quand le projet est déjà rangé par domaine, on suit ce rangement. Sinon (fichier unique, fichier par ticket ou par chantier), on crée le fichier du domaine, nommé d'après le module ou le comportement testé ; sur un tel fichier fourre-tout, le reviewer ne signale que le passage du seuil, pas le mélange de domaines.
- **Scission** : quand le fichier du domaine dépasse déjà 400 lignes, ou les dépasserait avec l'ajout, on crée `<domaine>-<sous-domaine>` et on y **déplace** tous les tests (ou tout le code) existants de ce sous-domaine, à l'identique, sans les réécrire ni les renommer, avant d'y ajouter les nouveaux. Le fichier du sous-domaine est ainsi complet : un sous-domaine ne vit jamais dans deux fichiers. Un fichier scindé ainsi ne déclenche pas de remarque de taille.
- **Fichier de code ou de tests** : ni Markdown, ni JSON, ni fichier généré. Seuil fixe de 400 lignes.

Écarté : une commande `atelier` qui calculerait les fichiers passés au-delà du seuil. Le reviewer a Bash et `git`, deux commandes suffisent ; une commande ajouterait un concept, des tests et une page de doc pour un calcul trivial, et le mélange de domaines resterait de toute façon un jugement.

Tests existants touchés par le point 1 (la règle change, ils sont faux, pas affaiblis) : le corps TEC « complet » de `test/helpers.mjs` reçoit un `AC-1` dans sa section « Vérification » ; le `deepEqual` de `VOCABULARY.criteria` dans `test/vocabulary.test.mjs` reçoit les trois clés. Essai fait : sans ces deux retouches, 4 tests échouent.

Les tests des consignes (AC-4 à AC-7) suivent la pratique de FEAT-30 dans `test/docs.test.mjs` : ils vérifient par motifs que chaque règle figure dans la consigne qui la porte, pour qu'une réécriture de `reviewer.md` ou des skills (lot 4 d'EPIC-17, FEAT-43) ne la fasse pas disparaître sans bruit. Ils ne prouvent pas qu'un agent suit la consigne : ça, c'est le rôle de la revue. `docs.test.mjs` fait 311 lignes : ces tests vont dans un fichier de leur domaine.


## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné une spec TEC dont la section « Vérification » ne contient aucun critère numéroté, quand `atelier check-spec` la vérifie, alors il sort avec le code 2 et liste un problème qui commence par « Section « Vérification » : aucun critère numéroté » ; avec un `- AC-1 : …` dans cette section, ce problème n'est plus listé.
- [ ] AC-2 : Étant donné une spec REF dont la section « Critère de fin » ne contient aucun critère numéroté, quand `atelier check-spec` la vérifie, alors il sort avec le code 2 et liste un problème qui commence par « Section « Critère de fin » : aucun critère numéroté » ; avec un `- AC-1 : …` dans cette section, ce problème n'est plus listé.
- [ ] AC-3 : Étant donné une spec EPIC dont la section « Critères d'acceptation globaux » ne contient aucun critère numéroté, quand `atelier check-spec` la vérifie, alors il sort avec le code 2 et liste un problème qui commence par « Section « Critères d'acceptation globaux » : aucun critère numéroté » ; avec un `- AC-1 : …` dans cette section, ce problème n'est plus listé.
- [ ] AC-4 : Étant donné un chantier de n'importe quel type, quand `/atelier:write-tests` écrit ses tests, alors ses consignes disent :
  - de ranger chaque test dans le fichier de tests de son domaine, jamais dans un fichier propre au chantier, en créant le fichier du domaine quand le projet n'est pas rangé par domaine ;
  - de scinder selon la règle de la §4 (fichier `<domaine>-<sous-domaine>`, tests existants du sous-domaine déplacés à l'identique) quand le fichier du domaine dépasse ou dépasserait 400 lignes ;
  - de terminer le nom de tout test issu d'un critère par l'étiquette `[<ID> AC-x]`, les tests de caractérisation d'un REF portant celle de l'AC qu'ils protègent ;
  - quand le nom d'un test ne peut pas contenir l'étiquette telle quelle, de la mettre dans un commentaire sur la ligne au-dessus de la déclaration du test, avant ses décorateurs ou annotations.
- [ ] AC-5 : Étant donné une tranche, quand `/atelier:build` la fait implémenter, alors ses consignes et celles de l'agent `implementer` disent de ranger le code dans le module de son domaine, avec la même règle de scission, et de ranger et d'étiqueter un test ajouté dans une tranche « TDD : non » selon les règles de AC-4.
- [ ] AC-6 : Étant donné une tranche, quand le reviewer la relit, alors ses consignes lui font signaler un point « à discuter » pour un fichier de code ou de tests qui passe de 400 lignes ou moins à plus de 400, qui grossit alors qu'il dépassait déjà 400 lignes à la base, ou qui reçoit du code ou des tests d'un second domaine ; un fichier renommé ou déplacé se compare à son ancien chemin, et un fichier scindé selon la règle de la §4 ne déclenche pas de remarque. Ses consignes de couverture admettent qu'un AC que la spec dit vérifié hors test se contrôle par ce moyen.

- [ ] AC-7 : Étant donné une spec en cours d'écriture ou de relecture, quand `/atelier:new` la construit ou que l'agent `spec-critic` la relit, alors leurs consignes admettent qu'un critère que la spec dit vérifié hors test (revue, CI, déploiement, mesure) se vérifie par ce moyen, pourvu qu'il soit observable, au lieu de le traiter comme invérifiable ou non testable.

AC-4 à AC-7 se testent par motifs dans les consignes (voir §4) ; que les agents les suivent se vérifie en revue.


## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Correspondance avec EPIC-17 : AC-1 à AC-3 → AC-6 de l'EPIC (l'EPIC en plus, comme le prévoit son cadre) ; AC-4 et AC-5 → AC-3 ; AC-6 → AC-4.
- TDD : tranche 1 « TDD : oui » (AC-1 à AC-3) ; tranche 2 « TDD : oui » (AC-4 à AC-7) ; tranche 3 « TDD : non » (site, version).
- Scission avant FEAT-43 : tant que FEAT-43 (gel qui accepte un test déplacé, lot 4) n'est pas livré, `freeze-tests` refuse un test déplacé à partir de la tranche 2 ; une scission ne passe alors que dans la tranche 1 d'un chantier, ou en rouvrant les tests. Transitoire, sans contournement.
- Hors périmètre :
  - Les specs TEC et REF déjà closes sans `AC-x` (TEC-1 à TEC-33, REF-16 à REF-36) : `check-spec` ne relit que la spec du chantier actif, elles restent telles quelles.
  - Le gel qui tolère un test déplacé : FEAT-43 (lot 4 d'EPIC-17).
  - Scinder un fichier trop long qu'aucun chantier ne touche : on ne reprend pas les projets existants.
  - Un seuil configurable, un test d'architecture chez les utilisateurs (hors périmètre d'EPIC-17).


## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-11-29 : ajout du point 6 de la §4 et de AC-7 (consignes de `/atelier:new` et `spec-critic` : un critère vérifié hors test est admis), parce qu'exiger un AC aux TEC contredit des consignes qui veulent un critère « qui devient un test automatique » (RD2 de la revue 1, tranche 1).
- 2026-11-29 : le point 6 de la §4 couvre aussi le template `spec-feat.md` (« Chacun testable automatiquement » devient « Chacun vérifiable »), modifié en tranche 3, parce qu'il contredit AC-7 et que `/atelier:new` se guide sur ses commentaires (OD6 de la vérification de surapprentissage, tranche 2).
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
