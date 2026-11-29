# Revue : REF-41 Identifiants du code en anglais

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-29
- Commit revu : fd32e24
- Base : cd97c5d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Frontière de chiffre à moitié appliquée (`v1chantier` non relevé), casse limitée à l'ASCII | `plugins/atelier/test/architecture-identifiers.test.mjs:15` | corrigé (09e073b) |
| RD2. Test « nombres et ponctuations » sans pouvoir discriminant | `plugins/atelier/test/architecture-identifiers.test.mjs:64` | corrigé (09e073b) : test supprimé, filtre gardé |
| RD3. Remise à zéro morte dans `lineAt` | `plugins/atelier/test/helpers.mjs:288` | corrigé (09e073b) |

- Bilan de la revue : aucun bloquant ; trois points mineurs corrigés sur accord de Didier.

## Revue 2 : tranche 1 : 2026-11-29
- Commit revu : 09e073b
- Base : cd97c5d
- Corrections depuis la revue 1 : 09e073b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 à RD3 vérifiés corrigés ; aucun point.
- Idées (sans traitement) : remettre en forme le commentaire de `readSource` (`helpers.mjs:277`) ; `WORD` sans `\p{M}` (accent décomposé), négligeable.
