---
id: REF-120
type: REF
title: Moins de git par commande de la CLI
status: draft
tdd: yes
supervision: full
branch: ref/REF-120-cache-git-par-commande
created_at: 2026-12-15
rel_parent: EPIC-55
signed_by:
signed_at:
---

# REF-120 Moins de git par commande de la CLI

<!-- Règle d'or : le comportement ne change pas. S'il change, c'est un FEAT ou un FIX. -->

## 1. Périmètre
<!-- Modules, fichiers, couches concernés. Hors périmètre explicite. -->
- Les lancements de `git` de la CLI (`plugins/atelier/lib/cli/`) : les utilitaires de `lib/cli/common.mjs` (`gitOutput`, `git`, `gitRaw`, `gitPaths`, `gitObjectExists`, `catFileBatch`, `catFileBatchCheck`, `isAncestor`, `findProjectRoot`, `gitUserName`) et les lancements directs de `branches.mjs`, `checks.mjs`, `commit-docs.mjs`, `companion-roots.mjs`, `identifiers.mjs`, `pointer-use.mjs`, `review.mjs` et `write-guard.mjs`.
- Le point d'entrée `main` (`lib/cli.mjs`), qui délimite une commande.
- `scripts/measure-tests.mjs`, pour qu'il compte de nouveau à part les `git` de la CLI.
- Hors périmètre : les `git` des utilitaires de test (`test/helpers*.mjs`), soit environ 14 400 des 33 000 `git` de la suite (`add -A`, `commit --allow-empty`, `init`…), et la suite `TEC-75/F1` (les `rev-parse` de `writeWorkItem` et `pointTo`). Ils relèvent d'un autre chantier : voir §6. Hors périmètre aussi : le choix des tests lancés en fin de tour (`scripts/affected-tests.mjs`, EPIC-97) et tout changement de ce que lit une commande.

## 2. Pourquoi maintenant
<!-- La douleur, si possible mesurable : bugs récurrents, temps perdu, duplication, feature bloquée.
Question si manquant : quel bénéfice concret, et pour quand ? -->
Sous Windows, chaque processus `git` coûte des dizaines de millisecondes. Mesures de l'utilisateur sur son poste, le 2026-12-15 : la suite complète prend 181 s, contre 83 s en cloud (Linux, 4 cœurs, `ebdc3ce`) ; un seul fichier, `review-points-refusal.test.mjs`, prend 14 s, contre 1,6 s. Une exclusion Defender ne change rien (14 s sans, 16 s avec), et WSL 2 n'est pas plus rapide (3 min 40). Le contrôle de fin de tour prend environ 1 min 30, même avec la commande réduite de FEAT-98 ; une suite complète y a dépassé les 600 s du délai (`.atelier/gate.json` du poste).

C'est le lot 8 du plan d'EPIC-55, prévu après le lot 7 (TEC-83, livré). Le levier est désormais le premier : depuis TEC-83, la CLI tourne dans le processus des tests, si bien qu'il ne reste presque plus de `node` à retirer ; les `git`, eux, sont passés de 22 487 (référence du 2026-12-09, 1 403 tests) à environ 33 000 (2 237 tests).

## 3. État actuel → état cible
<!-- Ce qui existe, ce qu'on veut obtenir. -->
**Aujourd'hui** (`ebdc3ce`, Linux, comptage de chaque `git` lancé pendant `npm test`) :
- 33 044 `git` sur la suite. Environ 14 400 viennent des utilitaires de test, qui portent l'identité `-c user.name=Test`. Le reste, environ 18 600, vient surtout de la CLI : `rev-parse --abbrev-ref HEAD` 4 584 fois, `cat-file --batch` 1 307, `rev-parse --verify --quiet refs/heads/main^{commit}` 1 120, `remote` 971, `status --porcelain` 910, `config --get-regexp ^remote\..*\.url$` 680, `rev-parse --git-dir` 676.
- Une commande ne garde rien de ses lectures : sur un chantier enfant d'EPIC, `status --band` lance 10 `git`, dont 2 relisent une valeur déjà lue ; `hook-session-start` en lance 8, dont 2 en double (`rev-parse --abbrev-ref HEAD`, `cat-file --batch`) ; `hook-gate` lance 2 fois `status --porcelain` (journal d'EPIC-55, 2026-12-08 : jusqu'à 7 relectures sur 21 dans `status --band` à l'époque).
- `npm run measure:tests` ne sait plus séparer les `git` de la CLI de ceux des tests : il repérait la CLI à son processus `bin/atelier`, qui n'est plus lancé depuis TEC-83 (colonne « git CLI » : 1 219).
- Les lancements de `git` de la CLI sont répartis dans 9 modules, dont 8 lancent `git` sans passer par `lib/cli/common.mjs`.

