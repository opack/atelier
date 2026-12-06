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

## Revue 1 : tranche 3 : 2026-11-30
- Commit revu : 9ac2310
- Base : 9a0c438 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Place de la mention « (déduit) » mal décrite | site/reference/configuration.md:61 | corrigé (8b946a8) |
| RD6. Seconde ligne de l'exemple inventée | site/reference/configuration.md:58 | corrigé (8b946a8) : vrai message, et la ligne coupée par Claude Code |
| RD7. Comportement sous la version minimale de Claude Code jamais éprouvé | site/reference/limites.md:35 | corrigé (8b946a8) : versions minimales des mods selon la documentation de Claude Code, éprouvé en 2.1.332 ; pas d'essai sur une version antérieure aux mods (règle de Didier : pas de gestion des vieilles versions) |
| RD8. CLAUDE.md dit le mod « sans logique » | CLAUDE.md:8 | corrigé (8b946a8) : « sans logique d'état ni texte » |
| RD9. README non mis à jour | README.md:106-112 | corrigé (8b946a8) : puce « Bandeau d'état » |

- Bilan de la revue : aucun bloquant ; RD5 à RD9 retenus par Didier. Idées retenues : phrase `--band` en fin de cellule dans Commandes ; changement de branche externe visible aussi au prochain outil ou sur `/atelier:status`. Idées non retenues : format de l'entrée de `decisions.md`, mention VS Code non éprouvé.

## Revue 2 : tranche 3 : 2026-11-30
- Commit revu : 8b946a8
- Base : 9a0c438 (slice_base)
- Corrections depuis la revue 1 : 8b946a8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. « Claude Code la coupe » laisse croire à une seconde ligne tronquée | site/reference/configuration.md:62 | corrigé (2db2259) : « continue sur la ligne suivante : rien n’est tronqué », pour les deux lignes |
| RD11. « ni texte » trop absolu pour le mod (séparateur des segments) | CLAUDE.md:8 | corrigé (2db2259) : « ni texte affiché hors le séparateur des segments » |

- Bilan de la revue : RD5 à RD9 réglés ; RD10 et RD11 retenus par Didier. Idée retenue : seconde ligne du cas « sans chantier actif » dans la doc. Idée non retenue : « chaque outil qui change l'état » dans le README, simplification acceptable.

## Revue 3 : tranche 3 : 2026-11-30
- Commit revu : 2db2259
- Base : 9a0c438 (slice_base)
- Corrections depuis la revue 2 : 2db2259

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD10 et RD11 réglés ; aucun nouveau point. Idée non retenue : « aucune branche » sur une HEAD détachée, non décrit dans la doc.

## Revue 1 : chantier : 2026-12-01
- Commit revu : 360901f
- Base : 9908034 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Le bandeau ne reçoit pas l'environnement des hooks (`CLAUDE_PROJECT_DIR`) | plugins/atelier/hooks/band.mjs:19 | corrigé (d6985f9) : spec amendée (aaa7869), test ajouté (18d7d1a) |
| RD13. L'outil PowerShell (Windows) ne rafraîchit pas le bandeau | plugins/atelier/hooks/band.mjs:4 | corrigé (d6985f9) : spec amendée (aaa7869), test ajouté (18d7d1a), doc |
| RD14. L'essai réel du mod final n'est consigné nulle part | docs/work-items/FEAT-44-bandeau-etat-chantier/plan.md:34 | reporté (essai réel par Didier avant la clôture, consigné dans decisions.md) |

- Bilan de la revue : aucun bloquant ; RD12 à RD14 retenus par Didier. Idées non retenues : deux lancements au démarrage (sans effet visible), test AC-8 qui fige les hooks existants, compteur remis à zéro au rechargement à chaud, `--json` l'emporte sur `--band`.

## Revue 2 : chantier : 2026-12-01
- Commit revu : d6985f9
- Base : 9908034 (merge-base avec main)
- Corrections depuis la revue 1 : aaa7869, 8c079e4, 18d7d1a, d6985f9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14 (repris). L'essai réel du mod final n'est consigné nulle part | docs/work-items/FEAT-44-bandeau-etat-chantier/plan.md:34 | corrigé : essai fait par Didier le 2026-12-01 sur le dépôt atelier, bon ; consigné dans decisions.md |
| RD15. Il n'est pas vérifié que la racine de session vaut le `CLAUDE_PROJECT_DIR` des hooks | plugins/atelier/hooks/band.mjs:19-20 | reporté (Dette et suites du bilan : à éprouver après `/cd` ou un passage en worktree ; FIX si un écart apparaît, accord de Didier) |

- Bilan de la revue : RD12 et RD13 réglés ; RD14 traité par l'essai de Didier ; RD15 reporté au bilan. Idée non retenue : ajouter PowerShell aux listes des tests existants (couvert par un test à part).
