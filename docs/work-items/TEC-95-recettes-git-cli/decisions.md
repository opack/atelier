# Décisions : TEC-95 Sortir les recettes git des skills vers la CLI

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : chantier scindé, ancienne tranche 1 seule
- Contexte : la liste des tests nouveaux doit arriver dans `main` avant les lots d'EPIC-55 et d'EPIC-68 qui s'appuient dessus sans relecture humaine.
- Écarté : un seul TEC en trois tranches, parce qu'une seule PR ferait attendre la tranche utile derrière les doublons prose / code et les mesures du reviewer.
- Conséquence : TEC-96 (rattaché à EPIC-61, dépend de TEC-95) reprend les doublons et les mesures du reviewer.

## 2026-12-07 : une commande dédiée plutôt qu'un champ de `status --json`
- Contexte : RD18 de FEAT-74 visait `workItem.testsStart` ; calculer la liste dans `status` ralentirait le bandeau et les hooks.
- Écarté : un champ de `status --json`, pour cette raison.
- Conséquence : `atelier new-tests --json` rend `testsStart` ; `status` et le bandeau ne changent pas.

## 2026-12-07 : nouvel ADR plutôt qu'un amendement de l'ADR 0002
- Contexte : un ADR accepté ne se modifie pas, un nouveau le remplace (`site/projet/pret-pour-ia.md`).
- Écarté : un « amendement proposé » dans l'ADR 0002, parce que le statut du texte en vigueur deviendrait illisible.
- Conséquence : le nouvel ADR remplace la seule phrase « Le déroulé (…) reste dans les skills » ; l'ADR 0002 reçoit « Portée modifiée par ».

## 2026-12-08 : plan en six tranches, deux domaines purs et une commande
- Contexte : conception par le planner, validée par l'utilisateur.
- Écarté : tout ranger dans le domaine `tdd`, parce que `lib/tdd.mjs` (288 lignes) et `lib/cli/tdd.mjs` (240) dépasseraient 400 lignes ; un mode texte de la commande, parce que la skill est son seul consommateur.
- Conséquence : `lib/test-names.mjs`, `lib/new-tests.mjs`, `lib/cli/new-tests.mjs` ; tranches 1 à 4 en TDD, 5 (prose) et 6 (inventaire, ADR) sans TDD, vérifiées en revue.

## 2026-12-08 : la lecture des noms en tranche 1
- Contexte : `test/architecture.test.mjs` doit perdre sa `testNames` ; c'est un fichier de test figé.
- Écarté : une tranche ultérieure, parce que retirer des lignes d'un test figé y demanderait une réouverture ; en tranche 1, sans `slice_base`, le gel ne vérifie pas les lignes retirées.
- Conséquence : la tranche 1 livre la lecture lexicale et l'import par `architecture.test.mjs`.

## 2026-12-08 : la base du merge-base est celle de `baseRefOf`
- Contexte : la prose de `write-tests` renvoyait au §2 de `/atelier:review` ; le code a déjà sa règle (`baseRefOf`, partagée par `set-reviewed` et `check-commits`).
- Écarté : recoder la règle de `review` §2, parce qu'elle ferait une troisième source de vérité.
- Conséquence : deux écarts avec la prose, à reprendre dans la comparaison d'AC-6 : sans `origin/HEAD`, repli sur `origin/main` puis `main` au lieu d'un arrêt ; préférence pour la branche distante au lieu de la locale.

## 2026-12-08 : imports renommés de `node:test`, fichiers non JS, imbrication, absence de chantier
- Contexte : manques relevés par le planner (risque d'import renommé, points C, D, E).
- Conséquence :
  - un import de `node:test` autre que `describe`, `it`, `test` (renommé, espace de noms) met le fichier à relire en entier (tranche 1) ;
  - un fichier de `testPaths` qui n'est pas du JS (JSON, `.snap`), modifié, part en entier au relecteur : bruit accepté, côté sûr ;
  - « imbrication non établie » : tout bloc englobant une déclaration qui n'est pas le corps d'un `describe` (fonction, `for`, `if`) ;
  - sans chantier actif ni spec signée, la commande sort comme les autres (`requireActiveWorkItem`, texte, code 1), pas en JSON : la skill a déjà lu `atelier status`.
