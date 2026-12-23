# Revue : TEC-137 Alléger le CLAUDE.md du dépôt

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : chantier : 2026-12-23
- Commit revu : ec6b1c25ca526dfd2d3360f88b938c26bd8c7f18
- Base : c8c47bc43673b28284c9c6e676608b0ca7c39c1d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `docs-style.test.mjs` présenté comme vérifiant toute la règle de style du site, alors qu'il ne refuse que les marqueurs visibles | `CLAUDE.md:58` | corrigé (5a226c7) |
| RD2. Entrée de `decisions.md` sans le marqueur `(Claude)` | `decisions.md:3` | écarté (l'utilisateur a validé l'entrée avec le commit f573909, le marqueur a été retiré à ce moment) |
| RD3. `measure:tests -- --suite` annoncé comme mesurant les processus lancés, alors qu'il ne donne que des durées | `CLAUDE.md:41` | spec amendée (96d8a94), puce corrigée (5a226c7) |

- Informations :
  - « tant qu'atelier ne sert que son auteur » est plus court que la clause de réexamen de l'ADR 0037, cité en fin de puce ; teneur signée (SB1, SD1).
  - `CLAUDE.md:41` et `CLAUDE.md:70` ont perdu leur point final.
  - `21fcfd8` et `41c3ec3`, antérieurs au chantier, n'ont ni scope ni identifiant.
  - Version du plugin à monter avant la fusion.
- Bilan de la revue : AC-1 à AC-4 atteints à la relecture, AC-5 par `atelier checks` ; aucun bloquant.

## Revue 2 : chantier : 2026-12-23
- Commit revu : bc887ac058741cdd9b4d78054f00e42d516db47c
- Base : c8c47bc43673b28284c9c6e676608b0ca7c39c1d
- Corrections depuis la revue 1 : 96d8a94, 5a226c7, bc887ac

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `--suite` affiche aussi le nombre de tests et les conditions de mesure ; le résumé court de `CLAUDE.md:41` reste juste.
  - Version du plugin à monter avant la fusion.
- Bilan de la revue : RD1 et RD3 réglés, traitement de RD2 recevable, aucune régression ; AC-1 à AC-4 atteints, AC-5 par `atelier checks`.

## Revue 3 : chantier : 2026-12-23
- Commit revu : 464c73302ad9a980cf2603686aeeec2a54a87467
- Base : c8c47bc43673b28284c9c6e676608b0ca7c39c1d
- Corrections depuis la revue 2 : 464c733 (fusion de `main`, conflit résolu sur `CLAUDE.md`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Taille après la fusion : 8 725 octets, contre 9 971 pour le `CLAUDE.md` de `main`.
  - La version du plugin est celle de `main`.
- Bilan de la revue : les trois précisions ajoutées par `main` sont reprises, aucune puce raccourcie n'est revenue, les autres fichiers de `main` sont intacts ; AC-1 à AC-4 atteints, AC-5 par `atelier checks`.
