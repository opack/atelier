# Revue : FEAT-44 Bandeau d'état du chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-30
- Commit revu : 42b4e70
- Base : 9908034 (merge-base avec main après fusion de main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. « tests d'abord » affiché avant le plan, contre la prochaine étape et `atelier list` | plugins/atelier/lib/band.mjs:23 | corrigé (0edcf60) : spec amendée (be76a34), test ajouté (f306aae) |
| RD2. Apostrophe droite dans « tests d'abord », libellés de phase en double avec `lib/list.mjs` | plugins/atelier/lib/band.mjs:18-26 | corrigé (0edcf60) : apostrophe, spec amendée (be76a34), test ajouté (f306aae) ; mise en commun des libellés reportée à EPIC-14 (catalogue des messages, avec OD3) |

- Bilan de la revue : aucun bloquant ; RD1 et RD2 retenus par Didier, traités par amendement, réouverture des tests et correction avant la revue 2. Idée retenue : supprimer la ligne inatteignable de `phaseSegment`.

## Revue 2 : tranche 1 : 2026-11-30
- Commit revu : 0edcf60
- Base : 9908034 (merge-base avec main après fusion de main)
- Corrections depuis la revue 1 : be76a34, f306aae, 0edcf60

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD2 réglés ; aucun nouveau point. Idée non retenue : essai par la vraie CLI du cas « à planifier » (`files` lu au même endroit que pour la prochaine étape).

## Revue 1 : tranche 2 : 2026-11-30
- Commit revu : 3975917
- Base : 3c70006 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Un appel d'outil en échec ne rafraîchit pas le bandeau (`classic.PostToolUseFailure` non écouté) | plugins/atelier/hooks/band.mjs:62 | corrigé (9a0c438) : test ajouté (5aa478c), spec amendée (252a572) |
| RD4. Spec incohérente avec l'amendement e6adb52 (« dossier de la session », « horloge » du faux moteur) | docs/work-items/FEAT-44-bandeau-etat-chantier/spec.md:105 | spec amendée (252a572) |

- Bilan de la revue : aucun bloquant ; RD3 et RD4 retenus par Didier. Idées non retenues (la spec ne les demande pas, coût réel faible) : un seul `status` en cours par session lors d'une rafale d'appels, ne pas réécrire un bandeau identique.

## Revue 2 : tranche 2 : 2026-11-30
- Commit revu : 9a0c438
- Base : 3c70006 (slice_base)
- Corrections depuis la revue 1 : a781b19, 5aa478c, b782df1, 252a572, 9a0c438

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD3 et RD4 réglés ; aucun nouveau point. Idées non retenues : vérifier argv et racine du projet aussi après un échec (même `hook` que `classic.PostToolUse`), citer `classic.PostToolUseFailure` dans `decisions.md` (consigné dans l'amendement de la spec).
