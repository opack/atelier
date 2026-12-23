# Revue : FEAT-67 Fermer une suite depuis /atelier:follow-ups

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-03
- Commit revu : d062ffb
- Base : 3550d81

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Champ `line` des suites calculé mais jamais lu | `plugins/atelier/lib/follow-ups.mjs:81` | corrigé (085ed39) |
| RD2. Le journal affirme à tort qu'un `\r` isolé n'est pas refusé | `docs/work-items/FEAT-67-fermer-suites/decisions.md:59` | corrigé (f07ad10) ; le contrôle `/[\r\n  ]/` et son test vont dans la commande de la tranche 2 |
| RD3. « nature de fermeture » dans le message, « genre » dans la spec | `plugins/atelier/lib/follow-ups.mjs:168` | corrigé (085ed39) |
| RD4. L'en-tête du module ne mentionne pas l'écriture | `plugins/atelier/lib/follow-ups.mjs:1` | corrigé (085ed39) |
| RD5. Fermer une suite qui porte une ligne de fermeture mal formée | `plugins/atelier/lib/follow-ups.mjs:164` | exception acceptée (Opack, 2026-12-03 : modifier une ligne existante est hors périmètre, la ligne valide l'emporte ; mention dans le skill en tranche 3, voir decisions.md) |

- Bilan de la revue : aucun bloquant ; AC-2, AC-3, AC-4, AC-7 couverts ; OD1 et OD3 de la vérification de surapprentissage reportés en tranche 2 (decisions.md).

## Revue 2 : tranche 1 : 2026-12-03
- Commit revu : f07ad10
- Base : 3550d81
- Corrections depuis la revue 1 : 085ed39, f07ad10

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Commentaire de `readFollowUpsSection` non replié après le retrait de `line` | `plugins/atelier/lib/follow-ups.mjs:37` | reporté (tranche 2) : repli au passage dans un commit qui touche déjà ce fichier |

- Bilan de la revue : corrections de RD1 à RD4 vérifiées, RD5 consigné ; aucun bloquant.

## Revue 1 : tranche 2 : 2026-12-04
- Commit revu : f73791f
- Base : f07ad10

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6 (repris). Commentaire de `readFollowUpsSection` non replié après le retrait de `line` | `plugins/atelier/lib/follow-ups.mjs:37` | corrigé (14539f9), reporté de la tranche 1 |
| RD7. Tests des refus reportés à une réouverture qui n'aurait pas lieu (OD4 à OD7), `assertRefused` qui accepte un plantage | `plugins/atelier/test/follow-ups-close-command.test.mjs:67` | test ajouté (20fb621) |
| RD8. `process.stdin.isTTY` rend l'entrée standard non bloquante sous Unix | `plugins/atelier/lib/cli/follow-ups.mjs:47` | corrigé (14539f9) |
| RD9. Règle des chantiers qui citent une suite recopiée dans la couche CLI | `plugins/atelier/lib/cli/follow-ups.mjs:111` | corrigé (14539f9) |
| RD10. `rel_origin` en dur et « ce chantier » au singulier dans le refus « en cours » | `plugins/atelier/lib/follow-ups.mjs:223` | corrigé (14539f9) |
| RD11. Troisième copie locale d'un « afficher puis sortir avec 1 » (`refuse`, `fail`) | `plugins/atelier/lib/cli/follow-ups.mjs:40` | reporté (suite du bilan : petit chantier REF, un `fail` partagé dans `lib/cli/common.mjs`, hors périmètre de FEAT-67) |

- Bilan de la revue : aucun bloquant ; AC-1, AC-2, AC-5, AC-6 couverts, AC-7 par le test pur de la tranche 1 ; tests rouverts pour RD7.

## Revue 2 : tranche 2 : 2026-12-04
- Commit revu : 96ba264
- Base : f07ad10
- Corrections depuis la revue 1 : da8b4cc, 20fb621, 03f632d, 14539f9, 96ba264

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : corrections de RD6 à RD10 vérifiées ; RD11 à reprendre dans la section « Suites » du bilan à la clôture.

## Revue 1 : tranche 3 : 2026-12-04
- Commit revu : 72861ed
- Base : aef938f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Un antislash double arrive simple dans le bilan, le journal affirme qu'aucun caractère ne se perd | `plugins/atelier/skills/follow-ups/SKILL.md:39` | corrigé (69561b6, 1aed7ca) : le skill compare la ligne écrite au texte avant de commiter, journal rectifié |
| RD13. Une demande de fermeture déroule aussi la liste et récupère le remote deux fois | `plugins/atelier/skills/follow-ups/SKILL.md:14` | corrigé (69561b6) |
| RD14. Aucun avertissement sur la fermeture depuis la branche d'un SPIKE, refusée à sa clôture | `plugins/atelier/skills/follow-ups/SKILL.md:47` | corrigé (69561b6) |
| RD15. `plan.md` cite encore `README.md` après l'amendement d'AC-11 | `docs/work-items/FEAT-67-fermer-suites/plan.md:18` | corrigé (1aed7ca) |

- Bilan de la revue : AC-8 à AC-11 couverts par revue du skill et `npm test` ; quatre points à discuter, tous corrigés.

## Revue 2 : tranche 3 : 2026-12-04
- Commit revu : 7f8be17
- Base : aef938f
- Corrections depuis la revue 1 : 69561b6, 1aed7ca, 7f8be17

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. La comparaison de RD12 met face à face la ligne entière et le texte seul | `plugins/atelier/skills/follow-ups/SKILL.md:52` | corrigé (fae3bba) |

- Bilan de la revue : corrections de RD12 à RD15 vérifiées.
- Idée non retenue : sur un SPIKE signé, citer la suite dans `rel_origin` demande un amendement ; le skill pourrait le dire.

## Revue 3 : tranche 3 : 2026-12-04
- Commit revu : d42a709
- Base : aef938f
- Corrections depuis la revue 2 : fae3bba, d42a709

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : correction de RD16 vérifiée ; aucun point ouvert.

## Revue 1 : chantier : 2026-12-04
- Commit revu : 2306795
- Base : 3550d81

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Refus sur la branche d'un SPIKE dans le skill seul, alors que celui sur la branche par défaut est dans la commande ; choix non consigné | `plugins/atelier/skills/follow-ups/SKILL.md:40` | reporté (suite du bilan : déplacer le refus dans `atelier close-follow-up`, avec un test et un amendement ; choix consigné dans decisions.md, b227abb) |
| RD18. Contrôles d'entrée (genre, texte vide, suite introuvable) écrits deux fois, avec des messages différents | `plugins/atelier/lib/cli/follow-ups.mjs:86` | exception acceptée (par l'utilisateur, 2026-12-04 : doublon assumé d'une fonction pure utilisable seule, aucun échec réel ; verdict du relecteur) |
| RD19. Glossaire et référence des commandes restés sur l'ancien état (fermeture d'une suite, renvoi de `/atelier:close <ID>/Fn`, refus non listés) | `site/reference/glossaire.md:21` | corrigé (b1bdc1f) |
| RD20. `plan.md` cite encore le champ `line` retiré et `process.stdin.isTTY` remplacé | `docs/work-items/FEAT-67-fermer-suites/plan.md:5` | corrigé (b227abb) |

- Bilan de la revue : aucun bloquant ; AC-1 à AC-11 couverts ; RD11 et RD17 à reprendre en suites du bilan.

## Revue 2 : chantier : 2026-12-04
- Commit revu : be6f60b
- Base : 3550d81
- Corrections depuis la revue 1 : b1bdc1f, b227abb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : corrections de RD17, RD19 et RD20 vérifiées ; aucun point ouvert.
