# Revue : FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 2903fabfbf669545fd0b3d38b4d12eb4a5be44b5
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Clés de réponse Bash vues en session réelle (`bashEditDiff`, `gitOperation`, `hiddenRunFailure`), absentes des captures : un contrôle qui modifie un fichier du dépôt ne serait jamais reconnu, sans message | `plugins/atelier/lib/checks.mjs:28` | reporté (tranche 3) : capturer un contrôle qui modifie un fichier suivi, consigner, documenter la limite si elle est confirmée |

- Informations :
  - Un contrôle `cd .. && X` lancé depuis un sous-dossier direct de la racine y ramène `cwd` et serait accepté : à nuancer dans la page Limites (tranche 3), avec le conseil `(cd app && npm test)`.
  - Un index git verrouillé par un hook concurrent peut aussi faire échouer la fin de tour (message, contrôles non lancés à ce tour) : rare et visible.
  - Plusieurs contrôles de même commande : choix consigné, sans test ; la tranche 2 réécrit cette condition et le testera.
  - `checks-hook.test.mjs` importe deux fois `helpers-companion.mjs` : cosmétique, fichier figé.
  - Le hook enregistre l'état d'après la commande, `atelier checks` celui d'avant : voulu par la spec.
- Bilan de la revue : code conforme à la spec, au plan et aux ADR ; aucun bloquant, un point à discuter.
