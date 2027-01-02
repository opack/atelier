# Revue : FEAT-86 Chantiers prêts et bloqués dans atelier list

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-07
- Commit revu : 6dd295b
- Base : 58daacc

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `projectIndex` retombe sans bruit sur un HEAD vide quand l'index a perdu sa propriété cachée `heads` (copie, filtre) | `plugins/atelier/lib/relations.mjs:100` | corrigé (d8b394a) : erreur claire au lieu du repli ; test reporté à la tranche 3 (OD7, `decisions.md`) |
| RD2. `currentBranch` null (branche orpheline sans commit) : versions rangées sous une branche `null`, message de clôture à nom vide | `plugins/atelier/lib/relations.mjs:114` | corrigé (c5af51b), reporté de la tranche 3 : `projectIndex` lève une erreur claire sans branche courante ; `list --ready` refuse en code 1 |
| RD3. Lisibilité : `onCurrent` invariant recalculé dans la boucle, commentaire de 130 caractères, `hereDirectories` vidé non dit | `plugins/atelier/lib/relations.mjs:108`, `plugins/atelier/lib/cli/relations.mjs:65` | corrigé (d8b394a) |

- Bilan de la revue : aucun bloquant ; RD1 (erreur claire au lieu du repli) et RD3 corrigés ensemble, RD2 reporté à la tranche 3.

