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
