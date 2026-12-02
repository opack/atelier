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
