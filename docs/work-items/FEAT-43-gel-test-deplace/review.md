# Revue : FEAT-43 Le gel accepte un test seulement déplacé

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-29
- Commit revu : cad1859
- Base : d9932f4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Une scission qui raccourcit l'import du fichier d'origine fait refuser le gel | plugins/atelier/lib/tdd.mjs:240 | reporté (tranche 2) : consigne (write-tests, site) de laisser les imports d'origine tels quels en phase « tests d'abord », « à l'identique » dans le message de refus |
| RD2. Lecture des en-têtes de diff dupliquée entre le gel et tests-changed | plugins/atelier/lib/tdd.mjs:137 | reporté (« Dette et suites » du bilan : petit REF, factoriser la lecture du diff) |
| RD3. Ligne de 150 caractères et appel git `deleted` inutile au gel | plugins/atelier/lib/cli/tdd.mjs:122 | reporté (tranche 2) |
| RD4. Deux tests étiquetés AC-5 couvrent la lecture des en-têtes et AC-3 | plugins/atelier/test/tdd-freeze.test.mjs:138 | exception acceptée (Didier, 2026-11-29 : AC-5 reste couvert, une réouverture pour des étiquettes coûte plus que le défaut) |
| RD5. Un fichier de test binaire ajouté fait refuser le gel avec un message faux | plugins/atelier/lib/cli/tdd.mjs:122 | exception acceptée (Didier, 2026-11-29 : antérieur au chantier, aucun cas réel) |

- Bilan de la revue : tranche conforme à AC-1..AC-5, aucun bloquant ; documentation et lisibilité reportées en tranche 2.
