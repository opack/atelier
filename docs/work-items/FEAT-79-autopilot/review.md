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

## Revue 1 : tranche 3 : 2026-12-13
- Commit revu : aefb361
- Base : c6ed632

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. `write-tests` refait en prose les contrôles du hook et de `freeze-tests` (test figé touché, implémentation écrite) | plugins/atelier/skills/write-tests/SKILL.md:72 | corrigé (59b47b9) : la skill contrôle le compte rendu ; le hook et `atelier freeze-tests` font foi (accord de l'utilisateur, 2026-12-13) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Commande de tests et conventions restées dans la skill, hors du brief de `test-writer` | plugins/atelier/agents/test-writer.md:42, skills/write-tests/SKILL.md:38 | corrigé (9dc9284) |
| RD9. En `light`, « mêmes modèle et effort que ci-dessus » désigne ceux de `test-reviewer` | plugins/atelier/skills/write-tests/SKILL.md:112 | corrigé (af45e4e) |
| RD10. Description de `test-writer` sans les exceptions sur les tests figés | plugins/atelier/agents/test-writer.md:3 | corrigé (0dc6a8a) |
| RD11. Entrées de la tranche 3 dans `decisions.md` sans le marqueur `(Claude)` | docs/work-items/FEAT-79-autopilot/decisions.md:170, :180, :194 | corrigé (dans ce commit de documents) : `(Claude)` ajouté aux entrées EPIC-55, OD6 et OD7, OD10 à OD12 ; OB1, OD8, OD9 gardent l'accord de l'utilisateur (accord de l'utilisateur, 2026-12-13) |

- Informations :
  - Le test `write-tests résout test-writer…` porte l'étiquette `AC-10`, vérifié par revue ; il ne couvre que l'appel d'`agent-settings`.
  - AC-10 et AC-13 conformes à la revue ; OD9 (raison d'une réouverture) reporté à la tranche 4.
  - `cycle/tests.md` et `reference/commandes.md` ne citent pas encore `test-writer` : prévu en tranche 6.
  - Appliquer une décision qui modifie un test d'une tranche précédente suppose une réouverture préalable ; `freeze-tests` le refuse bruyamment ; antérieur au chantier.
  - Le test de la table de FEAT-27 AC-11 n'est pas étendu à `test-writer` : un test séparé évite de modifier un test figé.
- Bilan de la revue : un bloquant corrigé avec l'accord de l'utilisateur ; trois corrections directes faites ; une décision tranchée par l'utilisateur.

## Revue 2 : tranche 3 : 2026-12-13
- Commit revu : d46e510
- Base : c6ed632
- Corrections depuis la revue 1 : 9dc9284, af45e4e, 0dc6a8a, 59b47b9, d46e510

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. Après RB1, `write-tests` affirme que `freeze-tests` protège les tests figés, faux en tranche 1 et pendant une réouverture | plugins/atelier/skills/write-tests/SKILL.md:71 | corrigé (cf16c0a) : limite exacte écrite dans la skill (accord de l'utilisateur, 2026-12-13) ; contrôle par la CLI à porter en suite du bilan (`decisions.md`) |
| RD13. « le hook refuse toute écriture hors des tests » faux pour les chemins libres ; contrôle du compte rendu sans objet | plugins/atelier/skills/write-tests/SKILL.md:71 | corrigé (cf16c0a) |

- Informations :
  - RB1, RD8, RD9, RD10 et RD11 vérifiés.
  - La description de `test-writer` ne nomme pas le retrait d'une preuve ponctuelle : acceptable pour une description d'agent.
  - Le hook ne couvre que les outils d'écriture ; une écriture par Bash lui échappe ; antérieur au chantier.
  - Pas de troisième revue : RD12 et RD13 (une ligne de texte) corrigés sans relance, sur choix de l'utilisateur.
- Bilan de la revue : aucun bloquant ; une décision tranchée par l'utilisateur, une correction de forme.

## Revue 1 : tranche 4 : 2026-12-13
- Commit revu : ec52b8f
- Base : bab8acb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Une commande d'étape lancée par une autre pour traiter un point « s'arrête » au lieu de lui rendre la main | plugins/atelier/skills/build/SKILL.md:100 (et `plan`, `write-tests`, `review`) | corrigé (9d878a1) |
| RD15. Règle de renommage des points sans identifiant rattachée à l'option « les laisser » | plugins/atelier/skills/review/SKILL.md:98 | corrigé (9d878a1) |
| RD16. « S'il demande explicitement l'étape suivante, lance-la » non exclu sous `step-runner` | plugins/atelier/skills/build/SKILL.md:101 (et `plan`, `write-tests`, `review`) | corrigé (9d878a1) : « à la main seulement » ; la règle sera reprise dans `step-runner.md` en tranche 5 (accord de l'utilisateur, 2026-12-13) |
| RD17. « Ce qui irait à l'utilisateur est rendu » ne distingue pas une question d'une annonce | plugins/atelier/skills/build/SKILL.md:102 (et `plan`, `write-tests`, `review`) | corrigé (9d878a1) : une question est rendue et l'étape s'arrête ; une annonce va au compte rendu final (accord de l'utilisateur, 2026-12-13) |

- Informations :
  - La « Suite » de `build` pour un SPIKE sans TDD diffère de `nextCommand` ; antérieur au chantier, cas refusé par l'autopilot.
  - `/atelier:autopilot` et `step-runner` cités avant d'exister (tranche 5), choix consigné dans `decisions.md`.
  - « Repartir d'un contexte propre » sans objet sous `step-runner`, sans effet.
  - La section « Fin d'étape » est recopiée quatre fois sans test d'identité ; choix consigné.
- Bilan de la revue : aucun bloquant ; deux corrections directes faites ; deux décisions tranchées par l'utilisateur.

## Revue 2 : tranche 4 : 2026-12-13
- Commit revu : ecc19d4
- Base : bab8acb
- Corrections depuis la revue 1 : 9d878a1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD14, RD15, RD16 et RD17 vérifiés ; les quatre sections « Fin d'étape » identiques ; aucune contradiction entre les corrections.
  - Une commande qui rend la main ne dit pas si elle affiche sa propre « Suite » : au pire une suite intermédiaire affichée, sans effet.
  - La reprise de RD16 dans `step-runner.md` est consignée dans `decisions.md`, à vérifier en revue de la tranche 5.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 5 : 2026-12-13
- Commit revu : 6d81f15
- Base : ecc19d4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. Compte rendu « court » de `step-runner` qui abrège une sollicitation | plugins/atelier/agents/step-runner.md:28 (et skills/autopilot/SKILL.md:55) | corrigé (6092ef0) : `Sollicitation :` rend la question entière ; la skill la pose en entier |
| RD19. « n'oublie pas l'empreinte » lu à contresens | plugins/atelier/skills/autopilot/SKILL.md:64 | corrigé (6092ef0) |
| RD20. Interdiction des skills d'étape qui semble couvrir la skill confiée | plugins/atelier/agents/step-runner.md:22 | corrigé (6092ef0) |
| RD21. Entrées de `decisions.md` de la tranche 5 sans le marqueur `(Claude)` | docs/work-items/FEAT-79-autopilot/decisions.md:226 | corrigé (445e6b6) |
| RD22. Imbrication des sous-agents non éprouvée, poursuite décidée par Claude | docs/work-items/FEAT-79-autopilot/decisions.md:220 | reporté (tranche 6) : essai local par l'utilisateur avant la revue du chantier, résultat consigné dans `decisions.md` ; `/atelier:amend` si l'essai échoue (accord de l'utilisateur, 2026-12-13) |
| RD23. Repli « empreinte illisible » sans borne | plugins/atelier/skills/autopilot/SKILL.md:48 | corrigé (366a4b4) : un seul repli par lancement, arrêt à la seconde empreinte illisible (accord de l'utilisateur, 2026-12-13) |
| RD24. Test de réserve de la skill autopilot rangé dans `agent-settings-docs` | plugins/atelier/test/agent-settings-docs.test.mjs:110 | exception acceptée (par l'utilisateur, 2026-12-13) : le déplacer rouvrirait les tests figés pour un gain de rangement seulement |

- Informations :
  - `SKILL.md:33` cite la source `argument`, impossible sans `--args` : reste de copie, sans effet.
  - La `description` de la skill autopilot dit qu'elle « s'arrête » pour les décisions, alors qu'une sollicitation n'est pas un arrêt.
  - Le test des outils de `step-runner` porte l'étiquette AC-8, vérifié par revue ; il découle du préalable (4c0e950), commité après les tests.
  - `step-runner` ne dit pas quoi faire d'un brief hors liste blanche ; la CLI le garantit en amont.
  - Chemins du brief lus une fois par lancement (OD17) : un changement de chantier actif par une autre session les rendrait périmés ; la skill d'étape relit `status`.
  - Une réponse « continue » relayée fait proposer `/atelier:autopilot` par la « Fin d'étape », sans effet.
  - AC-11 couvert par deux tests ; AC-7, AC-8 et AC-13 conformes à la relecture.
- Bilan de la revue : aucun bloquant ; quatre corrections directes faites ; trois décisions tranchées par l'utilisateur (RD22 reportée à la tranche 6).

## Revue 2 : tranche 5 : 2026-12-13
- Commit revu : fa8336f
- Base : ecc19d4
- Corrections depuis la revue 1 : 6092ef0, 445e6b6, 366a4b4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD25. « celle-ci » ambigu dans la règle des skills d'étape (correction de RD20) | plugins/atelier/agents/step-runner.md:22 | corrigé (db79f9b) : « la skill confiée » |

- Informations :
  - RD18, RD19, RD21 et RD23 vérifiés, cohérents avec le reste de la skill et de l'agent.
  - L'entrée RD22 de `decisions.md` emploie `- Décidé :`, hors gabarit ; aucun code ne le lit.
  - Consignation de la revue 1 conforme ; commits conformes.
- Bilan de la revue : aucun bloquant ; une correction de forme faite.

## Revue 1 : tranche 6 : 2026-12-13
- Commit revu : 45806e9
- Base : 76395b6

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22 (repris). Imbrication des sous-agents non éprouvée, poursuite décidée par Claude | docs/work-items/FEAT-79-autopilot/decisions.md:251, site/reference/limites.md:74 | corrigé (25bd5cb, 07349c0) : essai local consigné dans `decisions.md` (imbrication à deux niveaux et reprise par identifiant éprouvées par cette revue même), limite du site corrigée (option A de l'utilisateur, 2026-12-13) |
| RD26. Liste des arrêts hors CLI présentée comme complète, sans l'`Arrêt :` de `step-runner` | site/agent/autopilot.md:73 | corrigé (07e1777) |
| RD27. Décisions « rendues à » `test-writer`, sens inversé | site/cycle/tests.md:35 | corrigé (07e1777) |
| RD28. « et rien d'autre » de la ligne `minimal` contredit le paragraphe suivant | site/agent/autopilot.md:18 | corrigé (07e1777) |

- Informations :
  - AC-12 couvert point par point, hors RD22 (version minimale et imbrication) ; codes d'arrêt, options `step_runner_*` et `test_writer_*`, `--json`, refus de `--after=…`, code 2 conformes à `lib/autopilot.mjs` et `lib/cli/autopilot.mjs` ; ancres des liens valides.
  - « Vous lancez l'autopilot une fois » (matrice `full` et `light`) est approximatif : il se relance après chaque arrêt ; le paragraphe suivant nuance.
  - `commandes.md:38` ne cite ni `--after` répété ou sans valeur, ni le `tdd` de la spec parmi les faits lus.
  - La description de `step-runner` dans `commandes.md:86` n'ajoute pas `autopilot` aux skills interdites, contrairement à l'agent.
  - Limite de contexte écrite deux fois (`agent/autopilot.md`, `reference/limites.md`), réglage par les seules options deux fois (`modes.md`, `configuration.md`) : textes à garder synchrones.
  - L'interruption pendant une étape n'est pas documentée ; la pause ne se décrit qu'en réponse à une sollicitation, comme le dit la spec.
- Bilan de la revue : aucun bloquant ; trois corrections directes faites ; une décision tranchée par l'utilisateur (RD22, option A).

## Revue 2 : tranche 6 : 2026-12-13
- Commit revu : 07349c0
- Base : 76395b6
- Corrections depuis la revue 1 : 07e1777, 25bd5cb, 07349c0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD29. Arrêts hors CLI de nouveau présentés comme une liste complète (« Les autres arrêts ») | site/agent/autopilot.md:73 | corrigé (1f7f8a8) : « D'autres arrêts » |
| RD30. Traitement de RD22 qui cite un seul commit pour la consignation | docs/work-items/FEAT-79-autopilot/review.md:215 | corrigé : cellule de RD22 portée à « corrigé (25bd5cb, 07349c0) », commitée avec cette revue |

- Informations :
  - RD22, RD26, RD27 et RD28 vérifiés, conformes à `skills/autopilot/SKILL.md`, `agents/step-runner.md` et `agents/test-writer.md` ; plus aucune mention « non éprouvée » sur le site.
  - L'entrée RD22 de `decisions.md` emploie `- Constaté :`, hors gabarit, comme l'entrée du préalable ; aucun code ne le lit.
  - L'entrée ne dit pas comment la session a chargé le plugin de la branche (ADR 0008) ; sans conséquence, la branche ne touche ni hooks ni garde.
  - La spec (l.28) dit que le chantier ne peut pas s'éprouver lui-même (ADR 0008) : l'essai éprouve les capacités de Claude Code, pas AC-5 ou AC-6 d'EPIC-68 ; le bilan peut le préciser.
  - Consignation de la revue 1 conforme ; commits conformes hors l'exception RD4.
- Bilan de la revue : aucun bloquant ; deux corrections de forme faites.

## Revue 1 : tranche 7 : 2026-12-13
- Commit revu : 994f751
- Base : dcb430c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD31. Renvois d'étape faux dans la skill autopilot (étape 3 au lieu de 4 en mode direct, « va à l'étape 1 ») | plugins/atelier/skills/autopilot/SKILL.md:22, :53 | corrigé (d92d0f8) |
| RD32. « Tu ne modifies ni code ni test ni document » contredit les étapes menées en mode direct | plugins/atelier/skills/autopilot/SKILL.md:13 | corrigé (d92d0f8) |
| RD33. Mémoire et historique de l'autopilot décrits sur le site pour le seul mode `step-runner` | site/agent/autopilot.md:40, :42 | corrigé (d92d0f8) |
| RD34. Forme du site : apostrophes droites, « que atelier », « et … et » | site/agent/autopilot.md, site/reference/limites.md:88, site/reference/commandes.md:38 | corrigé (d92d0f8) |
| RD35. Site : mode direct dit « éprouvé » alors que seule la capacité requise l'est | site/agent/autopilot.md:103, site/reference/limites.md:74 | corrigé (03c200e) : option A, décidée par l'utilisateur ; la capacité est éprouvée, le mode direct de bout en bout ne l'est pas encore |
| RD36. Entrées de la tranche 7 sans le marqueur `(Claude)` dans `decisions.md` | docs/work-items/FEAT-79-autopilot/decisions.md:282, :288 | écarté (par l'utilisateur) : entrées validées par l'utilisateur avec le commit de la tranche, qui leur retire le marqueur (skill `build`) |

- Informations :
  - AC-14 couvert par 7 tests `[FEAT-79 AC-14]` ; suite verte avec `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`.
  - La ligne « Fin d'étape » ajoute un contrat que toute future commande d'étape devra suivre : à rediscuter à la revue du chantier (conséquence de l'ADR 0043).
  - `stepMode` exporté sans usage hors de `lib/autopilot.mjs` ; `decision(...)` à six arguments positionnels ; seuil 2 écrit en dur à côté de `DEFAULT_SPAWN_DEPTH` ; commentaire de `autopilotDecision` qui ne cite pas `subagentSpawnDepth` dans `facts`.
  - `limites.md:76` présente « une valeur non entière compte pour 3 » comme un fait de Claude Code ; c'est l'hypothèse d'atelier (erreur bruyante si fausse).
  - `autopilot.md` cite encore « imbrication coupée » parmi les `Arrêt :` sous l'autopilot ; reste possible si la variable lue diffère de la limite réelle.
  - Profondeur 0 : mode `direct`, conforme à AC-14 ; les sous-agents des skills d'étape y seraient refusés, comme pour une commande lancée à la main.
- Bilan de la revue : aucun bloquant ; quatre corrections directes faites ; deux décisions tranchées par l'utilisateur (RD35 option A, RD36 écarté).

## Revue 1 : chantier : 2026-12-14
- Commit revu : 9b66e62
- Base : 26da716

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. « Test à revoir » d'`implementer` converti en arrêt : la question de `build` n'arrive pas telle quelle (ADR 0046) | plugins/atelier/skills/autopilot/SKILL.md:75, plugins/atelier/agents/step-runner.md:31, site/agent/autopilot.md:51, :87 | corrigé (08c99cf) : option A, décidée par l'utilisateur ; sollicitation de `build` dans les deux modes ; revient sur OD21 |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD37. Limite de contexte de `reference/limites.md` décrite pour le seul mode `step-runner` | site/reference/limites.md:102 | corrigé (23ca065) |
| RD38. Réouverture du 2026-12-14 : deux tests ajoutés hors de la raison annoncée, regel sans `test-reviewer` | plugins/atelier/test/autopilot-progress.test.mjs:115, :158 | exception acceptée (par l'utilisateur, 2026-12-14) : option B ; tests relus par cette revue et jugés justes ; cause : plugin installé (0.30.0) antérieur à la garde de FEAT-109 ; écart à noter au bilan |
| RD39. Contrat « Fin d'étape » du mode direct de portée projet, sans ADR | plugins/atelier/skills/{plan,write-tests,build,review}/SKILL.md, docs/work-items/FEAT-79-autopilot/decisions.md:272 | corrigé : option A, décidée par l'utilisateur ; ADR 0048 proposé (complément de l'ADR 0043), à accepter par `/atelier:adr 0048` avant la clôture |

- Informations :
  - La fusion b2f4e87 corrige hors périmètre un commentaire de `plugins/atelier/lib/review-points-validation.mjs:168` (ADR 0019 remplacé par 0036) ; résolutions de conflit sans perte.
  - `write-tests/SKILL.md:107`, issu de la fusion, juxtapose « sans poser de question » et « Confie les corrections retenues » : maladroit, sans effet.
  - `agent-settings step-runner` lancé au premier `run` en mode `step-runner` seulement, consigné dans `decisions.md` sans amendement.
  - Version à monter (`npm run version:minor`) avant la fusion.
  - Plugin installé dans l'environnement (0.30.0) en retard sur `main` (0.34.0).
  - `site/agent/autopilot.md:105` ne cite que l'ADR 0046 ; l'ADR 0043 y aurait sa place.
  - Tous les AC couverts (tests `[FEAT-79 AC-x]` verts ou revue) ; suite complète verte (2237 tests).
- Bilan de la revue : un bloquant corrigé (RB2) ; une correction directe faite (RD37) ; deux décisions tranchées par l'utilisateur (RD38 exception, RD39 ADR 0048).

## Revue 2 : chantier : 2026-12-14
- Commit revu : fb325c3
- Base : 26da716
- Corrections depuis la revue 1 : 23ca065, 08c99cf, fb325c3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD40. Restes d'OD21 dans `plan.md` et `decisions.md` après la correction de RB2 | docs/work-items/FEAT-79-autopilot/plan.md:45, docs/work-items/FEAT-79-autopilot/decisions.md:275 | corrigé : plan et entrée RB2 alignés, commités avec cette revue |
| RD41. ADR 0048 ni commité seul ni poussé à sa création (ADR 0047) | docs/work-items/FEAT-79-autopilot/adr/0048-completer-0043-mode-direct.md |exception acceptée (par l'utilisateur, 2026-12-14) : option A ; le numéro est réservé par le push de fb325c3, aucune collision ; commit non seul, à noter au bilan |

- Informations :
  - Plus aucune mention contradictoire de « test à revoir » (skills, agents, site, spec) ; chemin « réponse = amender » cohérent dans les deux modes.
  - ADR 0048 cohérent avec les ADR 0043 et 0046 ; il restreint pour le mode direct la 4e puce de l'ADR 0043 sans la citer ; « finie, ou arrêtée » contre « une fois son étape terminée » dans les « Fin d'étape » : écart mineur.
  - Slug de l'ADR 0048 différent du titre : sans effet.
  - `site/agent/autopilot.md` pourra citer l'ADR 0048 une fois accepté.
  - Description du commit 23ca065 en français, les autres en anglais : convention respectée.
  - Suite complète verte (2237 tests).
- Bilan de la revue : aucun bloquant ; une correction directe faite (RD40) ; une décision tranchée par l'utilisateur (RD41 exception).

## Revue 3 : chantier : 2026-12-14
- Commit revu : 3930b45
- Base : 26da716
- Corrections depuis la revue 2 : 3930b45 (version 0.35.0, revue enregistrée 2158586 devenue obsolète), réécriture et acceptation de l'ADR 0048

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB3. L'autopilot ne s'arrête pas quand la CLI désigne une autre étape que celle demandée (ADR 0048, AD10) | plugins/atelier/skills/autopilot/SKILL.md:70-78, site/agent/autopilot.md | corrigé (d644c08) : option A, décidée par l'utilisateur ; puce « Étape suivante demandée » au §4, phrase du site |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD42. « À la main seulement » des « Fin d'étape » ne nomme pas le mode direct | plugins/atelier/skills/{plan,write-tests,build,review}/SKILL.md | corrigé (1c41936) |

- Informations :
  - Version 0.35.0 (minor) conforme au plan ; aucune autre copie de la version à mettre à jour.
  - Reste de l'ADR 0048 conforme au code (arrêts, pause, accord direct, « traiter un point », `step-runner` inchangé).
  - En mode `step-runner`, une étape suivante demandée dans une réponse n'est pas non plus comparée à celle que désigne la CLI : hors de l'ADR 0048, suite possible.
  - `decisions.md` porte « ADR 0048 acceptée par Claude » (comme 0043 et 0046) : la CLI écrit `user.name` de git, « Claude » en session cloud ; hors chantier, à noter au bilan.
  - Nom de fichier de l'ADR 0048 différent du titre réécrit : toléré (précédent de l'ADR 0046).
  - Suite complète verte (2237 tests).
- Bilan de la revue : un bloquant corrigé (RB3, décidé par l'utilisateur) ; une correction directe faite (RD42).

## Revue 4 : chantier : 2026-12-14
- Commit revu : cbc4acb
- Base : 26da716
- Corrections depuis la revue 3 : 1c41936, d644c08, cbc4acb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD43. Phrase du site inexacte sur l'étape suivante demandée en mode direct | site/agent/autopilot.md:51 | corrigé (41dac8b) |

- Informations :
  - RB3 et RD42 réglés ; quatre « Fin d'étape » identiques ; §4 de la skill autopilot, ADR 0048 et skills d'étape concordent.
  - « Mémoire » de la skill autopilot : la commande demandée n'y figure pas ; en mode direct, la conversation la garde.
  - Comparaison « commande demandée / désignée » laissée au jugement du modèle ; le doute mène à l'arrêt.
  - En mode `step-runner`, l'étape suivante demandée n'est pas comparée à celle de la CLI (rappel de la revue 3).
  - Suite complète verte (2237 tests).
- Bilan de la revue : aucun bloquant ; une correction de forme faite (RD43).
