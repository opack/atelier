# Revue : TEC-56 README réduit à un résumé qui renvoie au site

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : 2026-12-03
- Commit revu : 926ed49
- Base : 53aef06 (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. La prévisualisation du site (`npm run dev` dans `site/`) retirée du README n'est ni sur le site ni consignée (AC-3) | `README.md:25` | corrigé (83ca6b1) : puce « Prévisualiser le site » dans « Développer le plugin » |

- Bilan de la revue : AC-1, AC-2, AC-4 et AC-5 conformes ; AC-3 conforme une fois RD1 corrigé. Les 17 échecs de `npm test` propres à Windows (FEAT-44, FEAT-45 AC-11, FEAT-46 AC-5) existaient avant le chantier et sont hors périmètre ; les commits portent le trailer `Atelier-Bypass`.

## Revue 2 : 2026-12-03
- Commit revu : 83ca6b1
- Base : 53aef06 (merge-base avec `main`)
- Corrections depuis la revue 1 : 83ca6b1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 réglé (README à 35 lignes, test [TEC-56 AC-2] vert) ; AC-1 à AC-5 conformes.
