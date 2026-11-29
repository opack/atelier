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

## Revue 1 : tranche 2 : 2026-11-29
- Commit revu : b1aa236
- Base : c7c722e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. L'étiquette `[<ID> AC-x]` est imposée à tout test ajouté sans TDD, même s'il ne vient d'aucun critère | plugins/atelier/agents/implementer.md:32, plugins/atelier/skills/build/SKILL.md:71 | corrigé (8a40423) : étiquette seulement pour un test issu d'un critère ; la puce couvre aussi `tdd: no` |
| RD4. Scinder en tranche 2 ou suivante mène à deux refus du gel d'affilée (rouvrir après le refus) | plugins/atelier/skills/write-tests/SKILL.md:58 | corrigé (8a40423) : phrase retirée, le refus du gel suit la règle générale (l'utilisateur décide) ; choix de Didier, la marche détaillée deviendrait inutile avec FEAT-43 |
| RD5. Un fichier propre au chantier créé par le diff peut passer pour un fourre-tout exempté | plugins/atelier/agents/reviewer.md:33 | corrigé (8a40423) : exemption limitée aux fichiers qui existaient à la base ; fichier propre au chantier créé par le diff signalé |
| RD6. Règle d'ajout de test donnée à l'étape TDD et rangée sous la scission du code | plugins/atelier/skills/build/SKILL.md:45, plugins/atelier/agents/implementer.md:31 | corrigé (8a40423) : règle déplacée dans « Sans TDD » et dans la puce des tests |
| RD7. write-tests donne une règle de tests pour l'EPIC, qui ne passe jamais par write-tests | plugins/atelier/skills/write-tests/SKILL.md:53 | corrigé (8a40423) : ligne limitée aux TEC, EPIC retiré de l'énumération |
| RD8. La grille demande de compter des lignes sans nommer `wc -l` | plugins/atelier/agents/reviewer.md:11 | corrigé (8a40423) : commandes de comptage nommées, `wc -l` admis |

- Bilan de la revue : aucun bloquant ; 652 tests verts ; AC-4 à AC-7 couverts ; corrections OB1, OD1 à OD5 vérifiées. Idées : exemples de vérification hors test alignés sur « revue, CI, déploiement, mesure » (8a40423) ; `close/SKILL.md` demande encore « le test qui couvre » chaque AC : à noter au bilan (hors spec).

## Revue 2 : tranche 2 : 2026-11-29
- Commit revu : 8a40423
- Base : c7c722e
- Corrections depuis la revue 1 : 8a40423

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. La correction de RD4 a supprimé la ligne vide avant « Règles : » dans write-tests | plugins/atelier/skills/write-tests/SKILL.md:58 | corrigé (54096d4) : ligne vide rétablie |
| RD10. « ou » perdu dans l'énumération des moyens hors test de `/atelier:new` | plugins/atelier/skills/new/SKILL.md:60 | corrigé (54096d4) : « revue, CI, déploiement ou mesure » |

- Bilan de la revue : corrections RD3 à RD8 vérifiées ; 652 tests verts ; deux points mineurs causés par la correction, corrigés sans relance (diff de deux lignes vérifié, accord de Didier).
