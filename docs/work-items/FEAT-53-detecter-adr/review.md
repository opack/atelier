# Revue : FEAT-53 Détecter les ADR au fil du chantier

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-02
- Commit revu : e7ab2e2
- Base : 53aef06 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Tests de TEC-39 et REF-34 modifiés par le commit de tests | plugins/atelier/test/architecture-names.test.mjs, plugins/atelier/test/vocabulary.test.mjs | exception acceptée (Didier, 2026-12-02 : migration voulue par la spec, ce qui est retiré est couvert par les tests AC-13) |
| RD2. Commits 1dd8053 et cfe856d signalés par check-commits (ID du parent EPIC-50) | historique de la branche | exception acceptée (Didier, 2026-12-02 : amendements du §4 d'EPIC-50 faits au cadrage de FEAT-53, historique poussé non réécrit) |

- Bilan de la revue : aucun bloquant, deux exceptions acceptées.

Idées du reviewer : surveiller les mots génériques de VOCABULARY.adr (Date, ADR, projet) dans les tranches 2 et 3 (COMMON_WORDS en parade) ; la ligne des noms fixes de CLAUDE.md citera l'ADR 0015 une fois accepté.

## Revue 1 : tranche 2 : 2026-12-02
- Commit revu : b449061
- Base : e7ab2e2 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Lignes de champ d'exemple (`- Remplace : NNNN`, `- Décision prise le :`) dans un commentaire du template, sous l'en-tête | plugins/atelier/templates/adr.md | corrigé (66b0d55, dfa1ee7), reporté de la tranche 2 : test d'un ADR créé par `adr new`, commentaires laissés, accepté sans remplacement (Didier, 2026-12-02) |

- Bilan de la revue : aucun bloquant, un point reporté à la tranche 3.

Idées du reviewer : `nextAdrNumber` sur une ligne longue ; les deux lots du niveau 1 de l'inventaire pourraient n'en faire qu'un ; `listAdrs` exportée pour les tranches 3 et 5.

## Revue 1 : tranche 3 : 2026-12-02
- Commit revu : dfa1ee7
- Base : b449061 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Chemins rendus non commitables pour un ADR jamais commité | plugins/atelier/lib/cli/adr.mjs, plugins/atelier/test/adr-accept.test.mjs | corrigé (bf1937d, tests 6073806, b96072c) |
| RD5. Test du remplacement de l'ADR 0010 cassé quand 0010 sera dans superseded/ | plugins/atelier/test/adr-accept.test.mjs | test ajouté (6073806) |
| RD6. ADR remplacé cherché deux fois, refus en double, today redéfini dans les tests | plugins/atelier/lib/cli/adr.mjs, plugins/atelier/test/helpers-adr.mjs | corrigé (bf1937d, 6073806) |

- Bilan de la revue : aucun bloquant, trois points à corriger (Didier, 2026-12-02) ; RD3, OD4 et OD6, reportés de la tranche 2, traités.

## Revue 2 : tranche 3 : 2026-12-02
- Commit revu : 0f241e1
- Base : b449061 (slice_base)
- Corrections depuis la revue 1 : 6073806, b96072c, bf1937d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Valeur de retour de registerPaths inutile, commentaire faux | plugins/atelier/lib/cli/adr.mjs | corrigé (f918b12) |
| RD8. readdirSync importé sans usage dans les tests rouverts | plugins/atelier/test/adr-accept.test.mjs | corrigé (c3b3de6), reporté de la tranche 5 : retiré à la réouverture des tests ; la seconde ligne d'import est voulue (ligne d'import figée intacte) (Didier, 2026-12-02) |
| RD9. Échec de git add --intent-to-add après les écritures : acceptation faite sans JSON rendu | plugins/atelier/lib/cli/adr.mjs | exception acceptée (Didier, 2026-12-02 : échec bruyant et rare, rattrapé par git status, verdict du relecteur suivi) |

