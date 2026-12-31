# Revue : FEAT-69 Bascule réglable sur la branche créée par /atelier:new

## Revue 1 : tranche 1 : 2026-12-25
- Commit revu : 05a93cf21a9943d67e61acc56f0e2fe2fc435e93
- Base : origin/main (2175ca925c49c732648bf5043c48cb3c8d10d88b)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `lib/common.mjs` passe de 390 à 396 lignes, pour une limite de 400 : le prochain ajout au socle risque d'imposer une scission.
  - `SWITCH_MODES` est exporté sans utilisateur hors de son module ; le test de contrat de la tranche 2 doit s'en servir, à vérifier à sa revue.
  - `--user --switch` prend `--switch` pour la valeur de l'option ; sans effet tant que la skill cite la valeur entre apostrophes, ce que le test de contrat de la tranche 2 doit garder.
- Bilan de la revue : AC-1 à AC-5 couverts chacun par un test ; conduite d'`agent-settings` inchangée ; tests figés intacts ; fusion de `main` sans conflit résolu à la main.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-25
- Commit revu : bab2a4ce7e29bdd3caf459d9a646a42195c20bdf
- Base : 05a93cf21a9943d67e61acc56f0e2fe2fc435e93

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Essai manuel d'AC-6, mené avec `claude -p --plugin-dir ./plugins/atelier` dans des dépôts jetables à remote local, avec `--no-switch` :
    - retour normal : spec commitée et poussée sur la branche du chantier, copie de travail revenue sur sa branche d'origine, sans la spec ; le message de fin donne la branche, l'étape suivante et l'avertissement sur les retouches ;
    - push refusé par le remote : échec signalé, retour effectué quand même ;
    - HEAD détachée au lancement (AC-10) : reste sur la branche créée et dit pourquoi ;
    - `git switch --no-guess` vers une branche disparue en local mais présente sur le remote (AC-11) : échoue, sans la recréer.
  - Non essayés : le mode `ask`, le mode compagnon, et l'option réglée à `revenir` ou `demander`. La spec ne l'exige pas (AC-7 se vérifie par revue, AC-2 teste la traduction des valeurs).
  - Les trois informations de la revue de la tranche 1 sont levées : `SWITCH_MODES` sert au test de contrat du manifeste, l'appel exact est gardé par un test, `lib/common.mjs` n'est plus touché.
- Bilan de la revue : AC-6 à AC-14 couverts ; `claude plugin validate` et la construction du site passent ; aucun test existant modifié.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : chantier : 2026-12-25
- Commit revu : 858622fe9f990effa0cdcd55552e06668f17d0c7
- Base : origin/main (2175ca925c49c732648bf5043c48cb3c8d10d88b)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `lib/common.mjs` est à 396 lignes pour une limite de 400 : la revue de la tranche 2 dit cette information levée, mais elle vaut toujours pour le prochain chantier qui touchera au socle.
  - Le mode `ask`, le compagnon et l'option réglée par `/plugin configure` n'ont été vérifiés que par lecture et par les tests de la commande, comme la spec l'admet ; le premier usage réel avec `revenir` ou `demander` en sera l'épreuve.
- Bilan de la revue : AC-1 à AC-14 couverts, chacun par le moyen que nomme la spec ; tranches cohérentes entre elles ; aucun ADR contredit ; suite entière verte, plugin validé, site construit.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
