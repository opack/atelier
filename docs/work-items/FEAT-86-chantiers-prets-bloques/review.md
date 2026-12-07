# Revue : FEAT-86 Chantiers prêts et bloqués dans atelier list

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-07
- Commit revu : 6dd295b
- Base : 58daacc

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `projectIndex` retombe sans bruit sur un HEAD vide quand l'index a perdu sa propriété cachée `heads` (copie, filtre) | `plugins/atelier/lib/relations.mjs:100` | corrigé (d8b394a) : erreur claire au lieu du repli ; test reporté à la tranche 3 (OD7, `decisions.md`) |
| RD2. `currentBranch` null (branche orpheline sans commit) : versions rangées sous une branche `null`, message de clôture à nom vide | `plugins/atelier/lib/relations.mjs:114` | reporté (tranche 3) : la tranche 3 fixe les entrées de `projectIndex` ; aucun appelant avant elle |
| RD3. Lisibilité : `onCurrent` invariant recalculé dans la boucle, commentaire de 130 caractères, `hereDirectories` vidé non dit | `plugins/atelier/lib/relations.mjs:108`, `plugins/atelier/lib/cli/relations.mjs:65` | corrigé (d8b394a) |

- Bilan de la revue : aucun bloquant ; RD1 (erreur claire au lieu du repli) et RD3 corrigés ensemble, RD2 reporté à la tranche 3.

## Revue 2 : tranche 1 : 2026-12-07
- Commit revu : d8b394a
- Base : 58daacc
- Corrections depuis la revue 1 : d8b394a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD3 corrigés sans effet de bord ; RD2 et OD7 (test de l'erreur) attendus en tranche 3.
