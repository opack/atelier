# Revue : FEAT-114 Monter la version à la clôture

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 72581311bfc85601c73c8029ff396161b5e0adf0
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Un fichier absent du second `git log` est écarté sans preuve qu'une montée de version l'explique | `plugins/atelier/lib/cli/version-bump.mjs:33-35` | corrigé (602e282) : un fichier n'est écarté que s'il figure dans un commit neutre et dans aucun autre ; test ajouté (b023e37) |
| RD2. Deux lectures presque identiques du même `git log` | `plugins/atelier/lib/cli/slices.mjs:75-87`, `plugins/atelier/lib/slices.mjs:240-270` | corrigé (602e282) : `codeCommitsSince` et `commitsOfLog` supprimées |
| RD3. `patchOf` recopie `gitRaw` | `plugins/atelier/lib/cli/version-bump.mjs:20-23` | corrigé (602e282) : `gitRaw` reçoit l'encodage |
| RD4. Deux règles consignées sans test : chemins non écrits comme git les liste, diff lu octet par octet | `plugins/atelier/test/version-bump.test.mjs`, `plugins/atelier/test/version-bump-neutral.test.mjs` | test ajouté (b023e37), avec un témoin neutre choisi par l'utilisateur |

- Informations :
  - `status --json` gagne la clé `versionProblems`, à documenter en tranche 5 comme `checksProblems` (`site/reference/configuration.md`).
  - `versionProblems` s'arrête au premier chemin fautif de `version.files`.
  - Aucun test ne couvre un enfant d'EPIC qui fusionne la branche d'intégration quand elle change un fichier déclaré ; une régression périmerait la revue à tort, de façon visible.
- Bilan de la revue : aucun bloquant, quatre corrections directes, toutes faites.
