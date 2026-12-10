# Revue : FEAT-108 Lier les lots d'un EPIC à leurs chantiers

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : 248f23b
- Base : 802bfb0 (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Masquage des commentaires réécrit au lieu de `visibleLines` (blocs de code, commentaire non refermé, `<!--` en cellule) | `plugins/atelier/lib/epic-lots.mjs:16-18`, `:49-55` | corrigé (8d00908) : lignes visibles lues par `visibleLines`, positions du texte d'origine gardées, `maskComments` retiré |
| RD2. Un `\|` dans le texte d'un lot donne un nombre de cellules faux sans nommer la cause | `plugins/atelier/lib/epic-lots.mjs:22-40`, `:67` | corrigé (c795a2c) : le message nomme la cause (option courte, choix de Didier) |
| RD3. Identifiant ou ordre en double : seul le second lot est nommé | `plugins/atelier/lib/epic-lots.mjs:144`, `:155-158` | corrigé (4e56258) : le message nomme le lot qui cite déjà l'identifiant, et les deux lignes pour un ordre en double |

- Bilan de la revue : aucun bloquant ; RD1 à RD3 corrigés sans test ajouté (accord de Didier).

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 4e56258
- Base : 802bfb0 (merge-base avec `main`)
- Corrections depuis la revue 1 : 8d00908, c795a2c, 4e56258

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. RD1 change ce que la lecture ignore sans que le plan ni `decisions.md` le disent | `docs/work-items/FEAT-108-lier-lots-epic-chantiers/plan.md:4`, `:31` | corrigé (33e30e5) : plan aligné sur la lecture par `visibleLines`, entrée datée dans `decisions.md` |
| RD5. Le conseil « retire le \| » est donné aussi quand une cellule manque | `plugins/atelier/lib/epic-lots.mjs:146-147` | corrigé (b2fc96d, libellé repris dans 83aabff) : conseil seulement pour des cellules en trop, « il manque des cellules » sinon |
| RD6. Libellés de RD3 ambigus (« le lot x », lot qui se cite lui-même, ligne du tableau sans l'en-tête) | `plugins/atelier/lib/epic-lots.mjs:138`, `:142`, `:159` | corrigé (83aabff) : doublons renvoyés à une ligne du plan, lot sans ordre nommé par sa ligne ; complété par RD7 |

- Bilan de la revue : aucun bloquant ; RD4 à RD6, causés par les corrections de la revue 1, corrigés (accord de Didier).
- Idée (sans traitement) : un `<!--` en fin de paragraphe n'est pas vu comme commentaire par `visibleLines`, comme dans toute la CLI.

## Revue 3 : tranche 1 : 2026-12-10
- Commit revu : 33e30e5
- Base : 802bfb0 (merge-base avec `main`)
- Corrections depuis la revue 2 : b2fc96d, 83aabff, 33e30e5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Un lot qui a un ordre reste nommé par son seul ordre, même en double | `plugins/atelier/lib/epic-lots.mjs:139` | corrigé (cd5423a) : « Lot N (ligne L du plan) », doublon d'ordre « déjà à la ligne L » |

- Bilan de la revue : aucun bloquant ; RD7 corrigé (accord de Didier).
- Idée (sans traitement) : une ligne aux cellules en trop fait lire la colonne « Chantier » au mauvais index, d'où un second message parasite.

## Revue 4 : tranche 1 : 2026-12-10
- Commit revu : cd5423a
- Base : 802bfb0 (merge-base avec `main`)
- Corrections depuis la revue 3 : cd5423a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; tranche 1 prête à valider.

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : f862d5b
- Base : cd5423a (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. La reprise par `rel_replaces` retire X de la cellule sans le dire | `plugins/atelier/lib/cli/epic-lots.mjs:112` | corrigé (28a1412) : le message ajoute « , à la place de X » |

- Bilan de la revue : aucun bloquant ; RD8 corrigé (accord de Didier).
- Idées (sans traitement) : un enfant déjà inscrit qui déclare ensuite `rel_replaces: X` (X dans la même cellule) ne retire pas X à la relance ; commentaire de `lotOf` sans `row` ; `shownVersions` calculé deux fois ; ligne de `--add` non indentée sous un tableau indenté ; tests purs de `withWorkItemInLot` et `withAddedLot` absents (esprit d'OD11).

## Revue 2 : tranche 2 : 2026-12-10
- Commit revu : 7a1bf68
- Base : cd5423a (slice_base)
- Corrections depuis la revue 1 : 28a1412

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. L'identifiant remplacé est recalculé dans `lib/cli` en relisant le plan écrit | `plugins/atelier/lib/cli/epic-lots.mjs:112` | corrigé (814146f) : fonction pure `replacedIn` partagée par `withWorkItemInLot` et la CLI, sans test (tests figés) |

- Bilan de la revue : RD8 vérifié corrigé ; aucun bloquant ; RD9 corrigé (accord de Didier).

## Revue 3 : tranche 2 : 2026-12-10
- Commit revu : dc9f701
- Base : cd5423a (slice_base)
- Corrections depuis la revue 2 : 814146f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 vérifié corrigé, sans régression ; aucun point ; tranche 2 prête à valider.
