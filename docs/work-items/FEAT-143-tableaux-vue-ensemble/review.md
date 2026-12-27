# Revue : FEAT-143 Tableaux exploitables dans la vue d'ensemble

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : tranche 1 : 2026-12-27
- Commit revu : c8c3b9763508e1dcc575521bd7e2971fbe735ef8
- Base : fe03b95c491fc6da3814dee7c563a8bb59e754e4 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commentaires et variables gardant l'ancien sens de « started » | lib/problems.mjs:50, lib/overview-page-problems.mjs:57, lib/cli/ready.mjs:1, types/overview.d.ts:147 | |
| RD2. Deux textes du site inexacts sur les illisibles et sur `ready` / `blocked` | site/reference/configuration.md:238, site/reference/mises-a-jour.md:18 | |
| RD3. Cinq commits portent [EPIC-73] : 83cabda, cdd9d7c, 5d17848, 6a54e8a, f4ca0e0 | historique | exception acceptée (Claude, chacun ne modifie qu'un document d'EPIC-73, et les réécrire casserait le gel et un historique poussé) |

- Informations :
  - Lire « livré » dans la branche de référence ne contredit pas l'ADR 0041.
  - La branche de référence nulle en compagnon (lib/cli/ready.mjs:88) n'est exercée par aucun test ; AC-2 la couvrira en tranche 2.
  - Des assertions sur `result.blocked` ne vérifient presque plus rien ; celles sur `drafts` portent la vérification.
  - Le cas « brouillons seulement » est vérifié par deux tests de `ready.test.mjs`.
  - Avec des brouillons seuls, la page dit « Aucun chantier non commencé » jusqu'à la tranche 3 (decisions.md).
  - L'annonce « 0.51 » demande une clôture en `minor`.
- Bilan de la revue : AC-21 couvert pour la part de la tranche 1 ; deux corrections directes et une exception.
