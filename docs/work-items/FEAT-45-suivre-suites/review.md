# Revue : FEAT-45 Suivre les suites des chantiers

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-30
- Commit revu : 274adcb
- Base : 9908034 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Éléments de « Suites » ignorés sans signal (` - F1` à un espace, `+ F1`, `1. F1`, fermeture numérotée) | plugins/atelier/lib/follow-ups.mjs:11, :55, :65 | corrigé (418ad12), reporté de la tranche 2 : une seule expression de marqueur de liste (`-`, `*`, `+`, `1.`, `1)`, 0 ou 1 espace) partagée par les trois formes, et le parseur rend les éléments sans `Fn` pour que `close-check` les refuse sans relire la section ; les 4 cas entrent dans les tests de la tranche 2 (accord de Didier, 2026-11-30) |

- Bilan de la revue : aucun bloquant, 679/679 verts ; RD1 reporté à la tranche 2, où `close-check` a besoin des éléments sans `Fn`. Idées à reprendre en tranche 2 : refuser une suite au texte vide (`- F1 :`), détecter un commentaire HTML non refermé dans tout le bilan (il masque la section), paragraphe libre qui termine la liste, seconde fermeture contradictoire signalée, séparateur `* * *` dans la section, clés de `KIND_BY_KEYWORD` en minuscules.

