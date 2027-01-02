---
id: REF-41
type: REF
title: Identifiants du code en anglais
status: done
created_at: 2026-11-29
signed_by: Opack
signed_at: 2026-11-29
rel_parent: EPIC-17
rel_depends_on: TEC-39
slice_tdd: 
slice: work-item
slice_base: f480283b34290bddf37392a615881a2ad8ab5005
tests_commit: 
last_slice: 3
reviewed_commit: 8bf3fcc82e73c76d1f57cae71c4e5cfa52a6ace2
done_at: 2026-11-29
---

# REF-41 Identifiants du code en anglais

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, fichiers, couches concernés. Hors périmètre explicite. -->

- **Fichiers** : les `.mjs` de `plugins/atelier/lib/`, `lib/cli/`, `test/` et `bin/atelier`. Environ 1200 jetons identifiants, 54 identifiants distincts, dans 35 fichiers de `lib/` et 40 de `test/` (relevé par jetons du 2026-11-29, chaînes et commentaires exclus : `chantier` ×538, `slicedChantier` ×62, `revueOf` ×58, `makeChantiersRepository` ×56, `writeChantier` ×47, `chantierDirectoryOf` ×30, `CHANTIER_TYPES`, `chantierSource`, `tranches`, etc.). `bin/atelier` et `site/.vitepress/config.mjs` n'en ont aucun.
- **Mots visés** : `chantier`, `revue`, `bilan`, `tranche`, au singulier ou au pluriel, en segment d'identifiant quelle que soit la casse (`chantier`, `writeChantier`, `CHANTIER_TYPES`, `chantier_id`).
- **Correspondance** : chantier → workItem (`WorkItem`, `WORK_ITEM`), revue → review, bilan → report, tranche → slice, comme les noms de fichiers de TEC-39 et les clés de `VOCABULARY`. Quand le nom cible existe déjà dans la même portée (`chantier.revue` est le texte de `review.md`, à côté de faits de revue déjà nommés `review…`), le nom retenu précise le sens (`reviewText`) au lieu de créer un homonyme. La table est globale : un seul nom nouveau par identifiant ancien dans tout le plugin (`revue` → `reviewText` partout), versionnée avec le script de renommage et relue comme une annexe du plan.
- **Identifiants compris** : variables, fonctions, paramètres, classes, constantes, clés d'objet et propriétés, exports et imports, et le nom de module `lib/chantier-facts.mjs` (→ `lib/work-item-facts.mjs`).
- **Sorties JSON** : les clés de `atelier status --json` suivent (`chantier` → `workItem`, `chantierSource` → `workItemSource`). Leur seul consommateur est le plugin lui-même : `skills/new/SKILL.md` est mis à jour dans le même commit. Ces clés sont une interface interne entre `bin/` et les skills, livrées dans la même version du plugin, sans consommateur tiers : le chantier reste un REF (décision consignée dans `decisions.md`).
- **Commentaires** : les renvois à un identifiant renommé (`see buildChantierIndex`, `` `chantier.revue` ``) suivent la table, par le script ; le mot « chantier » employé comme terme anglais (environ 200 occurrences) devient « work item », « revue » devient « review », etc., à la main. Le code et ses commentaires parlent la même langue.
- **Noms de tests qui citent un identifiant renommé** : seule exception à l'immobilité des chaînes, l'identifiant cité suit la table : `status --json expose chantierSource [TEC-6 AC-6]` (`test/identifiers.test.mjs`), `readChantier lit la revue dans review.md…` (`test/review-names.test.mjs`), `readChantier expose le texte de review.md…` (`test/review-points-reading.test.mjs`).
- **CLAUDE.md** : une convention « identifiants en anglais » rejoint la section Conventions, avec le test qui la vérifie.

