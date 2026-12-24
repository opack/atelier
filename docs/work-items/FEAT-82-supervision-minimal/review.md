# Revue : FEAT-82 Supervision minimal

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 43333539f74ba0355477820a9beffd459edbea4f
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. L'ADR 0064 perd une règle de l'ADR 0036 que le code applique | `adr/0064-supervision-par-chantier-table-qui-decide.md` | corrigé (08b7ffd) |
| RD2. En `minimal`, la CLI dit que des points attendent l'utilisateur alors que l'IA doit les régler | `lib/review-points-validation.mjs:220` | corrigé (c4bcf13) |
| RD3. Un report `reporté (Claude, …)` peut être mal lu selon la place de la tranche dans la parenthèse | `lib/review-points.mjs` (`POSTPONED_TO_SLICE`) | corrigé (942527a), reporté de la tranche 1 : la skill `review` impose l'ordre `reporté (Claude, tranche N, pourquoi)`, choix de l'utilisateur |

- Informations :
  - `review-points-validation.test.mjs` compte 399 lignes : le prochain ajout le fera scinder.
  - L'accord sur `[FEAT-77 AC-2]` parle d'une assertion ; la seconde modifiée (liste d'attente) en découle.
  - Un mot-clé sans motif (`écarté` seul) compte comme traité : l'AC-5 le signalera au dossier.
  - Un `requalifié (RB7)` sans reprise donne `ai`, mais `set-reviewed` le refuse.
  - Les skills et le site disent encore que `minimal` suit `light` : prévu aux tranches 7 à 10.
- Bilan de la revue : aucun bloquant, deux corrections directes faites, une décision. AC-1, AC-2 et AC-3 couverts.

## Revue 2 : tranche 1 : 2026-12-23
- Commit revu : ac9db14a3211831b5d51af11ead2bfba20605178
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)
- Corrections depuis la revue 1 : 08b7ffd (RD1), c4bcf13 (RD2), ac9db14 (RD3)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'ADR 0064 dépassait 1 500 mots (1 531) : passages qui redisaient la table retirés (c7af648, b7f63f4), sans changer la règle.
  - Le motif d'un report vers un autre chantier ne doit pas citer « tranche N » : ajouté au plan pour la tranche 9 (c7af648).
  - Aucun test ne vérifie le texte de RD2 ; aucun AC ne le demande.
