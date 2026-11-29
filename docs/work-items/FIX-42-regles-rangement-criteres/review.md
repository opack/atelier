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
| RD1. Une TEC, REF ou EPIC déjà signée sans critère se fait signaler par `check-spec` à un amendement de relations, et la note de version n'en dit rien | plugins/atelier/skills/amend/SKILL.md:25 | corrigé (27c1784), reporté de la tranche 1 : phrase dans `site/cycle/amendement.md` ; note de version dans la description de la PR (le dépôt n'a pas de journal des versions). Initialement : une phrase dans la note de version (spec signée sans AC signalée, lui ajouter un `AC-1` par amendement), choix de Didier |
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

## Revue 1 : tranche 3 : 2026-11-29
- Commit revu : 27c1784
- Base : 27341d3
- Point repris : RD1 (reporté de la tranche 1), réglé par 27c1784 (traitement porté dans la revue 1 de la tranche 1).

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. La page « Intention » dit encore qu'un critère qui ne peut pas devenir un test n'est pas un critère | site/cycle/intention.md:29 | corrigé (2b22a8d) : critère vérifiable par test ou par le moyen observable que la spec nomme |
| RD12. « Tests d'abord » exige un test par AC, sans l'exception hors test ni ligne TEC | site/cycle/tests.md:37 | corrigé (2b22a8d) : « AC-x testable » et puce TEC |
| RD13. La revue dit « chaque AC couvert par un test » ; l'exception hors test est rangée sous « Taille et rangement » | site/cycle/revue.md:18 | corrigé (2b22a8d) : exception dans les deux tableaux, phrase mal placée retirée |
| RD14. Sans TDD, le site limite le rangement aux tests issus d'un critère et omet « ne scinde pas, ajoute et signale » | site/cycle/implementation.md:41 | corrigé (2b22a8d) |
| RD15. Le titre « Où ranger le code » absorbe deux paragraphes du cycle TDD | site/cycle/implementation.md:28 | corrigé (2b22a8d) : section déplacée avant « Sans TDD » |
| RD16. « Tests d'abord » interdit de toucher aux tests des tranches précédentes puis demande de les déplacer pour scinder | site/cycle/tests.md:28 | corrigé (2b22a8d) : exception du déplacement à l'identique |
| RD17. Le template FEAT demande encore « chaque critère peut-il devenir un test ? » | plugins/atelier/templates/spec-feat.md:31 | corrigé (2b22a8d) |
| RD18. « Fichier par chantier » manque dans la liste des fourre-tout du site | site/cycle/revue.md:63 | corrigé (2b22a8d) |

- Bilan de la revue : aucun bloquant ; 652 tests verts ; site compilé. Idées retenues et faites (2b22a8d) : liste des moyens hors test alignée dans `types.md`, « suis le rangement du projet » dans `implementation.md`, consigne « ajoute un AC-1 » dans la skill amend. Idée gardée pour le bilan : `close/SKILL.md` demande encore « le test qui couvre » chaque AC.

## Revue 2 : tranche 3 : 2026-11-29
- Commit revu : 2b22a8d
- Base : 27341d3
- Corrections depuis la revue 1 : 2b22a8d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. « Tests d'abord » autorise le déplacement d'une scission, puis décrit un gel qui le refuse | site/cycle/tests.md:27 | reporté (FEAT-43) : le chantier qui fait accepter un test déplacé au gel réécrit cette phrase du site ; pas de phrase transitoire (choix de Didier) ; transmis à son fil |
| RD20. Une phrase du site tutoie, recopiée de la consigne de l'agent | site/cycle/implementation.md:34 | corrigé (2668325) |

- Bilan de la revue : corrections RD11 à RD18 vérifiées ; 652 tests verts ; site compilé ; deux points causés par la correction.

## Revue 1 : chantier : 2026-11-30
- Commit revu : 2db2cc6
- Base : d9932f4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD21. La règle « grossit au-delà de 400 lignes » s'écarte de l'AC-4 d'EPIC-17 sans que l'écart soit consigné | plugins/atelier/agents/reviewer.md:30 | corrigé (70690b7) : écart assumé consigné dans decisions.md, à reprendre au bilan et à la clôture d'EPIC-17 |
| RD22. `overfit-checker` signale comme non couvert par les tests un critère que la spec dit vérifié hors test | plugins/atelier/agents/overfit-checker.md:19 | reporté (« Dette et suites » du bilan) : hors du périmètre signé, avec `close/SKILL.md` (« le test qui le couvre ») ; faux positif bruyant ; choix de Didier |
| RD23. Le plan attribue encore à `docs-placement.test.mjs` les AC-4 à AC-6 et oublie les fichiers ajoutés par les amendements | docs/work-items/FIX-42-regles-rangement-criteres/plan.md:15 | corrigé (70690b7) |
| RD24. « S'il faudrait » dans deux consignes livrées | plugins/atelier/agents/implementer.md:32, plugins/atelier/skills/build/SKILL.md:71 | corrigé (4692540) |

- Bilan de la revue : AC-1 à AC-7 couverts ; 652 tests verts ; site compilé ; `claude plugin validate` passe pour la marketplace et le plugin. Remarques pour FEAT-43 transmises à son fil (tension de write-tests et du site avec le gel, exemption des tests déplacés déjà dans la grille du reviewer). Note de version à écrire dans la PR.
