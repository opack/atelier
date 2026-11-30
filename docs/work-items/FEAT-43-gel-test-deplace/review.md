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

## Revue 1 : tranche 2 : 2026-11-29
- Commit revu : 9bbb7f3
- Base : cad1859

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1 (repris). Une scission qui raccourcit l'import du fichier d'origine fait refuser le gel | plugins/atelier/skills/write-tests/SKILL.md:35 | corrigé (9bbb7f3), reporté de la tranche 1 |
| RD3 (repris). Ligne de 150 caractères et appel git `deleted` inutile au gel | plugins/atelier/lib/cli/tdd.mjs:122 | corrigé (9bbb7f3), reporté de la tranche 1 |
| RD6. La consigne renvoie le nettoyage d'un import de test à /atelier:build, où les tests sont en lecture seule | plugins/atelier/skills/write-tests/SKILL.md:35 | corrigé (8189c7f) |
| RD7. Le test d'OD4 ne discrimine pas l'appariement dans le propre fichier | plugins/atelier/test/tdd-freeze.test.mjs:170 | corrigé (8189c7f) |
| RD8. Les tests d'AC-6 et AC-7 sont hors du fichier de leur domaine | plugins/atelier/test/tdd-freeze.test.mjs:192 | corrigé (8189c7f) |
| RD9. Les motifs des tests d'AC-6 et AC-7 laissent de côté une partie des critères | plugins/atelier/test/tdd-freeze.test.mjs:195 | corrigé (8189c7f) |
| RD10. site/cycle/implementation.md et l'accord du README mal alignés | site/cycle/implementation.md:34 | corrigé (8189c7f) |

- Bilan de la revue : AC-6 et AC-7 couverts ; points de documentation et de tests corrigés.

## Revue 2 : tranche 2 : 2026-11-29
- Commit revu : 0e571d8
- Base : cad1859
- Corrections depuis la revue 1 : 8189c7f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Le nettoyage d'un import « dans une tranche TDD : non » contredit la consigne de build | plugins/atelier/skills/write-tests/SKILL.md:35 | corrigé (0ef7c0b) : seule la réouverture est gardée |
| RD12. decisions.md situe encore les tests d'AC-6 et AC-7 dans tdd-freeze.test.mjs | docs/work-items/FEAT-43-gel-test-deplace/decisions.md | corrigé (0ef7c0b) |

- Bilan de la revue : RD6 à RD10 corrigés et vérifiés ; deux points de cohérence nés des corrections.

## Revue 3 : tranche 2 : 2026-11-29
- Commit revu : 8825048
- Base : cad1859
- Corrections depuis la revue 2 : 0ef7c0b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD11 et RD12 réglés ; consignes de write-tests, build, du site et du message de refus alignées.

## Revue 1 : chantier : 2026-11-29
- Commit revu : ede1ef8
- Base : d9932f4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Le parallélisme des lots 3 et 4 n'est pas consigné dans le journal d'EPIC-17 | docs/work-items/EPIC-17-plugin-lisible/decisions.md | reporté (fil de pilotage d'EPIC-17, au journal de l'EPIC : décision de l'EPIC, pas de ce chantier) |
| RD14. « Garanties et limites » ne dit pas que le gel s'est assoupli | site/reference/limites.md | corrigé (81b163a) |

- Bilan de la revue : AC-1 à AC-7 couverts, tranches cohérentes, aucun reste ; une limite ajoutée au site.

## Revue 2 : chantier : 2026-11-29
- Commit revu : d7ba7b7
- Base : d9932f4
- Corrections depuis la revue 1 : 81b163a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. La sous-section du gel dans « Garanties et limites » omet une limite et étend l'autre | site/reference/limites.md:27 | corrigé (40d35d8) |

- Bilan de la revue : RD14 vérifié ; formulation de la limite du gel précisée.

## Revue 3 : chantier : 2026-11-30
- Commit revu : 774c788
- Base : fc9e400
- Corrections depuis la revue 2 : 40d35d8, 774c788 (fusion de origin/main après FIX-42)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. En tranche « TDD : non », build autorise implementer à déplacer un test précédent, FIX-42 le lui interdit | plugins/atelier/skills/build/SKILL.md:71 | corrigé (aef8e60) : aligné sur FEAT-43, remplace l'OD2 de FIX-42 |
| RD17. site/cycle/revue.md présente la scission comme exempte du contrôle des tests déplacés | site/cycle/revue.md:63 | corrigé (aef8e60) |
| RD18. Bilan et journal n'ont pas suivi la fusion (version, résolution, revue 3) | docs/work-items/FEAT-43-gel-test-deplace/report.md | corrigé (aef8e60) |

- Bilan de la revue : résolution de la fusion cohérente, RD19 de FIX-42 réglé ; trois alignements de consignes et de documents.