Hors périmètre :
- Tout texte affiché à l'utilisateur, tout nom de test (chaîne passée à `it` / `describe`), tout terme des documents de chantier (`VOCABULARY`, front matter, y compris la valeur `slice: chantier`) : ils restent en français.
- Les valeurs de chaîne qui servent de code machine sans être des identifiants JS (étape `chantier-review` de `atelier list --json`, valeur `"chantier"` de `slice`) : leur traduction touche les documents des projets, elle relève du multilingue d'EPIC-14.
- Les skills, agents, templates et le site, hors de la ligne de `new/SKILL.md` qui cite `chantierSource`.
- Les clés d'objet entre guillemets et les accès `obj['…']` : le test d'architecture ne les lit pas (limite acceptée ; aucun n'existe aujourd'hui avec un mot visé).
- Les chantiers clos (specs, plans, bilans) : ils gardent les noms qu'ils citent.

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->

- Le code mélange les deux langues au sein d'un même nom (`slicedChantier`, `reviewedWithRevue`, `chantierDirectoryOf`) alors que la convention du dépôt est « code et commentaires en anglais » ; TEC-39 a passé les noms de fichiers en anglais, les identifiants qui les lisent sont restés en français.
- EPIC-14 (lot 1, puis langues) va toucher une grande partie de `lib/` : renommer avant évite de renommer en même temps qu'on change le comportement, et évite d'écrire le nouveau code dans un vocabulaire qu'on sait condamné. Le lot 1 d'EPIC-14 attend la fin d'EPIC-17 ; les lots 3 et 4 d'EPIC-17, pas encore ouverts, naîtront ensuite dans la nomenclature définitive.
- Sans garde, chaque chantier réintroduit des `chantier…` : le test d'architecture ferme la porte.

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->

- Actuel : 54 identifiants français dans `lib/` et `test/`, un module `chantier-facts.mjs`, des clés JSON `chantier` et `chantierSource`, des commentaires anglais qui disent « the chantier ».
- Cible : aucun identifiant ni nom de module de `lib/`, `bin/` et `test/` ne contient les mots visés ; les commentaires disent « work item » ; un test d'architecture le vérifie à chaque `npm test` ; tous les textes affichés, noms de tests et termes des documents sont identiques à l'état actuel.

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->

- La suite actuelle (environ 600 tests, dont les intégrations qui lancent `bin/atelier` sur des dépôts jetables) couvre tout `lib/` : une variable ou un import oublié donne une erreur, donc un test rouge. Elle ne suffit pas pour les propriétés : un `.revue` lu d'un côté et un `reviewText` écrit de l'autre donne `undefined`, sans erreur ; d'où la comparaison des jetons.
- Comparaison par script, sur les `.mjs` de `lib/`, `bin/` et `test/` (`chantier-facts.mjs` apparié à `work-item-facts.mjs`), en deux temps, chacun à 0 écart (commits notés dans `decisions.md`) :
  - renommage pur, du commit qui le précède au commit qui l'applique : suite des jetons de code, commentaires exclus, la table de correspondance appliquée à l'avant, identique fichier par fichier, aux trois noms de tests ci-dessus près ; liste des noms de tests rapportés par `node --test` identique aux mêmes noms près ; c'est la preuve d'un renommage pur (aucun opérateur, nombre ou mot-clé touché) ;
  - de la fin de la tranche 2 à la fin du chantier : suite des jetons de code hors commentaires identique, et mêmes noms de tests ; la tranche 3 ne touche que des commentaires.
- Les ajouts voulus par AC-2 et AC-4 (assertion sur tout le dépôt, `OLD_NAMES`, test de `status --json`) se relisent en revue comme un diff ordinaire.
- Le script de renommage et le script de comparaison lisent le source avec `readSource` (`test/helpers.mjs`), le même lecteur que le test d'architecture ; ils sont versionnés dans le dossier du chantier et rejouables, comme `migrate-tests.mjs` de TEC-37.

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->

- Un seul chantier, une seule PR (règle du projet). Le découpage en tranches se décide au plan ; piste : 1) l'analyseur et ses tests unitaires (AC-1), au vert ; 2) le renommage de `lib/`, `bin/`, `test/` et des clés JSON par script, la ligne de `new/SKILL.md`, et l'assertion sur tout le dépôt (AC-2), qui n'arrive qu'avec le renommage : une suite rouge bloquerait chaque tour par le hook de fin ; 3) les commentaires, la convention de `CLAUDE.md`, la version de `plugin.json` (montée dans la dernière tranche).
- L'analyseur réutilise `readSource` (`test/helpers.mjs`, qui sépare déjà code, commentaires, chaînes, gabarits avec leurs interpolations et expressions régulières), étendu d'un numéro de ligne par jeton.
- Le renommage passe par une table explicite ancien → nouveau, appliquée aux seuls jetons identifiants : jamais un rechercher-remplacer sur le texte.

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->

