---
id: REF-41
type: REF
title: Identifiants du code en anglais
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
created_at: 2026-11-29
signed_by:
signed_at:
rel_parent: EPIC-17
rel_depends_on: TEC-39
---

# REF-41 Identifiants du code en anglais

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, fichiers, couches concernés. Hors périmètre explicite. -->

- **Fichiers** : les `.mjs` de `plugins/atelier/lib/`, `lib/cli/`, `test/` et `bin/atelier`. Environ 1200 occurrences de 54 identifiants distincts, dans 35 fichiers de `lib/` et 40 de `test/` (relevé du 2026-11-29 : `chantier` ×538, `slicedChantier` ×62, `revueOf` ×58, `makeChantiersRepository` ×56, `writeChantier` ×47, `chantierDirectoryOf` ×30, `CHANTIER_TYPES`, `chantierSource`, `tranches`, etc.). `bin/atelier` et `site/.vitepress/config.mjs` n'en ont aucun.
- **Mots visés** : `chantier`, `revue`, `bilan`, `tranche`, au singulier ou au pluriel, en segment d'identifiant quelle que soit la casse (`chantier`, `writeChantier`, `CHANTIER_TYPES`, `chantier_id`).
- **Correspondance** : chantier → workItem (`WorkItem`, `WORK_ITEM`), revue → review, bilan → report, tranche → slice, comme les noms de fichiers de TEC-39 et les clés de `VOCABULARY`. Quand le nom cible existe déjà dans la même portée (`chantier.revue` est le texte de `review.md`, à côté de faits de revue déjà nommés `review…`), le nom retenu précise le sens (`reviewText`) au lieu de créer un homonyme.
- **Identifiants compris** : variables, fonctions, paramètres, classes, constantes, clés d'objet et propriétés, exports et imports, et le nom de module `lib/chantier-facts.mjs` (→ `lib/work-item-facts.mjs`).
- **Sorties JSON** : les clés de `atelier status --json` suivent (`chantier` → `workItem`, `chantierSource` → `workItemSource`). Leur seul consommateur est le plugin lui-même : `skills/new/SKILL.md` est mis à jour dans le même commit.
- **Commentaires** : le mot « chantier » employé comme terme anglais dans les commentaires (environ 200 occurrences) devient « work item », « revue » devient « review », etc. Le code et ses commentaires parlent la même langue.
- **CLAUDE.md** : une convention « identifiants en anglais » rejoint la section Conventions, avec le test qui la vérifie.

Hors périmètre :
- Tout texte affiché à l'utilisateur, tout nom de test (chaîne passée à `it` / `describe`), tout terme des documents de chantier (`VOCABULARY`, front matter, y compris la valeur `slice: chantier`) : ils restent en français.
- Les valeurs de chaîne qui servent de code machine sans être des identifiants JS (étape `chantier-review` de `atelier list --json`, valeur `"chantier"` de `slice`) : leur traduction touche les documents des projets, elle relève du multilingue d'EPIC-14.
- Les skills, agents, templates et le site, hors de la ligne de `new/SKILL.md` qui cite `chantierSource`.
- Les chantiers clos (specs, plans, bilans) : ils gardent les noms qu'ils citent.

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->

- Le code mélange les deux langues au sein d'un même nom (`slicedChantier`, `reviewedWithRevue`, `chantierDirectoryOf`) alors que la convention du dépôt est « code et commentaires en anglais » ; TEC-39 a passé les noms de fichiers en anglais, les identifiants qui les lisent sont restés en français.
- EPIC-14 (lot 1, puis langues) va toucher une grande partie de `lib/` : renommer avant évite de renommer en même temps qu'on change le comportement, et évite d'écrire le nouveau code dans un vocabulaire qu'on sait condamné. Le lot 1 d'EPIC-14 attend la fin d'EPIC-17, dont ce REF est le dernier lot prévu avant lui.
- Sans garde, chaque chantier réintroduit des `chantier…` : le test d'architecture ferme la porte.

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->

- Actuel : 54 identifiants français dans `lib/` et `test/`, un module `chantier-facts.mjs`, des clés JSON `chantier` et `chantierSource`, des commentaires anglais qui disent « the chantier ».
- Cible : aucun identifiant ni nom de module de `lib/`, `bin/` et `test/` ne contient les mots visés ; les commentaires disent « work item » ; un test d'architecture le vérifie à chaque `npm test` ; tous les textes affichés, noms de tests et termes des documents sont identiques à l'état actuel.

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->

