# Revue : FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : eb985d6
- Base : b057d8d (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Règle « compagnon dans l'arbre » écrite trois fois, dont une sensible à la casse | `lib/cli/companion-roots.mjs:139`, `lib/companion.mjs:159`, `lib/cli/companion.mjs:48` | corrigé (6cc6272) : fonction pure `insideTree` dans `lib/companion.mjs`, à côté d'`isWithin` (dans `lib/companion-place.mjs`, elle créerait un cycle d'import), appelée aux trois endroits ; choix de Didier |
| RD2. Quatre commits de la branche portent l'ID du parent EPIC-14 (546be28, ea28d52, 76e429c, d8d6b71) | historique de la branche | exception acceptée (Didier, 2026-12-10) : ils modifient les documents d'EPIC-14 (amendement du cadre, lot 7), l'ID du parent est juste ; réécrire l'historique changerait le gel 813dd71. Suite au bilan : `check-commits` accepte un commit de documents qui porte l'ID du parent (`rel_parent`) |

- Informations :
  - La tranche 1 accepte encore `<projet>/.atelier` lui-même quand il est exclu : refusé en tranche 2 (AC-2), ne pas fusionner avant.
  - Un chemin qui passe par un lien fait échouer `git check-ignore` (« non ignoré ») et le conseil d'exclusion n'y peut rien : liens refusés en tranche 2.
  - Une négation dans un `.gitignore` versionné l'emporte sur `info/exclude` : rattrapée par le second jugement de `prepare` (tranche 5).
  - Le refus de `register` écrit `Le compagnon <chemin>` sans parenthèses, le message voisin `Le compagnon (<chemin>)` : à harmoniser avec la reprise de « ni dans son arbre » avant la clôture.
  - Aucun test ne couvre l'exclusion par `core.excludesFile` ; aucun AC ne l'exige.
  - ADR 0039 à accepter par `/atelier:adr` avant la clôture.
- Bilan de la revue : aucun bloquant ; RD1 corrigé, RD2 en exception acceptée ; relance sur le diff de la correction.

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : 2f2896e
- Base : b057d8d (merge-base avec main), diff relu : eb985d6..2f2896e
- Corrections depuis la revue 1 : 6cc6272

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD1 corrigé aux trois endroits ; seule la collecte change de comportement (racine écrite dans une autre casse, sur un système de fichiers qui l'ignore, n'est plus comptée « dans l'arbre »), comme attendu.
- Bilan de la revue : aucun point ; tranche prête à valider.