## Revue 1 : tranche 2 : 2026-11-30
- Commit revu : 418ad12
- Base : 274adcb (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. Lignes avalées sans signal dans « Suites » : `F2 : …` ou fermeture sans marqueur sous une suite, bloc de code non refermé | plugins/atelier/lib/follow-ups.mjs:85, plugins/atelier/lib/common.mjs:54 | corrigé (b57da24), tests f9b55d8 |
| RD3. Le refus de clôture renvoie vers /atelier:review quand seul le bilan est fautif | plugins/atelier/lib/cli/close.mjs:65 | corrigé (b57da24), test f9b55d8 ; texte du skill close en tranche 5 |
| RD4. helpers.mjs : commentaire de writeWorkItem séparé de sa fonction, export defaultReport inutilisé | plugins/atelier/test/helpers.mjs:85 | corrigé (f9b55d8) |
| RD5. Forme de l'identifiant de chantier recopiée dans le motif de référence `<ID>/Fn` | plugins/atelier/lib/relations.mjs:14 | corrigé (b57da24) |

- Bilan de la revue : aucun bloquant, 704/704 verts, RD1 (tranche 1) réglé : une seule expression de marqueur, éléments sans Fn rendus et refusés à la clôture. Corrections retenues par Didier : RD2, RD3 et RD4 avec réouverture des tests, RD5 sans test. Idées : seconde fermeture contradictoire non signalée (choix de la tranche 1) ; regrouper les deux blocs « close-check lit le bilan » de follow-ups-checks.test.mjs si le fichier est retouché ; un bilan cité deux fois est lu deux fois par citedFollowUps (négligeable).

## Revue 2 : tranche 2 : 2026-11-30
- Commit revu : 499894e
- Base : 274adcb (slice_base)
- Corrections depuis la revue 1 : f9b55d8, b57da24

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Une ligne de texte qui commence par « faite » ou « écartée » sous une suite est refusée avec un message trompeur | plugins/atelier/lib/follow-ups.mjs:88, :147 | corrigé (bef40c4), reporté de la tranche 2 : message dédié aux lignes sans marqueur qui donne la forme attendue d'une suite et d'une fermeture (accord de Didier, 2026-11-30) |

- Bilan de la revue : aucun bloquant, 707/707 verts ; RD2 à RD5 vérifiés et réglés ; RD6 né de la correction de RD2, reporté à la tranche 3.

## Revue 1 : tranche 3 : 2026-12-01
- Commit revu : bef40c4
- Base : 499894e (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. La construction des citants refait dans lib/cli/ une logique de relations.mjs (versions, « ici » sinon branches, références `<ID>/Fn`) | plugins/atelier/lib/cli/follow-ups.mjs:24 | corrigé (8317034) : followUpReferencesOf et followUpCiters dans relations.mjs |
| RD8. Entrée de decisions.md datée du lendemain | docs/work-items/FEAT-45-suivre-suites/decisions.md:50 | écarté : écrite le 2026-12-01 à 0 h, heure de Paris (fuseau de Didier) ; la date est juste |

- Bilan de la revue : aucun bloquant, 712/712 verts ; RD6 (tranche 2) réglé : message dédié aux lignes sans marqueur. Idée : l'exemple de fermeture du message RD6 ne montre que « faite ».

## Revue 2 : tranche 3 : 2026-12-01
- Commit revu : 037a01e
- Base : 499894e (slice_base)
- Corrections depuis la revue 1 : 8317034

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD7 vérifié et réglé, comportement inchangé, 712/712 verts. Idées : une variante de followUpReferencesOf qui prend un seul en-tête éviterait l'entrée factice de citedFollowUps ; followUpCiters n'a pas de test pur (couvert par les tests d'AC-5).

## Revue 1 : tranche 4 : 2026-12-01
- Commit revu : c1164de
- Base : 0aa5d53 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. REF-16 : les suites F1 à F3 ont perdu les étiquettes D1, D2 et D6 que son verdict et le bilan de REF-29 citent | docs/work-items/REF-16-tests-par-domaine/report.md:47 | corrigé (e01ce5c) : `F1 : (D1)`, `F2 : (D2)`, `F3 : (D6)` |
| RD10. L'exception de la migration dans decisions.md affirme un texte inchangé alors que des retouches de forme ont été faites | docs/work-items/FEAT-45-suivre-suites/decisions.md:57 | corrigé (e01ce5c) : retouches listées, texte d'origine rendu au ménage de FEAT-21 et FEAT-27 |
| RD11. Scission de `test/helpers.mjs` faite dans la fusion 4dd4bcc sans trace | plugins/atelier/test/helpers-source.mjs:1 | corrigé (e01ce5c) : entrée de decisions.md, FEAT-46/F1 reste ouverte |

- Bilan de la revue : aucun bloquant, 777/777 verts, migration fidèle au tableau validé, aucun renvoi cassé. Idées : la phrase OD18 de la tranche 3 était fausse (corrigée dans decisions.md) ; seuil `>= 35` du test pour 36 bilans ; spec et plan disent « 31 bilans » (expliqué dans decisions.md) ; libellé « Suites des bilans (F1) » de FEAT-35/F8 ambigu (texte historique) ; apostrophes typographiques dans les lignes ajoutées.

## Revue 2 : tranche 4 : 2026-12-01
- Commit revu : e01ce5c
- Base : 0aa5d53 (slice_base)
- Corrections depuis la revue 1 : e01ce5c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 à RD11 vérifiés et réglés, rien de neuf. Idée : la majuscule « La garde » de REF-41 n'est pas citée dans la liste des retouches (cosmétique).

## Revue 3 : tranche 4 : 2026-12-01
- Commit revu : 020d29b
- Base : 0aa5d53 (slice_base)
- Portée : tranches 4 et 5 fusionnées (f20708d) ; nouveautés depuis e01ce5c (tests des textes, textes, site, README, version 0.16.0)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Le commit qui ferme la suite d'un autre chantier contredit la règle « chaque commit porte [<ID>] » | plugins/atelier/skills/close/SKILL.md:21 | corrigé (1a8879b) : dispense dans close, review et reviewer, et sur la page Clôture |
| RD13. Aucune note de mise à jour vers 0.16 pour les projets existants | site/projet/installation.md:74 | corrigé (1a8879b) : section « Mise à jour vers 0.16 » dans installation et configuration |
| RD14. Pages restées à l'ancien comportement (/atelier:new sans suites, rel_origin « trace ») | site/reference/commandes.md:10 | corrigé (1a8879b) : commandes, intention, README |
| RD15. La consigne SPIKE parle de « la suite » au sens de prochaine étape | plugins/atelier/skills/close/SKILL.md:31 | corrigé (1a8879b) : chantier à ouvrir écrit en suite Fn (skill close, types.md) |
| RD16. Libellés imprécis (initiale de F, « suites ouvertes », « suite abandonnée ») | site/reference/nomenclature.md:20 | corrigé (1a8879b) |

- Bilan de la revue : aucun bloquant, 787/787 verts, textes conformes au code. Idées : AC-8 amendé pour exclure lib/ et les tests (d0b309f) ; « ou si » du README corrigé ; `<ID>` du template de fermeture laissé générique ; tests de la doc des suites répartis entre docs.test.mjs (AC-10) et docs-follow-ups.test.mjs (AC-8).

## Revue 4 : tranche 4 : 2026-12-01
- Commit revu : fbc183b
- Base : 0aa5d53 (slice_base)
- Corrections depuis la revue 3 : d0b309f, 1a8879b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. La dispense de RD12 dit « les fusions » en général, alors que les skills exigent `[<ID>] merge <branche>` | plugins/atelier/agents/reviewer.md:26 | corrigé (cdfffd2) : renvoi aux dispenses des skills ; « comme les fusions » retiré de cloture.md |

- Bilan de la revue : RD12 à RD16 et l'amendement d'AC-8 vérifiés. Idée retenue : la note 0.16 précise que l'exception se consigne dans le journal du chantier qui fait la migration (cdfffd2).

## Revue 5 : tranche 4 : 2026-12-01
- Commit revu : 7fdc6ee
- Base : 0aa5d53 (slice_base)
- Corrections depuis la revue 4 : cdfffd2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD17 vérifié et réglé, rien de neuf.

## Revue 1 : chantier : 2026-12-01
- Commit revu : 6056749
- Base : d1a9a55 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. Deux fusions de origin/main sans `[FEAT-45]` (4a2f4d0, b9b51c8) | 4a2f4d0 | exception acceptée (Didier : fusions faites avant l'application de la règle sur cette branche, sans conflit, sans contenu propre) |
| RD19. Le défaut « tranche vide » existe déjà en suite TEC-37/F1 | docs/work-items/FEAT-45-suivre-suites/decisions.md:69 | reporté (bilan, dette assumée qui renvoie à TEC-37/F1 et FIX-48 ; FIX-48 prévenu de citer TEC-37/F1) |
| RD20. Titre du journal de décisions resté au gabarit | docs/work-items/FEAT-45-suivre-suites/decisions.md:1 | corrigé (6c675cc) |
| RD21. Lecture de `report.md` de l'arbre courant recopiée dans close.mjs, follow-ups.mjs et relations.mjs de lib/cli | plugins/atelier/lib/cli/close.mjs:50 | reporté (bilan, F1) |
| RD22. Valeur par défaut `reports = new Map()` de `relationProblems` jamais utilisée | plugins/atelier/lib/relations.mjs:168 | reporté (bilan, F1) |

- Bilan de la revue : aucun bloquant, 787/787 verts, AC-1 à AC-10 couverts, architecture OK. Idées : check-spec accepte une référence vers une suite d'un chantier pas encore done ou déjà fermée ; « bilan clos le » vide si done_at manque ; le test d'AC-9 contrôle les fermetures de tout le dépôt (utile, à dire au bilan) ; hasUnclosedComment réutilisable pour FIX-22/F1 ; titres de section numérotés lus deux fois (spec.mjs, follow-ups.mjs).

## Revue 2 : chantier : 2026-12-01
- Commit revu : 454bd7f
- Base : d1a9a55 (merge-base avec origin/main)
- Corrections depuis la revue 1 : 6c675cc ; AC-11 ajouté par amendement (cd039b0), tests c90d23b, commande /atelier:follow-ups (454bd7f)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. /atelier:follow-ups ne récupère pas le remote avant de lister | plugins/atelier/skills/follow-ups/SKILL.md:16 | corrigé (62863ba) : git fetch comme /atelier:list, sans bloquer |

- Bilan de la revue : AC-11 couvert, la commande liste par défaut sans demander de choisir, pas de surapprentissage. Idées : état affiché en français (corrigé, 62863ba) ; phrase d'avertissement inutile retirée (62863ba) ; --json n'expose pas les fermetures mal formées (OD17) ; test « filtre selon la demande » faible.

## Revue 3 : chantier : 2026-12-01
- Commit revu : c0951d3
- Base : d1a9a55 (merge-base avec origin/main)
- Corrections depuis la revue 2 : 62863ba

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD23 vérifié et réglé, rien de neuf.
