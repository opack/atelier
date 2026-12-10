# Revue : FEAT-107 Titres de session configurables

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : 5c3982c
- Base : 802bfb0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `{slice}` et `{slices}` restent remplis pour un chantier clos, alors que la spec les veut vides à la clôture | `plugins/atelier/lib/title.mjs:42-61` | corrigé (6129a47 ; test ajouté 0f6cedb, commentaires 3422aae) : règle de clôture dans `sliceNumber`, choix de Didier |
| RD2. Cas « donnée absente » de l'AC-3 non testé pour `{id}` et `{progress}` | `plugins/atelier/test/title.test.mjs:48-62` | test ajouté (0f6cedb) : `{id}` et `{progress}` dans la table « donnée absente », choix de Didier |

- Bilan de la revue : aucun bloquant ; RD1 et RD2 à corriger (choix de Didier), par réouverture des tests puis correction du code.

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : dd93635
- Base : 802bfb0
- Corrections depuis la revue 1 : 0f6cedb, 6129a47, 3422aae

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD2 réglés, gel respecté, aucun nouveau point.

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : c2daab1
- Base : 02de454

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Statut par défaut recalculé (`data.status ?? 'draft'`) au lieu de `specStatus` | `plugins/atelier/lib/cli/title.mjs:41` | exception acceptée (Didier) : seul un `status:` vide diffère, la CLI n'en écrit jamais (ADR 0003), et `nextAction` écrit aussi `??` |
| RD4. Branche d'erreur de `renderTitle` morte dans `commandTitle` (format déjà validé par `formatError`) | `plugins/atelier/lib/cli/title.mjs:70-74` | corrigé (651a88f), reporté de la tranche 2 : la tranche 3 retouche ce fichier pour `hook-title` (choix de Didier) |

- Bilan de la revue : aucun bloquant ; contrat OD7 respecté (`step` vient de `stepWord`), aucun nom de personne dans le code, les tests ni le site ; OD8, OD12, OD13 restent reportés en tranche 3.
- Idée : la phrase provisoire du site (« La section complète… viendra ») est à remplacer en tranche 6, comme prévu.

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : 0cb6e1d
- Base : c2daab1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Décision du hook (canal de Projet, état illisible) codée dans `lib/cli/title-hook.mjs` et non dans une fonction pure de `lib/title.mjs` | `plugins/atelier/lib/cli/title-hook.mjs:50-68` | corrigé (5ee5405), reporté de la tranche 3 : fonction pure `titleHookAnswer` dans `lib/title.mjs`, avec ses tests purs (accord de Didier) |
| RD6. `OPTION_VARIABLE` exporté sans aucun import | `plugins/atelier/lib/cli/title.mjs:13` | corrigé (38318bb) |

- Bilan de la revue : aucun bloquant ; AC-8, 9, 10, 12, 13, 15, 16, 17 couverts par des tests verts, gel respecté (aucun test modifié depuis a1c47ab), RD4 de la tranche 2 réglé, hook essayé à la main (135 à 164 ms sur ce dépôt).
- Idée gardée pour la mesure de la tranche 6 : lire l'état avant le calcul git, pour sortir aussitôt d'une session renommée à la main.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 417bf7e
- Base : c2daab1
- Corrections depuis la revue 1 : 38318bb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD6 réglé, tests title* verts, gel respecté ; RD5 reste reporté en tranche 4.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : cb3080b
- Base : 4ae359b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Titre rendu vide testé en double dans la CLI, qui empêche d'effacer `warned` (OD21 non appliqué quand le format corrigé rend un titre vide) | `plugins/atelier/lib/cli/title-hook.mjs:60` | corrigé (c8f6e44) : ligne retirée, la décision revient à `titleHookAnswer` ; test ajouté (addc2a5) au niveau du hook (accord de Didier) |
| RD8. AC-14 et le §4 disent « une seule fois par session », le code prévient une fois par épisode d'erreur (OD21) | `docs/work-items/FEAT-107-titres-de-session/spec.md:131` | spec amendée (4070634) : « une seule fois par épisode d'erreur » (accord de Didier) |

- Informations :
  - RD5 réglé : la décision du hook vit dans `titleHookAnswer` (ADR 0026) ; seule la remise à zéro d'un état illisible reste dans la CLI (entrée / sortie).
  - Commentaire d'en-tête de `test/title-hook.test.mjs` (« outside a Project session ») périmé : à reprendre à une prochaine réouverture.
  - Double `import` du même module dans `test/title.test.mjs:3-4`, sans effet.
  - Le hook refait le calcul git à chaque prompt d'une session déjà avertie : rejoint l'idée gardée pour la mesure de la tranche 6.

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : c8f6e44
- Base : 4ae359b
- Corrections depuis la revue 1 : 4070634, addc2a5, c8f6e44

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. `plan.md` dit encore « `systemMessage` une fois par session » après l'amendement d'AC-14 | `docs/work-items/FEAT-107-titres-de-session/plan.md:17` | corrigé (4d4b644) : « une fois par épisode d'erreur » |

- Informations :
  - Retirer la ligne de RD7 a un seul effet de bord : format valide, titre vide et état illisible remettent l'état à `{}` (silence, code 0, AC-15), cohérent avec le cas d'un titre non vide.
  - Noms de tests gelés `title-hook.test.mjs:301` et `title.test.mjs:337` (« une seule fois par session ») et commentaire d'en-tête de `lib/cli/title-hook.mjs:2` à reprendre à une prochaine réouverture : vrais dans leur scénario.
  - `npm test` : 1 498 tests verts ; `check-commits` à 0.
