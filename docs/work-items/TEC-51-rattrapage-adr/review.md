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
