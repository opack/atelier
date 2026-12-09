# Revue : FIX-66 Suite de tests en échec sous Windows

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : 2026-12-03
- Commit revu : 4c956c2
- Base : 206d2f1 (merge-base avec `main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `checkTimeoutSeconds: 300` répète la valeur par défaut (`lib/common.mjs:28`) | `.claude/atelier.json:6` | exception acceptée (Opack, 2026-12-03) : la valeur explicite est voulue par l'amendement signé et rappelle le besoin mesuré sous Windows ; la retirer demanderait un nouvel amendement pour aucun gain actuel (verdict du relecteur suivi) |

- Bilan de la revue : les cinq critères sont conformes, tous vérifiés hors test comme le prévoit la spec.
  - AC-1 et AC-3 : sur un clone neuf de la branche fait avec `core.autocrlf=true`, `npm test` donne 860 tests, 860 pass, 0 fail. `git ls-files --eol` donne 414 fichiers en `w/lf`, 1 en `w/none` (`docs/decisions/.gitkeep`, vide), et un seul en `w/crlf` : `plugins/atelier/bin/atelier.cmd`.
  - AC-2 : `git archive HEAD` dans le conteneur `node:20` (v20.20.2) donne 864 tests, 864 pass, 0 fail. Les 4 tests de plus que sous Windows ne tournent que sous Linux (`list-open.test.mjs:113`, `list-open-exit.test.mjs:10` et `:30`).
  - AC-4 : la recherche, refaite par le reviewer, ne trouve aucun `.pathname`. Les `import(` restants importent un chemin relatif.
  - AC-5 : `atelier checks` sort en code 0.
- Reste SD5, hors code : rappeler la renormalisation des checkouts Windows dans la description de la PR et dans le bilan.
