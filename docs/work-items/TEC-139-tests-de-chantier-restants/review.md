# Revue : TEC-139 Retirer les tests de chantier ajoutés après TEC-80

## Revue 1 : chantier : 2026-12-23
- Commit revu : 6bb11464bec41de6a7ccc8b239bf790ced08f4a2
- Base : origin/main (base de fusion 8644590ad3f9249b50f097044c2098321aa4481e)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le journal annonce une « perte assumée » de trop par rapport à l'AC-2, et omet le `describe` renommé de `docs-adr` | `decisions.md` | corrigé (f52de36) |
| RD2. Le sujet du commit 84df607 porte `[EPIC-55]` : `check-commits` le signale | commit 84df607 | exception acceptée : Opack, 2026-12-23 : le sujet nomme à juste titre le chantier dont le document change ; le commit est poussé, le réécrire changerait des hashs déjà cités |
| RD3. AC-4 sans preuve : la CI n'a pas tourné, faute de PR | `spec.md` §5 | exception acceptée : Opack, 2026-12-23 : revue validée avant la CI, PR ouverte aussitôt ; le bilan ne déclare l'AC-4 tenu qu'avec la CI verte de la PR, citée |

- Informations :
  - `origin/main` a avancé d'un commit (47458ea, TEC-137), sans conflit ni effet sur les tests.
  - `EPIC-131-minimalisme/plan.md` cite encore `docs-test-labels.test.mjs` ; sans objet après la fusion.
  - Deux commentaires « Slice 5, … » restent dans `repo-state.test.mjs`, comme prévu : l'AC-3 ne vise que les noms.
- Bilan de la revue : AC-1, AC-2 et AC-3 tenus ; recensement et essais de mise en échec refaits par le relecteur, sans test manqué. `npm test` sous Linux : 2 957 tests, 0 échec, 3 ignorés.
