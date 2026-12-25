# Revue : TEC-75 Mesurer et accélérer la suite de tests

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-07
- Commit revu : 5a432f3
- Base : 0b9dadc (merge-base avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commit d'une décision d'EPIC-55 sous l'identifiant du parent (6f186a5) | `docs/work-items/EPIC-55-garder-tests-du-plugin/decisions.md` | exception acceptée (Opack) : décision du parent exigée par SD7, l'identifiant `EPIC-55` dit vrai sur son objet ; réécrire 5 commits poussés coûterait plus |
| RD2. Sortie par fichier de la mesure de départ non consignée | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (ce26587) : `measure-baseline.json` |
| RD3. Constats chiffrés non tirés des données, un pourcentage faux | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (ce26587) : 63 %, calculs des estimations écrits (borne haute), écart à 269 s présenté comme hypothèse |
| RD4. La mesure retire au chantier sa justification : seuil de l'AC-5, `maintenance.auto`, sort de la tranche 2 | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | |
| RD5. Le mode par fichier ne donne pas les conditions de mesure | `scripts/measure-tests.mjs` | corrigé (c375cd4) |
| RD6. Petites fragilités du script (`--suite` non numérique, nettoyage, guillemets) | `scripts/measure-tests.mjs` | corrigé (c375cd4) |

- Bilan de la revue : aucun bloquant ; comptes, médiane et lecture de la sortie vérifiés par le relecteur ; RD4 à trancher par `/atelier:amend` avant la tranche 2.

## Revue 2 : tranche 1 : 2026-12-07
- Commit revu : 818727a
- Base : 0b9dadc (merge-base avec `origin/main`)
- Corrections depuis la revue 1 : ce26587, c375cd4, 818727a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4 (repris). La mesure retire au chantier sa justification : seuil de l'AC-5, `maintenance.auto`, sort de la tranche 2 | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | |
| RD7. L'estimation « borne haute » n'en est pas une, un chiffre de l'exemple est faux | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (1c43cc0) : 18 `init`, 633 copies au plus, ordre de grandeur non mesuré |
| RD8. Mesure non refaite après la correction du script, sans justification écrite | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (1c43cc0) : entrée de `decisions.md`, comptage et chronométrage inchangés par c375cd4 |

- Bilan de la revue : RD2, RD3, RD5, RD6 vérifiés réglés ; mesure de départ valable. Idée retenue au passage (1c43cc0) : la maintenance suit chaque commit ou fusion.

## Revue 3 : tranche 1 : 2026-12-07
- Commit revu : 80a4809
- Base : 0b9dadc (merge-base avec `origin/main`)
- Corrections depuis la revue 2 : 1c43cc0, 80a4809

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4 (repris). La mesure retire au chantier sa justification : seuil de l'AC-5, `maintenance.auto`, sort de la tranche 2 | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | spec amendée (4fdd71d) : référence 123 s, `maintenance.auto false` en premier levier, modèles sous condition, AC-3 par fichier, seuils de l'AC-5 |

- Bilan de la revue : RD7 et RD8 vérifiés réglés ; reste RD4, à trancher par `/atelier:amend`.

## Revue 1 : tranche 2 : 2026-12-07
- Commit revu : 36f38cc
- Base : 0b155d1 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Le test de l'AC-4 ne vérifie que le HEAD du modèle | `plugins/atelier/test/helpers.test.mjs` | corrigé (ac7d903) : état complet du modèle comparé |
| RD10. Seuil absolu de l'AC-5 (6 550) à 34 `git` de marge si l'AC-2 est refait | `docs/work-items/TEC-75-mesurer-accelerer-suite/spec.md` | sans objet (reporté en tranche 3) : `main` non fusionnée depuis la mesure de départ, ses commits ne touchent ni `plugins/` ni `scripts/` (vérifié en revue 1 de la tranche 3) |
| RD11. Arbre mesuré non nommé, « 28 lignes » au lieu de 27, deux leviers dans un seul commit | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (bfc79e0) : arbre mesuré nommé, 27 lignes ; commit unique 36f38cc : exception acceptée (Opack), déjà poussé, la tranche 3 mesure un commit propre |
| RD12. Modèle à moitié construit laissé dans le dossier temporaire si `build` échoue | `plugins/atelier/test/helpers-templates.mjs` | exception acceptée (Opack) : code de test, cas limité à une suite déjà en échec, coût négligeable |

- Bilan de la revue : aucun bloquant ; chiffres de `decisions.md` recalculés depuis les JSON par le relecteur ; AC-3 tenu par fichier (rapport 3,00), `helpers.test.mjs` excepté et justifié ; 1077 tests verts, aucun modèle laissé dans `%TEMP%`.

## Revue 2 : tranche 2 : 2026-12-07
- Commit revu : cc615c3
- Base : 0b155d1 (`slice_base`)
- Corrections depuis la revue 1 : bfc79e0, ac7d903

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 et RD11 vérifiés réglés ; la correction RD9 ajoute quelques `git` à `helpers.test.mjs`, sans effet sur l'AC-3 (fichier déjà excepté) ; la tranche 3 mesure un arbre propre.

## Revue 1 : tranche 3 : 2026-12-07
- Commit revu : fe9b72b
- Base : e140603 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Seuil de durée tenu de 2 s pour une dispersion de 10 s, non dit | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (1274930) : gain de durée présenté comme non acquis, gain sûr sur les comptes, CLI désignée comme levier suivant |
| RD14. Durées de CI Windows sans gain visible, non dit | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (1274930) : durées CI trop bruitées, mesure locale |

- Bilan de la revue : chiffres de la mesure finale recalculés fichier par fichier, exacts ; arbre mesuré = code livré ; AC-6 tenu (1077 tests) ; CI verte sur `ae78939` et `fe9b72b` ; RD10 sans objet ; médiane consignée comme à l'AC-2, suffisante.

## Revue 2 : tranche 3 : 2026-12-07
- Commit revu : b7b48c2
- Base : e140603 (`slice_base`)
- Corrections depuis la revue 1 : 1274930, b7b48c2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. Comptes de la CLI présentés comme inchangés depuis le départ, `node` attribués à la seule CLI | `docs/work-items/TEC-75-mesurer-accelerer-suite/decisions.md` | corrigé (ced0a9b) : −44 `git` par la maintenance, un `node` par fichier de test |
| RD16. Fermeture de RD10 : « reporté de la tranche 3 » inverse le report | `docs/work-items/TEC-75-mesurer-accelerer-suite/review.md` | corrigé (ced0a9b) : « sans objet (reporté en tranche 3) » |

- Bilan de la revue : RD13 et RD14 vérifiés réglés, chiffres recalculés (dispersions, −35 %, durées des jobs Windows des 4 runs) ; fermeture de RD10 acceptée par l'outil.

## Revue 3 : tranche 3 : 2026-12-07
- Commit revu : 7de1aed
- Base : e140603 (`slice_base`)
- Corrections depuis la revue 2 : ced0a9b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD15 et RD16 vérifiés réglés (sommes des `measure-*.json` refaites).

## Revue 1 : chantier : 2026-12-08
- Commit revu : 287f8d2
- Base : 0b9dadc (`git merge-base HEAD main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Conséquences de la mesure non remontées à EPIC-55 : AC-9 déjà tenu (123 s), CLI dominante | `docs/work-items/EPIC-55-garder-tests-du-plugin/plan.md:33` | corrigé (440482c) : entrée datée dans `EPIC-55/decisions.md`, conception du lot 7 à relancer et AC-9 à amender |
| RD18. Levier `rev-parse` des utilitaires de test (1 842 `git`) jamais tranché | `docs/work-items/TEC-75-mesurer-accelerer-suite/plan.md:46` | reporté : suite au bilan (ouvrir un TEC ou rattacher au lot 7) ; l'estimation de `plan.md:11` reste, le journal fait foi |
| RD19. Le script de mesure comptera les `git` de la CLI dans ceux des tests après le lot 7 | `scripts/measure-tests-node-counter.mjs:13` | corrigé (440482c) : limite documentée dans `EPIC-55/decisions.md`, là où le lot 7 la lira |
| RD20. Commit d'une décision d'EPIC-55 sous l'identifiant du parent (440482c) | `docs/work-items/EPIC-55-garder-tests-du-plugin/decisions.md` | exception acceptée (Opack) : même motif que RD1, `commit-docs` refuse un fichier d'EPIC-55 sous l'identifiant TEC-75 |

- Idées du reviewer, pour le bilan : « 28 lignes » de l'amendement 2 contre 27 dans `decisions.md` ; mention « EPIC-55 : lots 2 et 7 » de `CLAUDE.md:15` à revoir à la clôture d'EPIC-55 ; un `npm test` à 314 s sous charge, au-dessus des 300 s de `checkTimeoutSeconds` ; le bilan doit reprendre les mesures des AC-1, AC-2 et AC-5, SD8 et la suite `check-plan` / `set-reviewed`.
