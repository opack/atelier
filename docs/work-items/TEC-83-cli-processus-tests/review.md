# Revue : TEC-83 CLI dans le processus des tests

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : f9fccd5
- Base : 802bfb0 (merge-base avec origin/main)
- Relecteur : opus / high (recommandé)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Trois commits portent l'identifiant d'EPIC-55 (f2248d3, 00de7eb, 562ae02) | historique | exception acceptée (Didier, 2026-12-10) : amendement du parent fait volontairement sur cette branche, format respecté, réécrire l'historique n'apporte rien ; couvre aussi c5f773b, qui met à jour la ligne de risque du lot 7 du plan d'EPIC-55 (41 `catch`, 5 commandes refusées) |
| RD2. Aucun test pour une exception levée après une sortie simulée | plugins/atelier/test/helpers-cli.mjs:96 | test ajouté (4a906f1) : le comportement était déjà en place, le test le protège |
| RD3. Le refus renvoie à `atelierBinaryRun`, qui ne transmet pas l'entrée standard | plugins/atelier/test/helpers-cli.mjs:38 | test ajouté (4a906f1) : le refus d'une commande qui lit l'entrée standard renvoie vers `hookIn`, celui d'une commande asynchrone vers `atelierBinaryRun` (harnais corrigé dans le même commit, tests rouverts) |
| RD4. Le message d'une valeur levée qui n'est pas une `Error` diffère du binaire | plugins/atelier/test/helpers-cli.mjs:100 | test ajouté (4a906f1) : `util.format`, comme `console.error` dans `bin/atelier` |
| RD5. `atelierBinaryRun` avec `env` sans test | plugins/atelier/test/helpers-cli.mjs:142 | reporté (tranche 3) : au premier usage d'`env` par le binaire (accord Didier) |
| RD6. Fichier de tests à 397 lignes, `import` au milieu | plugins/atelier/test/helpers-cli.test.mjs:305 | test ajouté (4a906f1) : scission vers `helpers-cli-isolation.test.mjs`, `import` en tête, deux lignes reformatées |

- Bilan de la revue : aucun bloquant ; tests rouverts une fois pour RD2, RD3, RD4 et RD6 (753be1f), regelés à 4a906f1 (168a46c) ; suite 1 436/1 436.

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 02362ce
- Base : 802bfb0 (merge-base avec origin/main)
- Corrections depuis la revue 1 : 753be1f, 4a906f1, 168a46c, c5f773b, 02362ce
- Relecteur : opus / high (recommandé) ; RD2, RD4, RD6 vérifiés réglés, RD3 réglé sauf pour `close-follow-up` (RD7)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Le refus de `close-follow-up` renvoie vers `hookIn`, qui ne passe ni ses arguments ni un texte brut | plugins/atelier/test/helpers-cli.mjs:40 | test ajouté (919971e) : message propre à `close-follow-up` (binaire par `spawnSync` avec `input`), test de RD3 corrigé en conséquence (tests rouverts 87f4d63, accord Didier) |

- Idée (sans traitement) : le test de RD4 compare à `util.format`, pas au binaire ; une fausse `main` ne peut pas tourner dans le binaire.

## Revue 3 : tranche 1 : 2026-12-10
- Commit revu : 3296b13
- Base : 802bfb0 (merge-base avec origin/main)
- Corrections depuis la revue 2 : 87f4d63, 919971e, 7031db8, 3296b13
- Relecteur : opus / high (recommandé) ; RD7 vérifié réglé

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Idée (sans traitement) : `close-follow-up` est nommé en dur dans le message alors qu'il figure dans `stdinCommands` ; scinder la liste (hooks, texte brut) si elle grandit.

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : 41b860f
- Base : 60a53e5 (slice_base)
- Relecteur : opus / high (recommandé) ; suite 1 436/1 436 relancée ; aucun import mort, erreur d'`atelier()` compatible avec son seul test qui l'attrape

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Les commandes refusées partent au binaire sans trace, routage non consigné | plugins/atelier/test/helpers.mjs:68 | corrigé (entrée datée de `decisions.md`, commitée avec cette revue) : règle de `runCli` et liste des tests `overview` concernés, à reprendre dans l'inventaire de l'AC-4 (accord Didier) |
| RD9. Le paramètre `main` de `makeWorkItemsRepository` masque le `main` importé de la CLI | plugins/atelier/test/helpers.mjs:12 | corrigé (30f148c) : import renommé `cliMain`, rangé avec les imports de `lib/` (accord Didier) |
| RD10. `atelierBin` défini deux fois (`helpers.mjs` et `helpers-cli.mjs`) | plugins/atelier/test/helpers.mjs:34 | exception acceptée (Didier, 2026-12-10) : la correction rouvrirait les tests figés de la tranche 1 pour deux lignes, et un chemin changé casserait les tests tout de suite ; à reprendre si `helpers-cli.mjs` est rouvert |

- Idée (sans traitement) : en mode mesure, `runCli` pourrait signaler les commandes qu'il envoie au binaire.

## Revue 2 : tranche 2 : 2026-12-10
- Commit revu : cd84050
- Base : 60a53e5 (slice_base)
- Corrections depuis la revue 1 : 30f148c, cd84050
- Relecteur : opus / high (recommandé) ; RD9 vérifié corrigé, RD8 incomplet (RD11), RD10 consigné

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. La liste des tests de l'entrée RD8 oublie `overviewOf` (helpers-overview.mjs) et ses 5 appels | docs/work-items/TEC-83-cli-processus-tests/decisions.md:51 | corrigé (entrée RD8 complétée, commitée avec cette revue) : appels d'`overviewOf` ajoutés, règle étendue à tout utilitaire bâti sur `runCli`, `atelierWithEnv` ou `inClient` ; complète la correction de RD8 validée par Didier |
