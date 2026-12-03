# Revue : FIX-54 Livrables d'un SPIKE perdus faute de fusion

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-02
- Commit revu : 1026832
- Base : 53aef06

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Règle « SPIKE sur sa propre branche » écrite deux fois (CLI et règle pure) | plugins/atelier/lib/cli/close.mjs:48 | corrigé (de5df24) |
| RD2. Hash de la base tronqué dans la couche E/S | plugins/atelier/lib/cli/integration.mjs:89 | corrigé (de5df24) |
| RD3. Tête détachée : decisions.md annonce une branche vide, git rend `HEAD` | docs/work-items/FIX-54-livrables-spike/decisions.md:36 | corrigé (0c9d99f) |
| RD4. `isReviewExempt` recalcule le type SPIKE au lieu d'appeler `isSpike` | plugins/atelier/lib/close.mjs:20 | corrigé (de5df24) |
| RD5. Commentaires trop longs ou imprécis (`atHead`, `base`) | plugins/atelier/lib/close.mjs:14 | corrigé (de5df24) |
| RD6. Plan et décisions décalés du code (`workItemMergeBase`, 400 lignes, SD2) | docs/work-items/FIX-54-livrables-spike/plan.md:8 | corrigé (0c9d99f) |
| RD7. « À retirer » ne convient pas à un fichier de la base modifié ou supprimé | plugins/atelier/lib/close.mjs:76 | corrigé (de5df24) |

- Bilan de la revue : aucun bloquant ; 7 points à discuter, tous corrigés sur décision de Didier.

## Revue 2 : tranche 1 : 2026-12-02
- Commit revu : e68029b
- Base : 53aef06
- Corrections depuis la revue 1 : de5df24, 0c9d99f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Titre d'une décision démenti par la correction de RD1 | docs/work-items/FIX-54-livrables-spike/decisions.md:38 | corrigé (136cd7e) |
| RD9. Hash de la base répété dans le message « code à retirer » | plugins/atelier/lib/close.mjs:79 | corrigé (9529014) |

- Bilan de la revue : RD1 à RD7 confirmés ; 2 points mineurs corrigés sur décision de Didier. Idée corrigée avec RD8 : nombre de lignes cité dans decisions.md (167 et 113).

## Revue 3 : tranche 1 : 2026-12-02
- Commit revu : 1df0037
- Base : 53aef06
- Corrections depuis la revue 2 : 9529014, 136cd7e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD8 et RD9 confirmés réglés ; aucun point nouveau.

