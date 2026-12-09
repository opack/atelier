# Revue : TEC-106 Découper la CI Windows en quatre

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : 2026-12-09
- Commit revu : 84bc724
- Base : 9dbc62c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Nombre de morceaux Windows écrit à deux endroits sans lien | `.github/workflows/tests.yml:20,41` | corrigé (e8a5178) : commentaire qui lie le total à la liste `shard` |

- Bilan de la revue : AC-1 à AC-3 vérifiés sur la CI de la PR #77 (run 48374185202) : 304 + 366 + 357 + 305 = 1 332 tests sur chaque Node Windows, 1 336 sous Linux ; job le plus long 200 s ; `tests` exige `success` de toute la matrice.
- Idée notée : le slug et la branche disent « en-trois » alors que le titre dit « quatre » (figés, signalé au bilan).

## Revue 2 : 2026-12-09
- Commit revu : e8a5178
- Base : 9dbc62c
- Corrections depuis la revue 1 : e8a5178

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 vérifié corrigé, rien d'autre n'a changé.
