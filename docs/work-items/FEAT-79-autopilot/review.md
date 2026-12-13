# Revue : FEAT-79 Autopilot

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-11
- Commit revu : 39e6f6f
- Base : b057d8d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Règle « SPIKE sans TDD » écrite deux fois | plugins/atelier/lib/autopilot.mjs:66, lib/slices.mjs:154 | corrigé (bbb3920) : prédicat `isSpikeWithoutTdd` dans `lib/slices.mjs`, partagé |
| RD2. Libellés d'arrêt : double point final, message « aucun chantier » appauvri | plugins/atelier/lib/autopilot.mjs:46, :50, :70 | corrigé (bbb3920) |
| RD3. Commentaire de `fingerprintOf` qui annonce un `null` jamais rendu | plugins/atelier/lib/autopilot.mjs:17 | corrigé (bbb3920) |
| RD4. Commits hors convention b809085 et 9bdd6bc (`[EPIC-68] amend spec`) | historique de la branche | exception acceptée (par l'utilisateur, 2026-12-11) : amendements légitimes du parent EPIC-68, qui ne touchent que sa spec ; aucun historique réécrit |

- Informations :
  - Erreur d'usage en code 2 (les autres commandes : 1), choix consigné dans `decisions.md`.
  - `no-spec` détecté par `testDrivenPhase == null` ; le cas n'arrive pas par la CLI.
  - `--after` ignoré sans erreur en tranche 1, traité en tranche 2.
  - `test/autopilot.test.mjs` à 337 lignes : la scission en `autopilot-command.test.mjs` prévue au plan arrivera en tranche 2.
  - Une supervision invalide dans la configuration arrête l'autopilot même si la spec en déclare une valide, comme `status`.
  - `readStatus` garde la sortie de `status` à l'identique.
- Bilan de la revue : aucun bloquant ; trois corrections directes faites, une exception acceptée par l'utilisateur.

## Revue 1 : tranche 2 : 2026-12-13
- Commit revu : 961d8b4
- Base : bbb3920

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Empreinte vérifiée après la lecture de l'état | plugins/atelier/lib/cli/autopilot.mjs:35 | corrigé (657a759) : vérifiée juste après les options, avant `readStatus` |
| RD6. Commentaire d'`assertReadableFingerprint` qui promet plus que la fonction ne vérifie | plugins/atelier/lib/autopilot.mjs:32 | corrigé (657a759) : dit ce qui est vérifié, et que les valeurs ne le sont pas |
| RD7. Empreinte mal recopiée mais bien formée acceptée sans bruit | plugins/atelier/lib/autopilot.mjs:34 | exception acceptée (par l'utilisateur, 2026-12-13) : une recopie fautive coûte au pire une étape de plus, la borne que la spec accepte déjà pour une empreinte perdue ; une somme de contrôle changerait ce surcoût en arrêt de l'autopilot ; limite écrite dans le commentaire (RD6) |

- Informations :
  - `FINGERPRINT_KEYS` s'obtient en encodant puis décodant `fingerprintOf({}, null)` ; une fonction qui rendrait l'objet des faits serait plus directe.
  - `reviewedCommit` n'est pas dans l'empreinte : une revue du chantier réenregistrée qui resterait obsolète donnerait `no-progress`, arrêt bruyant et sans danger.
  - La vérification canonique d'OD3 n'a pas de test (choix consigné dans `decisions.md`).
  - `--json` répété est accepté, sans effet.
  - Les progrès « plan écrit » et « tranche suivante » ne sont testés que sur la fonction pure ; ils changent aussi `nextCommand` ou `slice`, vus par les tests par la CLI.
- Bilan de la revue : aucun bloquant ; deux corrections directes faites, une exception acceptée par l'utilisateur.
