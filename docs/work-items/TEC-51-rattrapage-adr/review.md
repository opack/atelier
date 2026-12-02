# Revue : TEC-51 Rattraper les ADR

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->
## Revue 1 : 2026-12-02
- Commit revu : 17bcdaa
- Base : 47e3637

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. ADR 0002 : les skills « ne recodent jamais » une règle, démenti par review, sign | docs/decisions/0002-*.md, CLAUDE.md | corrigé (6b8f808) : une skill n'est jamais la seule source d'une règle ; redite en prose comptée comme un coût |
| RB2. ADR 0006 : EPIC sans question TDD et `set-tdd no` qui libère les tests figés oubliés | docs/decisions/0006-*.md | corrigé (6b8f808) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. ADR 0007 plus absolu que le code (repli des fusions, exemptions EPIC et SPIKE) | docs/decisions/0007-*.md | corrigé (6b8f808) |
| RD2. ADR 0005 : chantier clos désigné par le pointeur non dit | docs/decisions/0005-*.md | corrigé (6b8f808) |
| RD3. Dates « Décision prise le » de 0003, 0012, 0013 trop anciennes | docs/decisions/0003, 0012, 0013 | corrigé (6b8f808) : 2026-12-01, 2026-11-26, 2026-12-02, chantiers cités au Contexte |
| RD4. ADR 0013 : réserve de sign et close posée par TEC-1, pas TEC-3 | docs/decisions/0013-*.md | corrigé (6b8f808) |
| RD5. ADR 0008 : faits non sourcés, règle « un fil doit vérifier la version » sans application | docs/decisions/0008-*.md | corrigé (6b8f808) : faits datés et sourcés, règle retirée |
| RD6. ADR 0002 : Node 20 présenté comme prérequis de Claude Code | docs/decisions/0002-*.md | corrigé (6b8f808) |
| RD7. CLAUDE.md : ligne « fonctions pures » sans renvoi à 0002, « Une fonction de langue » ambigu | CLAUDE.md | corrigé (6b8f808) |
| RD8. Noms de fichiers abrégés plutôt que titre complet | docs/decisions/*.md | reporté (suite F1 du bilan : le FEAT de détection ne doit pas exiger nom = titre ; abrégés gardés comme 0001, accord Didier) |
| RD9. Alternatives reconstituées présentées comme débattues | docs/decisions/0002-0013 | corrigé (6b8f808) : mention dans chaque Contexte |
| RD10. Commit 17bcdaa sans scope | historique git | exception acceptée (Didier, 2026-12-02 : pas de réécriture d'historique, format respecté ensuite) |
| RD11. Petites inexactitudes (statu quo 0003, date TEC-1 en 0012, origine 0009, `--first-parent` en 0005) | docs/decisions/0003, 0005, 0009, 0012 | corrigé (6b8f808) |
| RD12. ADR 0012 : champs figés après signature, atomicité | docs/decisions/0012-*.md | corrigé (6b8f808) : gardés dans 0012, une ligne en Conséquences |

- Bilan de la revue : 2 bloquants, 12 à discuter ; tout traité avec l'accord de Didier (2026-12-02).

## Revue 2 : 2026-12-02
- Commit revu : 960008e
- Base : 47e3637
- Corrections depuis la revue 1 : 6b8f808

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB3. ADR 0002 : « une skill n'est jamais la seule source d'une règle », démenti par `/atelier:new` (recherche des EPIC à branche d'intégration) | docs/decisions/0002-*.md | corrigé (430e87d) : règle bornée aux contrôles tenus par une commande ; accords et enchaînements git restent des consignes |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. CLAUDE.md : « atelier distingue la langue… » faux au présent | CLAUDE.md | corrigé (430e87d) : consigne aux chantiers qui rendent la langue réglable |
| RD14. ADR 0013 : statu quo « d'avant TEC-3 » démenti par le Contexte | docs/decisions/0013-*.md | corrigé (430e87d) |
| RD15. ADR 0003 : ce que FEAT-46 a changé, mal dit | docs/decisions/0003-*.md | corrigé (430e87d) |
| RD16. ADR 0006 : `set-tdd no` sans effet sur le gel à la revue du chantier | docs/decisions/0006-*.md | corrigé (430e87d) |

- Bilan de la revue : 1 bloquant, 4 à discuter, corrigés. Idée notée : le site (`projet/installation.md`) et `/atelier:init` décrivent un script cloud en deux étapes et promettent la dernière version, ce que l'ADR 0008 dément (hors périmètre, suite du bilan).

## Revue 3 : 2026-12-02
- Commit revu : 385edf2
- Base : 47e3637
- Corrections depuis la revue 2 : 430e87d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB4. ADR 0002 : « une skill ne refait jamais un contrôle » démenti par /atelier:review (code non commité, base divergée) ; `[<ID>]` des commits tenu par la seule prose | docs/decisions/0002-*.md | corrigé (07a20d7) : la skill peut anticiper un contrôle, la commande reste juge ; `[<ID>]` reste une consigne, coût nommé |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. ADR 0002 : titre, Conséquences et renvoi de CLAUDE.md plus larges que la Décision bornée | docs/decisions/0002-*.md, CLAUDE.md | corrigé (07a20d7) |

- Bilan de la revue : RD13 à RD16 vérifiés ; 1 bloquant, 1 à discuter, corrigés.

## Revue 4 : 2026-12-02
- Commit revu : 8ee326c
- Base : 47e3637
- Corrections depuis la revue 3 : 07a20d7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. ADR 0002 : divergence de la branche d'intégration tenue par la seule prose hors tranche 1 (set-reviewed ne la contrôle pas) | docs/decisions/0002-*.md | corrigé (387e50c) : coût nommé dans l'ADR ; correction du code reportée en suite F2 du bilan |
| RD19. ADR 0002 : liste des contrôles lisible comme des exemples ; plan et amend refusent seules une étape | docs/decisions/0002-*.md, CLAUDE.md | corrigé (387e50c) : liste fermée, autres préalables nommés comme consignes |

- Bilan de la revue : aucun bloquant, 2 à discuter corrigés.

## Revue 5 : 2026-12-02
- Commit revu : 95af803
- Base : 47e3637
- Corrections depuis la revue 4 : 387e50c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. ADR 0002 : liste fermée sans check-plan ni hook-gate | docs/decisions/0002-*.md | corrigé (92f3fdd) |
| RD21. ADR 0002 : « hors tranche 1 d'un chantier en tranches » ambigu | docs/decisions/0002-*.md | corrigé (92f3fdd) |

- Bilan de la revue : RD18 et RD19 vérifiés conformes au code ; aucun bloquant, 2 retouches de formulation corrigées.

## Revue 6 : 2026-12-02
- Commit revu : c864b8f
- Base : 47e3637
- Corrections depuis la revue 5 : 387e50c, 44a0064 (amendement AC-4), 971c3c0 (amendement EPIC-50 §4), c864b8f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. ADR 0008 : incident daté (version en retard) écrit dans l'ADR | docs/decisions/0008-*.md | corrigé (1b4504e) ; l'incident devient la suite F7 du bilan |
| RD23. ADR 0003 et 0013 : `signed_by` « à corriger à la main », contraire à leur décision | docs/decisions/0003-*.md, 0013-*.md | corrigé (1b4504e) ; le défaut devient la suite F6 du bilan |
| RD24. ADR 0009 : état du code dans la Décision, « à faire » dans les Conséquences | docs/decisions/0009-*.md | corrigé (1b4504e) |
| RD25. ADR 0011 : inventaire d'exceptions du code dans l'ADR | docs/decisions/0011-*.md | corrigé (1b4504e) ; lecture des sections « Tour » en suite F8 |
| RD26. Spec TEC-51 : l'amendement d'EPIC-50 touche son §4, hors du périmètre écrit | docs/work-items/TEC-51-rattrapage-adr/spec.md | spec amendée (e0fecac) |
| RD27. Identifiants SB/SD de la relecture de spec tracés nulle part | docs/work-items/TEC-51-rattrapage-adr/ | écarté : la relecture de spec n'est pas archivée (décision de Didier du 2026-11-28) ; l'écart avec /atelier:sign est la suite FEAT-35/F6 |

- Bilan de la revue : aucun bloquant ; écarts du code aux ADR listés pour le bilan (suites F2 à F8).
