# Revue : FEAT-126 L'autopilot ne réclame un ADR proposé qu'avant la clôture

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-22
- Commit revu : b3f46e524e994481603846256ef59425066eb6d7
- Base : eec07d3856e5c695cfaefe7167212d4f58621c0b (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `autopilot.test.mjs` : la ligne « brouillon avec un ADR proposé » vérifie la nouvelle règle mais garde l'étiquette `[FEAT-79 AC-4, AC-5]` de son test ; AC-3 a son propre test étiqueté.
  - Le test d'ordre des arrêts recoupe en partie celui d'AC-6, plus strict.
  - `autopilot.test.mjs` atteint 388 lignes : le prochain ajout notable demandera de le scinder.
  - Textes de la skill et du site périmés jusqu'à la tranche 2, comme prévu ; ne pas fusionner entre les deux tranches.
- Bilan de la revue : aucun point ; cinq altérations du code dans une copie jetable font chacune échouer au moins un test de FEAT-126.

## Revue 1 : tranche 2 : 2026-12-22
- Commit revu : 12dbdc1de341750f96d386664fb9705f040029e5
- Base : b3f46e524e994481603846256ef59425066eb6d7 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. La consigne sur les champs qui fondent les décisions oublie `proposedAdrs` | `plugins/atelier/skills/autopilot/SKILL.md:51` | corrigé (ea02ba9) |
| RD2. Énumération à double « et » dans la ligne d'`atelier autopilot` | `site/reference/commandes.md:39` | corrigé (ea02ba9) |

- Informations :
  - `site/agent/autopilot.md` : l'arrêt causé par une réponse autre que « continuer » ne figure pas dans la liste des autres arrêts ; il est décrit dans la section dédiée de la page.
  - `proposedAdrs` n'est nommé que dans `site/reference/commandes.md` ; AC-8 est couvert par les deux pages ensemble.
  - Build du site non lancé par le relecteur ; lancé avant le commit de la tranche, il passe et l'ancre existe.
- Bilan de la revue : deux corrections directes de forme, AC-7 à AC-9 couverts.

## Revue 2 : tranche 2 : 2026-12-22
- Commit revu : 43d359ee7160f00e99aa81851946a2060072d657
- Base : b3f46e524e994481603846256ef59425066eb6d7 (slice_base)
- Corrections depuis la revue 1 : ea02ba9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : RD1 et RD2 réglés, aucune régression.

## Revue 1 : chantier : 2026-12-22
- Commit revu : 0da56f804e756fd4143a51abd347a6d7540084db
- Base : eec07d3856e5c695cfaefe7167212d4f58621c0b (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Revérifier l'écart de version avec `main` juste avant la fusion.
  - À reporter au bilan : dans un projet dont le dossier des ADR est hors des `freePaths`, accepter un ADR après la revue du chantier la périme.
  - `autopilot.test.mjs` : 388 lignes, sous le seuil de 400.
- Bilan de la revue : aucun point ; AC-1 à AC-9 couverts, code, skill et site cohérents.