- Bilan de la revue : RD4 à RD6 réglés, aucun bloquant, RD7 corrigé, RD8 reporté, RD9 accepté.

## Revue 3 : tranche 3 : 2026-12-02
- Commit revu : 55f04c7
- Base : b449061 (slice_base)
- Corrections depuis la revue 2 : f918b12

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD7 réglé, aucun nouveau point.

## Revue 1 : tranche 4 : 2026-12-03
- Commit revu : 739c7a7
- Base : 22aa1a1 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Le refus de la garde conseille « Remplace » même pour un ADR rejeté ou remplacé | plugins/atelier/lib/write-guard.mjs | corrigé (8c644c5) |
| RD11. Commentaire de isProtectedAdrPath contraire au code depuis OD19 | plugins/atelier/lib/adr.mjs, plugins/atelier/lib/stop-hook.mjs | corrigé (8c644c5) |
| RD12. Deux lecteurs de git status --porcelain -z presque identiques | plugins/atelier/lib/common.mjs | corrigé (53c2870), reporté de la tranche 5 : factorisé une fois le comportement figé par les tests d'OD21 (Didier, 2026-12-03) |
| RD13. Tests de fin de tour dans stop-hook-adr.test.mjs alors que stop-hook.test.mjs est loin de 400 lignes | plugins/atelier/test/stop-hook-adr.test.mjs | exception acceptée (Didier, 2026-12-03 : déplacer demanderait de rouvrir les tests figés pour un rangement ; sous-domaine ADR de la fin de tour, consigné dans decisions.md) |

- Bilan de la revue : aucun bloquant, RD10 et RD11 corrigés, RD12 reporté, RD13 accepté.

## Revue 2 : tranche 4 : 2026-12-03
- Commit revu : 72a2545
- Base : 22aa1a1 (slice_base)
- Corrections depuis la revue 1 : 8c644c5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD10 et RD11 réglés, aucun nouveau point.

## Revue 1 : tranche 5 : 2026-12-03
- Commit revu : 53c2870
- Base : 7484f00 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. adrFacts de closeProblems utilisé seulement par les tests, intégration des ADR en double | plugins/atelier/lib/close.mjs, plugins/atelier/lib/cli/close.mjs | corrigé (d3868a3) |
| RD15. Conclusion « seuls des ADR bloquent » et message « sans numéro » qui orientent mal, « ADR » en dur | plugins/atelier/lib/cli/close.mjs, plugins/atelier/lib/adr.mjs | corrigé (d3868a3) |
| RD16. Tests de parsePorcelainPathsWithSources rangés dans stop-hook-adr.test.mjs au lieu de common.test.mjs | plugins/atelier/test/stop-hook-adr.test.mjs | corrigé (fccf40f), reporté de la tranche 5 |

- Bilan de la revue : aucun bloquant ; RD8 et RD12, reportés vers cette tranche, réglés ; RD14 et RD15 corrigés, RD16 reporté.

## Revue 2 : tranche 5 : 2026-12-03
- Commit revu : d3868a3
- Base : 7484f00 (slice_base)
- Corrections depuis la revue 1 : d3868a3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Conclusion « seuls des ADR bloquent » affichée à tort sur une spec non signée | plugins/atelier/lib/cli/close.mjs | corrigé (7a7b899) |
| RD18. Message « sans numéro » qui n'invite pas à citer le numéro et omet les arguments d'adr new | plugins/atelier/lib/adr.mjs | corrigé (7a7b899) |

- Bilan de la revue : RD14 et RD15 réglés, aucun bloquant, RD17 et RD18 corrigés.

## Revue 3 : tranche 5 : 2026-12-03
- Commit revu : 7a7b899
- Base : 7484f00 (slice_base)
- Corrections depuis la revue 2 : 7a7b899

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD17 et RD18 réglés, aucun nouveau point.

