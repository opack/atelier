# Revue : FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : eb985d6
- Base : b057d8d (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Règle « compagnon dans l'arbre » écrite trois fois, dont une sensible à la casse | `lib/cli/companion-roots.mjs:139`, `lib/companion.mjs:159`, `lib/cli/companion.mjs:48` | corrigé (6cc6272) : fonction pure `insideTree` dans `lib/companion.mjs`, à côté d'`isWithin` (dans `lib/companion-place.mjs`, elle créerait un cycle d'import), appelée aux trois endroits ; choix de Didier |
| RD2. Quatre commits de la branche portent l'ID du parent EPIC-14 (546be28, ea28d52, 76e429c, d8d6b71) | historique de la branche | exception acceptée (Didier, 2026-12-10) : ils modifient les documents d'EPIC-14 (amendement du cadre, lot 7), l'ID du parent est juste ; réécrire l'historique changerait le gel 813dd71. Suite au bilan : `check-commits` accepte un commit de documents qui porte l'ID du parent (`rel_parent`) |

- Informations :
  - La tranche 1 accepte encore `<projet>/.atelier` lui-même quand il est exclu : refusé en tranche 2 (AC-2), ne pas fusionner avant.
  - Un chemin qui passe par un lien fait échouer `git check-ignore` (« non ignoré ») et le conseil d'exclusion n'y peut rien : liens refusés en tranche 2.
  - Une négation dans un `.gitignore` versionné l'emporte sur `info/exclude` : rattrapée par le second jugement de `prepare` (tranche 5).
  - Le refus de `register` écrit `Le compagnon <chemin>` sans parenthèses, le message voisin `Le compagnon (<chemin>)` : à harmoniser avec la reprise de « ni dans son arbre » avant la clôture.
  - Aucun test ne couvre l'exclusion par `core.excludesFile` ; aucun AC ne l'exige.
  - ADR 0039 à accepter par `/atelier:adr` avant la clôture.
- Bilan de la revue : aucun bloquant ; RD1 corrigé, RD2 en exception acceptée ; relance sur le diff de la correction.

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 2f2896e
- Base : b057d8d (merge-base avec main), diff relu : eb985d6..2f2896e
- Corrections depuis la revue 1 : 6cc6272

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD1 corrigé aux trois endroits ; seule la collecte change de comportement (racine écrite dans une autre casse, sur un système de fichiers qui l'ignore, n'est plus comptée « dans l'arbre »), comme attendu.
- Bilan de la revue : aucun point ; tranche prête à valider.

## Revue 1 : tranche 2 : 2026-12-11
- Commit revu : e32d7c4
- Base : 8e310a5 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Un git de plus à chaque commande et hook dans un worktree lié, contre la ligne Performance de la spec | `lib/cli/companion-place.mjs:94` | corrigé (17418e9) : `bare` lu par git seulement quand `mainCopyOf` le demande ; choix de Didier |
| RD4. Le refus d'un compagnon atteint par un lien de l'arbre vers l'extérieur n'est tracé nulle part | `decisions.md`, `lib/companion-place.mjs:29-34` | corrigé (fc88f32) : conséquence assumée écrite dans decisions.md, limite du site notée au plan pour la tranche 7 ; §6 non amendé ; choix de Didier |
| RD5. Tests des emplacements interdits rangés par étape du chantier, sur deux fichiers, avec des utilitaires en double | `test/companion-tree.test.mjs:9-40, 146-151`, `test/companion-tree-places.test.mjs:10-12, 169` | corrigé (d87a8f5), reporté de la tranche 2 : rangement par comportement fait à la réouverture des tests de la tranche 3, assertions identiques ; choix de Didier |

- Informations :
  - `throughLink === null` (`lib/companion-place.mjs:59`) n'est atteint que par le test pur : la CLI rend toujours un booléen.
  - `ignoresCase` et `gitText` vivent dans `lib/cli/companion-place.mjs` pour éviter un cycle ; `companion-roots.mjs` les réexporte.
  - `ignoredByGit` est exporté sans usage externe : attendu par `prepare` (tranche 5).
  - `placementOf` tourne avant que `decideRoots` refuse un chemin relatif ou des alias divergents : quelques git inutiles dans ces seuls cas d'erreur.
  - Depuis un worktree lié, « un dossier qui contient la copie principale » n'a pas de test propre ; même branche que « la copie principale », testée.
  - Les tests à liens et la casse en CLI ne sont vérifiés que par la CI Windows ; macOS hors matrice, sa casse n'est couverte que par le test pur.
- Bilan de la revue : aucun bloquant ; RD3 et RD4 corrigés, RD5 reporté à la tranche 3 ; relance sur le diff des corrections.

## Revue 2 : tranche 2 : 2026-12-11
- Commit revu : 47c89a4
- Base : 8e310a5 (slice_base), diff relu : e32d7c4..47c89a4
- Corrections depuis la revue 1 : 17418e9, fc88f32

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD3 corrigé sans changement de comportement : le layout n'est jamais copié ni sérialisé, seul `mainCopyOf` lit `bare` ; une erreur de git donne `false` comme avant, mémoïsé ; une résolution dans un worktree lié coûte un seul git.
  - RD4 tracé (decisions.md, plan.md tranche 7) ; RD5 reporté à la tranche 3 (decisions.md, plan.md).
- Bilan de la revue : aucun point ; tranche prête à valider.

## Revue 1 : tranche 3 : 2026-12-12
- Commit revu : 9a9dfd3
- Base : 002e75f (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Règle « chemin d'un document du chantier relatif au projet, null en mode compagnon » recopiée quatre fois sans fonction pure ni test | `lib/cli/conventions.mjs:80`, `lib/cli/slices.mjs:62`, `lib/cli/close.mjs:53`, `lib/cli/follow-ups.mjs:105` | corrigé (937a8f3) : fonction pure `projectDocumentPath` (`lib/common.mjs`), test ajouté 8d5e22a (tests rouverts bfdc771, regelés 5693543) ; correction directe, commit validé par Didier |
| RD7. `companion-tree-code.test.mjs` regroupe des tests de cinq domaines | `test/companion-tree-code.test.mjs:39-153` | corrigé (abb8e03), reporté de la tranche 3 : rangement par domaine, à l'identique, à l'écriture des tests de la tranche 4 (decisions.md, plan.md) ; choix de Didier |

- Informations :
  - RD5 (reporté de la tranche 2) réglé : cellule de la revue 1 de la tranche 2 réécrite.
  - `close.mjs:53` : `spikeDeliveryProblems` ignorait déjà `workItemDirectory` en mode compagnon ; changement sans effet, cohérent avec les autres.
  - Garde : l'ordre des racines ne libère pas `.atelier/**` hors du compagnon (tests positifs et négatifs) ; `notes/companion` testé partout.
  - `companion-tree-places.test.mjs` fait 390 lignes : le prochain ajout demandera une scission.
  - `project()` et `KEY` encore définis dans `companion-tree.test.mjs` et `companion-tree-places.test.mjs`.
  - AC-5 sans test sur un ADR accepté dans un compagnon rangé dans le projet.
  - `review-measures` absente du `bin/atelier` de la branche (mesure faite avec le plugin de main : `size` nul partout).
  - ADR 0039 à accepter par `/atelier:adr` avant la clôture.
- Bilan de la revue : aucun bloquant ; RD5 réglé, RD6 corrigé, RD7 reporté à la tranche 4 ; relance sur le diff des corrections.

## Revue 2 : tranche 3 : 2026-12-12
- Commit revu : e871abc
- Base : 002e75f (slice_base), diff relu : 9a9dfd3..e871abc
- Corrections depuis la revue 1 : bfdc771, 8d5e22a, 5693543, 937a8f3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD6 corrigé sans changement de comportement : même expression déplacée dans `projectDocumentPath`, plus aucun ternaire recopié dans `lib/` ; ordre réouverture, test, gel, code respecté.
  - RD7 reporté à la tranche 4, tracé dans plan.md et decisions.md ; RD5 réglé.
- Bilan de la revue : aucun point ; tranche prête à valider.

## Revue 1 : tranche 4 : 2026-12-13
- Commit revu : 26344fd
- Base : ad859b4 (slice_base) ; fusion de main feb0663 relue pour la seule résolution des conflits

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. `setup` exclut encore `.claude/settings.local.json` pour un compagnon de l'arbre, alors qu'atelier n'y écrit plus, et l'annonce même si le fichier n'existe pas | `lib/cli/companion.mjs:137` | corrigé (ffcf6f7) : sans fichier, ni exclusion ni annonce ; un fichier présent non suivi reste exclu (option « B réduite », choix de Didier, la B complète modifiait une assertion figée d’AC-7) ; test ajouté 099a603 (tests rouverts c50167f, regelés 1a9ba59) |

- Informations :
  - RD7 (reporté de la tranche 3) réglé par abb8e03 : les 130 lignes retirées de `companion-tree-code.test.mjs` se retrouvent à l'identique dans `stop-hook`, `review-companion`, `checks`, `conventions-companion`, `follow-ups-companion` et `helpers-companion.mjs` ; cellule de la revue 1 de la tranche 3 réécrite.
  - Restes du rangement : imports inutilisés dans `companion-tree-code.test.mjs` (choix de decisions.md), `PLACES` défini dans `helpers-companion.mjs` et `write-guard-companion-tree.test.mjs`, ligne vide avant le `})` final dans trois fichiers.
  - `inTree` (plan) et `nested` (code) : tracé dans decisions.md ; la ligne de risque du plan cite encore `inTree`.
  - `hookSessionStart` calcule `companionInTree(roots)` deux fois (négligeable).
  - Branches `nested` de `copyState` et `copyNotice` testées en CLI seulement, comme pour FEAT-52.
  - `skills/init/SKILL.md` et `site/reference/commandes.md` décrivent l'ancien `setup` : tranche 7 (AC-10, AC-11).
  - Fusion feb0663 : import de `slices.mjs` = union des deux côtés, plan d'EPIC-14 pris de main, rien de perdu.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : aucun bloquant ; RD7 réglé, RD8 corrigé ; relance sur le diff de la correction.

## Revue 2 : tranche 4 : 2026-12-13
- Commit revu : 68a16ef
- Base : ad859b4 (slice_base), diff relu : 26344fd..68a16ef
- Corrections depuis la revue 1 : c50167f, 099a603, 1a9ba59, ffcf6f7, 0d315f3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD8 réglé selon « B réduite » ; `copyConfigured` ne dépend pas de l'exclusion des réglages locaux (aucune régression du démarrage).
  - L'entrée de réouverture de la spec dit « choix B » ; decisions.md et review.md donnent le choix exact (« B réduite »).
  - `!(nested && !existsSync(settingsPath))` se lirait mieux `(!nested || existsSync(settingsPath))` (lisibilité seule).
  - `skills/init/SKILL.md:129`, `site/projet/compagnon.md:59`, `site/reference/commandes.md:80` décrivent l'exclusion des réglages locaux sans ce cas : à reprendre en tranche 7 (AC-10).
- Bilan de la revue : aucun point ; tranche prête à valider.

## Revue 1 : tranche 5 : 2026-12-13
- Commit revu : 74a6fb9
- Base : 68a16ef (slice_base) ; fusion de main 3de7a6c sans résolution de conflit (remerge-diff vide)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. L'ordre de `prepare` (juger, poser, rejuger, créer le dossier) contredit le §2 de la spec (« créer le dossier, juger, poser, rejuger ») | `spec.md:45`, `lib/cli/companion-prepare.mjs:110-135` | spec amendée (72942d2) : ordre du code décrit (option A, choix de Didier) |
| RD10. `create` ne juge que l'exclusion, pas les autres emplacements interdits (ex. `<projet>/.atelier` lui-même) ni la copie principale | `lib/cli/companion-create.mjs:31-48` | corrigé (cfcfc04) : `create` applique `placementOf` contre la copie principale, spec amendée 72942d2, tests ajoutés d50cd88 et 4b24e4d (OD24, OD25) ; option A, choix de Didier |
| RD11. Sujet du commit initial de `create` (« chore: initialise le compagnon atelier ») différent de celui de la skill init (`chore(atelier): install atelier`) | `lib/cli/companion-create.mjs:15` | corrigé (5a8bdf7) : sujet `chore(atelier): install atelier` (option A, choix de Didier) |
| RD12. Tests de la tranche rangés par point de contrôle (describe OD15-OD19), imports en double, scénario `[x]` doublé | `test/companion-prepare.test.mjs`, `test/companion-create.test.mjs` | corrigé (8d32806), reporté de la tranche 5 : rangement à l'identique (describe par comportement, imports fusionnés) ; doublon `[x]` fusionné 1a6db3c (D3, choix de Didier) |
| RD13. Nettoyage de `create` sans `maxRetries` (verrous Windows), contre le risque noté au plan | `lib/cli/companion-create.mjs:28` | corrigé (01feba2) |
| RD14. `skeletonFolders` prend une clé à `null` pour absente, alors que `resolveConfig` garde `null` | `lib/companion.mjs:278` | corrigé (01feba2) ; test ajouté d50cd88 |
| RD15. Emplacement par défaut `.atelier/companion` écrit en dur à deux endroits | `lib/cli/companion-prepare.mjs:96`, `lib/cli/companion-place.mjs:156` | corrigé (01feba2) : `defaultCompanionPlace` dans `lib/companion-place.mjs` |
| RD16. Le message d'échec annonce le retrait d'une ligne d'exclusion qui n'avait pas été posée (ligne déjà présente) | `lib/cli/companion-prepare.mjs:78, 133` | corrigé (01feba2) : `layExclusion` rend `laid` |

- Informations :
  - Un emplacement de l'arbre avec `[`, `*`, `?` ou `\` est refusé même si `info/exclude` le couvre déjà : refus plus large que nécessaire, rare.
  - `create` passe à `git add` des chemins sans le préfixe `./` d'OD2 : un `workItemsDir` commençant par `:` serait lu comme pathspec magique (échec bruyant, dossier vidé).
  - `create` accepte l'emplacement quand `rev-parse --show-toplevel` échoue, au lieu du refus d'OD3 ; sans effet réel (`git init` échouerait ensuite).
  - `prepare` ne dit pas s'il a posé une ligne dans `info/exclude` : la skill ne pourra pas le relayer en tranche 7.
  - `ignoresCase` importé de `companion-place.mjs` dans `create` et de `companion-roots.mjs` dans `prepare`.
  - `create` lance deux fois `rev-parse --show-toplevel` (négligeable).
  - Deux `runGit` aux contrats différents (`companion-create.mjs`, `commit-docs.mjs`) : à unifier en tranche 6, comme prévu dans decisions.md.
  - `CLAUDE.md` (ADR 0033) cite les commandes qui lisent l'entrée standard : `companion create` en fait désormais partie.
  - `site/reference/commandes.md` ne décrit pas encore `prepare` ni `create` : tranche 7 (AC-11).
  - L'ADR 0039 est à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : aucun bloquant ; RD9 spec amendée, RD10, RD11, RD13 à RD16 corrigés, RD12 reporté à la tranche 6 ; relance sur le diff des corrections.

## Revue 2 : tranche 5 : 2026-12-14
- Commit revu : 9b2b571
- Base : 68a16ef (slice_base), diff relu : 74a6fb9..9b2b571
- Corrections depuis la revue 1 : 01feba2, 5a8bdf7, 72942d2, d50cd88, 4b24e4d, cfcfc04

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le renvoi à `prepare` pose une condition toujours vraie et promet que `prepare` rend l'emplacement ignoré | `lib/cli/companion-create.mjs:50` | corrigé (17bca23) : « Lance d'abord `atelier companion prepare <emplacement>`, qui pose l'exclusion. » |
| RD18. AC-12 ne dit pas le refus des emplacements que la préparation refuserait, vérifié par les tests étiquetés AC-12 ; la parenthèse du §2 donne une mauvaise cause à l'échec du second jugement | `spec.md:45`, `spec.md:110` | spec amendée (d7018dd) : option A, choix de Didier |

- Informations :
  - RD10 corrigé : refus avant toute écriture, depuis la copie principale comme depuis un worktree lié ; aucune régression sur le chemin de la skill.
  - RD14 : le correctif (01feba2) précède son test (d50cd88) ; RD13 et RD16 sans test (échec de `mkdir` difficile à provoquer).
  - `create` accepte encore une place quand `rev-parse --show-toplevel` échoue pour une autre raison que « hors dépôt » (decisions.md) ; `git init` échouerait ensuite.
  - Imports en double ajoutés dans `companion-create.test.mjs` (`worktreeOf`, `symlinkSync`) : couverts par RD12, reporté à la tranche 6.
  - Sur un refus, `create` lance un `ls-files` de plus pour le renvoi à `prepare` : négligeable.
  - L'ADR 0039 est à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : aucun bloquant ; RD17 corrigé, RD18 spec amendée ; tranche prête à valider.

## Revue 1 : tranche 6 : 2026-12-14
- Commit revu : 9b3db18
- Base : 425ed15 (slice_base) ; code de main (fusion d2d5a9e) non relu ligne à ligne, résolution du conflit relue

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. La règle de `remoteEnv` (ordre ssh, `BatchMode`, bornes d'OD30) n'est pas une fonction pure de `lib/remote.mjs`, et OD30 et OD33 n'ont aucun test | `lib/cli/common.mjs:70-88`, `lib/cli/commit-docs.mjs:46` | corrigé (2d47240) : fonction pure `remoteEnvironment` de `lib/remote.mjs`, tests ajoutés 0f5e15a (dont OD30 et OD33) ; option A, choix de Didier |
| RD20. `maskedAddress` rangé dans le module des emplacements, alors qu'il relève des adresses distantes | `lib/companion-place.mjs:85-92` | corrigé (2d47240) : déplacé dans `lib/remote.mjs`, tests 0f5e15a ; option C, choix de Didier |
| RD21. Tests du clonage encore rangés en partie par point de contrôle (`companion-clone-arguments.test.mjs`), imports inutilisés, `preparedProject` en double | `test/companion-clone*.test.mjs`, `test/companion-create.test.mjs`, `test/helpers-clone.mjs` | corrigé (c9d0ada), reporté de la tranche 6 : rangement à l'identique par comportement à la réouverture des tests de la tranche 7, ligne du plan (option B, choix de Didier) |

- Informations :
  - RD12 réglé (8d32806, D3 1a6db3c) ; D2 vérifiée : `commandClone` passe `CLONE_LIMIT_MS` (`lib/cli/companion-create.mjs:159`).
  - Fusion d2d5a9e correcte : les deux blocs gardés, rien de perdu ni de doublé ; f37780b n'ajoute qu'une ligne `writeReview` à deux tests AC-6 (FEAT-109).
  - En-tête de `lib/cli/companion-create.mjs:1-3` ne décrit que la création.
  - L'avertissement d'un push échoué de `commit-docs` (`lib/cli/commit-docs.mjs:50`) affiche le stderr de git sans `maskedAddress` ; git anonymise d'ordinaire ses URL.
  - `askpassRecorder` (`#!/bin/sh`) sous Windows : à regarder sur la CI Windows.
  - Le plan annonçait les tests du clonage dans `companion-create.test.mjs` ; ils sont dans `companion-clone*.test.mjs`.
  - L'ADR 0039 est à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : aucun bloquant ; RD12 réglé ; RD19 à RD21 soumis à Didier.

## Revue 2 : tranche 6 : 2026-12-14
- Commit revu : 098689a
- Base : 425ed15 (slice_base), diff relu : 9b3db18..098689a
- Corrections depuis la revue 1 : 0f5e15a, 2d47240, f3e17f8, 098689a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD19 et RD20 corrigés, comportement de `remoteEnv` inchangé cas par cas ; OD30 et OD33 couverts de bout en bout ; RD21 au plan de la tranche 7.
  - `test/remote.test.mjs:196-197` : ligne vide manquante entre deux `it` ; les tests de `maskedAddress` restent dans `companion-clone.test.mjs` : à ranger avec RD21 en tranche 7.
  - `NO_PROMPT_ENV` reste exporté alors qu'il ne sert que dans `lib/remote.mjs`.
  - L'ADR 0039 est à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : aucun bloquant ; RD19 et RD20 corrigés ; tranche prête à valider.

## Revue 1 : tranche 7 : 2026-12-15
- Commit revu : da6a8c0
- Base : eb4e806 (slice_base), diff relu : 19e65d8..da6a8c0 (sans la fusion de main 19e65d8)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. La référence dit encore que `.atelier/` est protégé dans son ensemble, sans exception pour un compagnon rangé dessous (AC-11) | `site/reference/configuration.md:267-269` | corrigé (30c4650) : phrase d'exception pour un compagnon rangé sous `.atelier/` (choix de Didier) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. La ligne `create` renvoie à une limite sous un titre qui n'existe plus et omet le refus de `workItemsDir`/`adrDir` hors du compagnon | `site/reference/commandes.md:86` | corrigé (2537ed9) |
| RD23. « Adresse masquée » : seuls les identifiants sont masqués, l'adresse figure dans le `git clone` manuel | `skills/init/SKILL.md:132`, `site/reference/commandes.md:87` | corrigé (2537ed9) |
| RD24. Quand `prepare` pose l'exclusion : formule imprécise dans la skill et sur le site | `skills/init/SKILL.md:92`, `site/projet/compagnon.md:55` | corrigé (2537ed9) |
| RD25. La marche de déplacement oublie que `setup` ajoute encore le compagnon dans un worktree lié | `site/projet/compagnon.md:120-121` | corrigé (2537ed9) |
| RD26. « Atelier » avec majuscule sur le site, nom interne `nested` dans la skill | `site/projet/compagnon.md:21,115`, `skills/init/SKILL.md:139` | corrigé (2537ed9) |
| RD27. « Jusqu'à un nouveau `/atelier:init` » est faux pour un compagnon dans l'arbre : init ne relance pas `setup` quand la copie est configurée | `site/projet/compagnon.md:62` | corrigé (30c4650) : « jusqu'à un `atelier companion setup` » (option A, choix de Didier) |

- Informations :
  - RD21 réglé à l'identique (c9d0ada) : tests ssh dans `companion-clone-ssh.test.mjs`, adresse et emplacement interdit dans `companion-clone.test.mjs`, `maskedAddress` dans `remote.test.mjs`, `preparedProject` partagé, seuls les imports inutilisés et les en-têtes changent.
  - Skill et site justes, comparés au code, sur les refus de `prepare`, les deux souplesses de `create` et `clone`, le dossier laissé vide, `setup` dans l'arbre, `register` et le sous-module.
  - Pas de tutoiement sur le site ; aucun nom de personne réelle hors des documents du chantier.
  - `test/helpers-companion.mjs:214` : `preparedProject` exporté à part de la liste `export { … }` (style).
  - L'ADR 0039 (remplace 0016) est à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : RB1 et RD27 corrigés en texte seul (choix de Didier) ; RD22 à RD26 corrigés directement (supervision light).

## Revue 2 : tranche 7 : 2026-12-15
- Commit revu : fb034a4
- Base : eb4e806 (slice_base), diff relu : da6a8c0..fb034a4
- Corrections depuis la revue 1 : 2537ed9, 30c4650

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RB1 et RD22 à RD27 réglés, texte conforme au code (`decideWrite`, `skeletonFolders`, `maskedAddress`, `excludedOutsideProject`, `copyState`, `setup`).
  - `skills/init/SKILL.md:122` ne liste pas le refus d'un `workItemsDir`/`adrDir` hors du compagnon par `create` ; impact faible, la skill écrit elle-même la configuration en C3.
  - L'ADR 0039 est à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
- Bilan de la revue : aucun point ; tranche prête à valider.

## Revue 1 : chantier : 2026-12-15
- Commit revu : 607b1ad
- Base : ebdc3ce (base de fusion avec origin/main), diff relu : ebdc3ce..607b1ad

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. Le refus d'un compagnon égal au projet ou qui le contient dit encore « ni dans son arbre » (règle de l'ADR 0016) | `plugins/atelier/lib/companion-place.mjs:59` | spec amendée (d608138, AC-2, choix A de Didier), corrigé (3514fb4) |
| RD29. Deux consignes de skills restées sur l'ancienne règle (ADR 0016 cité, chemin complet « hors du projet ») | `plugins/atelier/skills/init/SKILL.md:90`, `plugins/atelier/skills/follow-ups/SKILL.md:50` | corrigé (354c7b6) |
| RD30. Duplications entre tranches : phrase de nettoyage de `create`/`clone`, règle du pathspec dans `prepare` | `plugins/atelier/lib/cli/companion-create.mjs:91`, `plugins/atelier/lib/cli/companion-prepare.mjs:22` | corrigé (2f664d4) |
| RD31. Build du site (AC-11) et mesure de performance (§6) exigés par la spec, non tracés | `spec.md:115` | corrigé (354c7b6) : build du site réussi, mesure consignée dans `decisions.md` |
| RD32. La skill juge elle-même si l'emplacement est dans l'arbre du projet ; `prepare` ne le dit pas (ADR 0026) | `plugins/atelier/skills/init/SKILL.md` (C3), `plugins/atelier/lib/cli/companion-prepare.mjs:143` | reporté : suite au bilan (choix B de Didier) : `prepare` dit si l'emplacement est dans l'arbre et s'il a posé une exclusion, la skill s'y fie |

- Informations :
  - `skills/init/SKILL.md:122` ne liste pas le refus par `create` d'un `workItemsDir` ou `adrDir` hors du compagnon : C3 impose des chemins relatifs, refus bruyant et clair.
  - L'ADR 0039 est cohérent avec le code livré ; à accepter par `/atelier:adr` avant la clôture, puis vérifier que 0016 passe dans `superseded/`.
  - AC-1 à AC-10 et AC-12 couverts par des tests verts ; AC-11 vérifié en revue.
  - `test/companion-tree-code.test.mjs` garde une douzaine d'imports inutilisés (reste de RD7), à nettoyer à une prochaine réouverture.
  - Fichiers au seuil : `lib/common.mjs` 400 lignes, `test/commit-docs.test.mjs` 397, `test/companion-tree-places.test.mjs` 390.
  - `ignoresCase` défini dans `lib/cli/companion-place.mjs` et ré-exporté par `companion-roots.mjs`.
  - En compagnon, deux `rev-parse` par hook (`repositoryRoots`, `repositoryLayout`) qu'on pourrait fusionner.
  - `layExclusion` (prepare) recopie la lecture/écriture d'`info/exclude` d'`excludeLine` ; réutilisation impossible sans déplacer `excludeFilePath`/`excludeLine` (cycle d'import).
  - Liste des fichiers de `plan.md` datée ; chaque écart est consigné dans `decisions.md`.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.

## Revue 2 : chantier : 2026-12-15
- Commit revu : 0d7c38d
- Base : ebdc3ce (base de fusion avec origin/main), diff relu : 607b1ad..0d7c38d
- Corrections depuis la revue 1 : 2f664d4, 354c7b6, d608138, 3514fb4, b7655be, 0d7c38d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD33. La clause amendée d'AC-2 n'a pas de test, et le test d'AC-2 s'appelle encore « avec le message actuel » | `plugins/atelier/test/companion-tree-places.test.mjs:85` | test ajouté (c69c7a0, choix A de Didier) |

- Informations :
  - RD30 sans changement de comportement : `pathspec` n'ajoute aucun caractère de motif, entrée de `check-ignore` identique, `emptiedPlace` même phrase.
  - RD28 : le message tient AC-2 amendé ; RD29, RD31, RD32 consignés conformément aux choix.
  - L'ADR 0039 reste à accepter par `/atelier:adr` avant la clôture.
  - Commits hors convention : 546be28, ea28d52, 76e429c, d8d6b71, couverts par l'exception RD2.