- Un rechercher-remplacer naïf changerait des textes affichés (« le chantier ») : d'où le renommage par jetons et la comparaison des chaînes.
- Homonymes : `revue` → `review` peut entrer en collision avec un nom existant ; la table de correspondance les tranche un par un.
- Les tests figés : si une tranche est déclarée en TDD au plan, le renommage dans `test/` modifie des lignes de tests figés ; il doit donc se faire à l'étape d'écriture des tests de la tranche qui le porte, pas pendant l'implémentation.
- Branches ouvertes (EPIC-40, et tout chantier en cours) : leur prochaine fusion de `main` entre en conflit sur les noms renommés ; à signaler à leur fil.

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un texte source JavaScript, quand l'analyseur du test d'architecture le lit, alors il relève les identifiants qui contiennent `chantier`, `revue`, `bilan` ou `tranche` (singulier ou pluriel, toute casse, en segment camelCase, PascalCase ou snake_case), y compris les clés d'objet, les propriétés et les identifiants des interpolations `${…}`, et ne relève rien dans les commentaires, les chaînes, la partie texte des gabarits ni les expressions régulières.
- AC-2 : Étant donné le dépôt, quand `npm test` tourne, alors un test d'architecture échoue si un identifiant d'un `.mjs` de `plugins/atelier/lib/`, `lib/cli/` ou `test/`, ou de `bin/atelier`, contient l'un des mots visés, ou si le nom d'un de ces fichiers en contient un, et son message donne chaque fichier, ligne et identifiant en cause.
- AC-3 : Étant donné les commits notés dans `decisions.md` (avant et après le renommage pur, fin de la tranche 2), quand le script de comparaison tourne, alors, pour chaque `.mjs` de `lib/`, `bin/` et `test/` (`chantier-facts.mjs` apparié à `work-item-facts.mjs`), la suite des jetons de code hors commentaires après le renommage est celle d'avant, table appliquée, aux trois noms de tests cités au §1 près, et la liste des noms de tests rapportés par `node --test` est la même aux mêmes trois noms près ; entre la fin de la tranche 2 et la fin du chantier, ces jetons et ces noms sont identiques ; et tous les tests passent.
- AC-4 : Étant donné un chantier actif, quand on lance `atelier status --json`, alors la sortie porte les clés `workItem` et `workItemSource` à la place de `chantier` et `chantierSource`, avec les mêmes valeurs (`null` toutes deux sans chantier actif), `skills/new/SKILL.md` cite `workItemSource`, et `chantierSource` rejoint les anciens noms refusés par `test/architecture-old-names.test.mjs` dans `lib/`, `bin/`, `hooks/`, `skills/`, `agents/` et `templates/`.
- AC-5 : Étant donné les commentaires des `.mjs` de `lib/`, `bin/` et `test/`, quand le script de comparaison y cherche `chantier`, `revue`, `bilan` et `tranche` (singulier ou pluriel, toute casse), alors chaque occurrence restante est entre « » ou entre backticks (citation d'un texte affiché ou d'un terme de document), et aucun commentaire ne cite un identifiant ancien de la table.
- AC-6 : Étant donné `CLAUDE.md`, quand on lit sa section Conventions, alors une ligne exige des identifiants en anglais et nomme le test d'architecture qui le vérifie ; et `plugins/atelier/.claude-plugin/plugin.json` porte une version supérieure à 0.11.0.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-11-29 : AC-3 et §4 : la preuve devient deux comparaisons à 0 écart, le renommage pur (avant / après, commits notés dans `decisions.md`) puis la fin de la tranche 2 contre la fin du chantier (commentaires seuls) ; les ajouts voulus par AC-2 et AC-4 dans des fichiers existants rendaient la comparaison unique contradictoire (RB1).
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
