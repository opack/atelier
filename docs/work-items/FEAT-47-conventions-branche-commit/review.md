# Revue : FEAT-47 Conventions de branche et de commit déclarées

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-01
- Commit revu : 884beab
- Base : d1a9a55 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Un `<` ou `>` isolé est accepté comme texte littéral dans `commitFormat` | plugins/atelier/lib/conventions.mjs:39 | corrigé (bb50738), reporté de la tranche 2 : code et test avec la vérification des sujets |
| RD2. Un `commitFormat` qui finit par une espace donnera des sujets jugés non conformes | plugins/atelier/lib/conventions.mjs:52 | corrigé (bb50738), reporté de la tranche 2 : sujet comparé au modèle sans ses espaces finales |
| RD3. `CLAUDE.md` cite encore `docs(work-items)` comme valeur de `FIXED_NAMES` | CLAUDE.md:22 | corrigé (7ebf9b3) |
| RD4. Exports pas encore utilisés, `fail` en double, ordre d'un import, retour à la ligne brut dans un message | plugins/atelier/lib/conventions.mjs:5 | exception acceptée (Didier : aucun effet à l'usage ; les exports serviront aux tranches 2 et 4) |

- Bilan de la revue : aucun bloquant ; tranche conforme aux AC-1 à AC-6, volet check-commits d'AC-3 en tranche 2.

