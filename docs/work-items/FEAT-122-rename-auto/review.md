# Revue : FEAT-122 Rendre le titre de session à atelier par /rename auto

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-16
- Commit revu : 68a53c260170eae02bab51d1ccbeaf270bf57133
- Base : origin/main (1af56f503ea484bb146cf8e8f87bd6d8b9a25bcf)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Import devenu inutile dans title.test.mjs après la scission | `plugins/atelier/test/title.test.mjs:4` | corrigé (2594dc8) : tests rouverts sur décision d'Opack, puis regelés |

- Informations :
  - Le commentaire de `shouldWriteTitle` enchaîne deux « and when » et ne cite pas les espaces ignorés : retouche de forme possible.
  - Dernier titre `auto` puis titre courant `AUTO` : une seule réécriture, pas une boucle (accepté au plan).
  - La scission c0b5ce2 est un déplacement à l'identique, hors le nom corrigé du test d'`isOff` (FEAT-107/F3, décidé par l'utilisateur).
  - Aucun test modifié après `tests_commit` 8f5688d.
- Bilan de la revue : aucun bloquant ; RD1 relevé de correction directe en décision (il touche un test figé), corrigé par réouverture des tests (choix d'Opack).

## Revue 2 : tranche 1 : 2026-12-16
- Commit revu : 9d78975cdd37c84af2fc2f3ed8072560fe174334
- Base : origin/main (1af56f503ea484bb146cf8e8f87bd6d8b9a25bcf)
- Corrections depuis la revue 1 : 2594dc8 (RD1)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD1 vérifié : l'import a disparu, aucune assertion touchée ; réouverture, relecture, regel (2594dc8) et vérification du surapprentissage refaite, conformes aux ADR 0006 et 0012.
  - Forme : l'amendement de réouverture de la spec écrit « retirer l import » sans apostrophe, sans effet.
- Bilan de la revue : aucun point ; la tranche 1 peut être validée.

## Revue 1 : tranche 2 : 2026-12-16
- Commit revu : 1e53b715eb0b17d33dc06ad76303043dcc91765d
- Base : slice_base 64b86886571c87ba2e6e3ec35e7f50dfb29a5165

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. L'entrée de l'essai d'AC-8 ne nomme pas le geste ni l'accord | `docs/work-items/FEAT-122-rename-auto/decisions.md:32-37`, `site/reference/limites.md:124` | corrigé (581ed51) : renommage fait dans l'app, nommé dans l'entrée et sur le site ; texte validé par Opack |
| RD3. La page de configuration ne donne pas la version éprouvée | `site/reference/configuration.md:340` | écarté (Opack) : AC-7 porte sur les deux pages ensemble, et le site range les versions dans les limites, jamais dans la configuration |
| RD4. Phrase de version redondante dans les limites | `site/reference/limites.md:124` | corrigé (581ed51) |

- Informations :
  - La ligne 117 de `limites.md` (sous-point cloud) n'est pas touchée : l'exception `/rename auto` est donnée au point général (ligne 114).
  - Le transcript confirme Claude Code 2.1.351 et un titre local exactement `auto`.
  - La limite de l'essai (hook lancé à la main, titre local resté `auto`) relève d'une suite du bilan.
  - `npm run build` du site n'a pas pu tourner dans le conteneur ; aucune ancre ni aucun lien modifié.
- Bilan de la revue : aucun bloquant ; RD2 (décision) corrigé, RD3 écarté, RD4 corrigé.

## Revue 2 : tranche 2 : 2026-12-16
- Commit revu : 0b8d5ca67d9377bef3a5da5c201da5698f9849af
- Base : slice_base 64b86886571c87ba2e6e3ec35e7f50dfb29a5165
- Corrections depuis la revue 1 : 581ed51 (RD2, RD4), 2987909 (entrée de l'essai d'AC-8, RD2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD2 et RD4 vérifiés : le site nomme le renommage fait dans l'app (Claude Code 2.1.351), `/rename auto` passe par le même titre local, les deux réserves sont fusionnées ; AC-7 reste tenu.
  - Forme : le titre de l'entrée de l'essai et sa ligne « Limite » parlent encore de `/rename auto` ; la ligne « Geste » lève l'ambiguïté.
  - L'écart au texte strict d'AC-8 (essai fait depuis l'app) a été tranché à RD2.
- Bilan de la revue : aucun point ; la tranche 2 peut être validée.

## Revue 1 : chantier : 2026-12-17
- Commit revu : 35be00931d40d65716d2d9ed6c416124c5811d7e
- Base : origin/main (merge-base 1af56f503ea484bb146cf8e8f87bd6d8b9a25bcf)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La version reste à monter (`npm run version:minor`) avant la fusion, comme le prévoit le plan.
  - `title-hook.test.mjs` compte 381 lignes : le prochain ajout imposera la scission en `title-hook-auto.test.mjs`.
  - Avec le format `off` ou sans chantier actif, le hook n'a aucun titre à poser et la session garde `auto` ; `configuration.md:340` (« dès qu'un chantier est actif ») et l'ADR 0051 le disent déjà.
  - La reprise du titre local au prompt qui suit `auto`, par le hook publié, reste à éprouver après la fusion : suite du bilan.
- Bilan de la revue : aucun point ; AC-1 à AC-8 couverts, tranches, spec, plan, décisions et ADR cohérents.
