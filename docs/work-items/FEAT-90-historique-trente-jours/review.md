# Revue : FEAT-90 Historique des chantiers sur 30 jours

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : cb910a8
- Base : a421f42 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le commentaire du contrat promet un auteur sans aucune adresse | types/overview.d.ts (`HistoryCommit`), lib/history.mjs (`withoutAddresses`) | corrigé (2f73807) |
| RD2. L'AC-12 dit « toute adresse », le code garde telles quelles celles de forme inhabituelle | spec.md (AC-12) | spec amendée (33b22fe) : AC-12 limité aux formes courantes, AC-19 complété (accord Opack, 2026-12-23) |
| RD3. Trois commits portent l'identifiant du parent EPIC-73 (e670e4e, fa25d7b, a51bda0) | historique de la branche | exception acceptée (Opack, 2026-12-23) : ce sont les amendements de la spec de l'EPIC, l'identifiant décrit le document modifié |

- Informations :
  - `--ignore-missing` ne sert qu'avec un compagnon dont le dépôt du projet n'a aucun commit ; aucun test ne le couvre (tranche 5 si besoin).
  - La borne de FEAT-88 AC-10 autorise 8 appels git, l'historique en fait 2 ; le coût constant se juge en tranche 5 (AC-18).
  - Le nom du test de FEAT-88 AC-10 change sans changer d'assertion ; sa borne change par une autre décision (plan validé).
  - `incomplete` et `mergesUnavailable` sont constants jusqu'aux tranches 2 et 3.
- Bilan de la revue : aucun bloquant ; RD1 corrigé, RD3 accepté, RD2 réglé par l'amendement de l'AC-12.