## Revue 2 : tranche 1 : 2026-12-07
- Commit revu : d8b394a
- Base : 58daacc
- Corrections depuis la revue 1 : d8b394a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD3 corrigés sans effet de bord ; RD2 et OD7 (test de l'erreur) attendus en tranche 3.

## Revue 1 : tranche 2 : 2026-12-07
- Commit revu : 9e14bfc
- Base : d8b394a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Texte de `base-unavailable` écrit avant son test (AC-4) et en double des messages d'`integrationRefChoice` | `plugins/atelier/lib/ready.mjs:114-121`, `plugins/atelier/lib/integration.mjs:78,86` | reporté (tranche 4) : la tranche 4 teste les textes `diverged` et `missing` et fait d'`integrationRefChoice` et de `causeLine` une seule source pour l'action à faire |
| RD5. `base.unavailable` étalé tel quel dans le JSON : un champ `error` de l'appelant y mettrait une phrase (AC-14) | `plugins/atelier/lib/ready.mjs:81` | corrigé (2d0be64) |
| RD6. Champs du chantier et tri par numéro recopiés de `list.mjs` | `plugins/atelier/lib/ready.mjs:12,70-78,89` | corrigé (2d0be64) : `listEntry` et `byNumber` partagés |
| RD7. `ready.mjs` lit la propriété cachée `index.heads` et refait l'union des liens de toutes les versions | `plugins/atelier/lib/ready.mjs:16-22` | corrigé (2d0be64) : `knownLinks` dans `relations.mjs` ; test reporté à la tranche 3 (OD11, `decisions.md`) |
| RD8. Lignes de 158 à 204 caractères, dont la règle de `uncommitted` | `plugins/atelier/lib/ready.mjs:42,111` | corrigé (2d0be64) |

- Bilan de la revue : aucun bloquant ; RD5 à RD8 corrigés ensemble, avec OD12 (commentaire de `linksOf`) ; RD4 reporté à la tranche 4.

## Revue 2 : tranche 2 : 2026-12-08
- Commit revu : bb58dd3
- Base : d8b394a
- Corrections depuis la revue 1 : 2d0be64, bb58dd3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD5 à RD8 et OD12 corrigés sans régression ; RD4 attendu en tranche 4, OD11 (test de `knownLinks`) en tranche 3.

## Revue 1 : tranche 3 : 2026-12-08
- Commit revu : a483fb5
- Base : bb58dd3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Avertissement des dossiers multiples perdu sous `--ready`, contre `decisions.md` (entrée du 2026-12-07) | `plugins/atelier/lib/cli/list.mjs:28-31` | corrigé (6c2d0a2) : branche et index lus une fois dans `commandList`, `warnDuplicates` avant l'aiguillage ; test de bout en bout en tranche 4 |
| RD10. Message « Aucun chantier jugé : branche de référence introuvable. » écrit sans test | `plugins/atelier/lib/ready.mjs:136-138` | reporté (tranche 4) : la tranche 4 teste les textes de la liste partielle ; assertion de bout en bout et test pur de `formatReady`, par ajout |
| RD11. Variante « sans origin/HEAD » de l'AC-6 : `git fetch` crée `origin/HEAD` depuis git 2.48 (`followRemoteHEAD`), le repli `origin/main` n'est plus couvert | `plugins/atelier/test/ready-git.test.mjs:54,151-165` | reporté (tranche 4) : avec OD13, qui retouche ce test ; `git remote set-head origin -d` et absence d'`origin/HEAD` vérifiée |
| RD12. Finitions : import en double de `relations.mjs`, message d'erreur qui recopie `BASE_REF_CANDIDATES` | `plugins/atelier/test/relations-projection.test.mjs:8`, `plugins/atelier/lib/cli/ready.mjs:26` | exception acceptée (utilisateur, 2026-12-08) : cosmétique, sans échec réel ; à reprendre si ces lignes sont touchées |

- Bilan de la revue : aucun bloquant ; RD2 réglé par c5af51b (repris de la tranche 1), OD7 et OD11 faits ; RD9 corrigé, RD10 et RD11 reportés à la tranche 4, RD12 accepté.

## Revue 2 : tranche 3 : 2026-12-08
- Commit revu : 6c2d0a2
- Base : bb58dd3
- Corrections depuis la revue 1 : 6c2d0a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 corrigé sans régression (sur une branche sans commit, l'index est lu avant le refus, comme pour la liste ordinaire) ; RD10 et RD11 attendus en tranche 4.

## Revue 1 : tranche 4 : 2026-12-08
- Commit revu : 4782ff4
- Base : 6c2d0a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4 (repris). Texte de l'action de `base-unavailable` en double entre `integrationRefChoice` et `causeLine` | `plugins/atelier/lib/ready.mjs:119-127`, `plugins/atelier/lib/integration.mjs:85,93` | corrigé (c692108) : `integrationAction`, seule source de l'action, reprise de la tranche 4 |
| RD10 (repris). « Aucun chantier jugé : branche de référence introuvable. » toujours sans test | `plugins/atelier/lib/ready.mjs:150-153` | test ajouté (34821e5) : test pur de `formatReady` avec et sans `no-reference-branch` |
| RD11 (repris). Variante « sans origin/HEAD » de l'AC-6 pas assurée d'être sans `origin/HEAD` (git ≥ 2.48) | `plugins/atelier/test/ready-git.test.mjs:151-165` | test ajouté (34821e5) : `git remote set-head origin -d` et absence d'`origin/HEAD` vérifiée |
| RD13. Test de bout en bout de l'avertissement des dossiers multiples sous `--ready`, promis par RD9, non écrit | `plugins/atelier/lib/cli/list.mjs:29-33` | test ajouté (34821e5) : deux dossiers `FEAT-3-*`, avertissement vérifié sous `--ready` en texte et en JSON |
| RD14. Raisons de `base-fallback` écrites deux fois (`warning` de `workItemBase` et `FALLBACK_REASONS`), lignes de 151 à 165 caractères | `plugins/atelier/lib/integration.mjs:63,66,70`, `plugins/atelier/lib/ready.mjs:84-97` | corrigé (c692108) : `fallbackReasonText`, d'où viennent `warning` et `baseFallbackMessage` ; lignes sous 120 caractères |

- Bilan de la revue : code de la tranche juste (AC-4, AC-5, AC-7, AC-8 couverts par des tests discriminants) ; les reports RD4, RD10, RD11 et le test promis par RD9 n'avaient pas été transmis à l'écriture des tests. Plan retenu : rouvrir les tests pour RD10, RD11, RD13 et OD18 (avancé de la tranche 5), puis corriger RD4 et RD14 ensemble.

## Revue 2 : tranche 4 : 2026-12-08
- Commit revu : f938722
- Base : 6c2d0a2
- Corrections depuis la revue 1 : 34821e5, c692108

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD4 et RD14 réglés sans régression (textes des messages identiques ou enrichis de « jamais un rebase » dans la cause) ; RD10, RD11, RD13 et OD18 couverts par des tests discriminants ; gel respecté.
- Idées non retenues : lignes encore longues (`integration.mjs:101`, `ready.mjs:85,113`) et ordre des imports de `ready.mjs`, cosmétiques.

## Revue 1 : tranche 5 : 2026-12-08
- Commit revu : 2f81d44
- Base : f938722

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. ADR 0024 : la règle de la vue d'ensemble ne couvre que les prêts et bloqués, pas les incohérences ni les refs supprimables (AC-19) | `docs/work-items/FEAT-86-chantiers-prets-bloques/adr/0024-…md:13,31` | corrigé (fc408a2) : toute la vue d'ensemble juge dans la branche de base, ou de référence sans chantier candidat |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. ADR 0024 : « ref de suivi toujours préférée » contredit le choix local / distant d'une branche d'intégration ; compagnon absent | `adr/0024-…md:14-15,28` | corrigé (fc408a2) : préférence limitée à la branche de référence, branche d'intégration lue dans la plus avancée, cas du compagnon |
| RD16. ADR 0024 : règle de coût contradictoire, cite un AC d'EPIC | `adr/0024-…md:18` | corrigé (fc408a2) : deux exceptions bornées, sans référence à l'EPIC |
| RD17. ADR 0024 : alternatives et conséquence de l'ADR 0001 remplacé perdues | `adr/0024-…md:20-31` | corrigé (fc408a2) : alternatives « tout dans l'arbre courant » et « version la plus récente », conséquence de la branche oubliée, chantier présent seulement ailleurs compté ouvert |
| RD18. Référence de `--ready` incomplète : branche de référence non définie, codes JSON des causes et avertissements absents | `site/reference/commandes.md:36` | corrigé (7e3d388) |
| RD19. Skill `list` et sa ligne du site sans `--ready` hors des exemples | `plugins/atelier/skills/list/SKILL.md:2-3,19-26`, `site/reference/commandes.md:20` | corrigé (7e3d388) |
| RD20. Rang de priorité recalculé à chaque comparaison du tri | `plugins/atelier/lib/ready.mjs:131-132` | exception acceptée : l'utilisateur, coût négligeable au volume réel (une centaine de chantiers) ; à reprendre si ces lignes sont retouchées |
| RD21. `decisions.md` cite « § Livrables », absent de la spec ; `plan.md` annonce encore `docs/decisions/` | `decisions.md:194`, `plan.md:24` | corrigé (fc408a2) |

- Bilan de la revue : code de la tranche juste (AC-9 à AC-12 couverts par des tests discriminants, OD15 soldé, fusion de `main` bien résolue) ; points sur l'ADR 0024 (AC-19) et la documentation (AC-18).

## Revue 2 : tranche 5 : 2026-12-08
- Commit revu : 1d6a689
- Base : f938722
- Corrections depuis la revue 1 : fc408a2, 7e3d388

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. ADR 0024 : formulation affaiblie par fc408a2 (« premier » EPIC ancêtre perdu, règle de coût sans « doit », titre sans « ou de référence ») | `adr/0024-…md:1,14,19` | corrigé (70f09a0) : premier EPIC ancêtre (le plus proche), coût en « doit rester », titre complété ; chantiers d'origine FEAT-4 et FEAT-86 |
| RD23. Référence de `--ready` : cas du compagnon rangé dans la définition de la branche de référence, ambigu pour un enfant d'EPIC à branche d'intégration | `site/reference/commandes.md:36` | corrigé (4086add) : en compagnon, toutes les dépendances jugées dans l'arbre commité de sa branche courante, sans branche d'intégration |

- Bilan de la revue : corrections de la revue 1 vérifiées (RB1, RD15 à RD19, RD21 réglés ; RD20 en exception acceptée) ; seuls des documents ont changé depuis la revue 1.
- Idée non retenue : citer `no-reference-branch` dans la liste des avertissements de la skill `list`, déjà couverte par la consigne générale.

## Revue 3 : tranche 5 : 2026-12-08
- Commit revu : 2eab3d5
- Base : f938722
- Corrections depuis la revue 2 : 70f09a0, 4086add

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD22 et RD23 réglés sans nouveau point ; seuls des documents ont changé depuis la revue 2 ; `adr accept 0024 --check` et `check-commits` passent.
- Idée non retenue : reprendre « le plus proche » pour l'EPIC ancêtre dans `site/reference/commandes.md:36`.

## Revue 1 : chantier : 2026-12-08
- Commit revu : 4279de0
- Base : a0080ad (origin/main, fusionné par 38ca935 ; le main local, en retard, aurait fait entrer main dans le diff)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. Parent qui fixe la base et le rang écrit deux fois ; remontée du rang différente de celle de la base au-delà du premier niveau ; OD23 justifié à tort | `plugins/atelier/lib/ready.mjs:79,85,118`, `decisions.md:188` | exception acceptée : l'utilisateur, factorisation sans effet visible qui demanderait une relance complète ; seul l'ordre d'affichage peut diverger, cas rare ; phrase d'OD23 corrigée (69d663a) |
| RD25. Renvois aux lots suivants de l'EPIC-73 : OD5 vers le mauvais lot, extraction attendue par FEAT-87 non signalée | `decisions.md:62-65`, `plugins/atelier/lib/cli/ready.mjs:101-144` | corrigé (69d663a) : OD5 renvoie au lot 3 (FEAT-88) ; suite pour FEAT-87 notée dans `decisions.md`, à ouvrir au bilan |

- Bilan de la revue : AC-1 à AC-17 couverts par des tests qui passent, AC-18 conforme, AC-19 en attente de l'acceptation de l'ADR 0024 ; architecture (ADR 0002), coût git (§6), absence de régression d'`atelier list` et de restes provisoires vérifiés.

## Revue 2 : chantier : 2026-12-08
- Commit revu : 87932f9
- Base : ca63391 (origin/main, fusionné par fcca58d)
- Corrections depuis la revue 1 : 74cbb2d (ADR 0024 renuméroté 0025), 339e776 (ADR 0025 accepté), fcca58d (fusion de origin/main, TEC-78), 87932f9 (version 0.24.0)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. Clé `reopened`, retirée par TEC-78, encore lue par la signature de `projectIndex` | `plugins/atelier/lib/relations.mjs:101,105` | corrigé (998245a) : terme retiré de la signature et du commentaire ; fixture du test figé laissée, inoffensive |
| RD27. Commentaire de `knownLinks` renvoyant à l'ADR 0001, remplacé | `plugins/atelier/lib/relations.mjs:173` | corrigé (998245a) : renvoi à l'ADR 0025 |

- Bilan de la revue : fusion de main sans conflit ni régression (1344/1344 tests), version 0.23.1 → 0.24.0 juste, ADR 0025 accepté et cohérent avec le code (AC-19) ; RD26 et RD27 corrigés sans relance, aucun comportement ne change (tests des relations et de `--ready` : 80/80).
