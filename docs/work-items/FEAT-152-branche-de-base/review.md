# Revue : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Le motif est court : quand le choix a son entrée dans `decisions.md`, le raisonnement y reste et la cellule y renvoie en une ligne. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-30
- Commit revu : 202ce4f78173c77b188256869181df5b756a01d8
- Base : origin/main (base de fusion 43cfdd2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Une valeur inconnue d'`epic_delivery` est lue en silence comme `by_lot` | `plugins/atelier/lib/header.mjs`, `lib/integration.mjs`, `lib/check-merge.mjs` | corrigé (176394c), tests e175ef2 ; choix dans `decisions.md` |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `INTEGRATION_FIELD` ne dit plus ce qu'il désigne | `plugins/atelier/lib/integration.mjs` | corrigé (176394c) |
| RD2. Dans `checkMergeRefusal`, `unreadable` contient un message de refus | `plugins/atelier/lib/check-merge.mjs` | corrigé (176394c) |
| RD3. Une ligne d'en-tête mal formée (`clé : valeur`, ligne indentée) échappe au contrôle des clés | `plugins/atelier/lib/common.mjs`, `parseFrontMatter` | reporté (suite au bilan, `FIX` à ouvrir, décidé par l'utilisateur : défaut antérieur au chantier, dans un lecteur que toute la CLI utilise) |