## Revue 1 : tranche 6 : 2026-12-03
- Commit revu : c122499
- Base : 7a7b899 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. Import de parsePorcelainPathsWithSources devenu inutile dans stop-hook-adr.test.mjs après le déplacement de RD16 | plugins/atelier/test/stop-hook-adr.test.mjs | exception acceptée (Didier, 2026-12-03 : une réouverture des tests coûte plus que la ligne ; à retirer à la prochaine réouverture) |
| RD20. Le spec-critic du plugin renvoie au « §4 de l'EPIC-50 », chantier interne à ce dépôt | plugins/atelier/agents/spec-critic.md | corrigé (15426b7) |
| RD21. OD34 annonce AB2 et AD2 alors que sa propre mention les consomme | docs/work-items/FEAT-53-detecter-adr/decisions.md | corrigé (rappel sans numéro, decisions.md commité avec cette revue) |

- Bilan de la revue : aucun bloquant ; RD16, reporté vers cette tranche, réglé (fccf40f) ; RD19 exception acceptée, RD20 et RD21 corrigés.

## Revue 2 : tranche 6 : 2026-12-03
- Commit revu : acbd5f1
- Base : 7a7b899 (slice_base)
- Corrections depuis la revue 1 : 15426b7, acbd5f1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD20 et RD21 réglés, RD19 en exception acceptée, aucun nouveau point.

## Revue 1 : tranche 7 : 2026-12-03
- Commit revu : 499e7f7
- Base : 568d3d9 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. ADR et decisions.md créés au cadrage jamais commités ni poussés par /atelier:new | plugins/atelier/skills/new/SKILL.md | corrigé (39d17de) |
| RD23. Les agents ne savent pas où sont les ADR proposés du chantier qui remplacent un ADR en vigueur | plugins/atelier/agents/reviewer.md, spec-critic.md, planner.md | corrigé (39d17de) |
| RD24. « Attends que l'utilisateur… » passé sous le sous-titre du critère dans /atelier:plan | plugins/atelier/skills/plan/SKILL.md | corrigé (39d17de) |
| RD25. La liste des ADR absente de l'énumération des entrées du reviewer | plugins/atelier/skills/review/SKILL.md | corrigé (39d17de) |
| RD26. /atelier:close ne couvre ni le numéro d'ADR en double ni le nom de fichier non reconnu | plugins/atelier/skills/close/SKILL.md | corrigé (39d17de) |
| RD27. Rien ne dit de créer l'ADR à /atelier:sign ni à /atelier:build | plugins/atelier/skills/sign/SKILL.md | corrigé (39d17de) pour sign ; build hors AC-15, suite au bilan (décision du 2026-12-03) |
| RD28. Titre d'ADR exigé en « doit / ne doit jamais » par le planner ; critère du spec-critic sans les signes | plugins/atelier/agents/planner.md, spec-critic.md | corrigé (39d17de) |

- Bilan de la revue : aucun bloquant ; RD22 à RD28 corrigés sur l'accord de Didier.

## Revue 2 : tranche 7 : 2026-12-03
- Commit revu : 6b58320
- Base : 568d3d9 (slice_base)
- Corrections depuis la revue 1 : 39d17de, 6b58320

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD29. Phrase coupée dans les règles sur les ADR du reviewer et du spec-critic (correction de RD23) | plugins/atelier/agents/reviewer.md, spec-critic.md | corrigé (733496b) |
| RD30. /atelier:sign dit de commiter l'ADR avec la spec mais ses commandes ne commitent que spec.md (correction de RD27) | plugins/atelier/skills/sign/SKILL.md | corrigé (733496b) |
| RD31. Renumérotation d'un ADR incomplète et risquée dans /atelier:close (correction de RD26) | plugins/atelier/skills/close/SKILL.md | corrigé (733496b) |
| RD32. « Commite la spec seule » contredit par le bloc ajouté dans /atelier:new (correction de RD22) | plugins/atelier/skills/new/SKILL.md | corrigé (733496b) |

