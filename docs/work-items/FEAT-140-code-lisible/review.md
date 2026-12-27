# Revue : FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-27
- Commit revu : 54da30bb3f305a5440955b75356b2665eecd6d1c
- Base : origin/main, base de fusion eb4dffb7cb47c98e031dc14fb0829e58693db7d0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Copies de référence ajoutées dans le diff, à confirmer par l'utilisateur | docs/code-references/README.md, identifiers.mjs, list-open.mjs | exception acceptée (Opack confirme avoir posé et commité ces trois fichiers, commit 9d5f7a8) |
| RD2. La section « Structure » de `CLAUDE.md` ne cite pas `docs/code-references/` | CLAUDE.md | corrigé (5d11e39), reporté de la tranche 1 |

- Informations :
  - Fusion à venir de `main` (FEAT-62) : conflit dans `decideWrite` de `lib/write-guard.mjs`. Garder le refus des références et `inAtelierRoot` ; reprendre de `main` `const { supersedes } = writingVocabulary(workItem).adr.fields` et `shownDocumentPath(config, relativePath)`. Fusion prévue avant la revue du chantier.
  - Si `docs/code-references` est un fichier au lieu d'un dossier, `atelier status` échoue avec `ENOTDIR` : erreur visible, cas improbable, aucun code ajouté.
  - `codeReferencesDirectory` n'est pas encore décrit dans `site/reference/commandes.md` : prévu en tranche 4.
- Bilan de la revue : AC-9 et AC-10 couverts, aucun code à corriger. RD2 vient d'une information du relecteur, que l'utilisateur a choisi de traiter.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-27
- Commit revu : b0aa07feca89ee254cabafe5ce301c9c297d0fe7
- Base : slice_base 744a56a02060569f36f69224832555fdebc0879a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. `build` ne relaie pas ce qu'`implementer` signale comme encore peu clair après une correction | plugins/atelier/skills/build/SKILL.md:129 | corrigé (b8e16f2) |
| RD4. `test-writer` ne dit pas que les règles laissent en place les utilitaires de test existants | plugins/atelier/agents/test-writer.md:35 | corrigé (b8e16f2) |

- Informations :
  - La réécriture de forme que demande un point de clarté est dite deux fois dans `implementer.md` : le plan le demande.
  - `test-reviewer` reçoit déjà le chemin des références, sans que son texte en parle : prévu en tranche 3.
  - Mots ajoutés par la tranche au commit revu, pour le bilan (EPIC-131) : 620.
- Bilan de la revue : AC-1, AC-2, AC-3, AC-5 et AC-11 couverts pour la part de la tranche. RD3 et RD4 corrigés par une phrase chacun, sans seconde revue, au choix de l'utilisateur.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-27
- Commit revu : 36a617d760d4b460a4dd6ba60e3f1e0e0527b1ab
- Base : slice_base b8e16f2acb709f64c998b1b32373b4e0d5adea54

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. L'essai de l'AC-7 attend un `RD` sur `skipCheck` là où `reviewer` peut rendre une information | docs/work-items/FEAT-140-code-lisible/plan.md | corrigé (01d938a) |
| RD6. `test-reviewer` ne classe ni un test figé hors périmètre ni un utilitaire de test existant | plugins/atelier/agents/test-reviewer.md:52 | corrigé (f14cedd) |

- Informations :
  - La puce de `reviewer.md` sur `docs/code-references/` est rangée dans « Tests du projet et tests de chantier », dont elle ne relève pas : sans effet.
  - En compagnon, cette puce viserait aussi un dossier du même nom chez le client : cas improbable, aucun texte ajouté.
  - L'essai de l'AC-7 n'exerce ni `test-writer` ni `test-reviewer` : leurs règles de lisibilité ne sont vérifiées que par revue.
  - Mots ajoutés par la tranche au commit revu, pour le bilan (EPIC-131) : 659.
- Bilan de la revue : AC-1, AC-2, AC-3, AC-4 et AC-11 couverts pour la part de la tranche. RD5 et RD6 corrigés par l'option A, sans seconde revue, au choix de l'utilisateur.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : tranche 4 : 2026-12-27
- Commit revu : 5d11e39377dc59cb9860c6686eae9e68c49eec63
- Base : slice_base 01d938ac69eb9afe7af30b745b5dd2d1036f3aa5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Gras hors des emplacements admis par l'ADR 0049 | site/cycle/implementation.md:52 | corrigé (5cb2d05) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. `limites.md` ne dit pas qu'en `minimal` l'IA tranche une modification des références | site/reference/limites.md:31 | corrigé (5cb2d05) |
| RD8. Le plan parle encore de « cinq règles » | docs/work-items/FEAT-140-code-lisible/plan.md:13 | corrigé (46c44b7) |

- Informations :
  - La revue sur défaut placé a tourné avant l'ajout des règles 6 et 7 dans `reviewer`, et n'a pas été rejouée : l'amendement ne le demande pas ; à dire au bilan.
  - Le style ancien d'`entries.mjs` n'y a pas été signalé : la règle « défaut antérieur = information » n'est vérifiée que par lecture.
  - Le bilan doit porter les choix et les coûts de l'AC-7, les revues d'essai non closes, la limite « un essai, une personne » et la suite sur le linter.
  - Mots des skills et des agents, pour le bilan (EPIC-131) : 57 464 sur `main`, 59 146 au commit revu, soit 1 682 de plus.
  - CI non consultée par le relecteur ; les mêmes contrôles sont verts en local.
- Bilan de la revue : AC-3, AC-4, AC-6, AC-7 et AC-8 couverts, la consignation de l'AC-7 restant à faire au bilan. RD2 réglé. Fusion de `main` relue : les deux apports sont gardés. RB1, RD7 et RD8 corrigés, sans seconde revue, au choix de l'utilisateur.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)

## Revue 1 : chantier : 2026-12-27
- Commit revu : 1bb9c260195b51198f7ba7d624eda07316342d6e
- Base : origin/main, d3bc8bd149e771dbe59b4a40dab33142bbcda490

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. La page sur la supervision donne l'ancienne définition d'une correction directe du relecteur de tests | site/fondations/supervision.md:129 | corrigé (ebb2c4f) |
| RD10. Le site ne dit pas que le code encore peu clair figure au résumé de la tranche | site/cycle/implementation.md:86 | corrigé (ebb2c4f) |
| RD11. Trois passages des documents du chantier recopient un autre document (ADR 0070) | decisions.md, plan.md | corrigé (07b340c) |

- Informations :
  - Les sept règles vivent en cinq endroits (quatre agents et `site/cycle/implementation.md`), sans contrôle : à citer en dette assumée.
  - Les documents du chantier dépassent les seuils de longueur de FEAT-145 : à justifier au bilan.
  - CI à constater à l'ouverture de la PR (AC-6, AC-8).
- Bilan de la revue : AC-1 à AC-11 couverts, la consignation de l'AC-7 restant à faire au bilan. Seconde fusion de `main` relue : rien de perdu, aucune contradiction. RD9 à RD11 corrigés, sans seconde revue, au choix de l'utilisateur.
- Validée par : utilisateur (supervision full : validée par l’utilisateur)
