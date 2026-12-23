# Revue : TEC-101 Calculs rendus par la CLI

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : chantier : 2026-12-23
- Commit revu : 254c32dc85a76a523cc05b45ddb86bbecb5dcd7b
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `/atelier:build`, `SPIKE` sans TDD : arrêt ambigu sans argument, et rien de dit sur ce qu'`implementer` reçoit sans tranche nommée | plugins/atelier/skills/build/SKILL.md:50 et :57 | corrigé (0ebd2f4) |
| RD2. Commit 9b00e69 hors convention (`[EPIC-61] amend spec` sur la branche de TEC-101) | commit 9b00e69 | exception acceptée (Opack, 2026-12-23) : amendement de l'EPIC parent validé par l'utilisateur, fait sur cette branche ; le sujet dit vrai et le commit ne se réécrit pas. Cause déjà suivie par TEC-72/F1 et FEAT-111/F1 |

- Informations :
  - `postponedPoints` et `nextReviewIds` cherchent la dernière occurrence par la même boucle (déjà consigné dans `decisions.md`).
  - Un report vers une suite du bilan qui cite une tranche compte comme un report à cette tranche : même lecture que `close-check`, voulue par SD8.
  - `site/reference/commandes.md:105` et `site/cycle/revue.md:53` ne citent que les points ouverts parmi ceux que le reviewer reprend : incomplet, pas faux.
  - Le plan d'EPIC-61 (lot 3) cite encore la prochaine tranche d'un `SPIKE` sans TDD ; l'amendement du 2026-12-23 porte l'écart, le `decisions.md` de l'EPIC n'en dit rien.
  - `/atelier:adr` : un point écarté et non tracé d'un premier ADR peut voir son numéro réattribué à la relecture d'un second dans la même session ; comportement antérieur, hors AC-9.
  - Version du plugin à monter avant la fusion.
- Bilan de la revue : aucun bloquant ; AC-1 à AC-7 couverts par des tests verts, AC-8 à AC-12 tenus à la lecture, la formulation d'AC-11 étant levée par RD1.

