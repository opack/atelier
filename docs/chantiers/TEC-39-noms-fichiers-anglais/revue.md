# Revue : TEC-39 Noms de fichiers et de dossiers des chantiers en anglais

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-28
- Commit revu : 225dbd6
- Base : 5dc6a12

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le contrôle AC-4 ne voit pas un nom au point échappé dans une chaîne (`new RegExp('spec\\.md$')`) | plugins/atelier/test/architecture-names.test.mjs:28 | reporté (tranche 2) : retrait des échappements aussi dans les chaînes et gabarits, avec une assertion, à la réouverture prévue pour les fixtures `revue.md` |
| RD2. `mjsFiles` copiée dans trois tests d'architecture | plugins/atelier/test/architecture-names.test.mjs:45 | reporté (tranche 2) : `mjsFiles` passe dans `helpers.mjs`, même réouverture |
| RD3. `CLAUDE.md` n'énonce pas la règle de `FIXED_NAMES` | CLAUDE.md | reporté (tranche 3) : une ligne dans Conventions et la mention dans la description de `lib/common.mjs`, avec le README |
| RD4. Le plan oublie `lib/review.mjs` en tranche 2 (deux messages citent `revue.md`) | docs/chantiers/TEC-39-noms-fichiers-anglais/plan.md:17 | corrigé (plan.md, commit de cette revue) |

- Bilan de la revue : aucun bloquant ; 620 tests verts ; AC-1 et AC-4 couverts ; trois points reportés aux tranches 2 et 3.
