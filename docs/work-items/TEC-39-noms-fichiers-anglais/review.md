# Revue : TEC-39 Noms de fichiers et de dossiers des chantiers en anglais

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (chantier, « Dette et suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-11-28
- Commit revu : 225dbd6
- Base : 5dc6a12

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Le contrôle AC-4 ne voit pas un nom au point échappé dans une chaîne (`new RegExp('spec\\.md$')`) | plugins/atelier/test/architecture-names.test.mjs:28 | corrigé (0d751b1), reporté de la tranche 2 : retrait des échappements aussi dans les chaînes et gabarits, avec une assertion, à la réouverture prévue pour les fixtures `revue.md` |
| RD2. `mjsFiles` copiée dans trois tests d'architecture | plugins/atelier/test/architecture-names.test.mjs:45 | corrigé (0d751b1), reporté de la tranche 2 : `mjsFiles` passe dans `helpers.mjs`, même réouverture |
| RD3. `CLAUDE.md` n'énonce pas la règle de `FIXED_NAMES` | CLAUDE.md | corrigé (229bc6f), reporté de la tranche 1 : une ligne dans Conventions et la mention dans la description de `lib/common.mjs`, avec le README |
| RD4. Le plan oublie `lib/review.mjs` en tranche 2 (deux messages citent `revue.md`) | docs/chantiers/TEC-39-noms-fichiers-anglais/plan.md:17 | corrigé (plan.md, commit de cette revue) |

- Bilan de la revue : aucun bloquant ; 620 tests verts ; AC-1 et AC-4 couverts ; trois points reportés aux tranches 2 et 3.

## Revue 1 : tranche 2 : 2026-11-28
- Commit revu : 4f1dc7e
- Base : 399cece

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Le contrôle AC-4 ne voit pas un nom placé juste après une séquence d'échappement à lettre (`\\n`, `\\t`, `\\b`) | plugins/atelier/test/architecture-names.test.mjs:28 | corrigé (974f1e6), reporté de la tranche 2 : séquences `\\<lettre>`, `\\xHH`, `\\u…` remplacées par une espace, trois assertions, à la réouverture des tests de la tranche 3 |
| RD6. Quatrième copie de `mjsFiles` (`testFiles`) dans `migration.test.mjs` | plugins/atelier/test/migration.test.mjs:15 | corrigé (272147a), reporté de la tranche 5 : import de `mjsFiles` depuis `helpers.mjs`, chemins tirés de `FIXED_NAMES` |

- Bilan de la revue : aucun bloquant ; 626 tests verts ; AC-2 et AC-3 couverts ; RD1 et RD2 réglés. À noter pour la tranche 4 : `site/reference/templates.md` inclut encore `templates/revue.md` et `templates/bilan.md`, et VitePress ignore sans message une inclusion introuvable : la recherche des anciens noms (AC-7) est indispensable, le build ne suffit pas.

## Revue 1 : tranche 3 : 2026-11-28
- Commit revu : 229bc6f
- Base : 4f1dc7e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. `LETTER_ESCAPE` avale trop : un nom après `\\u00a0` (`decisions.md`, `docs/work-items`) ou après une barre oblique inverse échappée n'est plus vu | plugins/atelier/test/architecture-names.test.mjs:24 | corrigé (a4f02dd), reporté de la tranche 5 : `\\u` lu sur exactement quatre chiffres ou entre accolades, double lecture des chaînes (avec et sans retrait), deux assertions ; retouche tracée avec RD6 |

- Bilan de la revue : aucun bloquant ; 629 tests verts ; AC-5 couvert pour la tranche 3 ; RD3 et RD5 réglés. Il ne reste d'ancien nom que dans la ligne « Process (atelier) » de `CLAUDE.md` et dans `.claude/atelier.json`, laissés pour le commit de migration.

## Revue 1 : tranche 4 : 2026-11-28
- Commit revu : 5db9a00
- Base : 229bc6f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. La note « Mise à jour vers 0.11 » coupe la section « Retour arrière » de la page Installation | site/projet/installation.md:88 | corrigé (bb1f8d2) : note déplacée à la fin de « Mettre à jour » |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Colonnes décalées dans l'arborescence de `trace.md` (`review.md`, `report.md` plus longs d'un caractère) | site/fondations/trace.md:10 | corrigé (bb1f8d2) : une espace retirée |
| RD9. Étape 3 de la note ambiguë (« la ligne Process ») et apostrophe droite | site/projet/installation.md:96 | corrigé (bb1f8d2) : ligne qui cite `docs/chantiers/` dans la section « Process (atelier) », apostrophe typographique, dans les deux pages |
| RD10. La note ne prévient ni de la revue enregistrée rendue obsolète par le `git mv`, ni des branches ouvertes qui recréent `docs/chantiers/` | site/reference/configuration.md:79 | corrigé (bb1f8d2) : cinquième étape, consignée dans decisions.md dans les deux pages |