- Informations :
  - Le site garde l'ancien format, comme prévu, jusqu'à la tranche 8 : `site/fondations/types.md`, `site/fondations/chantier.md`, `site/agent/autopilot.md`, `site/reference/configuration.md` (règles 5 et 9 de la garde, causes d'un chantier illisible).
  - Des commentaires de `lib/`, `types/` et `test/` citent encore les ADR 0028, 0029, 0041, 0045 et 0050, remplacés sur cette branche ; le plan ne prévoit pas leur mise à jour.
  - `KNOWN_KEYS` recopie les champs de `COMMAND_SPEC_FIELDS` ; un test signale un oubli.
  - `lotWarningFor` et `citedFollowUps` lisent encore le plan ou le bilan d'un chantier à clé inconnue ; au pire, un avertissement superflu ou une suite citée à tort.
  - Quand plusieurs specs sont fautives, le message de `check-merge` reste au singulier.
  - `integration.test.mjs` et `integration-close.test.mjs` importent `./helpers.mjs` sur plusieurs lignes ; tests figés.
- Bilan de la revue : AC-10 (`epic_delivery`), AC-15, AC-16, AC-23 (lecture) et AC-24 couverts ; un bloquant corrigé, un point reporté.

## Revue 2 : tranche 1 : 2026-12-30
- Commit revu : 6222e1c828c53c57dc3eb99595ffab036e28bfbe
- Base : origin/main (base de fusion 43cfdd2)
- Corrections depuis la revue 1 : e175ef2, 176394c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La base des enfants d'un EPIC illisible reste `main` sans avertissement, pour une valeur comme pour une clé inconnue : tranche 2.
  - Un EPIC illisible jamais rattaché par `atelier use` n'est pas retrouvé par son `branch:` : sur sa branche, `status` et `close-check` disent « Aucun chantier actif » sans citer la spec ; `list` la signale. Code inchangé.
  - Une valeur non admise a deux formulations : `headerProblemMessage` et `integrationOptionProblems`, que `status --json` rend dans `specProblems`.
  - `headerProblemMessage` traite toute clé connue autre que `language` et `epic_delivery` comme `slice` : à revoir si `branch_base` reçoit un contrôle de valeur (tranche 2 ou 4).
- Bilan de la revue : RB1, RD1 et RD2 réglés, aucun point nouveau.
- Validée par : utilisateur (supervision light, mais 2 point(s) attendent l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-31
- Commit revu : 744168686504656024e72a9b657fe26ee68a3c26
- Base : 1c353d46c7c63ae1045cbeb06af5f8fa20db5b15 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. `list --ready` dit « Prêts : aucun » quand des chantiers ne sont pas jugés et qu'un brouillon existe | `plugins/atelier/lib/ready.mjs`, `formatReady` | corrigé (dc0bf8d), reporté de la tranche 2 |
| RD5. `close-check` conseille de fusionner la branche par défaut dans un chantier basé ailleurs | `plugins/atelier/lib/relations.mjs`, `lib/close.mjs` | corrigé (8d2432f), reporté de la tranche 2 |
| RD6. La commande `git fetch` proposée ne protège pas du shell le nom de branche | `plugins/atelier/lib/integration.mjs`, `declaredRefChoice` | corrigé (8b8173c), reporté de la tranche 2 |

- Informations :
  - Jusqu'à la tranche 5, `list --ready` juge dans la branche par défaut même quand `branchBase` est lisible ; si `main` est absente du remote, il répond « branche de référence introuvable ».
  - Parent introuvable et `branchBase` absente : `list --ready` donne deux messages contradictoires (« ne sont pas jugés », « base prise sur la branche de référence ») ; à revoir en tranche 5.
  - `atelier overview` signale aussi la base indisponible sur sa sortie d'erreur, par `readyOfIndex`.
  - `list --ready` annonce deux fois un EPIC illisible ; s'il ne vit que sur une autre branche, le chemin donné est absent de l'arbre courant.
  - `branchBase: "origin/dev"` est signalée absente, avec un `git fetch` qui échouera ; la page de configuration (tranche 8) rappellera « sans le remote ».
  - Le contrat d'`atelier base --json`, en commentaire d'`integration-base.test.mjs`, ne cite ni les bases déclarées ni les trois nouveaux motifs ; tranche 8.
  - `workItemBase` s'allonge : extraire « ce que fixe un parent » en tranche 3, qui en réécrit le cœur.
  - Deux fichiers de tests importent `./helpers.mjs` sur deux lignes, et `write-guard-epic-delivery.test.mjs` porte aussi les tests de `branch_base` sans que son nom le dise ; tests figés.
  - `lib/cli/next-step.mjs` atteint 397 lignes.
- Bilan de la revue : AC-1 à AC-7, AC-10 (`branch_base`) et AC-23 (base des enfants) couverts ; aucun bloquant, trois points reportés à une tranche suivante.
- Validée par : utilisateur (supervision light, mais 3 point(s) attendent l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-31

- Commit revu : 4bf5261be2e1abf0861710bc7b959aa9516018fb
- Base : 2ae1d18c4d59ee4f2ee481f6c715f6c3be2f4a10

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Le refus de fin de tour ne parle que d'une fusion de la branche par défaut | `plugins/atelier/lib/stop-hook.mjs` | corrigé (69f44f9) |
| RD8. `namedBaseRefs` rend aussi les refs d'une base que rien ne nomme | `plugins/atelier/lib/cli/integration.mjs` | corrigé (69f44f9), renommée `workItemBaseRefs` |
| RD9. `fallback` a deux formes dans `workItemBase` | `plugins/atelier/lib/integration.mjs` | corrigé (69f44f9) |
| RD10. `mergeBaseOf` refait le test de clone superficiel que le fichier importe | `plugins/atelier/lib/cli/integration.mjs` | corrigé (69f44f9) |

- Informations :
  - Branche d'un EPIC renommée à la main, sans `atelier move` : la base est `missing` et le message conseille `git fetch` ; le remède est `/atelier:move`.
  - En compagnon, ce message dit qu'aucune branche ne porte l'EPIC, alors que la branche manque dans le projet ; le remède donné reste bon.
  - `integrationAction` écrit aussi un nom de branche dans une commande `git merge` : à joindre à RD6, tranche 4.
  - Motifs d'`atelier new-tests` disparates (`integration-missing`, mais `ambiguous`) : à documenter en tranche 8.
  - `/atelier:new` ne décrit que deux des quatre erreurs d'un EPIC, et `skills/close/SKILL.md` présente encore `epic/<ID>-<slug>` : tranche 7.
  - `epicBranches` (fabrique) et `epicBranchOf` (lecteur) se confondent à la lecture ; à revoir si `baseOfParent` reçoit encore un paramètre.
  - `close-check` relit plusieurs fois la branche officielle d'un même EPIC.
- Bilan de la revue : AC-12, AC-13, AC-14, AC-15 et AC-22 couverts, RD5 réglé ; aucun bloquant, quatre corrections directes.

## Revue 2 : tranche 3 : 2026-12-31

- Commit revu : 80ad33a0a6f47b725f9085a9b884f961073cda0c
- Base : 2ae1d18c4d59ee4f2ee481f6c715f6c3be2f4a10
- Corrections depuis la revue 1 : 69f44f9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7 (repris). Le refus de fin de tour ne parle que d'une fusion avec conflit | `plugins/atelier/lib/stop-hook.mjs` | corrigé (eaac067), texte seul, sans nouvelle revue |

- Informations :
  - Trois commentaires de `tdd.mjs` parlaient encore des fusions de la branche par défaut ; corrigés dans le même commit.
- Bilan de la revue : RD8, RD9 et RD10 réglés ; aucun bloquant, une correction de forme.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 4 : 2027-01-01

- Commit revu : 5b98e8f60fab5916dee051b188e9ea118c8653c0
- Base : eaac067e24bf9bdc3590a4ab65c24de819a57c96

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. `shellArgument` est rangée dans `integration.mjs` alors qu'un autre domaine s'en sert | `plugins/atelier/lib/integration.mjs` | corrigé (1d08bad), déplacée dans `lib/common.mjs` |
| RD12. `protection` désigne deux choses différentes | `plugins/atelier/lib/cli/remote-command.mjs` | corrigé (1d08bad), renommée `pushLimits` |

- Informations :
  - Chantier ouvert déjà déclaré sur `dev` quand on pose `branchBase: "dev"` : le refus d'`atelier use` tourne en rond ; le remède est `atelier move` depuis une branche de travail. À dire sur le site, tranche 8.
  - Sans test : le nom de branche dans `git branch --unset-upstream <cible>` de `move`, et l'absence de contrôle du `branch_base` d'un chantier clos.
  - `remoteRefusalMessage` affiche aussi un nom de branche sans protection du shell ; hors de RD6.
  - Textes des skills `new` et `follow-ups` à reprendre : inscrits à la tranche 7.
  - `--branch-base origin/dev` donne un `git fetch` qui échouera : `/atelier:new` retirera le remote du nom, tranche 7.
- Bilan de la revue : AC-8, AC-9, AC-11 (valeur de la CLI), AC-17, AC-18 et AC-27 couverts, RD6 réglé ; aucun bloquant, deux corrections de forme.

## Revue 2 : tranche 4 : 2027-01-01

- Commit revu : 2cbebd8bf223082672d0df26174f5c5d47d4de8a
- Base : eaac067e24bf9bdc3590a4ab65c24de819a57c96
- Corrections depuis la revue 1 : 1d08bad

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `lib/common.mjs` fait 397 lignes : le prochain ajout demandera sans doute une scission.
- Bilan de la revue : RD11 et RD12 réglés, comportement inchangé, rien à reprendre.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 5 : 2027-01-01

- Commit revu : 077b8e8c487b23943b7d3827771914fae19f33bf
- Base : 2cbebd8bf223082672d0df26174f5c5d47d4de8a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. `referenceRefOf` ne désigne pas la branche de référence | `plugins/atelier/lib/cli/delivery.mjs` | corrigé (e63a516), renommée `proofRefOf` |
| RD14. Le refus de `record-delivery` décrit l'ancienne règle | `plugins/atelier/lib/cli/delivery.mjs` | corrigé (e63a516) |
| RD15. `main` porte une spec close à clés inconnues, FEAT-132, absente de la conversion | `docs/work-items/FEAT-132-supervision-par-tranche/spec.md` | corrigé (963af3b), reporté de la tranche 8, voir `decisions.md` |

- Informations :
  - Spec close elle-même illisible : `overview` la dit « livrée » si elle est `done` dans la base du projet, même quand la clé fautive est un `branch_base` mal écrit.
  - EPIC parent à plusieurs clés inconnues : le message « base indisponible » ne nomme que la première.
  - En compagnon, un échec de git sur une base arrête aussi la recherche pour les suivantes, rendues « non vérifiables » avec leur cause ; lu, pas reproduit.
  - Textes du site sur la livraison et `schemaVersion` 7 : inscrits à la tranche 8.
  - `referenceRef` (`deliveryProofs`) n'est plus passé que par des tests figés.
  - `lib/cli/next-step.mjs` fait 400 lignes et `lib/common.mjs` 399 : le prochain ajout demandera une scission.
- Bilan de la revue : AC-19, AC-21, AC-23, AC-28 et AC-29 couverts (part d'`atelier branches` en tranche 6), RD4 réglé ; aucun bloquant.

## Revue 2 : tranche 5 : 2027-01-01

- Commit revu : f89f31d94296a0f0ecc677b879d61fb8f9782dfb
- Base : 2cbebd8bf223082672d0df26174f5c5d47d4de8a
- Corrections depuis la revue 1 : e63a516

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Le refus de `record-delivery` confond la branche de livraison et la base | `plugins/atelier/lib/cli/delivery.mjs` | corrigé (18d1433) |

- Informations :
  - `seekProofs` et `findCommits` nomment encore `referenceRef` un paramètre qui reçoit la branche de livraison.
  - `skills/delivered/SKILL.md` dit encore que « Livré » se déduit de la branche par défaut : à reprendre en tranche 7.
- Bilan de la revue : RD13, RD14 et RD4 réglés, RD15 inscrit à la tranche 8 ; RD16, texte seul, corrigé sans nouvelle revue.
- Validée par : utilisateur (supervision light, mais 1 point(s) attendent l’utilisateur)

## Revue 1 : tranche 6 : 2027-01-01

- Commit revu : 920a407c1c12ee9a1e75b02b776abfd72a50e2a6
- Base : 83a794eab4efed48b24259c2de889fa57d21760f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Spec illisible dans la branche de livraison mais lisible ailleurs : aucun test | `plugins/atelier/test/branches-base.test.mjs` | test ajouté (b9f4939) |
| RD18. `referenceItems` et `workItems` ne désignent plus ce que leur nom dit | `plugins/atelier/lib/branches.mjs`, `plugins/atelier/lib/cli/branches.mjs` | corrigé (23d2fd5) |
| RD19. Le commentaire de `judgeBranch` décrit mal l'absence de `deliveryBranch` | `plugins/atelier/lib/branches.mjs` | corrigé (23d2fd5) |
| RD20. Le message de `base-not-found` ne dit pas où chercher | `plugins/atelier/lib/branches.mjs` | corrigé (23d2fd5, renvoi à `atelier list --all`, voir decisions.md) |

- Informations :
  - `workItemsWhereDelivered` : le cas `ref === reference ? undefined : data.branch` n'est exercé par aucun test.
  - La lecture du parent suivie de `deliveryRefOf` existe aussi dans `lib/cli/overview.mjs` et `lib/ready.mjs`.
  - La branche par défaut est lue deux fois par commande, à coût git constant.
  - Lancé depuis une branche ouverte avant la conversion des specs, `atelier branches` garde les branches des chantiers clos : fusionner la base d'abord (SD20, tranche 8).
  - `proofsIn` cite l'ADR 0029, remplacé par le 0082 : tranche 8.

## Revue 2 : tranche 6 : 2027-01-01

- Commit revu : 5c09af04c87f09d51034a0ff27f4e6d0ef793db5
- Base : 83a794eab4efed48b24259c2de889fa57d21760f
- Corrections depuis la revue 1 : b9f4939, 23d2fd5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'amendement de réouverture ne cite que RD17 ; la retouche de commentaire OD27, dans le même commit, n'est tracée que dans `decisions.md`.
- Bilan de la revue : RD17 à RD20 réglés, aucune régression.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 7 : 2027-01-02

- Commit revu : d76973c5e18d6e01b10a4f865ca9f57e23410871
- Base : 5c09af04c87f09d51034a0ff27f4e6d0ef793db5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. La base et la cible de PR se lisent dans `status`, qui peut donner l'ancienne branche d'un EPIC déplacé | `plugins/atelier/skills/{close,plan,review}/SKILL.md` | corrigé (9e527a8 ; tests adaptés en 528a4f7, voir decisions.md) |
| RB3. La clôture d'un SPIKE dit de pousser la branche de base, qui est protégée | `plugins/atelier/skills/close/SKILL.md` | corrigé (9e527a8) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD21. Base demandée sous un EPIC livré d'un bloc : la lecture qui le détecte n'est jamais demandée | `plugins/atelier/skills/new/SKILL.md` | corrigé (9e527a8) |

- Informations :
  - `/atelier:new` §3, branche gardée qui suit la base demandée : `atelier use` refuse après l'écriture du brouillon, avec un message clair.
  - `/atelier:new` §3, branche gardée et base demandée : rien ne prévient que la branche peut porter des commits étrangers à cette base.
  - `/atelier:amend`, spec close à clé inconnue : la skill ne dit pas sur quelle branche commiter.
  - L'étape 2 du §3 de `/atelier:new` est un très long paragraphe ; une liste se suivrait mieux.
  - `templates/process.md`, `CLAUDE.md` et les contrats JSON du site : tranche 8.

## Revue 2 : tranche 7 : 2027-01-02

- Commit revu : 517f1bf12fb27f52683ed2893a7ba76868e96d00
- Base : 5c09af04c87f09d51034a0ff27f4e6d0ef793db5
- Corrections depuis la revue 1 : 528a4f7, 9e527a8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. Le site dit encore de pousser la branche de base à la clôture d'un SPIKE, et la tranche 8 ne le prévoyait pas | `plan.md` | corrigé (a94b6d5, ligne ajoutée à la tranche 8) |

- Informations :
  - `/atelier:close` §1, SPIKE : la skill dit « pousse cette branche » sans donner la commande ; `base.remote` et `base.branch` donnent les valeurs.
  - `/atelier:close` §3 : si la PR est demandée dans une session ultérieure, la base retenue est à relire.
  - Les assertions de `docs.test.mjs` passaient déjà avant RB2 : elles ne protègent pas d'un retour à `baseBranch`.
- Bilan de la revue : RB2, RB3 et RD21 réglés, aucune régression.
- Validée par : utilisateur (supervision light, mais 2 point(s) attendent l’utilisateur)

## Revue 1 : tranche 8 : 2027-01-02

- Commit revu : 6b3a9c18de345484d9802875c9da1fda4a42ca82
- Base : b4e32754ae65c47a03ada7ec7db65b111157ed27

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB4. Gras d'insistance dans le corps d'une phrase, interdit par l'ADR 0049 | `site/reference/configuration.md` | corrigé (9b87a1d) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. « Branches ouvertes avant la mise à jour » conseille une mauvaise fusion à l'enfant d'un EPIC livré d'un bloc | `site/reference/mises-a-jour.md` | corrigé (9b87a1d) |
| RD24. La limite « Protection et copie périmée » vise toute base déclarée, au lieu de `branch_base` seul | `site/reference/limites.md` | corrigé (9b87a1d) |
| RD25. La limite « Fork » garde l'ancien terme « branche de référence » | `site/reference/limites.md` | corrigé (9b87a1d) |

- Informations :
  - ADR remplacés encore cités hors de la liste du plan : 0016 → 0039 (`lib/pointer-companion.mjs`), 0025 → 0083 (`lib/relations.mjs`, `lib/overview.mjs`), 0002 → 0026 (`lib/band.mjs`) ; `lib/cli/merge-commit.mjs` cite 0025 pour une règle qui n'y figure pas. Les tests en citent aussi.
  - `lib/common.mjs` est à 400 lignes : le prochain ajout demandera une scission.
  - « Conversion des specs » ne dit pas comment commiter une conversion faite par script ou à la main.
- Bilan de la revue : RD15 réglé, AC-25 couvert ; RB4 et RD23 à RD25, texte seul, corrigés sans seconde revue (choix de l'utilisateur), relus par la revue du chantier.
- Validée par : utilisateur (supervision light, mais 1 point(s) attendent l’utilisateur)

## Revue 1 : chantier : 2027-01-02

- Commit revu : 02fb4ec23a0f3b8bb76afc08454eb2aa29c186a3
- Base : 08adffaeef2a9ac50ec65fb1b8b2e74304848e1a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. `close-check` annonce « Revue obsolète » sans dire que la base est introuvable (AC-3) | `plugins/atelier/lib/cli/close.mjs` | corrigé (25684ca), voir `decisions.md` |

- Informations :
  - Clôture : `onClose: "patch"` donnerait 0.60.1 ; la spec (§6) et le site demandent une mineure, donc `/atelier:close minor`.
  - Suites à écrire au bilan : EPIC-85 et EPIC-94, essai sur un projet réel (SD12), ligne d'en-tête mal formée (RD3).
  - `lib/check-merge.mjs`, `isJudged` : comparaison par suffixe, qui confondrait un EPIC mené sur `1.x` avec une cible `release/1.x`.
  - `deliveryProofs` : l'option `referenceRef` ne sert plus qu'à des tests figés.
  - `lib/common.mjs` et `lib/cli/next-step.mjs` sont à 400 lignes.
- Bilan de la revue : essai de bout en bout conforme hors RD26, 30 AC couverts, corrections de la tranche 8 (RB4, RD23 à RD25) relues et réglées.

## Revue 2 : chantier : 2027-01-02

- Commit revu : b8a8ffb3431ee8c3e45519070bd0ebbbad4130d5
- Base : 08adffaeef2a9ac50ec65fb1b8b2e74304848e1a
- Corrections depuis la revue 1 : 25684ca

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Sur le site, seule `limites.md` mentionne l'avertissement de `close-check` ; `commandes.md` et `configuration.md` n'en parlent pas.
  - L'absence d'avertissement sans base déclarée est constatée par essai, sans test.
- Bilan de la revue : RD26 réglé ; mêmes verdicts que la version précédente sur 24 dépôts d'essai.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