## Revue 2 : tranche 1 : 2026-12-23
- Commit revu : 9a072d4
- Base : a421f42 (merge-base avec origin/main)
- Corrections depuis la revue 1 : 2f73807 (RD1), 33b22fe et 9a072d4 (RD2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. L'AC-12 amendé admet une adresse que l'AC-6 de l'EPIC-73 exclut | spec.md de l'EPIC-73 (AC-6), plan.md de l'EPIC-73 (l. 10), spec.md (l. 29) | exception acceptée (Opack, 2026-12-23) : forme rare, absente des auteurs git de ce dépôt ; ni code ni amendement de l'EPIC pour elle |

- Informations :
  - La fin de l'AC-12 (forme inhabituelle affichée telle quelle) n'est vérifiée par aucun test, en accord avec le choix de ne rien ajouter pour ces formes ; le relecteur l'a constatée en exécutant la fonction.
- Bilan de la revue : aucun bloquant ; RD1 et RD2 vérifiés, RD4 accepté.

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : f0c7c25
- Base : df66bac (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Le contrat ne dit pas que `date` a deux formes | types/overview.d.ts (`HistoryDecision`) | corrigé (751083f) |
| RD6. La lecture du chemin d'un document de chantier est écrite deux fois | lib/history-decisions.mjs (`documentOf`), lib/merge-commit.mjs (`specWorkItemId`) | corrigé (b14d15b) |

- Informations :
  - L'ordre verdict puis signature d'un même commit (SD14) est codé sans test ; à figer en tranche 3, ce que `plan.md` ne dit pas.
  - Clone superficiel : une copie datée avant la limite d'une autre branche est montrée si l'original manque ; conforme à la spec et à l'ADR 0060, `incomplete` vaut `true`.
  - Les trois règles laissées sans test sont conformes à la relecture du code.
  - Un recalcul indépendant sur ce dépôt donne les mêmes 105 décisions, aux mêmes commits. 5 appels git au plus ; environ 0,6 s pour `atelier overview --json`.
- Bilan de la revue : aucun bloquant ; RD5 et RD6 corrigés (accord Opack).

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 86711c4
- Base : df66bac (slice_base)
- Corrections depuis la revue 1 : 751083f (RD5), b14d15b (RD6)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'en-tête de `lib/merge-commit.mjs` dit que FEAT-90 réutilise la recherche du commit de fusion : vrai seulement à partir de la tranche 3, à vérifier alors.
- Bilan de la revue : RD5 et RD6 vérifiés, aucun point nouveau.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 92da9bb
- Base : a4b8be6 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `lib/cli/merge-commit.mjs` et `lib/cli/history.mjs` lancent chacun `rev-parse --is-shallow-repository` : passer `shallow` à `mergeCommitHashes` libère un appel git si la tranche 4 ou 5 en manque.
  - Tranche 5 : la révision passée est le `HEAD` du compagnon, à n'utiliser que dans son dépôt ; le commentaire de `HistoryDecision` (`types/overview.d.ts`) devra citer `closure`.
  - La fusion d'un enfant d'un EPIC à branche d'intégration n'est montrée qu'au commit qui amène l'EPIC sur la branche de référence : conforme à l'AC-7 et à l'ADR 0060.
  - L'en-tête de `lib/merge-commit.mjs`, à vérifier à cette tranche (revue 2 de la tranche 2), est juste ; l'ordre fusion, verdict, signature d'un même commit est figé par le test de l'AC-5.
- Bilan de la revue : aucun point. 43 fusions recalculées indépendamment sur ce dépôt, aucun écart.

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : d6218ec
- Base : a4d1330 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `lib/history.mjs:77` : `branchAttachments` propage aussi les chantiers aux commits déjà sur la branche par défaut, retirés à la fin. Sans effet visible ici ; 0,7 s sur 50 000 commits et 200 branches. À éviter (`&& !delivered.has(hash)`) si la tranche 5 retouche cette fonction.
  - `plan.md` décrit deux fois le changement de `lib/cli/relations.mjs` : à réunir à la prochaine modification du plan.
  - Tranche 5 : en compagnon, rien n'est encore rattaché par la branche (déjà noté dans `decisions.md`).
  - Ce dépôt n'a aucun débrayage dans la fenêtre : l'affichage réel n'est éprouvé que par les tests et un dépôt jetable.
- Bilan de la revue : aucun point. Rattachement par la branche recalculé indépendamment sur 669 commits de ce dépôt, aucun écart.

## Revue 1 : tranche 5 : 2026-12-23
- Commit revu : ef0ab6e
- Base : a7006e3 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Avertissement d'un `commitFormat` refusé, faux en compagnon | `lib/cli/history.mjs:75` | corrigé (e2e3ce9) |

- Informations :
  - `atelier overview` lancé dans le dépôt compagnon lui-même montre des fusions, pas des clôtures : conforme à l'AC-15 et au sens de `mode`.
  - `test/helpers-history.mjs` : `historyOf` et `historyWith` se recouvrent, pour ne pas toucher aux lignes figées ; à réunir seulement si ces fichiers sont rouverts.
  - `readBranchRefs` n'est plus qu'une enveloppe d'une ligne, avec un seul appelant.
  - Tranche 6 : en compagnon, « N commits non rattachés » compte aussi les commits de l'équipe du client (conforme à SD2) ; à garder en tête pour le texte de la page.
- Bilan de la revue : un point, corrigé. 38 clôtures recalculées indépendamment sur des clones de ce dépôt, aucun écart.

## Revue 2 : tranche 5 : 2026-12-23
- Commit revu : 36f8b35
- Base : a7006e3 (slice_base)
- Corrections depuis la revue 1 : e2e3ce9 (RD7)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : RD7 vérifié, aucun point nouveau.

## Revue 1 : tranche 6 : 2026-12-23
- Commit revu : d69b277
- Base : 03da333 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Historique incomplet : des manques affirmés alors que rien ne manque peut-être | `lib/overview-page-history.mjs:8` | corrigé (8d4f234) |
| RD9. « Aucune action » contredit par le nombre de commits non rattachés | `lib/overview-page-history.mjs:14` | corrigé (8d4f234) |

- Informations :
  - Des décisions et des débrayages de commits différents, datés de la même seconde, s'affichent décisions d'abord ; la spec n'ordonne que par date de commit.
  - `overview-page-history.mjs:16` : aucun modèle produit par la CLI n'atteint le repli d'un chantier sans titre.
  - `test/helpers-history.mjs` : `node:fs` importé sur trois lignes, pour ne pas toucher aux lignes figées ; à réunir seulement si le fichier est rouvert.
  - À 320 px, la page déborde en largeur à cause d'autres sections ; rien ne dépasse dans « Historique ».
  - Tranche 7 : Limites peut citer `git fetch --unshallow` pour un historique incomplet.
- Bilan de la revue : deux textes corrigés. Page réelle comparée au modèle (84 blocs, 148 décisions, 677 éléments de liste), aucun écart.

## Revue 2 : tranche 6 : 2026-12-23
- Commit revu : 7b87141
- Base : 03da333 (slice_base)
- Corrections depuis la revue 1 : 8d4f234 (RD8, RD9)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : RD8 et RD9 vérifiés sur 24 combinaisons de la section vide, aucun point nouveau.

## Revue 1 : tranche 7 : 2026-12-23
- Commit revu : 85409af
- Base : 5463eb9 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Rattachement sans `commitFormat`, faux en compagnon | `site/reference/commandes.md:43` | corrigé (3adaff2) |
| RD11. Décisions manquantes affirmées dans un clone superficiel | `site/reference/limites.md:206` | corrigé (3adaff2) |
| RD12. Première valeur dite jamais corrigée, même quand son commit a disparu | `site/reference/limites.md:210` | corrigé (3adaff2) |
| RD13. Détail de l'historique noyé dans une cellule de tableau | `site/reference/commandes.md:43` | corrigé (3adaff2) : sous-section « Historique de la vue d'ensemble » |

- Informations :
  - Sans branche de référence, hors compagnon aussi, aucun débrayage n'est rattaché par la branche ; Limites ne le dit que pour le compagnon, comme le demande la spec.
  - Commandes ne cite pas la mention « (date du commit) » de la page ; le modèle (`dateFromCommit`) est décrit.
- Bilan de la revue : quatre points sur les textes, corrigés. Affirmations vérifiées dans le code et sur des dépôts jetables.

## Revue 2 : tranche 7 : 2026-12-23
- Commit revu : d715bd9
- Base : 5463eb9 (slice_base)
- Corrections depuis la revue 1 : 3adaff2 (RD10, RD11, RD12, RD13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : les quatre corrections vérifiées, déplacement sans perte, liens et ancres présents dans le site construit.

## Revue 1 : chantier : 2026-12-24
- Commit revu : 4f25506
- Base : 3ffa26b (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Limites cite un signataire « Claude » qu'atelier n'écrit plus | `site/reference/limites.md` | corrigé (1993755) |
| RD15. Les réservations de numéros comptent comme commits non rattachés | `lib/cli/history.mjs`, `site/reference/commandes.md` | corrigé (1993755) : dit sur le site. Exclure la branche est écarté : du code, un test et un amendement pour un nombre indicatif |

- Informations :
  - `overview-follow-ups-command.test.mjs` (FEAT-88 AC-10) : un commentaire compte trois appels pour la recherche des fusions, elle en fait deux ; la borne reste juste.
  - La version mineure prévue au plan se monte à la clôture : `/atelier:close minor`.
- Bilan de la revue : fusion de `main` relue sans écart, 18 appels git sur ce dépôt, environ 0,6 s. AC-1 à AC-18 ont chacun un test ; AC-19 vérifié par relecture.

## Revue 2 : chantier : 2026-12-24
- Commit revu : 2de9740
- Base : 3ffa26b (origin/main)
- Corrections depuis la revue 1 : 1993755 (RD14, RD15)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Avec un `commitFormat` sans ponctuation (`<prefix> <ID> <description>`), une réservation de numéro serait rattachée à son chantier ; cas improbable, rien à faire.
- Bilan de la revue : RD14 et RD15 vérifiés, aucun point nouveau.
