# Revue : FEAT-149 Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : chantier : 2026-12-27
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

## Revue 2 : chantier : 2026-12-27
- Commit revu : 337d7034f7b849a56f838a5ea2053a1ae7d40ab5
- Base : origin/main (9bee52a8bf5b2310d3b484e743712137d4f630b4)
- Corrections depuis la revue 1 : 1107136

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `/atelier:use` et `/atelier:move` répètent la conséquence d'un refus, alors que la spec (§2) demande un renvoi sans recopie : l'essai 1 a montré que le renvoi seul ne suffisait pas ; la règle d'accord reste un renvoi.
  - Les essais 2 et 3 n'ont pas été rejoués après 1107136, qui ne touche que le cas du refus.
- Bilan de la revue : RD1 à RD3 réglés, sans régression ; AC-1 à AC-8 conformes.
- Validée par : utilisateur (chantier à tranche unique : validé par l’utilisateur)
