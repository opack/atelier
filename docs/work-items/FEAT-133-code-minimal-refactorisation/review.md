# Revue : FEAT-133 Code minimal et refactorisation dans le cycle TDD

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 017e6acd99db26a87c364bd982a7b9cf6de84dca
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (base de fusion avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Après une coupure, le premier commit passe pour un commit validé : points de surapprentissage et validation perdus | skills/build/SKILL.md:30, :67, :79 | corrigé (8db9dd5) : trace d'`overfit-checker` enregistrée après la validation, étape 3 toujours suivie, premier commit après les décisions de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Une réécriture « pour clarifier » échappe à la preuve | agents/implementer.md:30, :34 | corrigé (8db9dd5) |
| RD2. Le rétablissement laisse les fichiers des chemins libres modifiés par la passe | skills/build/SKILL.md:68, :72 | corrigé (8db9dd5) : lecture de `project.uncommitted` |
| RD3. La passe peut recevoir une liste incomplète des fichiers de la tranche | skills/build/SKILL.md:69 | corrigé (8db9dd5) |

- Informations :
  - Le second commit s'intitule `refactor` même quand il corrige un comportement : choix du plan.
  - Rien ne dit quoi faire si les contrôles restent rouges après le rétablissement ; l'échec est bruyant.
  - `implementer`, lancé plus tard pour corriger un point, ne sait pas que la passe est finie : à garder en tête pour la tranche 2.
  - Sans TDD, seule la consigne garantit que la passe ne touche aucun test ; la revue du diff en répond.
- Bilan de la revue : un bloquant et trois corrections directes, tous corrigés avec l'accord de l'utilisateur. Limite acceptée : sans TDD, une coupure après le premier commit fait sauter la validation du commit.

## Revue 2 : tranche 1 : 2026-12-23
- Commit revu : 300f9a7db3d732490c28d2e7775fdb1a70d5efcc
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (base de fusion avec origin/main)
- Corrections depuis la revue 1 : 8db9dd5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1 (repris). Après un test ajouté sur un point de surapprentissage, une reprise enregistre la trace sans validation | skills/build/SKILL.md:30 | corrigé (b9638bf) : exception supprimée, l'étape 3 suit toujours l'étape 2 |
| RB2. Après un test ajouté sans nouveau code, la CLI renvoie à `build` et l'autopilot n'atteint plus la revue | lib/next-step.mjs:90, skills/build/SKILL.md:67 | corrigé (b9638bf) : code compté depuis le début de la tranche une fois la trace enregistrée (`lib/cli/next-step.mjs`) ; test ajouté, test FIX-26 AC-9 retouché avec l'accord de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Le raccourci saute `implementer` alors qu'un amendement attend du code | skills/build/SKILL.md:30 | corrigé (b9638bf) : condition `resumedSlice` |

- Informations :
  - Trace déjà présente et nouveau code sans réouverture des tests : une coupure après le premier commit mène encore à la revue ; cas étroit.
  - À la reprise, `overfit-checker` repart de zéro et peut représenter un point déjà écarté.
  - `implementer.md` exige la preuve pour toute réécriture ; l'ADR 0066 proposé et la spec ne parlent que d'une forme plus courte : à aligner avant l'acceptation de l'ADR.
  - Le rétablissement couvre `docs/**` : un document modifié par une autre session pendant une passe annulée serait perdu.
  - En compagnon sans TDD, une coupure après le premier commit perd aussi les lignes test ↔ critère ; la revue le verra.
- Bilan de la revue : RD1, RD2 et RD3 réglés ; RB1 réglé en partie, repris. Trois points corrigés avec l'accord de l'utilisateur, qui demande une troisième revue.

## Revue 3 : tranche 1 : 2026-12-23
- Commit revu : 228135fdd55f02d82483cc62892ec5326ea806cb
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (base de fusion avec origin/main)
- Corrections depuis la revue 2 : b9638bf

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. La référence du site décrit encore l'ancien calcul de `codeCommitted` | site/reference/commandes.md:38 | corrigé (4081269), reporté de la tranche 1 |

- Informations :
  - En tranche 1 ou tranche unique en TDD, une fois la trace enregistrée, le calcul dépend de la base de fusion : si la branche par défaut est inconnue ou contient déjà les commits du chantier, `status` propose `build`. Situations déjà documentées dans les limites du site ; `/atelier:review` à la main suffit.
- Bilan de la revue : RB1, RB2 et RD4 réglés ; une correction de forme sur le site.

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : ff72cfa6bfa784dd3b0e2f6e66cc6b32f15c79b8
- Base : 2b9cc97f34babb43af8a4b3867555baf33a6ed43 (début de la tranche)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. L'exception « non bloquante » s'étend à l'ADR 0037 | agents/reviewer.md:13, :76, agents/spec-critic.md:20, agents/planner.md:11 | corrigé (a16d947) : exception bornée à la règle générale de minimalisme, l'interdiction précise d'un ADR reste bloquante |
| RD7. Ceux qui recommandent de réduire n'ont pas la limite (lisibilité, sécurité…) | agents/reviewer.md:76, agents/overfit-checker.md:45, agents/planner.md:16 | corrigé (a16d947) |
| RD8. « Rien si un test existant couvre déjà » peut laisser un AC sans test qui le cite | agents/test-writer.md:23 | corrigé (a16d947) |

- Informations :
  - `overfit-checker` fait primer « les règles sur le hors périmètre » sans en avoir aucune : renvoi repris de la spec, vide.
  - Sans TDD, `build` saute le §2 qui porte le retour en décision ; `implementer` porte la même règle.
  - Trois relecteurs demandent de nommer « l'exigence » sans dire ce qui en est une : à observer pendant l'essai.
  - « Dépendances ajoutées sans raison » et « une même règle implémentée deux fois » peuvent devenir des informations sans preuve : effet de la spec signée.
  - 567 mots ajoutés aux neuf textes avant corrections, dont 170 à `reviewer` et 135 à `overfit-checker` : à reprendre au bilan (AC-6 de l'EPIC).
- Bilan de la revue : trois corrections directes, faites avec l'accord de l'utilisateur.

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 95ace94aea842b43ed9589cf97013dff3ba773a0
- Base : 2b9cc97f34babb43af8a4b3867555baf33a6ed43 (début de la tranche)
- Corrections depuis la revue 1 : a16d947

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - ADR 0061 proposé : « sa seule présence ne doit jamais bloquer une revue » gagnerait une incise sur l'interdiction précise d'un autre ADR ; à écrire avant l'acceptation, qui fige le texte.
  - ADR 0066 proposé : `implementer` exige la preuve pour toute réécriture, l'ADR seulement pour une forme plus courte ; à aligner avant l'acceptation (déjà relevé en tranche 1).
  - `decisions.md` dit encore « sans rien bloquer » pour `planner` et `spec-critic`, sans la réserve de RD6, portée par la revue 1.
  - 79 mots ajoutés par les corrections, environ 646 pour la tranche : à reprendre au bilan (AC-6 de l'EPIC).
- Bilan de la revue : RD6, RD7 et RD8 réglés, aucun point nouveau.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 973fb6313cc02682ad6828b0b5e84ddf75c9c3ef
- Base : 9337599e56b91044e21381adb87f0db0c151bd54 (début de la tranche)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. `implementer` n'a pas reçu toutes les retouches des ADR 0061 et 0066 | plugins/atelier/agents/implementer.md:24, :30 | corrigé (77c46e8) |
| RD10. `planner` propose des suppressions sans dire leur preuve | plugins/atelier/agents/planner.md:16 | corrigé (77c46e8) |
| RD11. `reviewer` ne distingue pas un point de lisibilité d'une remarque de minimalisme | plugins/atelier/agents/reviewer.md:76, site/cycle/revue.md | corrigé (77c46e8) |
| RD12. Page Implémentation : virgule manquante et exception trop large | site/cycle/implementation.md:20, :56 | corrigé (77c46e8) |
| RD13. Le résumé de `build` ne cite pas toujours le superflu laissé en place (AC-2) | plugins/atelier/skills/build/SKILL.md:91 | corrigé (77c46e8) : ligne obligatoire, essai rejoué |
| RD14. Le sujet de ed0a4d4 porte l'identifiant de l'EPIC | commit ed0a4d4 | exception acceptée : par l'utilisateur, le sujet désigne bien le document amendé et le commit est poussé |

- Informations :
  - « ADR acceptée par Claude » dans `decisions.md` vient de l'identité git de la session ; l'accord est celui de l'utilisateur.
  - Une réduction réelle suivie d'un second commit et un rouge pendant la passe n'ont pas été observés de bout en bout dans `build` : à dire au bilan.
  - L'AC-2 d'EPIC-131 dit encore « pour le réduire » ; son §4 amendé donne les deux buts.
  - Les limites d'une session coupée après le premier commit ne figurent pas dans `site/reference/limites.md`.
- Bilan de la revue : cinq corrections et une exception, avec l'accord de l'utilisateur ; RD5 réglé.

## Revue 2 : tranche 3 : 2026-12-23
- Commit revu : d20ae7f5c72b629267a6b084c23eddccf56711c1
- Base : 9337599e56b91044e21381adb87f0db0c151bd54 (début de la tranche)
- Corrections depuis la revue 1 : 77c46e8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. Le dernier essai ne montre plus la branche non testée signalée (AC-7) | decisions.md | corrigé (9fc7ec1) : limite écrite, accord de l'utilisateur |

- Informations :
  - `overfit-checker` n'a pas besoin de la phrase sur les points de lisibilité : ils ne sont pas dans son mandat, la page Revue du site reste vraie.
  - `implementer.md:30` compte 244 mots en un paragraphe : candidat pour le lot 3 de l'EPIC.
  - 95 mots ajoutés aux agents et à la skill par les corrections : à reprendre au bilan (AC-6 de l'EPIC).
- Bilan de la revue : RD9 à RD13 réglés, un point nouveau, traité.

## Revue 1 : chantier : 2026-12-23
- Commit revu : b89fb2396a25fa7e31771a321947017b9c690cad
- Base : f5874a18d0f242270725e269520bff4a36bc5ce0 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Fusion de `main` (8107741) relue ligne à ligne : rien de perdu, les trois formules ajustées sont justes. Le parcours TDD « passe, puis retrait d'une preuve » a été rejoué côté CLI dans un dépôt jetable, coupures comprises ; il n'a pas été mené par les agents.
  - ADR 0058 : la preuve « est retirée avant le commit du code » ; avec la passe, elle l'est après le premier commit. Sa conclusion reste vraie.
  - Skills et agents : 53 184 mots, contre 51 539 sur `main`, soit 1 645 ajoutés : à reprendre au bilan (AC-6 de l'EPIC).
  - AC-7 atteint avec la limite de RD15, à écrire au bilan.
- Bilan de la revue : AC-1 à AC-10 couverts, aucun point.

## Revue 2 : chantier : 2026-12-24
- Commit revu : 34dc9d1b429134064d75615f1ed3f09f201b25b7
- Base : 5c55bb05d6aaeb29e0cb91168c58d76132716bf1 (origin/main)
- Corrections depuis la revue 1 : aucune ; fusion de `main` (34dc9d1)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Conflit de `site/reference/commandes.md` : la résolution est l'union exacte des deux côtés. Fusions automatiques de `next-step.mjs` et de `demarrage-rapide.md` relues, sans perte.
  - `decisions.md` garde « ADR acceptée par Claude », trace antérieure à l'ADR 0065 ; l'accord est celui de l'utilisateur.
  - Le risque du plan sur `docs-test-labels.test.mjs` est sans objet : `main` a supprimé ce fichier, que le plan d'EPIC-131 cite aussi pour le lot 3.
  - Mots des skills et des agents : 53 492 contre 51 847 sur `main`, écart inchangé (1 645).
- Bilan de la revue : aucun point, AC-1 à AC-10 toujours couverts.
