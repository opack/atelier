# Revue : TEC-71 Ton de documentation pour le site

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-14
- Commit revu : a804ca5
- Base : fc204ac (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Ligne de portée projet absente de l'entrée de l'ADR 0049 | `decisions.md:46` | corrigé (9a5b841) |
| RD2. Le statu quo prête au site un tutoiement qu'il n'a pas | `adr/0049-style-d-ecriture-du-site.md:58` | corrigé (9a5b841) |
| RD3. Chiffre du Contexte périmé (125 « vous », plus de 300 au 2026-12-14) | `adr/0049-style-d-ecriture-du-site.md:15` | corrigé (9a5b841) |
| RD4. Conséquence négative qui relève du chantier (conflits de fusion) | `adr/0049-style-d-ecriture-du-site.md:71` | corrigé (9a5b841) |
| RD5. Limites du garde-fou peut-être fausses pour le front matter et les encadrés `:::` | `adr/0049-style-d-ecriture-du-site.md:50` | reporté (tranche 2) : aligner l'ADR sur ce que lit réellement `docs-style.test.mjs`, décidé par Didier |
| RD6. Garde-fou justifié par la « catégorie C » d'EPIC-55, repère éphémère | `adr/0049-style-d-ecriture-du-site.md:46` | corrigé (9a5b841) : règle durable, le garde-fou reste tant que l'ADR est en vigueur ; option (a) choisie par Didier |

- Informations :
  - `plan.md` cite encore `docs/adr/0040-<slug>.md` ; le passage à 0049 est tracé dans `decisions.md` du 2026-12-14.
  - `plan.md` présente le lien de nav `/projet/installation#mettre-a-jour` comme non contrôlé, alors que `docs-contracts.test.mjs` (TEC-76) lit les liens de `config.mjs`.
  - La ligne de `CLAUDE.md` cite `test/docs-style.test.mjs`, écrit en tranche 2 : attendu.
  - La spec et `decisions.md` (2026-12-05) parlent d'un statut « proposée » ; le modèle d'ADR n'écrit plus de statut, l'emplacement le donne.
  - Les exceptions en « ez » sont figées à quatre mots dans l'ADR : à ajuster si la tranche 2 en trouve d'autres.
- Bilan de la revue : aucun bloquant ; quatre corrections directes et RD6 corrigés en un commit, RD5 reporté à la tranche 2.