## Revue 1 : tranche 2 : 2026-12-01
- Commit revu : bb50738
- Base : 7ebf9b3 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. La règle « `<` ou `>` isolé refusé » de `commitFormat` n'est pas dans la spec | plugins/atelier/lib/conventions.mjs:52 | spec amendée (04756ef) |
| RD6. Les deux cas de RD1 sont ajoutés au tableau du test d'AC-3 de la tranche 1 | plugins/atelier/test/conventions.test.mjs:105 | exception acceptée (Didier : place naturelle du cas dans le domaine ; avec l'amendement de RD5, ce sont des refus d'AC-3) |
| RD7. En-têtes des modules `conventions` muets sur `check-commits`, message « branche par défaut inconnue » en double, constantes de test recopiées | plugins/atelier/lib/cli/conventions.mjs:1 | exception acceptée (Didier : aucun effet à l'usage ; les en-têtes seront repris avec `reserves-id` en tranche 3) |

- Bilan de la revue : aucun bloquant ; tranche conforme aux AC-7 à AC-10 et au volet check-commits d'AC-3 ; RD1 et RD2 de la tranche 1 réglés.

## Revue 1 : tranche 3 : 2026-12-01
- Commit revu : e9429f4
- Base : 28d7889 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Import de `helpers.mjs` au milieu de `conventions.test.mjs`, en-tête du fichier muet sur `reserves-id` | plugins/atelier/test/conventions.test.mjs:207 | corrigé (2e73710) : tests rouverts et regelés (4cecc93) |
| RD9. `subjectIdentifier` recompile l'expression à chaque sujet et ne lit que le premier `<ID>` d'un modèle qui en a deux | plugins/atelier/lib/conventions.mjs:156 | exception acceptée (Didier : coût de quelques dizaines de ms invisible ; un sujet à deux `<ID>` différents est déjà non conforme et atelier n'en produit jamais) |

- Bilan de la revue : aucun bloquant ; tranche conforme à AC-11 et AC-17 ; en-têtes des modules `conventions` repris (RD7 de la tranche 2).

## Revue 2 : tranche 3 : 2026-12-01
- Commit revu : c865e0f
- Base : 28d7889 (slice_base)
- Corrections depuis la revue 1 : 2e73710 (RD8 ; tests rouverts 7eb8397, regelés 4cecc93)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD8 réglé sans régression ; aucun nouveau point.

## Revue 1 : tranche 4 : 2026-12-02
- Commit revu : 7df8de8
- Base : a0b54e6 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. `template process` valide les conventions sans que la spec ni `decisions.md` le disent | plugins/atelier/lib/cli/docs.mjs:12 | corrigé (d3abebf) : entrée dans `decisions.md`, à documenter en tranche 5 |
| RD11. Le rendu repère les lignes du template par des textes en dur, sans erreur si un repère manque | plugins/atelier/lib/docs.mjs:44 | exception acceptée (Didier : les tests d'AC-13 cassent en CI à toute dérive du template) |
| RD12. `/atelier:init` ajoute la ligne signalée par `check-process` sans retirer l'ancienne : deux conventions contradictoires dans le CLAUDE.md | plugins/atelier/skills/init/SKILL.md:14 | corrigé (e14982b), reporté de la tranche 5 |
| RD13. Imports morts dans `docs.test.mjs`, second import `node:fs` mal placé dans `review.test.mjs` | plugins/atelier/test/docs.test.mjs:6 | exception acceptée (Didier : sans effet à l'exécution ; nettoyage à la prochaine réouverture des tests) |
| RD14. Erreur de `buildCommitSubject` avalée dans `set-reviewed` et dans le rendu | plugins/atelier/lib/review.mjs:101 | exception acceptée (Didier : cas inatteignable, identifiant et description jamais vides) |

- Bilan de la revue : aucun bloquant ; tranche conforme à AC-12, AC-13 et AC-14 (et aux deux tests AC-3 consignés). OD16 et RD12 à traiter en tranche 5 (`/atelier:init`).

## Revue 1 : tranche 5 : 2026-12-02
- Commit revu : cadac6f
- Base : d2b3585 (slice_base) ; commits de la tranche relus seuls (26c5bda, e14982b, e6b613d), fusions de main (1dd5b20, cadac6f) relues par leurs seules résolutions

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le site et le template du bilan présentent encore `[<ID>]` comme obligatoire (fermeture de suite, `/atelier:use`) et citent la règle « chaque commit porte l'identifiant » | site/cycle/cloture.md:29 | corrigé (b11659f) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. Un commit non conforme peut devenir deux points de revue (skill review au §1 et reviewer au point 8), au numéro non réglé | plugins/atelier/skills/review/SKILL.md:26 | corrigé (b11659f) |
| RD16. Titre de PR : `close` compare `conventions.commit` à une valeur par défaut qu'il ne donne pas, règle déjà rendue par la section Process | plugins/atelier/skills/close/SKILL.md:48 | corrigé (b11659f) |
| RD17. Le second test d'AC-18 passerait sans que `check-commits` lise les commits | plugins/atelier/test/conventions-commits.test.mjs:249 | corrigé (b11659f) |

- Reports repris : OD4, OD16, RD10 et RD12 réglés dans e14982b.

## Revue 2 : tranche 5 : 2026-12-02
- Commit revu : 1023866
- Base : d2b3585 (slice_base)
- Corrections depuis la revue 1 : b11659f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. Titre de PR : depuis RD16, l'agent remplace lui-même les variables de la ligne rendue, contre la décision « les skills appellent `atelier conventions` » | plugins/atelier/skills/close/SKILL.md:48 | corrigé (b418ce7) |

- Bilan de la revue : RB1, RD15, RD16 et RD17 réglés ; aucune régression hors RD18.

## Revue 1 : chantier : 2026-12-02
- Commit revu : 48cbe9f
- Base : 8109718 (git merge-base HEAD origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. La page Templates du site montre la section Process par défaut sans dire qu'elle est rendue selon les conventions déclarées | site/reference/templates.md:75 | corrigé (030f884) |
| RD20. `escapeRegExp` redéfini dans `lib/conventions.mjs` et trois exports inutilisés | plugins/atelier/lib/conventions.mjs:128 | corrigé (e3298d2) |
| RD21. La règle « modèle refusé → message et code 1 » est écrite dans quatre commandes | plugins/atelier/lib/cli/conventions.mjs:20 | exception acceptée (Didier, 2026-12-02 : quatre copies identiques et testées, gain faible ; à factoriser au prochain passage dans ces modules) |
| RD22. Volet « build » d'AC-16 non vérifié | site/ | corrigé (build du site lancé et réussi le 2026-12-02 sur 48cbe9f, puis sur e3298d2 ; aucune modification nécessaire) |
| RD23. Le `Revert` ou le `fixup!` d'un commit de fermeture de suite d'un autre chantier est signalé | plugins/atelier/lib/conventions.mjs:166 | exception acceptée (Didier, 2026-12-02 : cas rare, échec bruyant, traité en exception de revue) |

## Revue 2 : chantier : 2026-12-02
- Commit revu : 3ce7673
- Base : 8109718 (git merge-base HEAD origin/main)
- Corrections depuis la revue 1 : 030f884, e3298d2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD19, RD20 et RD22 réglés ; tests (864), build du site et `check-commits` verts.