- Bilan de la revue : AC-7 satisfait (build vert, inclusions présentes, anciens noms limités aux deux notes) ; note exacte sur le code. Didier retient la correction des quatre points.

## Revue 2 : tranche 4 : 2026-11-28
- Commit revu : bb1f8d2
- Base : 229bc6f
- Corrections depuis la revue 1 : bb1f8d2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. La fusion de la branche par défaut ne déplace pas le dossier d'une branche ouverte : l'alternative de l'étape 5 est fausse | site/projet/installation.md:82 | corrigé (a3d6283) : la branche ouverte déplace aussi son propre dossier par `git mv` ; decisions.md aligné |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. La condition « migrez quand… » arrive en dernière étape, après les gestes qu'elle conditionne | site/reference/configuration.md:87 | corrigé (a3d6283) : paragraphe « Avant de commencer » placé avant les étapes |

- Bilan de la revue : RB1, RD8 et RD9 réglés ; RD10 réglé sur la revue obsolète, sa formulation des branches ouvertes a donné RB2 et RD11.

## Revue 3 : tranche 4 : 2026-11-28
- Commit revu : a3d6283
- Base : 229bc6f
- Corrections depuis la revue 2 : a3d6283

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Le `git mv` du dossier d'une branche ouverte échoue si la branche n'a pas encore fusionné la branche par défaut | site/projet/installation.md:78 | corrigé (076d7bd) : fusionner d'abord la branche par défaut, puis déplacer le dossier et ses fichiers ; sans nouvelle relance, décision de Didier |
| RD13. `decisions.md` parle encore d'une « cinquième étape » | docs/chantiers/TEC-39-noms-fichiers-anglais/decisions.md:58 | corrigé (076d7bd) : entrée reformulée en préalable |

- Bilan de la revue : RB2 et RD11 réglés (vérifiés avec git 2.43) ; AC-7 tient. Idée retenue dans RD12 : déplacer aussi les fichiers `revue.md` de la branche.

## Revue 1 : tranche 5 : 2026-11-28
- Commit revu : 05ab730
- Base : 076d7bd

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Pas de double lecture pour les expressions régulières (`/C:\\review\.md/` non vu), commentaire de `LETTER_ESCAPE` incomplet | plugins/atelier/test/architecture-names.test.mjs:23 | reporté (bilan) : aucun cas réel (Didier) ; commentaire complété (d4bcc84) |
| RD15. Le test AC-5 ne lit pas `CLAUDE.md` ni `.claude/atelier.json`, et son commentaire l'annonce encore | plugins/atelier/test/architecture-old-names.test.mjs:9 | écarté : traquer les anciens noms dans tout fichier entretiendrait l'historique pour une rétrocompatibilité qui n'existe pas (Didier) ; vérification ponctuelle faite au commit de migration ; commentaire corrigé (d4bcc84) |
| RD16. Le plan d'EPIC-17, encore ouvert, cite `bilan.md` dans son commentaire de template | docs/work-items/EPIC-17-plugin-lisible/plan.md:4 | reporté (bilan) : à corriger à la clôture d'EPIC-17, aucun code ne lit ce commentaire |

- Bilan de la revue : aucun bloquant ; AC-5, AC-6 et AC-8 revérifiés indépendamment (32 specs, `check-spec` et `list` identiques avant et après, 142 renommages à 100 %, seuls spec et plan d'EPIC-14 modifiés) ; RD6 et RD7 réglés.

## Revue 1 : chantier : 2026-11-28
- Commit revu : 7e874b4
- Base : 5dc6a12

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. La branche `spike/SPIKE-38-essai-bandeau` semblait encore présente sur `origin`, alors que le journal la donne comme supprimée | docs/work-items/TEC-39-noms-fichiers-anglais/decisions.md:62 | sans objet : référence locale périmée ; `git fetch --prune` confirme que la branche a été supprimée par Didier |

- Bilan de la revue : aucun bloquant ; AC-1 à AC-8 couverts pris ensemble ; cohérence site, skills, templates, messages et code vérifiée ; 629 tests, validations et build du site verts.
- Constat après `git fetch --prune` : la branche `epic/EPIC-40-audit-projet-existant` (spec en brouillon, ouverte dans un autre fil) écrit encore dans `docs/chantiers/` : après la fusion de TEC-39, elle fusionne `main` puis déplace son dossier par `git mv` (note « Mise à jour vers 0.11 »).
