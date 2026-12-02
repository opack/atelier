# Revue : FEAT-49 Sous-agent planner et site recentré sur la méthode

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->
## Revue 1 : tranche 1 : 2026-12-01
- Commit revu : 7219e69
- Base : d1a9a55

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Relance du planner : entrées et réglages à repasser non précisés | plugins/atelier/skills/plan/SKILL.md:29 | corrigé (5e2f207) |
| RD2. Fichier de tests nommé d'après le sujet, pas d'un sous-domaine | plugins/atelier/test/agent-settings-planner.test.mjs | reporté (tranche 2) : scission par sous-domaine par déplacement à l'identique, sans réouverture en tranche « TDD : non » |
| RD3. Détails de forme (titre répété, EPIC « sans forcer », ordre alphabétique) | plugins/atelier/skills/plan/SKILL.md:15, plugins/atelier/agents/planner.md:23, plugins/atelier/lib/agent-settings.mjs:12 | corrigé (5e2f207) |

- Bilan de la revue : aucun bloquant ; RD1 et RD3 corrigés, RD2 reporté à la tranche 2 (validé par Didier).

## Revue 2 : tranche 1 : 2026-12-01
- Commit revu : 81b6f24
- Base : d1a9a55
- Corrections depuis la revue 1 : 5e2f207

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD3 réglés ; RD2 reste reporté à la tranche 2.

## Revue 1 : tranche 2 : 2026-12-02
- Commit revu : d193842
- Base : 83d3792

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2 (repris). Fichier de tests nommé d'après le sujet, pas d'un sous-domaine | plugins/atelier/test/agent-settings.test.mjs, plugins/atelier/test/agent-settings-docs.test.mjs | corrigé (d193842), reporté de la tranche 1 |
| RD4. Page « Les sous-agents » : le rôle de chacun n'est pas décrit | site/agent/modes.md:1 | corrigé (576d47c) |
| RD5. Test de la commande agent-settings rangé dans le fichier docs | plugins/atelier/test/agent-settings-docs.test.mjs:66 | corrigé (576d47c) |
| RD6. Restes de la scission : DEFAULTS copié, helpers en double | plugins/atelier/test/agent-settings-docs.test.mjs:8 | exception acceptée (Didier, 2026-12-02) : copies au service de tests figés qui ne bougeront pas, risque théorique |
| RD7. plan.md cite un fichier de tests qui n'a jamais existé | docs/work-items/FEAT-49-sous-agent-planner/plan.md:11 | corrigé (576d47c) |

- Bilan de la revue : aucun bloquant ; AC-6, AC-7, AC-8 tenus ; RD2 réglé ; RD4, RD5, RD7 corrigés, RD6 accepté.

## Revue 2 : tranche 2 : 2026-12-02
- Commit revu : 102717d
- Base : 83d3792
- Corrections depuis la revue 1 : 576d47c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD4, RD5, RD7 réglés ; aucun point nouveau.

## Revue 1 : chantier : 2026-12-02
- Commit revu : cb443ab
- Base : 47e3637

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. EPIC-50 (AC-7, AC-9) vise des consignes de conception qui ont déménagé dans agents/planner.md et projet/pret-pour-ia.md | plugins/atelier/agents/planner.md:11 | reporté (« Dette et suites » du bilan, F1 ; coordination prévenue pour EPIC-50) |

- Bilan de la revue : AC-1 à AC-8 couverts, build et validation du plugin OK ; RD8 reporté au bilan.
