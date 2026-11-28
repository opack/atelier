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
| RD1. Le contrôle AC-4 ne voit pas un nom au point échappé dans une chaîne (`new RegExp('spec\\.md$')`) | plugins/atelier/test/architecture-names.test.mjs:28 | corrigé (0d751b1), reporté de la tranche 2 : retrait des échappements aussi dans les chaînes et gabarits, avec une assertion, à la réouverture prévue pour les fixtures `revue.md` |
| RD2. `mjsFiles` copiée dans trois tests d'architecture | plugins/atelier/test/architecture-names.test.mjs:45 | corrigé (0d751b1), reporté de la tranche 2 : `mjsFiles` passe dans `helpers.mjs`, même réouverture |
| RD3. `CLAUDE.md` n'énonce pas la règle de `FIXED_NAMES` | CLAUDE.md | reporté (tranche 3) : une ligne dans Conventions et la mention dans la description de `lib/common.mjs`, avec le README |
| RD4. Le plan oublie `lib/review.mjs` en tranche 2 (deux messages citent `revue.md`) | docs/chantiers/TEC-39-noms-fichiers-anglais/plan.md:17 | corrigé (plan.md, commit de cette revue) |

- Bilan de la revue : aucun bloquant ; 620 tests verts ; AC-1 et AC-4 couverts ; trois points reportés aux tranches 2 et 3.

## Revue 1 : tranche 2 : 2026-11-28
- Commit revu : 4f1dc7e
- Base : 399cece

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Le contrôle AC-4 ne voit pas un nom placé juste après une séquence d'échappement à lettre (`\\n`, `\\t`, `\\b`) | plugins/atelier/test/architecture-names.test.mjs:28 | reporté (tranche 3) : séquences `\\<lettre>`, `\\xHH`, `\\u…` remplacées par une espace, trois assertions, à la réouverture des tests de la tranche 3 |
| RD6. Quatrième copie de `mjsFiles` (`testFiles`) dans `migration.test.mjs` | plugins/atelier/test/migration.test.mjs:15 | reporté (tranche 5) : import de `mjsFiles` depuis `helpers.mjs`, le fichier étant touché par le commit de migration |

- Bilan de la revue : aucun bloquant ; 626 tests verts ; AC-2 et AC-3 couverts ; RD1 et RD2 réglés. À noter pour la tranche 4 : `site/reference/templates.md` inclut encore `templates/revue.md` et `templates/bilan.md`, et VitePress ignore sans message une inclusion introuvable : la recherche des anciens noms (AC-7) est indispensable, le build ne suffit pas.
