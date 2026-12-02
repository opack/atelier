# Revue : FEAT-52 Dépôt compagnon

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-02
- Commit revu : 07737fb
- Base : 9908034

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Compagnon dans le dépôt du client accepté quand Claude est lancé dans un sous-dossier | `plugins/atelier/lib/cli/companion.mjs:73` | corrigé (6938d08) : zone interdite = racine git ; test 2cc5a24 |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Secret dans la clé par préfixe de transport `xxx::` ou `/` dans l'identifiant | `plugins/atelier/lib/companion.mjs:36` | corrigé (6938d08) : `null` dès qu'il reste `@` ou `:` dans le chemin ; test 2cc5a24 |
| RD2. Chemin canonique écrit dans le registre, tests figés en échec sur macOS | `plugins/atelier/lib/cli/companion.mjs:81` | corrigé (6938d08) : chemin tel que donné, rendu absolu ; canonisation réservée aux comparaisons ; test 2cc5a24 |
| RD3. Garde-fous OB1, OD3, OD4 (et RB1, RD1) sans test | `plugins/atelier/test/companion.test.mjs` | test ajouté (2cc5a24) |

- Bilan de la revue : tout corrigé avec l'accord de Didier. Points de l'overfit-checker de la tranche : OB1, OD1, OD3, OD4 corrigés (5267f86) ; OD2 (`insteadOf` non appliqué) non corrigé, limite à documenter en tranche 11 (decisions.md).
- Idées non retenues : retirer `?…`/`#…` de la clé, écriture atomique du registre, avertir quand le compagnon n'existe pas, refuser un compagnon dans l'arbre principal d'un worktree.

## Revue 2 : tranche 1 : 2026-12-02
- Commit revu : 6c1c301
- Base : 9908034
- Corrections depuis la revue 1 : 9d34496, 2cc5a24, 31db2be, 6938d08, 6c1c301

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2 (repris). Chemin relatif enregistré sous sa forme canonique sur macOS (`process.cwd()` physique) | `plugins/atelier/lib/cli/companion.mjs:85` | corrigé (b1d70ff) : chemin relatif résolu depuis la racine logique du projet |
| RD4. `canonicalPath` lève une erreur brute de Node, hors du message de `register` | `plugins/atelier/lib/cli/companion.mjs:50` | corrigé (b1d70ff) : message en français, commentaire qui dit que la fonction lève |
| RD5. Finitions : commentaire de `remoteKey` limité à l'hôte, double import de `node:fs` dans les tests | `plugins/atelier/lib/companion.mjs:43`, `plugins/atelier/test/companion.test.mjs:3` | corrigé (b1d70ff) pour le commentaire ; import à fusionner à la prochaine réouverture des tests, accord de Didier |

- Bilan de la revue : RB1, RD1, RD3 confirmés réglés ; RD2 repris, RD4, RD5 corrigés avec l'accord de Didier. Idée retenue (Didier) : le message de refus affiche la racine git telle que git la donne (b1d70ff).

## Revue 3 : tranche 1 : 2026-12-02
- Commit revu : ca3b191
- Base : 9908034
- Corrections depuis la revue 2 : b1d70ff, ca3b191

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Résolution logique d'un chemin relatif (RD2) et message de RD4 sans test | `plugins/atelier/lib/cli/companion.mjs:89` | reporté (tranche 2) : test du chemin relatif sous un projet atteint par un lien (`CLAUDE_PROJECT_DIR` logique, cwd physique), à la réouverture des tests de la tranche 2, avec la fusion de l'import en double (RD5) |
| RD7. Message d'erreur qui cite le compagnon quand c'est la racine du projet qui échoue | `plugins/atelier/lib/cli/companion.mjs:97` | exception acceptée (Didier, 2026-12-02) : le message de Node nomme déjà le vrai chemin, cas rare (droits refusés), rien n'est écrit |

- Bilan de la revue : RD2, RD4, RD5 confirmés réglés ; revue de la tranche 1 validée par Didier.
