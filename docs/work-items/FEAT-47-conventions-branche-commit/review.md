# Revue : FEAT-47 Conventions de branche et de commit déclarées

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-01
- Commit revu : 884beab
- Base : d1a9a55 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Un `<` ou `>` isolé est accepté comme texte littéral dans `commitFormat` | plugins/atelier/lib/conventions.mjs:39 | reporté (tranche 2) : code et test avec la vérification des sujets (Didier) |
| RD2. Un `commitFormat` qui finit par une espace donnera des sujets jugés non conformes | plugins/atelier/lib/conventions.mjs:52 | reporté (tranche 2) : comparer le sujet au modèle sans ses espaces finales (Didier) |
| RD3. `CLAUDE.md` cite encore `docs(work-items)` comme valeur de `FIXED_NAMES` | CLAUDE.md:22 | corrigé (7ebf9b3) |
| RD4. Exports pas encore utilisés, `fail` en double, ordre d'un import, retour à la ligne brut dans un message | plugins/atelier/lib/conventions.mjs:5 | exception acceptée (Didier : aucun effet à l'usage ; les exports serviront aux tranches 2 et 4) |

- Bilan de la revue : aucun bloquant ; tranche conforme aux AC-1 à AC-6, volet check-commits d'AC-3 en tranche 2.