### Comparaison de la prose supprimée et du code qui la remplace (AC-8 à AC-11)
| Skill ou agent | Règle supprimée (prose à a421f428) | Code ou commande qui la remplace | Verdict |
|---|---|---|---|
| `sign` §4.3 | `/atelier:plan` pour un `FEAT` ou un `REF` | `nextStep` : `nextAction` et `needsPlan` (`lib/next-step.mjs`) | Équivalent, sauf si `plan.md` existe déjà : la CLI passe à l'étape suivante |
| `sign` §4.3 | EPIC non cité : la prose menait à `/atelier:build` | `needsPlan` inclut `EPIC` : `/atelier:plan` | Écart voulu : la prose était fausse (spec §2) |
| `sign` §4.3 | `/atelier:plan` pour un gros chantier | Rappel en prose, si `nextCommand` n'est pas `/atelier:plan` | Conservé, jugement de l'agent (SD6) |
| `sign` §4.3 | `/atelier:write-tests` si `tdd: yes`, `/atelier:build` si `tdd: no` | `phaseStep` et `testDrivenPhase` | Équivalent |
| `sign` §4.3 | `SPIKE` : explorer dans le budget fixé | `nextStep` donne la commande ; le budget reste un rappel | Équivalent (SD6) |
| `sign` §2 | Relance : numérotation « à la suite » | `review-ids --json` (`next.SB`, `next.SD`), avec `--after` | Équivalent ; la CLI calcule |
| `adr` §2 | Relance : numérotation « à la suite » | `review-ids --json` (`next.AB`, `next.AD`), avec `--after` | Équivalent ; la CLI calcule |
| `build` §2 | Relance : numérotation « à la suite » | `review-ids --json` (`next.OB`, `next.OD`), avec `--after` | Équivalent ; la CLI calcule |
| `review` §3 | Requalification : numéro qui suit le plus grand de la série, reviewer compris | `review-ids --json` (`next`), `--after` avec les identifiants du reviewer | Équivalent ; la CLI calcule |
| `review` §4 | Information devenue un point : « le prochain numéro » | `review-ids --json` (`next`), avec `--after` | Équivalent, plus précis |
| `review` §2 | Chercher dans `review.md` les points reportés vers la tranche en cours ou une passée | `postponed` de `review-ids --json` (`postponedPoints`) | Équivalent en revue de tranche ; élargi à toute tranche visée pour les autres revues (spec §3) |
| `reviewer` (identifiants) | Reprendre un point reporté vers la tranche en cours ou une passée | Liste reçue : `open` et `postponed` | Équivalent ; plus de règle sur la tranche visée |
| `review` §2 | `AC` couverts « selon `plan.md` » | `workItem.sliceCriteria` (`lib/slices.mjs`) | Équivalent ; « aucun » pour une liste vide, rien pour `null` |
| `write-tests` | Lire dans `plan.md` les `AC` de la tranche | `workItem.sliceCriteria` | Équivalent ; vaut aussi pour la tranche unique et la revue du chantier |
| `build` §1 | « la tranche en cours et ses `AC` », source non dite | `workItem.sliceCriteria` ; `SPIKE` sans TDD : entrée de la tranche dans `plan.md` | Équivalent ; cas sans tranche nommée précisé par RD1 |
| `reviewer` (revue de tranche) | `AC` « que `plan.md` lui attribue » | `AC` donnés par `/atelier:review` | Équivalent ; `plan.md` ne sert plus qu'à reconnaître un `AC` d'une tranche à venir |
| `build` (argument) | `SPIKE` sans TDD, argument vide : prochaine tranche non faite | Aucun calcul : arrêt, liste et question si le plan a plusieurs tranches, sinon continue | Écart voulu (AC-11, SD5, EPIC-61 AC-2 amendé) |
| `build` §3.4 | `SPIKE` sans TDD : tranche suivante du plan, puis `/atelier:close` | `/atelier:build <tranche>` au choix de l'utilisateur, ou `/atelier:close` | Écart voulu (AC-11) |

## Revue 2 : chantier : 2026-12-23
- Commit revu : 74b70a98236b5b28f35e73b3efd7a28f48b320f4
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)
- Corrections depuis la revue 1 : 0ebd2f4 (RD1)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Un `plan.md` sans aucune tranche numérotée n'est cité ni par l'argument de `/atelier:build` ni par ce qu'`implementer` reçoit ; « sinon, continue » s'applique et le chemin du plan est transmis.
  - `SPIKE` sans TDD à plusieurs tranches, revue facultative faite : `/atelier:build` sans argument pour corriger un point demande aussi une tranche. Effet littéral d'AC-11.
  - Version du plugin à monter avant la fusion (déjà noté en revue 1).
- Bilan de la revue : RD1 réglé, vérifié cas par cas (argument valide, invalide, vide ; plan à plusieurs tranches, à une seule, absent) ; aucune régression.

## Revue 3 : chantier : 2026-12-23
- Commit revu : 7c0331be4b084a53e5247b678c6199512771f367
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (origin/main)
- Corrections depuis la revue 2 : ac044d6 (fusion de `main`, conflit résolu dans `site/reference/commandes.md`), 7c0331b (version 0.41.0)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - EPIC-131/AC-6 compte les mots des skills et des agents depuis a421f42 (46 338) et décompte à part les ajouts des chantiers hors EPIC : 46 373 sur `main`, 46 688 ici, soit 315 mots ajoutés par TEC-101.
- Bilan de la revue : la fusion cumule exactement les ajouts des deux branches ; FIX-130 et EPIC-131 ne réintroduisent aucun calcul en prose ; version mineure justifiée, sans rupture de format (ADR 0037).