## Revue 1 : tranche 2 : 2026-12-02
- Commit revu : 3c38ae0
- Base : b67d604

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. `status` dit « aucun code commité depuis » après le commit de retrait d'un SPIKE | plugins/atelier/lib/cli/next-step.mjs:115 | corrigé (d427ae6) : « aucun code à relire depuis » |
| RD11. `plan.md` décalé du code livré (condition du filtre, emplacement des tests) | docs/work-items/FIX-54-livrables-spike/plan.md:10 | corrigé (03cea65) |
| RD12. En-tête de `lib/cli/integration.mjs` qui ne décrit plus le module | plugins/atelier/lib/cli/integration.mjs:1 | corrigé (d427ae6) : en-tête seulement, placement du filtre gardé (consigné dans decisions.md) |
| RD13. Helper `hookGate` dupliqué et second `import` de `./helpers.mjs` dans `close-spike.test.mjs` | plugins/atelier/test/close-spike.test.mjs:189 | reporté (bilan, suite : mettre `hookGate` en commun dans helpers.mjs à la prochaine réouverture de ces tests, choix de Didier) ; le second `import` est voulu (nouvelle ligne d'import en tête sous une ligne figée) |
| RD14. SPIKE en TDD à tranche unique non testé après son retrait | plugins/atelier/lib/close.mjs:57 | corrigé (0d25cad), reporté de la tranche 2 : test ajouté dans la tranche 3, « TDD : non », sans rouvrir le gel (choix de Didier) |

- Bilan de la revue : aucun bloquant ; traitements validés par Didier. Remarque hors diff reprise en tranche 3 avec SD7 : le commentaire de `closeProblems` dit encore qu'un SPIKE saute tout ce qui touche à la revue, faux en TDD.

## Revue 2 : tranche 2 : 2026-12-02
- Commit revu : 12caf93
- Base : b67d604
- Corrections depuis la revue 1 : d427ae6, 03cea65

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD10 à RD12 confirmés réglés ; aucun point nouveau.

## Revue 1 : tranche 3 : 2026-12-03
- Commit revu : 06123bb
- Base : d7834a7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. `/atelier:close` dit « close-check pas avant » alors que le bloc SPIKE le lance avant le bilan ; base dite « de l'EPIC parent » | plugins/atelier/skills/close/SKILL.md:52 | corrigé (85be4c8) |
| RD16. Retrait du code : fichiers supprimés oubliés, rien pour distinguer ajoutés et modifiés | plugins/atelier/skills/close/SKILL.md:24 | corrigé (85be4c8) : une seule commande `git restore --source=<base> --staged --worktree`, consigné dans decisions.md |
| RD17. Commentaires imprécis : exception legacy de `closeProblems`, SPIKE sans question TDD dans `TDD_RECOMMENDATION` | plugins/atelier/lib/close.mjs:136 | corrigé (85be4c8) ; `TDD_RECOMMENDATION` inutilisé : suite du bilan (code mort antérieur au chantier, choix de Didier) |

- Bilan de la revue : aucun bloquant ; RD14 (repris de la tranche 2) réglé par le test de 0d25cad ; remarque SD7 sur le commentaire de `closeProblems` réglée ; traitements validés par Didier.

## Revue 2 : tranche 3 : 2026-12-03
- Commit revu : 8f7b434
- Base : d7834a7
- Corrections depuis la revue 1 : 85be4c8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD15 à RD17 confirmés réglés (commande `git restore` vérifiée sur fichiers ajoutés, modifiés, supprimés) ; aucun point nouveau.

## Revue 1 : tranche 4 : 2026-12-03
- Commit revu : cb0d9ab
- Base : 9800dfe

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. Le site dit encore que `/atelier:new` pose toujours la question TDD, SPIKE compris | site/cycle/intention.md:20 | corrigé (278d54a) |
| RD19. Le site ne dit pas que le retrait du code d'un SPIKE revu laisse sa revue à jour | site/cycle/revue.md:132 | corrigé (278d54a) |
| RD20. Clôture d'un SPIKE imprécise : Stop hook en TDD seulement, prefix `chore` selon la convention, refus de branche et sans commit propre absents | site/cycle/cloture.md:21 | corrigé (278d54a) |
| RD21. Un SPIKE sans TDD refusé à la clôture renvoyé vers `/atelier:review` | site/cycle/cloture.md:65 | corrigé (278d54a) |

- Bilan de la revue : aucun bloquant ; RD18 à RD21 corrigés, traitements validés par Didier.

## Revue 2 : tranche 4 : 2026-12-03
- Commit revu : 740d1b7
- Base : 9800dfe
- Corrections depuis la revue 1 : 278d54a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. L'exception du retrait après revue ne précise pas qu'elle vaut pour un retrait commité | site/reference/commandes.md:50 | corrigé (38e5fce) |

- Bilan de la revue : RD18 à RD21 confirmés réglés ; RD22 corrigé, traitement validé par Didier ; idées reprises au passage dans site/cycle/cloture.md §4 (refus de livraison complets, renvoi à l’exception du SPIKE revu) ; idée sur la phrase du Stop hook du skill close non traitée (consigne juste, skill revu en tranche 3).

## Revue 3 : tranche 4 : 2026-12-03
- Commit revu : cacd243
- Base : 9800dfe
- Corrections depuis la revue 2 : 38e5fce

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. « Un retrait pas encore commité compte » inexact pour le code : la revue reste à jour, c'est la clôture qui refuse | site/cycle/revue.md:138 | corrigé (ed632be) : bout de phrase retiré, « et commité » suffit |

- Bilan de la revue : RD22 et les idées reprises confirmés ; RD23 corrigé, traitement validé par Didier.

## Revue 4 : tranche 4 : 2026-12-03
- Commit revu : 56fb1f8
- Base : 9800dfe
- Corrections depuis la revue 3 : ed632be

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD23 confirmé réglé ; aucun point nouveau.

## Revue 1 : chantier : 2026-12-03
- Commit revu : ea15bfb
- Base : 53aef06

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. « SPIKE revu » sur le site alors que le filtre du retrait ne vaut que pour un SPIKE en TDD dont la revue du chantier est enregistrée | site/cycle/cloture.md:25 | corrigé (e3bd284) : libellé ; étendre le filtre à un SPIKE sans TDD revu devient une suite du bilan (choix de Didier) |
| RD25. Fermer la suite d'un autre chantier sur la branche d'un SPIKE est refusé à la clôture, sans que la doc le dise | plugins/atelier/skills/close/SKILL.md:37 | corrigé (e3bd284) |
| RD26. Consigne sur une base en retard prévue par le plan, non livrée (retrait du travail d'autrui) | plugins/atelier/skills/close/SKILL.md:23 | corrigé (e3bd284) |

- Bilan de la revue : aucun bloquant ; RD24 à RD26 corrigés dans la documentation, traitements validés par Didier.

## Revue 2 : chantier : 2026-12-03
- Commit revu : e4b0407
- Base : 53aef06
- Corrections depuis la revue 1 : e3bd284

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24 (repris). « SPIKE revu » sans « en TDD » dans revue.md | site/cycle/revue.md:138 | corrigé (f03dba1) |
| RD27. Consigne de base en retard sans issue si la dépendance est fusionnée par squash | plugins/atelier/skills/close/SKILL.md:23 | corrigé (f03dba1) : fusionner la branche par défaut distante dans le SPIKE |

- Bilan de la revue : RD25 et RD26 confirmés ; RD24 terminé et RD27 corrigé, traitements validés par Didier.

## Revue 3 : chantier : 2026-12-03
- Commit revu : 7c7d923
- Base : 53aef06
- Corrections depuis la revue 2 : f03dba1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. Consigne de base en retard qui fusionne la branche par défaut même quand la base est la branche d'intégration de l'EPIC | plugins/atelier/skills/close/SKILL.md:23 | corrigé (2640446) : règle générale, la branche de base du SPIKE |

- Bilan de la revue : RD24 et RD27 confirmés ; RD28 corrigé, traitement validé par Didier.

## Revue 4 : chantier : 2026-12-03
- Commit revu : 2d1391e
- Base : 53aef06
- Corrections depuis la revue 3 : 2640446

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD29. « Attends la fusion de la dépendance » ne dit pas où elle doit être fusionnée (SPIKE enfant d'EPIC, dépendance hors de l'EPIC) | plugins/atelier/skills/close/SKILL.md:23 | corrigé (6941e1c) |

- Bilan de la revue : RD28 confirmé ; RD29 corrigé, traitement validé par Didier. Règle d'arrêt convenue avec Didier : une précision sur un cas rare et bruyant en revue suivante devient une suite du bilan.

## Revue 5 : chantier : 2026-12-03
- Commit revu : f8d1cdb
- Base : 53aef06
- Corrections depuis la revue 4 : 6941e1c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD29 confirmé réglé ; aucun point nouveau.