- Bilan de la revue : aucun bloquant ; RD22 à RD28 vérifiés ; RD29 à RD32, causés par les corrections, corrigés sur l'accord de Didier.

## Revue 3 : tranche 7 : 2026-12-03
- Commit revu : 6fc5435
- Base : 568d3d9 (slice_base)
- Corrections depuis la revue 2 : 733496b, 6fc5435

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD33. Renumérotation d'un ADR dans /atelier:close : la suppression de l'ancien fichier n'est jamais commitée (correction de RD31) | plugins/atelier/skills/close/SKILL.md | corrigé (4abc7ab) |
| RD34. « En y reportant son contenu » écrase le titre renuméroté ; parenthèse sur « Remplace » sans cas réel (correction de RD31) | plugins/atelier/skills/close/SKILL.md | corrigé (4abc7ab) |
| RD35. /atelier:sign ne commite l'ADR que si la relecture l'a créé, pas modifié (correction de RD30) | plugins/atelier/skills/sign/SKILL.md | corrigé (4abc7ab) |

- Bilan de la revue : aucun bloquant ; RD29 à RD32 vérifiés ; RD33 à RD35 corrigés sur l'accord de Didier.

## Revue 4 : tranche 7 : 2026-12-03
- Commit revu : 3249c06
- Base : 568d3d9 (slice_base)
- Corrections depuis la revue 3 : 4abc7ab, 3249c06

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD36. Description 'renumber ADR <ancien numéro>' sans numéro quand le nom de fichier n'est pas reconnu (correction de RD33) | plugins/atelier/skills/close/SKILL.md | exception acceptée (Didier, 2026-12-03 : verdict du reviewer, l'agent comble le trou sans effet sur le commit) |

- Bilan de la revue : aucun bloquant ; RD33 à RD35 vérifiés, sans régression ; RD36 en exception acceptée.

## Revue 1 : tranche 8 : 2026-12-03
- Commit revu : b0336b8
- Base : 3249c06 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD37. README : refus de la garde, signal de fin de tour, préfixes AB/AD et refus de la clôture muets sur les ADR | README.md | corrigé (e8acacf) |
| RD38. Le rendu de `adrDir` dans la section Process n'est dit ni par /atelier:init ni par le site (tranche 9 planifiée avant) | plugins/atelier/skills/init/SKILL.md | corrigé (e6a1cb5 ; site en tranche 9, voir decisions.md) |
| RD39. Un `adrDir` (comme un `workItemsDir`) à `/` final n'est pas normalisé : la garde des ADR ne reconnaît plus rien | plugins/atelier/lib/cli/common.mjs | reporté (suite au bilan : normaliser les dossiers de la configuration dans `loadConfig` ; mention « sans `/` final » ajoutée à la page de configuration du site, `site/reference/configuration.md`) (Didier, 2026-12-03) |

- Bilan de la revue : aucun bloquant ; ajout du rendu d'`adrDir` et section Process de CLAUDE.md validés par le reviewer ; RD37, RD38 corrigés et RD39 reporté sur l'accord de Didier.

## Revue 2 : tranche 8 : 2026-12-03
- Commit revu : 6a6a5fe
- Base : 3249c06 (slice_base)
- Corrections depuis la revue 1 : e6a1cb5, 6a6a5fe

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD40. README : la liste des refus de la clôture enchaîne deux « ou si » et omet l'ADR mal nommé (correction de RD37) | README.md | corrigé (e8acacf) |

- Bilan de la revue : aucun bloquant ; RD37 et RD38 vérifiés contre le code, sans régression ; RD40 corrigé sur l'accord de Didier.

