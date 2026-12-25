# Revue : FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 2903fabfbf669545fd0b3d38b4d12eb4a5be44b5
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Clés de réponse Bash vues en session réelle (`bashEditDiff`, `gitOperation`, `hiddenRunFailure`), absentes des captures : un contrôle qui modifie un fichier du dépôt ne serait jamais reconnu, sans message | `plugins/atelier/lib/checks.mjs:28` | corrigé (e8e3b95), reporté de la tranche 3 : cas capturé et confirmé (`decisions.md`), limite écrite dans la page Limites |

- Informations :
  - Un contrôle `cd .. && X` lancé depuis un sous-dossier direct de la racine y ramène `cwd` et serait accepté : à nuancer dans la page Limites (tranche 3), avec le conseil `(cd app && npm test)`.
  - Un index git verrouillé par un hook concurrent peut aussi faire échouer la fin de tour (message, contrôles non lancés à ce tour) : rare et visible.
  - Plusieurs contrôles de même commande : choix consigné, sans test ; la tranche 2 réécrit cette condition et le testera.
  - `checks-hook.test.mjs` importe deux fois `helpers-companion.mjs` : cosmétique, fichier figé.
  - Le hook enregistre l'état d'après la commande, `atelier checks` celui d'avant : voulu par la spec.
- Bilan de la revue : code conforme à la spec, au plan et aux ADR ; aucun bloquant, un point à discuter.

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : 56e7ca5f189ada61d67bdc9195c71394b7d53c46
- Base : 20d91cc739b692dafcab0de6d5f6beaff84d46a0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Une clé inconnue de `gate.json` est recopiée sans message, contre l'ADR 0037 (« toutes les clés sont validées », fichiers d'état compris) ; choix figé par un test, tolérance déjà présente dans la fin de tour et `atelier checks` | `plugins/atelier/lib/checks.mjs:77` | reporté (section « Suites » du bilan) : lecture stricte de `gate.json` par ses trois lecteurs (hook, fin de tour, `atelier checks`), décidé par l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. L'écriture atomique existe en deux exemplaires, déjà divergents (`writeGateState`, `writeSessions`) | `plugins/atelier/lib/cli/checks.mjs:81` | corrigé (60118d3) |

- Informations :
  - Sous Windows, une lecture de `gate.json` refusée pendant un renommage concurrent vaudrait « illisible » : message, puis perte des autres clés. Raisonné, non observé ; à garder en tête pour l'essai Windows de la tranche 3.
  - `atelier checks` conserve sans message une clé `partialGreen` mal formée ; l'AC-9 ne vise que le hook, qui la signale au contrôle suivant.
  - Un `partialGreen` valide survit à un vert complet écrit par `atelier checks` ou la fin de tour : sans effet.
  - Vérifié à la main par le relecteur : écriture atomique (deux écrivains de 3 000 écritures, 94 914 lectures, aucune partielle) ; `gate.json` remplacé par un dossier ou sans droits : code 0 et message (Linux).
- Bilan de la revue : code conforme à la spec, aucun chemin vers un faux vert ; un écart à l'ADR 0037 et une duplication.

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 8d294d90e37aaa6cea03461e384e589e6b04fe06
- Base : 20d91cc739b692dafcab0de6d5f6beaff84d46a0
- Corrections depuis la revue 1 : 60118d3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'en-tête de `plugins/atelier/lib/cli/common.mjs` ne cite pas l'écriture des fichiers d'état : cosmétique.
  - `writeJsonAtomically` n'a pas de test propre : cohérent avec la décision de vérifier l'écriture atomique en revue.
- Bilan de la revue : RD2 est réglé, sans régression.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 0d23b20a49791953e21ee235de8e178d6cd6f634
- Base : cf09c65f667b26a205664b8a7de00dc4c5c74a1b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. `CLAUDE.md` promet sans condition que les contrôles ne sont pas relancés à la clôture, alors qu'un document modifié change l'état | `CLAUDE.md:14` | corrigé (8de0dfe) |
| RD4. Deux phrases inexactes sur la péremption des verts partiels et la suppression de `gate.json` | `site/reference/configuration.md:350` | corrigé (8de0dfe) |
| RD5. « Est refusée » laisse croire à un blocage, et l'introduction oublie le dossier courant | `site/reference/limites.md:69` | corrigé (8de0dfe) |

- Informations :
  - RD1 est réglé : cas capturé, limite documentée.
  - Une commande en échec ou interrompue n'appelle pas le hook : aucun `node` dans ces cas.
  - « Windows n'a pas été essayé » vaut pour une session réelle ; la CI lance les tests sous Windows.
  - Restent à écrire au bilan : les mesures de l'AC-7, la suite de RB1, les cas non essayés (Windows, `_host`).
- Bilan de la revue : AC-8 couvert élément par élément, AC-7 mesuré ; trois corrections de texte.

## Revue 2 : tranche 3 : 2026-12-23
- Commit revu : d3e0ceb3e38c207e9d4a58d5dfd34694ac2d1016
- Base : cf09c65f667b26a205664b8a7de00dc4c5c74a1b
- Corrections depuis la revue 1 : 8de0dfe

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : aucune nouvelle.
- Bilan de la revue : RD1, RD3, RD4 et RD5 sont réglés, sans régression.

## Revue 1 : chantier : 2026-12-23
- Commit revu : dee30672b38daf5ee04d8fdb60b19cb875878cff
- Base : 0027f5a3173956687203877df95862ce42c24ca8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. `recordFullGreen`, extraite en tranche 1 pour être partagée, n'a plus qu'un appelant depuis la tranche 2 | `plugins/atelier/lib/cli/checks.mjs:72` | corrigé (61aebf0) |

- Informations :
  - Quelques utilitaires de test sont recopiés entre `checks-hook.test.mjs` et `checks-partial.test.mjs` : fichiers figés, sans effet.
  - En compagnon, changer la commande d'un contrôle ne périme pas un vert complet déjà enregistré (antérieur au chantier) ; `atelier checks --force` le règle.
  - Un contrôle vu rouge en fin de tour, puis relancé en partie sur le même état, garde l'ancien message jusqu'au vert complet : conforme à l'AC-2.
  - Fusion d'`origin/main` (dee3067) vérifiée : un seul conflit, la version, 0.41.0 gardée.
  - À écrire au bilan : les mesures de l'AC-7, la suite de RB1, les cas non essayés en session réelle (Windows, `_host`).
- Bilan de la revue : AC-1 à AC-9 couverts, tranches cohérentes, aucun chemin vers un faux vert hors des limites documentées.

## Revue 2 : chantier : 2026-12-23
- Commit revu : 2d8c291671608652a0cccf109feed523b868982e
- Base : 0027f5a3173956687203877df95862ce42c24ca8
- Corrections depuis la revue 1 : 61aebf0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : aucune nouvelle.
- Bilan de la revue : RD6 est réglé, sans régression.
