# Revue : FEAT-45 Suivre les suites des chantiers

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-30
- Commit revu : 274adcb
- Base : 9908034 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Éléments de « Suites » ignorés sans signal (` - F1` à un espace, `+ F1`, `1. F1`, fermeture numérotée) | plugins/atelier/lib/follow-ups.mjs:11, :55, :65 | reporté (tranche 2) : une seule expression de marqueur de liste (`-`, `*`, `+`, `1.`, `1)`, 0 ou 1 espace) partagée par les trois formes, et le parseur rend les éléments sans `Fn` pour que `close-check` les refuse sans relire la section ; les 4 cas entrent dans les tests de la tranche 2 (accord de Didier, 2026-11-30) |

- Bilan de la revue : aucun bloquant, 679/679 verts ; RD1 reporté à la tranche 2, où `close-check` a besoin des éléments sans `Fn`. Idées à reprendre en tranche 2 : refuser une suite au texte vide (`- F1 :`), détecter un commentaire HTML non refermé dans tout le bilan (il masque la section), paragraphe libre qui termine la liste, seconde fermeture contradictoire signalée, séparateur `* * *` dans la section, clés de `KIND_BY_KEYWORD` en minuscules.
