# Revue : FEAT-100 Nettoyer les branches locales des chantiers terminés

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : c5bb1d4
- Base : 8eda450 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Étiquettes d'AC erronées sur deux tests (contrat du type étiqueté AC-17 au lieu d'AC-12, tri étiqueté AC-16 au lieu d'AC-1) | plugins/atelier/test/branches.test.mjs:229, :242 | exception acceptée (Didier, 2026-12-09) : rouvrir les tests pour deux étiquettes ne vaut pas un cycle de réouverture ; AC-16 et AC-17 ont leurs vrais tests, AC-1 et AC-12 auront les leurs en tranche 3 |

- Bilan de la revue : aucun bloquant ; RD1 en exception acceptée. Points du relecteur de surapprentissage (OD1 corrigé, OD2 et OD3 reportés aux tranches 4 et 3) dans decisions.md.