- La suite actuelle (environ 600 tests, dont les intégrations qui lancent `bin/atelier` sur des dépôts jetables) couvre tout `lib/` : un renommage incomplet donne une `ReferenceError` ou un import manquant, donc un test rouge.
- Comparaison par script, avant / après, sur les `.mjs` de `lib/`, `bin/` et `test/` :
  - liste des noms de tests rapportés par `node --test` : identique, même nombre ;
  - contenu des chaînes et des parties texte des gabarits (hors interpolations) : identique fichier par fichier, sauf les chemins d'import de `chantier-facts.mjs` ; c'est ce qui garantit qu'aucun texte affiché n'a bougé.
- Le script de renommage et le script de comparaison sont versionnés dans le dossier du chantier et rejouables, comme `migrate-tests.mjs` de TEC-37.
- Vérification manuelle : `/atelier:new` lit toujours `workItemSource` dans `atelier status --json`.

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->

- Un seul chantier, une seule PR (règle du projet). Le découpage en tranches se décide au plan ; piste : 1) le test d'architecture et son analyseur, rouges sur le code actuel ; 2) le renommage de `lib/`, `bin/`, `test/` et des clés JSON par script, plus la ligne de `new/SKILL.md` ; 3) les commentaires et la convention de `CLAUDE.md`, la version de `plugin.json` (montée dans la dernière tranche).
- L'analyseur du test d'architecture est écrit sans dépendance : il sépare code, commentaires, chaînes, gabarits (avec leurs interpolations) et expressions régulières, et ne relève que les identifiants.
- Le renommage passe par une table explicite ancien → nouveau, appliquée aux seuls jetons identifiants : jamais un rechercher-remplacer sur le texte.

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->

- Un rechercher-remplacer naïf changerait des textes affichés (« le chantier ») : d'où le renommage par jetons et la comparaison des chaînes.
- Homonymes : `revue` → `review` peut entrer en collision avec un nom existant ; la table de correspondance les tranche un par un.
- Les tests figés : en TDD, le renommage dans `test/` modifie des lignes de tests figés ; il doit donc se faire à l'étape d'écriture des tests de la tranche qui le porte, pas pendant l'implémentation.
- Branches ouvertes (EPIC-40, et tout chantier en cours) : leur prochaine fusion de `main` entre en conflit sur les noms renommés ; à signaler à leur fil.

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un texte source JavaScript, quand l'analyseur du test d'architecture le lit, alors il relève les identifiants qui contiennent `chantier`, `revue`, `bilan` ou `tranche` (singulier ou pluriel, toute casse, en segment camelCase, PascalCase ou snake_case), y compris les clés d'objet, les propriétés et les identifiants des interpolations `${…}`, et ne relève rien dans les commentaires, les chaînes, la partie texte des gabarits ni les expressions régulières.
- AC-2 : Étant donné le dépôt, quand `npm test` tourne, alors un test d'architecture échoue si un identifiant d'un `.mjs` de `plugins/atelier/lib/`, `lib/cli/` ou `test/`, ou de `bin/atelier`, contient l'un des mots visés, ou si le nom d'un de ces fichiers en contient un, et son message donne chaque fichier, ligne et identifiant en cause.
- AC-3 : Étant donné le dépôt à la fin du chantier, quand on compare avec `main` avant le chantier, alors la liste des noms de tests rapportés par `node --test` est identique, tous les tests passent, et les chaînes et parties texte des gabarits de `lib/`, `bin/` et `test/` sont identiques fichier par fichier, aux chemins d'import du module renommé près.
- AC-4 : Étant donné un chantier actif, quand on lance `atelier status --json`, alors la sortie porte les clés `workItem` et `workItemSource` à la place de `chantier` et `chantierSource`, avec les mêmes valeurs, et `skills/new/SKILL.md` cite `workItemSource`.
- AC-5 : Étant donné les commentaires des `.mjs` de `lib/`, `bin/` et `test/`, quand on les cherche, alors aucun n'emploie `chantier`, `revue`, `bilan` ni `tranche` comme mot anglais ; seuls subsistent ceux qui citent un texte français affiché ou un terme de document entre guillemets ou backticks.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