## Revue 1 : tranche 9 : 2026-12-04
- Commit revu : f45f02d
- Base : 0d6e9c0 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD41. La page de clôture renvoie à /atelier:review même quand seuls des ADR bloquent | site/cycle/cloture.md | corrigé (1457220) |
| RD42. La limite sur les numéros d'ADR en double promet une détection à l'acceptation ou à la clôture que le code ne garantit pas | site/reference/limites.md | corrigé (1457220, 1a97092 pour l'ADR 0014 proposé) ; renumérotation d'un ADR en vigueur en double : suite au bilan (Didier, 2026-12-04) |
| RD43. Les lignes adr et close-check de commandes.md omettent des refus réels de la CLI | site/reference/commandes.md | corrigé (1457220) |
| RD44. Petites imprécisions de rédaction (nom NNNN-slug, ADR rejetés, liste réservée, historique de /atelier:close) | site/projet/pret-pour-ia.md | corrigé (1457220) |

- Bilan de la revue : aucun bloquant ; RD41 à RD44 corrigés sur l'accord de Didier.

## Revue 2 : tranche 9 : 2026-12-05
- Commit revu : 9a6bf95
- Base : 0d6e9c0 (slice_base)
- Corrections depuis la revue 1 : 1457220, 1a97092 ; fusion de la branche par défaut 9a6bf95

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD45. L'ADR 0014 se contredit : il fait renuméroter un ADR en vigueur en double, alors qu'un ADR en vigueur ne doit jamais être modifié | docs/work-items/FEAT-53-detecter-adr/adr/0014-les-regles-de-portee-projet-vivent-dans-des-adr.md | corrigé (6976c49) : seul l'ADR encore proposé se recrée sous un numéro libre ; la collision entre deux ADR en vigueur devient une suite du bilan |
| RD46. Le renvoi de close-check vers /atelier:adr quand seuls des ADR bloquent ne couvre ni le doublon ni le nom de fichier non reconnu | plugins/atelier/lib/cli/close.mjs | corrigé (6976c49) |

- Bilan de la revue : aucun bloquant ; RD45 et RD46 corrigés sur l'accord de Didier (2026-12-06).

## Revue 3 : tranche 9 : 2026-12-06
- Commit revu : f3ffcad
- Base : 0d6e9c0 (slice_base)
- Corrections depuis la revue 2 : 6976c49 ; fusion de la branche par défaut f3ffcad (FEAT-52, EPIC-55)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. En compagnon, `atelier adr` travaille dans le dépôt du client : `accept` y déplace l'ADR puis plante, `new` numérote d'après le client, `list` lit ses ADR | plugins/atelier/lib/cli/adr.mjs | corrigé (8a10483), reporté de la tranche 10 |
| RB2. En compagnon, la garde, la fin de tour et close-check jugent les ADR du dépôt du client et ne voient pas ceux du compagnon | plugins/atelier/lib/write-guard.mjs | corrigé (8a10483), reporté de la tranche 10 |
| RB3. La fusion a mis en vigueur les ADR 0016 à 0018 de FEAT-52 sans acceptation de l'utilisateur | docs/adr/0016-deux-racines-et-un-registre-pour-le-depot-compagnon.md | corrigé (7be88b2) : remis proposés dans adr/ du chantier, acceptés en tranche 11 |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD47. En compagnon, la section Process rendue garde l'`adrDir` relatif, donc le dossier du client | plugins/atelier/lib/cli/docs.mjs | corrigé (8a10483), reporté de la tranche 10 |
| RD48. `/atelier:adr` commite par `atelier commit-docs`, qui échoue pour un ADR jamais commité (intent-to-add retiré par `git add -A`) | plugins/atelier/lib/cli/commit-docs.mjs | corrigé (8a10483), reporté de la tranche 10 |
| RD49. L'ADR 0014 ne dit plus qu'une collision entre deux ADR déjà en vigueur bloque toute clôture sans remède | docs/work-items/FEAT-53-detecter-adr/adr/0014-les-regles-de-portee-projet-vivent-dans-des-adr.md | corrigé (7be88b2) |
| RD50. Les choix de résolution de la fusion ne sont pas consignés dans `decisions.md` | docs/work-items/FEAT-53-detecter-adr/decisions.md | corrigé (7be88b2) |

- Bilan de la revue : RB1, RB2, RD47 et RD48 reportés à une nouvelle tranche 10 en TDD (critère compagnon par amendement, choix de Didier, 2026-12-06) ; RB3, RD49 et RD50 corrigés.

## Revue 1 : tranche 10 : 2026-12-07
- Commit revu : 2ed7b01
- Base : b2c4dab (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD51. En compagnon, la lecture de decisions.md par close-check n'est protégée par aucun test qui échouerait sans elle | plugins/atelier/test/adr-companion.test.mjs | corrigé (160e59c), reporté de la tranche 11 |
| RD52. Dans adr.mjs, des paramètres nommés projectRoot reçoivent la racine d'atelier | plugins/atelier/lib/cli/adr.mjs | corrigé (58968d4) |
| RD53. adr-companion.test.mjs réunit les tests compagnon de quatre autres domaines | plugins/atelier/test/adr-companion.test.mjs | exception acceptée : rouvrir des tests figés pour du rangement seul n'en vaut pas le coût (decisions.md) |
| RD54. Trois imprécisions du site (dossier des décisions, arbre du compagnon, chemin ignoré par commit-docs) | site/reference/commandes.md | corrigé (58968d4) |
| RD55. isKnownToGit ne vérifie pas le statut de ses appels git | plugins/atelier/lib/cli/commit-docs.mjs | écarté : échec de ls-files juste après un git add réussi quasi impossible (decisions.md) |
| RD56. OD36 et OD39 manquent au journal | docs/work-items/FEAT-53-detecter-adr/decisions.md | corrigé (journal du 2026-12-07) |

- Bilan de la revue : aucun bloquant ; traitements validés par Didier (2026-12-07).

## Revue 2 : tranche 10 : 2026-12-07
- Commit revu : a5ec995
- Base : b2c4dab (slice_base)
- Corrections depuis la revue 1 : 58968d4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD57. La ligne commit-docs dit qu'un chemin jamais connu de git est une erreur, faux pour un fichier neuf | site/reference/commandes.md | corrigé (624d4b8) |

- Bilan de la revue : aucun bloquant ; RD52, RD54 et RD56 vérifiés corrigés ; RD57 corrigé.

## Revue 1 : tranche 11 : 2026-12-08
- Commit revu : b6c0252
- Base : fc8aa84 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB4. Version 0.21.0 déjà prise par main (TEC-72) : la fusion passerait sans conflit et sans changement de numéro | plugins/atelier/.claude-plugin/plugin.json | corrigé (96dc54f fusion de main, e8b764f version 0.22.0) |
| RB5. La skill init dit « un compagnon par mission », contraire à l'ADR 0016 | plugins/atelier/skills/init/SKILL.md | corrigé (f7de992) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD58. commit-docs échoue sur un ancien chemin déjà retiré de l'index (git mv, relance après un commit raté) | plugins/atelier/lib/cli/commit-docs.mjs | corrigé (72578d9) |
| RD59. today() rend la date UTC, pas la date locale | plugins/atelier/lib/cli/common.mjs | reporté : suite du bilan (fonction partagée hors du domaine ADR) |
| RD60. Le site présente la neutralité chez le client comme acquise malgré les écarts AD29 et AD33 | site/projet/compagnon.md | corrigé (89c87e1) |
| RD61. Essais d'AC-14 et AC-15 prévus en tranche 11, sans trace | docs/work-items/FEAT-53-detecter-adr/plan.md | requalifié (RB6), reporté de la tranche 11 : AC-14 consigné dans decisions.md (AB5, AB9) |

- Idées : 160e59c regroupe le test de RD51 et la version sous `chore(release)` ; l'ADR 0016, réécrit dans FEAT-53, ne cite que FEAT-52 en origine (conforme à AC-18).

## Revue 2 : tranche 11 : 2026-12-08
- Commit revu : a441e88
- Base : fc8aa84 (slice_base)
- Corrections depuis la revue 1 : 96dc54f, e8b764f, f7de992, 72578d9, 89c87e1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD62. La spec signée d'EPIC-73, arrivée par la fusion de main, suit l'ancien modèle des ADR (ADR 0018 cité pour le format des commits, ADR qui « précise » 0001, `decisionsDir`) | docs/work-items/EPIC-73-tableau-de-bord-chantiers/spec.md | reporté : suite du bilan, élargie (decisions.md) ; fils d'EPIC-73 à prévenir |
| RD63. Le fichier de tests de RD58 recopie GIT_ENV et porte à tort l'étiquette AC-20 | plugins/atelier/test/commit-docs-moved.test.mjs | corrigé (6890659) |

- Bilan : RB4, RB5, RD58, RD60 vérifiés corrigés ; RD61 gardé « reporté (tranche 11) » comme verrou de clôture tant que l'essai d'AC-15 n'est pas fait.
- Idées : cellule de RD39 reformulée pour ne plus être lue comme un report vers une tranche ; l'expression qui détecte ces reports est trop large (suite possible) ; `write-guard-companion.test.mjs` utilise `docs/decisions/…` comme chemin libre, correct mais trompeur.

## Revue 3 : tranche 11 : 2026-12-08
- Commit revu : 4efcb75
- Base : fc8aa84 (slice_base)
- Corrections depuis la revue 2 : 6890659

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan : RD63 vérifié corrigé ; RD62 en suite ; cellule de RD39 plus signalée par close-check ; RD61 reste le verrou de clôture (essai d'AC-15).

## Revue 1 : chantier : 2026-12-08
- Commit revu : 2701f05
- Base : 31a3e0e (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB6 (ex-RD61). Essai d'AC-15 jamais mené : le critère n'est pas vérifié à la revue du chantier | docs/work-items/FEAT-53-detecter-adr/spec.md | corrigé (essai consigné dans decisions.md, entrée « revue 1 du chantier » : SB1 du spec-critic et RB1 du reviewer sur la démonstration FEAT-99 contraire à l'ADR 0001) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD64. AC-16 non tenu pour README.md, résolution de la fusion cd39d3a non consignée | README.md | spec amendée (7db0216) |
| RD65. FIX-54/F4, faite par cette branche, restera ouverte | docs/work-items/FEAT-53-detecter-adr/spec.md | spec amendée (7db0216) |
| RD66. La suite RD62 oublie EPIC-61, qui suit aussi l'ancien modèle des ADR | docs/work-items/FEAT-53-detecter-adr/decisions.md | reporté : suite du bilan, élargie à EPIC-61 (decisions.md) |
| RD67. Les options du spec-critic et la page des sous-agents ignorent /atelier:adr | plugins/atelier/.claude-plugin/plugin.json | corrigé (4770169) |
| RD68. Le build du site (AC-17) n'est pas tracé pour l'état final | site/ | corrigé (build réussi sur l'état final, consigné dans decisions.md) |
| RD69. L'import mort couvert par l'exception RD19 n'a jamais été retiré | plugins/atelier/test/stop-hook-adr.test.mjs | corrigé (b4ddb7e) |

- Note pour le bilan : les ADR 0019 à 0022 ont été relus ensemble et acceptés en un seul commit (fd934b0).

## Revue 2 : chantier : 2026-12-08
- Commit revu : 7603919
- Base : 31a3e0e (merge-base avec origin/main)
- Corrections depuis la revue 1 : 4770169, b4ddb7e, 7db0216

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan : RB6 et RD64 à RD69 vérifiés ; l'écart à la lettre d'AC-15 (session non relancée par `--plugin-dir`, plugin de la branche déjà actif) est acceptable sans exception, à préciser au bilan pour AC-14, AC-15 et AC-18.
