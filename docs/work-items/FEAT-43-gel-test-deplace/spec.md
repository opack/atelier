---
id: FEAT-43
type: FEAT
title: Le gel accepte un test seulement déplacé
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
created_at: 2026-11-29
signed_by:
signed_at:
rel_parent: EPIC-17
---

# FEAT-43 Le gel accepte un test seulement déplacé

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 4 d'EPIC-17, qui couvre son AC-5. À partir de la tranche 2, en phase « tests d'abord », `atelier freeze-tests` refuse le gel dès qu'une ligne d'un test d'une tranche précédente est retirée, même quand elle n'a fait que changer de place : déplacer un test vers le fichier de son domaine, ou scinder un fichier de tests au-delà de 400 lignes, exige une réouverture (`/atelier:write-tests <raison>`), tracée dans la spec comme une correction de test. Réorganiser coûte, empiler non : c'est l'une des causes du fichier de tests fourre-tout qu'EPIC-17 a dû ranger.

Le lot 3 (règles de rangement, en parallèle) demande désormais de ranger chaque test dans le fichier de son domaine et de scinder un fichier au-delà de 400 lignes : sans ce chantier, le process le demande et le gel le punit.

Le reviewer, de son côté, doit signaler toute modification d'un test d'une tranche précédente (`agents/reviewer.md`) : sans consigne, un déplacement accepté par le gel lui paraîtrait une modification.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Déplacement.** Entre le début de la tranche (`slice_base`) et `HEAD`, dans les fichiers de tests touchés par le chantier, une ligne retirée est **déplacée** quand elle réapparaît ajoutée dans le même diff, espaces ignorés (indentation comprise) : dans le même fichier, dans un autre fichier de tests (existant ou nouveau), y compris quand le fichier d'origine est supprimé. Le décompte se fait à l'occurrence : chaque ligne retirée consomme une ligne ajoutée identique, qui ne sert qu'une fois ; une ligne retirée deux fois et ajoutée une fois laisse une ligne non retrouvée. Les lignes vides sont ignorées, retirées comme ajoutées.

**Gel.** `atelier freeze-tests` accepte le gel sans réouverture quand toutes les lignes retirées sont déplacées ; il n'écrit alors aucune entrée dans les amendements. Dès qu'une ligne retirée n'est pas retrouvée (test modifié, renommé ou supprimé, ou ligne partie dans un fichier qui n'est pas un fichier de tests), il refuse comme aujourd'hui, en listant seulement les fichiers qui ont perdu une telle ligne. Le reste ne change pas : réouverture puis regel, `slice_base` qui n'est plus un ancêtre, tranche « TDD : non », fichier binaire supprimé ou modifié (toujours refusé).

**Revue.** Le reviewer ne signale pas un test seulement déplacé comme une modification. Le contrôle du gel se fait ligne à ligne, sans voir les tests : il accepte aussi une ligne passée d'un test à un autre (une assertion déplacée change deux tests). Le reviewer garde donc la consigne de signaler un déplacement qui change un test : ligne passée d'un test à un autre, ordre des lignes changé à l'intérieur d'un test, test déplacé hors du fichier de son domaine.

