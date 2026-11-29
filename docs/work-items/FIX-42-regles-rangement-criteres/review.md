# Revue : FIX-42 Règles de rangement des tests et du code, critères des TEC et REF

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-29
- Commit revu : 5448ded
- Base : d9932f4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Une TEC, REF ou EPIC déjà signée sans critère se fait signaler par `check-spec` à un amendement de relations, et la note de version n'en dit rien | plugins/atelier/skills/amend/SKILL.md:25 | reporté (tranche 3) : une phrase dans la note de version (spec signée sans AC signalée, lui ajouter un `AC-1` par amendement), choix de Didier |
| RD2. `/atelier:new` et `spec-critic` exigent un critère qui devient un test automatique, ce qu'une TEC vérifiée hors test ne fournit pas | plugins/atelier/skills/new/SKILL.md:60, plugins/atelier/agents/spec-critic.md:15 | spec amendée (d10df03) : point 6 de la §4 et AC-7, traités en tranche 2 (plan c7c722e) |

- Bilan de la revue : aucun bloquant ; 640 tests verts ; AC-1 à AC-3 couverts ; tests intacts depuis le gel 879daf2. Remarque sans identifiant : apostrophe typographique dans le nom du test AC-3 (`spec.test.mjs:221`), sans effet.
