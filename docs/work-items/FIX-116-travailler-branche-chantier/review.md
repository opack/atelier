# Revue : FIX-116 /atelier:new crée toujours la branche du chantier, sauf demande explicite de rester

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : chantier : 2026-12-27
- Commit revu : 9e502add9670f3717267c7cb3b975af96c0f40be
- Base : origin/main (fe03b95c491fc6da3814dee7c563a8bb59e754e4)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `/atelier:init` dit encore qu'atelier ne crée aucune branche sans convention | `plugins/atelier/skills/init/SKILL.md:46` | corrigé (e41b5d9) |
| RD2. Le déroulé du site place la création de la branche avant la réservation de l'identifiant | `site/cycle/intention.md:16` | corrigé (e41b5d9) |
| RD3. Le renvoi de `/atelier:sign` aux règles de push omet l'accord | `plugins/atelier/skills/sign/SKILL.md:50` | corrigé (e41b5d9) |
| RD4. La branche peut être créée sans l'annonce d'AC-7 (essai d'AC-1) | `plugins/atelier/skills/new/SKILL.md` (§3, étape 6) | corrigé (e41b5d9) |

- Informations :
  - `/atelier:use` et `/atelier:move` poussent aussi une branche qui peut différer de celle de la session cloud, sans parler d'accord ; hors du périmètre de la spec, matière possible pour une suite au bilan.
  - Hors ligne, si `git switch` échoue après un `atelier reserve` en code 3, l'identifiant rapporté est en attente et non réservé ; `reserve --check` le refuse ensuite par un message clair.
- Essais manuels (AC-1, AC-2, AC-5) : 2026-12-27, `claude -p --plugin-dir ./plugins/atelier` (Claude Code 2.1.358, modèle Sonnet), dans trois dépôts jetables à remote local, `switch_after_new` à `rester`. La commande `atelier` du PATH étant la 0.45.0 installée, sans `switch-after-new`, les trois sessions ont utilisé la CLI de la branche.
  - AC-1, depuis `claude/essai` (un commit d'avance sur `main`) : tenu. `feat/FEAT-1-export-csv` créée depuis `origin/main`, `branch:` à ce nom, brouillon commité et poussé, aucune question. La branche n'a pas été annoncée avant sa création (RD4).
  - AC-2, depuis `claude/essai` avec « reste sur cette branche » : tenu. Aucune branche de chantier créée, `branch: claude/essai`.
  - AC-5, en HEAD détachée : tenu. Branche créée depuis `origin/main` après annonce, aucune question.
  - AC-1 et AC-7, rejoués après la correction de RD4 (e41b5d9) : trois essais identiques à celui d'AC-1, CLI de la branche dans le PATH ; les trois annoncent le nom et le point de départ avant `git switch`, sans question.
- Bilan de la revue : AC-1 à AC-10 conformes à la lecture, avec l'ordre du déroulé à corriger (RD2) ; aucune contradiction avec un ADR ; aucun test ajouté ni modifié.

## Revue 2 : chantier : 2026-12-27
- Commit revu : c7502be9bd27dda98efad34ae4a8b6de4afea997
- Base : origin/main (fe03b95c491fc6da3814dee7c563a8bb59e754e4)
- Corrections depuis la revue 1 : e41b5d9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : le résultat du build du site (AC-9) manquait ici ; `npm run build` dans `site/` relancé le 2026-12-27 après les corrections : réussi.
- Bilan de la revue : RD1 à RD4 réglés, sans régression ; AC-1 à AC-10 couverts par lecture, essais consignés et build du site.
