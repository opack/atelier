# Revue : FEAT-149 Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : chantier : 2026-12-27
- Commit revu : a6c9828012db83e40586af341fd72c7b25fce3fc
- Base : origin/main (9bee52a8bf5b2310d3b484e743712137d4f630b4)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. La conséquence d'un refus de push est inexacte en compagnon | `site/projet/installation.md:44` | corrigé (1107136) |
| RD2. `/atelier:plan` ne dit la conséquence pour les lots que si le push échoue, pas s'il est refusé | `plugins/atelier/skills/plan/SKILL.md:66` | corrigé (1107136) |
| RD3. Après un refus, `/atelier:move` ne prévient pas que le commit disparaît avec le conteneur (essai 1) | `plugins/atelier/skills/move/SKILL.md` (§4), `plugins/atelier/skills/use/SKILL.md` (§3) | corrigé (1107136) |

- Informations :
  - FEAT-144 ajoutera une seconde autorisation à la section Process, valable en compagnon : « l'autorisation de la section Process » (`move` §4) et « la ligne refusée » (`init` §3) devront alors nommer celle de la branche du chantier.
  - En compagnon sans restriction de push, la ligne (« sauf en mode compagnon ») pourrait se lire a contrario et provoquer une question de trop ; rien d'observé, les essais ne couvrent pas le compagnon.
  - L'avertissement propre au compagnon, signé, ne dit pas que des commits de code locaux se perdent avec le conteneur.
- Essais manuels (AC-5, AC-6) : 2026-12-27, `claude -p --plugin-dir ./plugins/atelier` (Claude Code 2.1.358, modèle Sonnet), dépôts jetables à remote local, CLI de la branche dans le `PATH`, restriction de push par `--append-system-prompt`, `/atelier:move FEAT-1 feat/FEAT-1-export-csv` depuis `claude/essai`.
  - Essai 1, sans autorisation puis refus : accord demandé, rien de poussé, mais avertissement sur la perte du commit absent (RD3). Rejoué après correction (1107136) : tenu, l'avertissement est dit avec la question et après le refus.
  - Essai 2, sans autorisation puis accord : tenu. Une seule question, branche poussée après le « oui ».
  - Essai 3, autorisation dans la section Process : tenu. Aucune question, branche poussée.
- Bilan de la revue : AC-1 à AC-8 conformes, sous réserve des trois points ; `atelier checks` et `npm run build` dans `site/` verts après les corrections ; aucun ADR contredit, aucun test ajouté ni modifié.