- Bilan de la revue : corrections vérifiées, aucun point nouveau. Autopilot mené en mode `direct` (AC-17).
- Validée par : utilisateur (supervision light, mais 1 point(s) attendent l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : 84d014851f9fdc5b59da9c8a1aec7949ebe5ca20
- Base : 100778748ea6fbcf165e35be43c5a9f99161d695 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Deux termes français des documents sont écrits en dur, contre l'ADR 0009 | `lib/decisions.mjs:35`, `lib/decisions-entries.mjs:105` | corrigé (c48dc28) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Un `RB` rangé sous « À discuter » sort en quatrième catégorie, sans défaut ; `set-reviewed` refuse ce rangement.
  - Une plage « OB1 à OB3 : écarté » ne sort pas `OB2` ; son texte reste visible dans la raison d'`OB1`.
  - `- OB1 : écarté (Claude)` sans motif fait aussi sortir l'entrée qui la contient : signalement en trop, sans perte.
  - Le site ne décrit pas encore `atelier decisions` : prévu en tranche 10.
- Bilan de la revue : un bloquant, aucun point à discuter. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 95505ad07cd25612733a0f57f06e52a74ba2d120
- Base : 100778748ea6fbcf165e35be43c5a9f99161d695 (slice_base)
- Corrections depuis la revue 1 : c48dc28 (RB1), 62a4967 (test modifié avec l'accord de l'utilisateur)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'entrée RB1 du journal citait deux `OB` numérotés en exemple, sortis comme faux bloquants au dossier : reformulée.
  - Un titre proche de « À discuter » passe en catégorie 1 sans test : vérifié à la main, absent du dépôt.
  - Le contrat de `helpers-decisions.mjs` ne cite, pour `reference`, que le titre proche de « Bloquant » : incomplet, pas faux.
- Bilan de la revue : correction vérifiée, aucun point nouveau. Autopilot mené en mode `direct` (AC-17).
- Validée par : utilisateur (supervision light, mais 1 point(s) attendent l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 7e7a04cef49bec689d4d31059efdf4d203617c9b
- Base : 6bb21eaa51bd56047918f00877578897011fa2ba (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Chantier `tdd: no` : une tranche retirée du plan figure sur la ligne groupée sans le défaut « retirée du plan » ; rien n'est omis.
  - L'en-tête de `helpers-decisions.mjs` est dépassé pour la catégorie 3 et le `commit` nul : à corriger quand la tranche 4 touchera ce fichier.
  - `sliceTddReasons` relit la section « Tranches » avec ses propres motifs, en double de `sliceEntries` : un changement de forme devra toucher les deux.
  - Branche d'intégration divergente ou absente : la tranche 1 sort bien, avec une cause imprécise (« introuvable »).
  - Un `slice_base` corrigé à la main avec un hash court est dit introuvable ; échec visible, aucun cas dans l'historique.
  - Les plans antérieurs donnent rarement une raison entre parenthèses : défaut fréquent sur eux, jusqu'au template de la tranche 7.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : 2f0376de887753918c7391968c01489e32c4615c
- Base : 7e7a04cef49bec689d4d31059efdf4d203617c9b (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Le commentaire de `datedEntry` ne cite que la tranche retirée du plan comme entrée sans ligne, pas « revue du chantier » : incomplet, pas faux.
  - Tranche sans TDD à borne introuvable : le défaut dit « code modifié inconnu », sans dire que les lignes de test perdues le sont aussi.
  - Fichier de test modifié à la fois par le chantier et par une fusion de `main` dans le même intervalle : cité en trop, choix du plan.
  - Après une fusion en squash, toutes les réouvertures sortent « introuvable » : le dossier se lit avant la fusion, à dire sur le site en tranche 10.
  - Raison de réouverture en Unicode décomposé : entrée « sans commit » ; très improbable.
  - Environ 47 ms par réouverture sous Linux, 18 au plus dans le dépôt : à reprendre pour la mesure de la tranche 5.
  - `origin/main` contient FEAT-81, `done` : rien n'attend plus avant la tranche 6 que la fusion de `main` et l'amendement de l'AC-5.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 5 : 2026-12-23
- Commit revu : bad4c84d389353f0208a6fbf61337283277b01a9
- Base : 25a99b45ad6ae7ef31cda2af9810cd57ecedccda (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Aucun test ne distingue une référence qui en préfixe une autre | `plugins/atelier/test/decisions-contested.test.mjs` | test ajouté (f68033b) |

- Informations :
  - La limite « rien ne le signale » du journal (clone arrêté pendant la revue du chantier) date d'avant OB10 : l'avertissement en tête dit que des pertes peuvent manquer. À formuler ainsi en tranche 10.
  - Une décision écrite dans le commit limite lui-même est dite « écrit avant la limite » : git ne permet pas de faire la différence.
  - L'avertissement sort dans tout clone superficiel, même quand l'historique du chantier est complet : choix retenu avec OB10.
  - `decisions-companion.test.mjs` importe `./helpers.mjs` sur deux lignes : sans effet, à fusionner si le fichier est rouvert.
  - Une tranche ancienne sans segment « TDD : » au plan n'est pas ajoutée au dossier : seuls d'anciens plans sont concernés.
- Bilan de la revue : un point, correction directe. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 5 : 2026-12-23
- Commit revu : 323355d95c943e0854e09ae66d002a80cf4f9ad1
- Base : 25a99b45ad6ae7ef31cda2af9810cd57ecedccda (slice_base)
- Corrections depuis la revue 1 : f68033b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 6 : 2026-12-23
- Commit revu : 0b8f4473f63db4336a58cf23b441b435ede37bc1
- Base : 323355d95c943e0854e09ae66d002a80cf4f9ad1 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Trois règles de lecture des preuves ne sont tenues par aucun test | `plugins/atelier/test/decisions-proofs.test.mjs` | test ajouté (36e410f) |

- Informations :
  - Le titre d'une entrée du journal citait le marqueur `(Claude)` et sortait au dossier comme décision de l'IA (limite OD5) : reformulé.
  - Dans une puce de `## Preuves ponctuelles`, tout code en ligne qui contient `›` est lu comme une preuve : une entrée en trop, visible, sans perte.
  - Un nom de test placé à la ligne suivante (`it(` puis le nom) est bien reconnu, sans test : une régression ne signalerait que des lignes en trop.
  - Relecture des tests : un commentaire non refermé placé avant `## Tranches` masque le plan ; le retrait d'une preuve figure quand même au dossier.
  - Conflit de la fusion de `main` (`review-points-validation.mjs`) relu ligne à ligne : rien à signaler.
- Bilan de la revue : un point, correction directe. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 6 : 2026-12-23
- Commit revu : cbd821c89fb661dc3a12ceb3e447f80169a43971
- Base : 323355d95c943e0854e09ae66d002a80cf4f9ad1 (slice_base)
- Corrections depuis la revue 1 : 36e410f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 7 : 2026-12-24
- Commit revu : 4b5695b29b5ac59ca3eccaac4d6cdcdfe63ebb5d
- Base : cbd821c89fb661dc3a12ceb3e447f80169a43971 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Deux phrases annulent la consignation des décisions « sans rien changer » en `minimal` | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (63ada1e) |
| RD7. La relance du planner présente les choix de l'IA comme tranchés avec l'utilisateur | `plugins/atelier/skills/plan/SKILL.md` | corrigé (63ada1e) |
| RD8. Une tranche sans TDD est toujours annoncée comme un choix de l'utilisateur | `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (63ada1e) |
| RD9. La règle de la tranche unique ne dit pas comment changer son TDD | `plugins/atelier/skills/plan/SKILL.md` | corrigé (63ada1e) |

- Informations :
  - Une réouverture pour un simple ajout de test peut donner une entrée `(Claude)` en trop au dossier, sans perte.
  - Deux commentaires (`lib/tdd.mjs`, `lib/cli/tdd.mjs`) disent encore le TDD décidé par l'humain : à reprendre avec les citations de l'ADR 0036 (tranche 10).
  - `site/cycle/conception.md` dit encore qu'atelier ne lit pas les preuves : tranche 10.
  - `build`, `review` et `sign` disent encore que `minimal` suit `light` : tranches 8 et 9.
  - Sans plan, une preuve nommée dans la spec signée sort au dossier « non marqué Claude » : conforme à l'AC-5.
  - `full` et `light` : `decisions.md` part avec le commit du gel et le planner donne la raison de chaque tranche sans TDD ; rien ne change dans ce qui est demandé à l'utilisateur.
- Bilan de la revue : quatre points, corrections directes. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 7 : 2026-12-24
- Commit revu : 2282dff0d78441601654816d9bf4ba94e8245c72
- Base : cbd821c89fb661dc3a12ceb3e447f80169a43971 (slice_base)
- Corrections depuis la revue 1 : 63ada1e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : la correction de RD6 laisse deux parenthèses collées dans `write-tests`, lourd mais sans ambiguïté.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 8 : 2026-12-24
- Commit revu : 20b7fb3da464dddd06c720574a0555f0b5da1b0d
- Base : 2282dff0d78441601654816d9bf4ba94e8245c72 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Deux phrases locales de `build` contredisent les règles de `minimal` | `plugins/atelier/skills/build/SKILL.md` | corrigé (431ef40) |
| RD11. `step-runner` et l'autopilot renvoient toujours « test à revoir » à l'utilisateur | `plugins/atelier/agents/step-runner.md`, `plugins/atelier/skills/autopilot/SKILL.md` | corrigé (431ef40) |
| RD12. Aucune skill ne dit comment modifier un test d'une tranche précédente dans une tranche sans TDD | `plugins/atelier/skills/build/SKILL.md`, `plugins/atelier/skills/write-tests/SKILL.md` | corrigé (ad634d9, option choisie par l'utilisateur) |

- Informations :
  - Tranche « sans livrable de code » : « propose de reconcevoir le plan » reste tel quel en `minimal`, cas rare couvert par les règles de tête.
  - La tranche d'un SPIKE à désigner arrête encore en `minimal`, hors de la liste du §2 de la spec : rien n'enregistre les tranches faites.
  - `build` compte le commit parmi les décisions à inscrire : au pire, une entrée en trop au dossier.
  - `site/cycle/implementation.md` dit encore que « test à revoir » va à l'utilisateur à tous les niveaux : tranche 10.
- Bilan de la revue : trois points, deux corrections directes et une décision de l'utilisateur. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 8 : 2026-12-24
- Commit revu : 76fbd8df9a15f1afa7cd4ee3be9fc38786b61395
- Base : 2282dff0d78441601654816d9bf4ba94e8245c72 (slice_base)
- Corrections depuis la revue 1 : 431ef40, ad634d9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - En compagnon, des lignes de lien test et critère écrites avant l'arrêt peuvent ne plus être reprises après le passage en TDD : cas rare, signalé par la revue.
  - À la revue du chantier, « §1 à §3 » fait repasser `overfit-checker` sans que la CLI l'exige : au pire, un passage de plus.
  - `site/cycle/tests.md` ne donne pas le chemin par `set-tdd yes` : tranche 10.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 9 : 2026-12-24
- Commit revu : 509b691353aa0da6952924d33113aae560344525
- Base : 014199e9b3487b1057534e3850a3d6af058cabf2 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. La forme de requalification citée en tête de `review` ne vaut que vers `RB` | `plugins/atelier/skills/review/SKILL.md` | corrigé (204920c) |
| RD14. Après une revue refaite, la ligne `- Validée par :` dit que le code n'est pas relu | `plugins/atelier/skills/review/SKILL.md` | corrigé (204920c) |
| RD15. `sign` omet une partie de ce que l'utilisateur garde en `light` | `plugins/atelier/skills/sign/SKILL.md` | corrigé (204920c) |

- Informations :
  - Une contestation que l'utilisateur tranche par `écarté` entre elle-même au dossier, « non marqué Claude » : conforme à l'AC-5.
  - Reprendre un point depuis le dossier n'a pas l'exception au plafond de deux revues, réservée à une contestation.
  - `sign` ne cite pas la revue facultative d'un SPIKE sans TDD : même règle à tous les niveaux, posée par `review`.
- Bilan de la revue : trois corrections directes, aucune décision. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 9 : 2026-12-24
- Commit revu : 192a09b2041dc5318e296ca9ac802a41c2cec8d4
- Base : 014199e9b3487b1057534e3850a3d6af058cabf2 (slice_base)
- Corrections depuis la revue 1 : 204920c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Le template dit que la raison est le `validationReason`, sans l'exception de RD14 : la skill, qui écrit la ligne, porte la règle.
  - Revue obsolète et configuration invalide en même temps : la fin de la raison n'est pas précisée, cas très rare.
  - La ligne `light` de `sign` ne cite pas la signature : c'est la question posée.
  - RD3, reporté de la tranche 1, repris après coup (oublié du brief, rattrapé par `atelier review-ids`) : jugé réglé par le relecteur, essais à l'appui.
- Bilan de la revue : aucun point nouveau, RD3 fermé. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 10 : 2026-12-24
- Commit revu : 4d95a517a9fc6e8953b0599e2cebb25b51022631
- Base : 192a09b2041dc5318e296ca9ac802a41c2cec8d4 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. La règle du commit sans question a perdu sa limite à `light` | `site/fondations/supervision.md` | corrigé (8d63a10) |
| RD17. La limite sur les tests modifiés avant le premier gel décrit un cas impossible | `site/reference/limites.md` | corrigé (8d63a10) |
| RD18. « Réouverture impossible » est faux dans une tranche numérotée | `site/reference/limites.md`, `site/cycle/tests.md` | corrigé (8d63a10, complété en 08aa432) |
| RD19. « La seule revue hors de ce plafond » contredit la phrase d'avant | `site/cycle/revue.md` | corrigé (8d63a10) |
| RD20. Deux phrases oublient une règle de `minimal` | `site/agent/modes.md`, `site/cycle/implementation.md` | corrigé (8d63a10) |
| RD21. Le site dit encore que le mode direct n'a pas été éprouvé de bout en bout | `site/agent/autopilot.md`, `site/reference/limites.md` | corrigé (08aa432, mention supprimée, choix de l'utilisateur) |

- Informations :
  - `site/reference/commandes.md` définit `waiting` par « ce qui attend l'utilisateur » ; en `minimal`, l'IA le règle, comme le dit `supervision.md`.
  - `site/fondations/supervision.md` ne cite pas `/atelier:plan` parmi les commandes aux sollicitations complètes : oubli antérieur au chantier.
  - `site/guide/demarrage-rapide.md` décrit la conduite de `full` sans le dire : c'est la valeur par défaut.
  - AC-17 se conclut au bilan.
- Bilan de la revue : six points, cinq corrections directes et une décision de l'utilisateur. Fusion de `main` relue, règles des deux chantiers gardées. Autopilot mené en mode `direct` (AC-17).

## Revue 2 : tranche 10 : 2026-12-24
- Commit revu : 0c86d4848b7492d4a32334f2c22d5bdfc1259897
- Base : 192a09b2041dc5318e296ca9ac802a41c2cec8d4 (slice_base)
- Corrections depuis la revue 1 : 8d63a10, 08aa432

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `site/reference/limites.md` garde d'autres constats d'essai (« Éprouvé en cloud le 2026-12-13… »), antérieurs au chantier : candidats à une suite du bilan.
  - AC-17 se conclut au bilan, désormais seul endroit où le constat sera écrit.
- Bilan de la revue : aucun point. Autopilot mené en mode `direct` (AC-17).
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : chantier : 2026-12-24
- Commit revu : 631718f583d71cb39588d8ebe43a0daeea0410f8
- Base : eb4dffb7cb47c98e031dc14fb0829e58693db7d0 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. Deux restes de code en double après les tranches 3 et 6 | `lib/cli/tdd.mjs`, `lib/decisions-slices.mjs` | corrigé (fe4c7f9) |
| RD23. La liste des fichiers du plan ne décrit plus ce qui a été fait | `plan.md` | corrigé (plan et journal mis à jour dans le commit de cette revue) |
| RD24. Trois phrases du site ne correspondent plus à la conduite livrée | `site/fondations/supervision.md`, `site/reference/commandes.md` | corrigé (ade8f09) |

- Informations :
  - Un bloquant requalifié par l'IA en `minimal` sort « non marqué Claude » : la forme `requalifié (RD2)` ne porte pas d'auteur (choix déjà consigné).
  - « Corrigé ou test ajouté » se lit à deux endroits (`isReleasing`, `treatmentProblems`), avec un écart sur « corrigée » ; rien à réécrire (ADR 0066).
  - `decisions-proofs.mjs` reconnaît les commentaires de langages sans test ni cas réel ; laissé en place (ADR 0066).
  - `agents/reviewer.md` dit encore que « l'utilisateur » peut faire d'une information un point ; sans effet.
  - AC-16 à AC-18 se concluent au bilan. AC-16 : l'ADR 0063 a été accepté par l'utilisateur le 2026-12-24, « Claude » au journal est le nom git de la session. AC-18 : tranches 1 et 2 validées par l'utilisateur, 3 à 10 par l'IA.
  - Avant la fusion : mesure sous Windows dans la CI de la PR ; aucun chantier signé `minimal` dans le projet en compagnon.
- Bilan de la revue : trois corrections directes, aucune décision. Parcours complet en `minimal` déroulé à la main avec la CLI sur un dépôt neuf (ni skills ni sous-agents). Autopilot mené en mode `direct` (AC-17).

## Revue 2 : chantier : 2026-12-24
- Commit revu : a98055cfa348d5445a235fabf0e49ce32b572c30
- Base : eb4dffb7cb47c98e031dc14fb0829e58693db7d0 (origin/main)
- Corrections depuis la revue 1 : fe4c7f9, ade8f09, a98055c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23 (repris). La liste des fichiers du plan ne décrit plus ce qui a été fait | `plan.md` | corrigé (`lib/slices.mjs` et `helpers-decisions.mjs` ajoutés dans le commit de cette revue) |

- Informations :
  - `site/fondations/supervision.md` : la phrase corrigée par RD24 est exacte mais enchaîne deux « : ».
- Bilan de la revue : corrections vérifiées, une correction de forme. Autopilot mené en mode `direct` (AC-17).
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