**Cible :**
- Tous les lancements de `git` de la CLI passent par un seul module.
- Une lecture git identique (mêmes arguments, même dossier, même entrée) n'est lancée qu'une fois par commande, tant que la commande n'a rien écrit dans git et n'a lancé aucun contrôle. Le cache est vidé à chaque appel de `main`, après chaque écriture git de la commande et après chaque contrôle lancé (une commande de contrôle peut modifier l'arbre).
- `npm run measure:tests` compte de nouveau à part les `git` de la CLI.
- Le comportement de chaque commande est inchangé.

## 4. Preuve de non-régression
<!-- Tests existants qui couvrent la zone ; tests de caractérisation à ajouter AVANT de toucher au code ; vérifications manuelles restantes.
Question si manquant : les tests actuels détecteraient-ils une régression ici ? -->
- La suite actuelle (2 237 tests) appelle toutes les commandes de la CLI dans des dépôts jetables, et beaucoup enchaînent lecture, écriture git puis relecture (`commit-docs`, `use`, `freeze-tests`, `set-reviewed`, `branches`, le hook de fin de tour). Une lecture périmée servie par le cache y ferait échouer un test.
- Le harnais de TEC-83 (`test/helpers-cli.mjs`) appelle `main` plusieurs fois dans un même processus : un cache qui survivrait d'une commande à l'autre y serait détecté (AC-4).
- À ajouter avant le code : les tests du module unique et de son cache (AC-2 à AC-4), et le test d'architecture de l'AC-1.

## 5. Stratégie
<!-- Étapes petites et réversibles, chacune fusionnable seule.
Question si manquant : peut-on découper pour que chaque étape soit fusionnable seule ? -->
1. Mesurer : `measure:tests` compte de nouveau les `git` de la CLI, par exemple quand le module unique les signale. Référence consignée dans `decisions.md` avant tout changement.
2. Faire passer tous les lancements de `git` de la CLI par un seul module, sans cache. Le comportement est inchangé et la mesure reste identique.
3. Ajouter le cache des lectures, vidé à chaque `main`, après chaque écriture et après chaque contrôle. Chaque lancement se déclare lecture ou écriture ; un lancement non déclaré compte comme une écriture, par prudence.
4. Mesurer de nouveau et consigner le gain.

## 6. Risques
<!-- Ce qui peut casser, impact données, performance, migration. Optionnel. -->
- Lecture périmée : une écriture non reconnue comme telle (par exemple `write-tree` avec un `GIT_INDEX_FILE` temporaire, ou une commande de contrôle qui reformate des fichiers) laisserait servir une valeur fausse. Parade : écriture par défaut, et cache vidé après tout contrôle lancé.
- Fuite entre commandes : depuis TEC-83, les tests appellent `main` plusieurs fois dans le même processus. Parade : vidage au début de `main`, vérifié par l'AC-4.
- Gain plus faible qu'espéré : sur les hooks, les relectures ne sont plus que 2 lancements sur 8 à 10. L'essentiel du gain est attendu dans la suite, mais les 14 400 `git` des utilitaires de test n'en profitent pas. Les réduire (dépôts modèles copiés plutôt que construits commit par commit, `TEC-75/F1`) est un chantier distinct, à décider.
- Cible de l'AC-9 d'EPIC-55 (au plus 18 500 `git` sur la suite) : elle n'est plus atteignable par ce chantier seul, la suite ayant presque doublé depuis la référence. EPIC-55 est à amender (nouvelle référence, ou cible relative).

## 7. Critère de fin
<!-- Quand s'arrête-t-on ? Qu'est-ce qui est volontairement laissé en l'état ?
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné les modules de `plugins/atelier/lib/`, quand un test d'architecture cherche les lancements de `git` (`execFileSync`, `spawnSync`, `execSync` ou `spawn` de `git`), alors il n'en trouve que dans le module unique.
- AC-2 : Étant donné une commande de la CLI qui fait deux fois la même lecture git (mêmes arguments, même dossier, même entrée) sans écriture git ni contrôle lancé entre les deux, quand elle s'exécute, alors `git` n'est lancé qu'une fois pour cette lecture, et la seconde lecture rend le même résultat, sortie comme erreur.
- AC-3 : Étant donné une commande qui lit une valeur, fait une écriture git (ou un lancement non déclaré comme lecture, ou lance un contrôle), puis relit la même valeur, quand elle s'exécute, alors la relecture relance `git` et rend la valeur à jour.
- AC-4 : Étant donné deux appels de `main` dans le même processus, quand le second fait une lecture déjà faite par le premier, alors il relance `git`.
- AC-5 : Étant donné `npm run measure:tests`, quand il s'exécute, alors il compte à part les `git` lancés par la CLI et ceux des tests, comme avant TEC-83.
- AC-6 : Étant donné la suite, quand le chantier est livré, alors `npm test` passe sans qu'aucun test existant ait été modifié hors des utilitaires de mesure ; vérifié en CI.
- AC-7 : Étant donné la référence consignée à l'étape 1 de la stratégie, quand le chantier est livré, alors les `git` de la CLI sur la suite, et ceux de `status --band`, `hook-session-start` et `hook-gate` sur un chantier enfant d'EPIC, sont mesurés de nouveau, et les chiffres et leurs conditions sont consignés dans le bilan ; vérifié par la mesure.

Laissé en l'état : les `git` des utilitaires de test, ce que lit chaque commande (aucune lecture n'est retirée, seules les relectures le sont), et les commandes déjà économes.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
