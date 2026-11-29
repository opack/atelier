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

## Revue 1 : tranche 2 : 2026-11-29
- Commit revu : 907d3de
- Base : c113fbe

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Preuve de l'AC-3 contradictoire avec AC-2 et AC-4 : `compare.mjs` sort en échec, trois références différentes | `docs/work-items/REF-41-identifiants-anglais/compare.mjs:75` | spec amendée (7a66485) : deux comparaisons à 0 écart ; corrigé (0e6b174) : commit cible et `--no-table` dans `compare.mjs`, commits notés dans `decisions.md` |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Commentaires rendus faux (`chantier-facts.mjs`, « scan à venir », `chantierSource` absent de la liste) | `plugins/atelier/test/architecture-identifiers.test.mjs:9` | reporté (tranche 3) |
| RD5. AC-4 sans test qui le cite | `plugins/atelier/test/identifiers.test.mjs` | corrigé (0e6b174) : test `[REF-41 AC-4]` |
| RD6. Variable locale `found` qui masque la fonction `found` | `plugins/atelier/test/architecture-identifiers.test.mjs:90` | corrigé (0e6b174) |

- Bilan de la revue : renommage pur prouvé de façon indépendante (table rejouée, diff mot à mot) ; preuve de l'AC-3 réécrite par amendement.

## Revue 2 : tranche 2 : 2026-11-29
- Commit revu : bcc7f4b
- Base : c113fbe
- Corrections depuis la revue 1 : 7a66485, 0e6b174, bcc7f4b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. `compare.mjs` tolère encore des tests ajoutés dans le fichier d'architecture, contre l'AC-3 amendé | `docs/work-items/REF-41-identifiants-anglais/compare.mjs:193` | corrigé (9d4014d) |
| RD8. `plan.md` cite encore cd97c5d ; procédure de fusion de `main` non adaptée | `docs/work-items/REF-41-identifiants-anglais/plan.md:4` | corrigé (9d4014d) |

- Bilan de la revue : RB1, RD5, RD6 vérifiés réglés ; les deux comparaisons de l'AC-3 rejouées à 0 écart (contre-épreuve en `--no-table` détectante). RD7 et RD8 ne touchent que les documents et scripts du chantier : pas de relance, sur accord de Didier.
- Idée (sans traitement) : ligne parasite « TAP version 13 » de `compare.mjs`.

## Revue 1 : tranche 3 : 2026-11-29
- Commit revu : fcdad98
- Base : 9d4014d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. Commentaire fusionné : la comparaison de l'AC-3 sort à 1 écart | `plugins/atelier/test/architecture-old-names.test.mjs:7` | corrigé (615d17b) |
| RB3. Trois commentaires citent encore `chantier.revue` ou `chantier`, contre l'AC-5 | `plugins/atelier/lib/close.mjs:71` | corrigé (615d17b) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4 (repris). Commentaires rendus faux par la tranche 2 | `plugins/atelier/test/architecture-identifiers.test.mjs:9` | corrigé (fcdad98), reporté de la tranche 2 ; l'ajout de `chantierSource` au commentaire est écarté : l'AC-5 interdit de citer un ancien identifiant (voir decisions.md) |
| RD9. `compare.mjs --comments` ignore les anciens identifiants d'un seul segment entre backticks | `docs/work-items/REF-41-identifiants-anglais/compare.mjs:206` | corrigé (615d17b) |

- Bilan de la revue : anglais des commentaires, puce de CLAUDE.md (AC-6) et version 0.11.1 jugés justes.

## Revue 2 : tranche 3 : 2026-11-29
- Commit revu : 8cc25ad
- Base : 9d4014d
- Corrections depuis la revue 1 : 615d17b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RB2, RB3, RD9 vérifiés réglés ; comparaison de l'AC-3 à 0 écart, `--comments` vide sur HEAD et détectant les trois cas de RB3 sur fcdad98.
- Idée (sans traitement) : `--comments` ne regarde que le premier segment d'un chemin entre backticks (`x.revue` passerait) ; aucun cas dans le code.

## Revue 1 : chantier : 2026-11-29
- Commit revu : b2efacd
- Base : cd97c5d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : preuves de l'AC-3 et de l'AC-5 rejouées à 0 (contre-épreuves détectantes) ; `bin/atelier` de cd97c5d et de HEAD comparés sur ce dépôt : seules changent les clés `workItem` et `workItemSource` de `status --json` ; `claude plugin validate` réussi ; 637 tests verts.
- Remarque : le §1 de la spec dit qu'aucune clé entre guillemets ne contient un mot visé ; l'arbitrage `'chantiersDir'` (decisions.md) en crée une, voulue.