**Documentation.** La consigne de `/atelier:write-tests` (on n'ajoute que des tests, sauf déplacement) et le site (`site/cycle/tests.md`, `site/reference/commandes.md`) décrivent la règle.

**Hors périmètre** :
- `atelier tests-changed`, la garde d'écriture et le contrôle de fin, qui protègent les tests après le gel (phase « implémentation ») : un déplacement après le gel reste une modification.
- La détection de renommages par git (`--find-renames`) : la comparaison par lignes la rend inutile.
- Un déplacement vers un fichier hors des chemins de tests (`testPaths`) : refusé, il se fait par réouverture.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/tdd.mjs` : une fonction pure qui, à partir du diff texte (`--ignore-all-space`), rend les fichiers dont une ligne retirée non vide n'est pas retrouvée parmi les lignes ajoutées de tout le diff (multiensemble, lignes comparées par `withoutSpaces`). Les tests de `removedTestLines` sont figés (`test/tdd.test.mjs`) : la nouvelle fonction s'ajoute à côté, `removedTestLines` reste tant qu'un appelant l'utilise, ou ses tests partent avec elle par réouverture (à décider au plan).
- `lib/cli/tdd.mjs`, `testFilesWithRemovedLines` : le diff est déjà limité aux fichiers de tests touchés par le chantier (`workItemTestFiles`), fichiers nouveaux compris. Les fichiers supprimés n'y sont plus comptés d'office : leurs lignes figurent dans le diff texte et passent par la même règle. Les fichiers binaires restent comptés.
- `agents/reviewer.md` : seul fichier partagé avec le lot 3 (fil parallèle) ; celui des deux qui fusionne en second fusionne `main` avant sa revue.
- `skills/write-tests/SKILL.md` (§ tests des tranches précédentes, étape de gel), `site/cycle/tests.md`, `site/reference/commandes.md`.
- Version : montée mineure de `plugin.json` dans la dernière tranche.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun testable automatiquement. Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné une tranche 2 en phase « tests d'abord » dont un test de la tranche 1 a été déplacé plus bas dans le même fichier, avec une indentation différente, et un nouveau test commité, quand on lance `atelier freeze-tests`, alors le gel réussit, `tests_commit` est écrit et aucune entrée n'est ajoutée aux amendements.
- [ ] AC-2 : Étant donné une tranche 2 en phase « tests d'abord » dont un test de la tranche 1 a été déplacé vers un autre fichier de tests, nouveau ou existant, quand on lance `atelier freeze-tests`, alors le gel réussit sans réouverture.
- [ ] AC-3 : Étant donné une tranche 2 en phase « tests d'abord » où un fichier de tests de la tranche 1 a été supprimé et toutes ses lignes non vides réparties dans d'autres fichiers de tests, quand on lance `atelier freeze-tests`, alors le gel réussit sans réouverture.
- [ ] AC-4 : Étant donné une tranche 2 en phase « tests d'abord » où une ligne d'un test de la tranche 1 a été modifiée ou supprimée, ou n'a été recopiée que dans un fichier hors des chemins de tests, tandis qu'un autre fichier de tests ne contient que des déplacements, quand on lance `atelier freeze-tests`, alors le gel est refusé sans écrire `tests_commit`, et le message liste le fichier qui a perdu la ligne et pas celui qui ne contient que des déplacements.
- [ ] AC-5 : Étant donné un diff où une même ligne non vide est retirée deux fois et ajoutée une seule fois, quand la fonction de comparaison le lit, alors elle signale le fichier de la ligne non retrouvée ; étant donné un diff où seules des lignes vides sont retirées sans réapparaître, alors elle ne signale rien.
- [ ] AC-6 : Étant donné `agents/reviewer.md`, quand on le lit, alors il dit qu'un test seulement déplacé n'est pas une modification à signaler, et qu'un déplacement qui change un test (ligne passée d'un test à un autre, ordre changé dans un test) l'est.
- [ ] AC-7 : Étant donné `skills/write-tests/SKILL.md`, `site/cycle/tests.md` et `site/reference/commandes.md`, quand on les lit, alors ils disent que `atelier freeze-tests` accepte sans réouverture les lignes de tests d'une tranche précédente seulement déplacées, y compris vers un autre fichier.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : la règle élargit ce que le gel laisse passer, sans réouverture tracée ; la parade est la revue (AC-6). Aucune option pour passer outre n'est ajoutée.
- Performance : un seul diff, déjà calculé aujourd'hui ; comparaison en temps linéaire sur ses lignes. Volume réaliste : quelques milliers de lignes de diff (scission d'un fichier de tests).
- Accessibilité : N/A, sortie texte de la CLI inchangée dans sa forme.
- Données personnelles : N/A, aucune donnée lue ou écrite en plus.
- Compatibilité : Node ≥ 20, aucune dépendance ; git déjà requis (même commande `git diff`).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables construits par les utilitaires existants (`atSliceTwo`, `commitFiles`, `test/helpers.mjs`), et diffs écrits à la main pour la fonction pure.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
