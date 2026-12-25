# Revue : FEAT-62 Langue du projet

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : b23665f9de06e86a1cf8925170e6636e382641d9
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. La règle d'architecture du vocabulaire ne contrôle que les termes français | `plugins/atelier/test/architecture-vocabulary.test.mjs` | test ajouté (32f7aab) : deux tests appliquent la règle aux termes anglais dans `lib/` ; sept mots qui sont aussi des codes ne sont contrôlés que dans les expressions régulières |
| RD2. Commit `ac80b13` signalé par `atelier check-commits` (identifiant d'EPIC-14) | commit `ac80b13` | exception acceptée (par l'utilisateur, 2026-12-23) : faux positif du contrôle, le commit amende la spec d'EPIC-14 et porte à juste titre son identifiant ; correction du contrôle déjà suivie par TEC-72/F1 et FEAT-111/F1 |

- Informations :
  - Le refus d'une langue inconnue (`lib/language.mjs`) n'a pas encore de test et son message ne nomme pas le fichier : AC-3 et AC-4, tranches 2, 8, 9 et 10.
  - `review.scopes.workItem` sert encore de valeur d'en-tête `slice:` jusqu'à la tranche 14 : ne jamais écrire `slice: work item` depuis le vocabulaire anglais (ADR 0057).
  - `lib/language.mjs`, `perVocabulary` et `VOCABULARIES.en` ne sont appelés que par les tests jusqu'à la tranche 2.
  - `CLAUDE.md` cite encore l'ADR 0009 : mise à jour prévue à la tranche 13.
  - `helpers-source.mjs` lit comme une division une expression régulière placée après `for await (…)` ou après un bloc dans `case x:` ; aucun cas dans le dépôt.
  - `band.test.mjs` et `next-step-supervision.test.mjs` gardent `import * as specModule` et `SUPERVISION_LABELS?.`, à simplifier si ces fichiers sont rouverts.
- Bilan de la revue : aucun bloquant ; un test ajouté (RD1), un point de livraison sans effet sur le produit (RD2).

## Revue 2 : tranche 1 : 2026-12-23
- Commit revu : 544ecab37b1b637c2fa51dd34ba25f07dd9ef048
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)
- Corrections depuis la revue 1 : 32f7aab

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Le commentaire d'en-tête d'`architecture-vocabulary.test.mjs` ne parle que des termes français : à ajuster si le fichier est rouvert.
  - `ENGLISH_CODES` est tenue à la main : un futur code égal à un autre terme anglais fera échouer le test, de façon bruyante ; à garder en tête pour la tranche 14.
- Bilan de la revue : aucun point ; RD1 est réglé et l'exception RD2 est bien consignée.

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : 00ab506dbf6d450121336882ac6052efd4ff185f
- Base : de4927535f7f80d4e60d0260ec645d3f6fd09e32

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. L'exigence des accents dans les titres (OD8) n'est ni dans AC-1 ni dans l'annonce d'AC-17 | `docs/work-items/FEAT-62-langue-du-projet/spec.md` | spec amendée (2fc128a) : accents et mots entiers ajoutés aux exceptions d'AC-1 et à l'annonce d'AC-17, accents ajoutés aux ruptures du §6 (accord de l'utilisateur, 2026-12-23) |

- Informations :
  - Avec une langue inconnue, `reviewFacts` (`lib/cli/review.mjs`) intercepte l'erreur d'`amendmentsDiffer` et l'affiche comme une revue obsolète : pas de plantage, libellé à reprendre en tranche 9.
  - Jusqu'à la tranche 4, `reopen-tests` écrit un texte français sous `## Amendments` et `freeze-tests` ne trace pas le regel d'une spec anglaise.
  - Tranche 4 : `lib/cli/new-tests.mjs` et `lib/cli/slices.mjs` sont concernés, mais absents de la liste de fichiers du plan.
  - Jusqu'à la tranche 8, la garde refuse toute édition du corps d'une spec anglaise signée, même avec une entrée datée.
  - Tranche 8 : une section `## Amendements` dans une spec anglaise n'est pas signalée par `check-spec`, et la CLI créerait `## Amendments` à côté.
  - Tranche 12 : supprimer l'alias `VOCABULARY` touche aussi les valeurs par défaut de `parseAmendments` et `appendAmendmentEntry`, et `REQUIRED_SECTIONS`, exporté pour les seuls tests.
  - La règle d'appel (`architecture-vocabulary-calls.test.mjs`) ne voit pas un appel par `import * as x` et accepte `null` comme vocabulaire ; aucun cas dans `lib/`.
- Bilan de la revue : aucun bloquant, code conforme ; un point sur les documents (RD3), à traiter par un amendement de la spec (décision de l'utilisateur du 2026-12-23).

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 364106710022e2e2743d8f8511d947ba30e9aea2
- Base : de4927535f7f80d4e60d0260ec645d3f6fd09e32
- Corrections depuis la revue 1 : 2fc128a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Le §6 ne cite que les titres sans accents ; AC-1 et AC-17 portent la règle complète, mots entiers compris : à reprendre dans l'annonce de la tranche 13.
  - Aucun test français ne fixe le refus de « Questions » pour « Question » ; la pseudo-langue couvre la règle des mots entiers. Signalé à l'utilisateur lors de l'amendement, sans test ajouté.
- Bilan de la revue : aucun point ; RD3 est réglé.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 362280a070c47c8de29620b0af786d782b7be526
- Base : 4f30698c88318a16cd7427c67943e4e79d64e68e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le template d'ADR demande d'écrire dans la langue du projet, contre l'ADR 0056 | `plugins/atelier/templates/adr.md`, `plugins/atelier/templates/en/adr.md` | corrigé (e6b9ab2) : « dans la langue du chantier », dans les deux langues (décision de l'utilisateur, 2026-12-23) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Calques du français restants dans les consignes anglaises | `plugins/atelier/templates/en/` | corrigé (e6b9ab2) |
| RD5. Deux titres de section calqués du français (plans, spec FEAT) | `plugins/atelier/templates/en/plan.md`, `plan-epic.md`, `spec-feat.md` | corrigé (e6b9ab2) : `Risks and caveats` et `Technical notes` (décision de l'utilisateur, 2026-12-23) |

- Informations :
  - Tranche 10 : `atelier template en/plan` fonctionne déjà, par simple composition du chemin ; la liste fermée de noms prévue au plan le refusera.
  - Tranche 11 : `renderProcessSection` cherche en dur « convention recommandée » ; sur le template anglais, `branchFormat: null` serait sans effet (déjà prévu, AC-19). Relire aussi les deux-points de la section rendue, qui mêlent les deux usages.
  - Tranche 12 : la skill `review` cite la ligne « Corrections depuis la revue 1 », absente du vocabulaire ; son équivalent anglais est `Fixes since review <n>`.
  - Points laissés à la revue par `decisions.md` : sens des consignes, ordre des sections des plans, colonnes du bilan et terminologie vérifiés.
- Bilan de la revue : un bloquant (RB1), une correction directe (RD4) et une décision (RD5), tous corrigés.

## Revue 2 : tranche 3 : 2026-12-23
- Commit revu : 801292a4bd86135158487a899c201813a0a2fcda
- Base : 4f30698c88318a16cd7427c67943e4e79d64e68e
- Corrections depuis la revue 1 : e6b9ab2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : aucun point ; RB1, RD4 et RD5 sont réglés.

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : c3c802aa8109a0e771e08242493967165f1572cf
- Base : 60dc492296c5426f868ca329c2212b0ab2bb1bc7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Commentaire de `planProblems` mal replié | `plugins/atelier/lib/slices.mjs` | corrigé (70a4a68) |
| RD7. `check-plan` ne cite pas le libellé de couverture attendu quand un critère n'est couvert par aucune tranche | `plugins/atelier/lib/slices.mjs` | corrigé (70a4a68), test ajouté (6c339d3) : décision de l'utilisateur, 2026-12-23 |

- Informations :
  - Tranche 9 : sur une langue inconnue, `record-review`, `set-reviewed`, `review-ids --json` et `close-check` sortent aussi en erreur sans nommer la spec (noté au plan).
  - Tranche 9 : `list` affiche « Tranche 2 (absente du plan) » pour un chantier anglais, parce que `versionFacts` lit encore en français ; un cas à garder pour les tests d'AC-9.
  - Tranche 5 : « sans livrable de code » écrit en français dans un plan anglais passe `check-plan` sans remarque ; le refus « tranche vide » de `set-reviewed` devra citer le terme anglais (déjà prévu au plan).
  - AC-15 : `sliceResumed`, `hasReopeningEntry` et `setTddUpdate` lisent la langue dans l'en-tête et ne peuvent pas recevoir la pseudo-langue ; leurs tests anglais couvrent le risque.
- Bilan de la revue : aucun bloquant, une correction directe (RD6) et une décision (RD7), tous deux corrigés.

## Revue 2 : tranche 4 : 2026-12-23
- Commit revu : e70a6b2fc80463a8bb57963730ef2141eb1623bd
- Base : 60dc492296c5426f868ca329c2212b0ab2bb1bc7
- Corrections depuis la revue 1 : 6c339d3, 70a4a68

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `check-plan` : seul le premier segment de couverture d'une ligne est lu. Pour un critère oublié dans une tranche déjà bien libellée, ajouter un second segment ne suffit pas : l'identifiant s'ajoute au segment existant. Le plan reste refusé, rien ne passe à tort.
- Bilan de la revue : aucun point ; RD6 et RD7 sont réglés.

## Revue 1 : tranche 5 : 2026-12-23
- Commit revu : a6f1fbb682d9eb4c89686ce2111af4e6c9085802
- Base : c3b97abe31736d5a6db686008aae884965d5134f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Ancien et nouveau code comparés sur les 79 `review.md` du dépôt : points, numéros et portées identiques ; seul change le texte des messages de cellule Point mal formée (OD25).
  - Tranche 9 : `record-review`, `set-reviewed` et `review-ids` nomment désormais la spec sur une langue inconnue ; reste `close-check` (plan mis à jour). Le refus de `review-ids` n'a pas de test : à couvrir avec les autres cas d'AC-4.
  - `review-ids` ne signale pas un report à moitié traduit resté dans la section d'une tranche précédente ; `set-reviewed` le refuse.
  - `postponed (FEAT-90, tranche 3)`, report vers la tranche d'un autre chantier, est refusé en conseillant `postponed (slice N)` : garder l'identifiant et ne traduire que le mot.
  - Tranche 6 : `close-check` lit encore `review.md` en français.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 6 : 2026-12-23
- Commit revu : 2aa77075da03ebc3e22576791126754b31f788af
- Base : 454f1c2398762abee3b0c97f9a6783d412831f1f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Ancien et nouveau code comparés sur les 82 `report.md` et les 85 `decisions.md` du dépôt : aucune différence en français.
  - Pour `- Portée : projet, ADR 0001` dans un `decisions.md` anglais, le message conseille « Scope : project » sans rappeler de garder le numéro d'ADR ; un second refus le réclame.
  - Dans un bilan anglais, une ligne de continuation qui commence par « done » est refusée comme une fermeture sans marqueur ; le message propose de reformuler.
  - Tranches 10 et 12, clôture : trois rappels ajoutés à `plan.md`.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 7 : 2026-12-23
- Commit revu : 853a1c7c79a7157ba0fac12ebe2395dedafcfdf8
- Base : cd97f70661fbe953c12025095357f947f208bb1b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. En compagnon, les avertissements d'`adr list` donnent un chemin relatif, qui désigne le dossier du client | `plugins/atelier/lib/cli/adr.mjs:161,165` | corrigé (4ee2796) |

- Informations :
  - Un champ anglais dans un ADR français (`- Supersedes : 0003`) n'est pas signalé : comportement antérieur, hors d'AC-6.
  - Un ADR français qui cite `## Context` dans un bloc de code est jugé de langues mêlées ; aucun cas dans le dépôt.
  - Le refus de remplacer un ADR sans langue reconnue ne donne pas le remède (corriger ses titres à la main) : ajouté à l'annonce de la tranche 13.
  - Une ligne « Statut » dans un ADR anglais est refusée en citant « Status » : choix consigné dans `decisions.md`.
- Bilan de la revue : une correction directe.

## Revue 2 : tranche 7 : 2026-12-23
- Commit revu : 71af41cccf8d51bfddc4869f28413d495e51b861
- Base : cd97f70661fbe953c12025095357f947f208bb1b
- Corrections depuis la revue 1 : 74dd7b8 (test), 4ee2796 (code)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Aucune
- Bilan de la revue : RD8 réglé, aucun point nouveau.

## Revue 1 : tranche 8 : 2026-12-23
- Commit revu : 0123876d9bb4a01f19006649b41b955ba7462b16
- Base : a1fe3e4a3979bd7503cecf7ff7f7b714eb642805

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Le refus de changer `language` ne dit pas quoi faire (ADR 0056 : ouvrir un nouveau chantier) | `plugins/atelier/lib/write-guard.mjs:103` | corrigé (d6260f7) |
| RD10. Repli inutile sur `workItem.id` pour nommer la spec | `plugins/atelier/lib/write-guard.mjs:239` | corrigé (d6260f7) |

- Informations :
  - En compagnon, le chemin absolu cité dans le refus d'une langue inconnue n'est couvert par aucun test ; vérifié à la main.
  - La lecture de la langue dans le fichier sur le disque n'est fixée par aucun test, comme décidé ; vérifiée à la main.
  - La règle « chemin absolu en compagnon, relatif sinon » existe en trois exemplaires (`shownDocumentPath`, `shownPath`, `shownSpecPath`) : à réunir si un quatrième est nécessaire.
  - Une seconde ligne `language` avant la première n'est pas vue par la garde, comme pour tous les champs d'en-tête ; la langue lue ne change pas.
  - `write-guard.mjs` garde `VOCABULARY` pour le mot « ADR » : ajouté au rappel de la tranche 12.
  - Pages du site à compléter : ajoutées au rappel de la tranche 13.
- Bilan de la revue : deux corrections directes.

## Revue 2 : tranche 8 : 2026-12-23
- Commit revu : a924986d59df4d4bdc008bd79635761c12274f21
- Base : a1fe3e4a3979bd7503cecf7ff7f7b714eb642805
- Corrections depuis la revue 1 : d6260f7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Aucune
- Bilan de la revue : RD9 et RD10 réglés, aucun point nouveau.

## Revue 1 : tranche 9 : 2026-12-24
- Commit revu : 12aa2798f1ee69f8a1fd2ee2f36ded9bfadd1de2
- Base : afbef6aabf1ba551d13d16d65fe06c9cf6190ba8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. Commentaires mal repliés ou périmés | `plugins/atelier/lib/epic-lots.mjs:38`, `:292` ; `plugins/atelier/lib/cli/language.mjs:60` | corrigé (f3869fc) |
| RD12. `headerOnly` pose un nombre de tranches arbitraire, avec un commentaire trompeur | `plugins/atelier/lib/cli/stop-hook.mjs:18` | corrigé (f3869fc) |

- Informations :
  - `nextStep` (`lib/next-step.mjs`) n'est plus appelé que par des tests, figés.
  - La skill `autopilot` énumère les arrêts sans citer le chantier illisible ; sans effet, elle affiche le message tel quel. À reprendre au lot 6 d'EPIC-14.
  - `list --problems` ne contrôle pas le plan d'un EPIC illisible et ne le dit pas ; `list`, `overview`, `follow-ups` et `list --ready` le signalent.
  - Le message de fin de tour revient à chaque tour tant que la spec n'est pas corrigée, comme décidé.
  - Pour un chantier illisible, `status --json` rend `reviewedCommit: null` et `reviewState: "none"` même si l'en-tête porte un commit revu : ajouté au rappel de la tranche 13.
- Bilan de la revue : deux corrections directes.

## Revue 2 : tranche 9 : 2026-12-24
- Commit revu : 3d6001e10c73a96635289cd4291392c22ba14c4f
- Base : afbef6aabf1ba551d13d16d65fe06c9cf6190ba8
- Corrections depuis la revue 1 : f3869fc

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Avec `sliceCount: 0`, un SPIKE en TDD, revu et illisible, n'a plus ses tests rendus à la base signalés à tort en fin de tour.
  - Le commentaire de `configFileLabel` cite `status` seul ; `check-spec` et `review-ids --json` s'en servent aussi.
- Bilan de la revue : RD11 et RD12 réglés, aucun point nouveau.

## Revue 1 : tranche 10 : 2026-12-24
- Commit revu : b41d45c9cefa477f2b5c31c3b7a1a29a87354661
- Base : 3d6001e10c73a96635289cd4291392c22ba14c4f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Le refus d'un argument ou d'un nom de template ne dit pas ce qui est attendu | `plugins/atelier/lib/cli/docs.mjs:83`, `:84`, `:101` | corrigé (3159c8f) |
| RD14. Un test du démarrage de session en compagnon est rangé dans le fichier de tests d'`atelier template` | `plugins/atelier/test/templates-command.test.mjs:190` | corrigé (9d2dc89), reporté de la tranche 10 : déplacement à l'identique dans `companion-language.test.mjs`, imports inutiles retirés en 3dbe969 |

- Informations :
  - Avec une langue de configuration inconnue, `/atelier:new` n'est refusé qu'à l'étape de la spec, après la création de la branche ; le message est clair et `status --json` donne déjà le problème.
  - `init` présente `language` sans citer la section Process : à compléter en tranche 11.
  - Le commentaire de `configLanguageProblem` ne cite que `status`, alors que `template` et `check-process` s'en servent aussi.
  - Sans test, cas rares : plusieurs chantiers candidats, argument en trop après `--language en`.
- Bilan de la revue : une correction directe, une décision reportée.

## Revue 2 : tranche 10 : 2026-12-24
- Commit revu : 05825b8282a1cf66df092c03ad306b0f9ad2d059
- Base : 3d6001e10c73a96635289cd4291392c22ba14c4f
- Corrections depuis la revue 1 : 3159c8f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La ligne d'usage ne liste pas les noms de templates admis.
  - Aucun test ne vérifie la ligne d'usage ni l'appel sans nom : texte d'aide.
- Bilan de la revue : RD13 réglé, aucun point nouveau.

## Revue 1 : tranche 11 : 2026-12-24
- Commit revu : d053b7a0faa5214a41b4175154249852d1c1c391
- Base : afedde4724102b134b2161e10f3ec6dc9e76c76c

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. `init` ne fait pas contrôler la section Process remplacée après un changement de langue | `plugins/atelier/skills/init/SKILL.md:19` | corrigé (724501a) |

- Informations :
  - Trois pages du site décrivent la section Process et sont à revoir à la tranche 13 (`commandes.md`, `compagnon.md`, `templates.md`) : rappel ajouté au plan.
  - En compagnon avec une langue inconnue, le démarrage de session donne deux fois le même message, juste dans les deux cas.
  - `companion-language.test.mjs` importe en deux lignes depuis trois modules, conséquence du gel.
- Bilan de la revue : RD14, repris de la tranche 10, est réglé ; rendu français identique à la base dans les dix cas comparés.

## Revue 2 : tranche 11 : 2026-12-24
- Commit revu : 927c01073c62eefcb2259fd5b543007a60d23b57
- Base : afedde4724102b134b2161e10f3ec6dc9e76c76c
- Corrections depuis la revue 1 : 724501a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. « Rien d'autre à faire sur un projet déjà installé » ne vaut plus que pour l'exception de langue | `plugins/atelier/skills/init/SKILL.md:19` | corrigé (9b47d25) : forme, sans nouvelle revue |

- Informations :
  - Les lignes `atelier template` et `atelier check-process` de `site/reference/commandes.md` décrivent aussi la section sans citer la langue : ajouté au rappel de la tranche 13.
- Bilan de la revue : RD15 et RD14 réglés.

## Revue 1 : tranche 12 : 2026-12-24
- Commit revu : 82d9b11391ba8af91cdfddd115ea0afcc80974e1
- Base : 76bf6cac7002deae3f923436396dfe4965666cc8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `atelier use`, en texte, rattache un chantier de langue inconnue sans rien signaler ; le démarrage de session, `status` et les commandes qui lisent la spec le signalent ou le refusent.
  - Les agents `planner`, `spec-critic` et `test-reviewer` ne citent pas la consigne parmi leurs entrées : à reprendre au lot 6 d'EPIC-14.
  - `skills/close/SKILL.md` : la ligne « PR du client » du bilan en compagnon n'est ni dans la correspondance ni dans le template anglais ; aucun code ne la lit.
  - `lib/language.mjs` : « français → anglais » et « template anglais » écrits en dur, à reprendre si une troisième langue s'ajoute.
  - `test/helpers-language.mjs` : deux imports du même fichier, pour ne pas toucher une ligne figée.
- Bilan de la revue : AC-12 et la part d'AC-5 vérifiés, dont un essai réel en `en` et en `de` ; aucun point, écart OD39 reporté au bilan.

## Revue 1 : tranche 13 : 2026-12-24
- Commit revu : 9738722381dc9c4dea34e59c9565b4f36cce1462
- Base : 82d9b11391ba8af91cdfddd115ea0afcc80974e1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le tableau des codes renommés oublie `slice` de `status --json` | `site/projet/installation.md:109` | corrigé (6c02723) |
| RD18. « Langue inconnue » définit le chantier illisible sans parler de `slice` | `site/reference/configuration.md:181` | corrigé (6c02723) |
| RD19. Le site promet un signalement que la CLI ne fait pas toujours | `site/reference/configuration.md:177` | corrigé (6c02723) |

- Informations :
  - L'annonce ne dit pas que les specs closes n'ont pas à être corrigées pour leurs titres ou leurs libellés seuls.
  - « Initialiser un projet » ne cite pas la proposition de `language`, décrite dans `commandes.md` et `configuration.md`.
  - « Décision » / « Decision » illustre la comparaison des titres d'une spec, alors que ce sont des titres d'ADR : corrigé avec RD19, même phrase.
- Bilan de la revue : AC-17 couvert, valeurs de la tranche 14 conformes à la spec, lectures devenues strictes toutes annoncées ; trois corrections de texte.

## Revue 2 : tranche 13 : 2026-12-24
- Commit revu : 4237c40843ad668a833d7e6beff28be5ff3fbe46
- Base : 82d9b11391ba8af91cdfddd115ea0afcc80974e1
- Corrections depuis la revue 1 : 6c02723

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19 (repris). Le site promet un signalement que la CLI ne fait pas toujours | `site/reference/configuration.md:177` | corrigé (a8a06f4) : forme, sans nouvelle revue |

- Informations :
  - Dans un plan anglais, « — sans livrable de code » passe `check-plan` sans message ; `set-reviewed` refuse ensuite la tranche comme vide, sans citer le terme attendu.
- Bilan de la revue : RD17 et RD18 réglés ; RD19 corrigé en partie seulement, reste une correction de forme.

## Revue 1 : tranche 14 : 2026-12-25
- Commit revu : 5b5ccbac4a770488c798fa9c9addf452441d3018
- Base : 00da75968c3109d40bf1f23e7d2cb336694241d7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. 50 commits « rename the slice value to work-item » portent l'identifiant du chantier clos corrigé, pas FEAT-62 | commits 5206af5 à 5b5ccba | exception acceptée par l'utilisateur le 2026-12-25 : prévus au plan, une ligne d'une spec chacun ; elle couvre aussi les 8 commits de même nature à venir après l'intégration de `main` |
| RD21. `main` a 20 PR d'avance : 24 conflits, 8 specs closes à `slice: chantier`, version annoncée dépassée, code nouveau écrit pour le français seul | site/projet/installation.md, site/reference/configuration.md, docs/work-items/, plugins/atelier/lib/ | reporté (tranche 15) : intégrer `main` avant la revue du chantier, choix de l'utilisateur |

- Informations :
  - L'exemple entre parenthèses de `skills/review/SKILL.md` sur le sujet du commit est dense : à alléger si le fichier est rouvert.
  - La portée `null` de `review-ids --json` couvre deux cas, tranche unique et revue d'ensemble d'un EPIC : inchangé.
  - `validationReason` garde « chantier » ou « tranche N » : phrase affichée, pas un code.
  - `set-status abandoned` est refusé avec un `slice` inconnu, comme pour une langue inconnue.
- Bilan de la revue : AC-13 et AC-14 couverts, aucun défaut dans le code ; AC-13 et AC-17 à revérifier après l'intégration de `main`.

## Revue 1 : tranche 15 : 2026-12-25
- Commit revu : 6635448c60c5b63231e67d1ac934a5e0dc77a8ea
- Base : 98c1404c17b743d3fa018753d919db9bb18cfe64

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD21 (repris). `main` a 20 PR d'avance : 24 conflits, 8 specs closes à `slice: chantier`, version annoncée dépassée, code nouveau écrit pour le français seul | plugins/atelier/lib/decisions*.mjs | corrigé (876751e), reporté de la tranche 15 : `main` intégré, specs et annonce corrigées en tranche 15, dossier de décisions lu dans la langue du chantier en tranche 16 |
| RD22. Trois comportements anglais nés de la fusion ne sont protégés par aucun test | lib/slices.mjs, lib/review-points-validation.mjs, lib/cli/spec.mjs:85 | test ajouté (4d0c0b1) |
| RD23. `atelier decisions` ne refuse pas un chantier illisible | lib/cli/decisions.mjs:126 | corrigé (876751e), reporté de la tranche 15 |

- Informations :
  - Historique de la vue d'ensemble : « Verdict » et « Date » sont les mêmes mots en français et en anglais ; un bilan anglais est donc déjà lu.
  - L'historique lit d'anciennes versions des documents dans git : une langue inconnue y ferait échouer toute la vue si elle passait par `workItemVocabulary`.
  - `decisions-slices.mjs` et l'ancienne valeur `chantier` dans l'historique git : sans conséquence, elle est ignorée.
  - `DECISIONS_VOCABULARY` et `SLICES_HEADING`, provisoires : à voir disparaître à la revue de la tranche 16.
  - `skills/build/SKILL.md` donne en français le modèle de la trace d'une preuve retirée ; la CLI ne le lit pas (lot 6 d'EPIC-14).
  - L'annonce 0.49 ne dit pas de mettre à jour tous les clones en même temps ; un clone resté en 0.48 réécrirait `slice: chantier`, que la 0.49 refuse avec un message.
- Bilan de la revue : fusion fidèle aux deux côtés, aucun bloquant ; AC-1, AC-7, AC-13, AC-14 et AC-17 couverts, AC-5 à finir en tranche 16.

## Revue 2 : tranche 15 : 2026-12-25
- Commit revu : 15c8fd5cc57e2a88547ed0930f7c48f9ab5622b8
- Base : 98c1404c17b743d3fa018753d919db9bb18cfe64
- Corrections depuis la revue 1 : 4d0c0b1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Retrait de la sous-puce de la tranche 16 dans `plan.md` : aligné sur celui de la tranche 15.
- Bilan de la revue : RD22 réglé, chacun des trois tests échoue seul quand le code qu'il couvre est cassé.

## Revue 1 : tranche 16 : 2026-12-25
- Commit revu : 17964dfd6a496198764d435eb5efa24137c92f54
- Base : 89edafa561960052a3fead002de0704f835641d9

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Les trois termes des références composées entrent aussi dans la consigne de langue : sans conséquence, l'agent recopie la référence déjà composée.
  - `decisions-entries.test.mjs` importe `./helpers.mjs` sur deux lignes, pour ne pas toucher une ligne figée.
  - `site/reference/limites.md` couvre OD44 par une phrase générale, sans citer le dossier de décisions.
- Bilan de la revue : RD21 et RD23, reportés de la tranche 15, sont réglés ; AC-4, AC-5, AC-6, AC-9, AC-12 et AC-15 couverts. En français, `atelier decisions` rend la même sortie qu'avant sur les 108 chantiers du dépôt.

## Revue 1 : chantier : 2026-12-25
- Commit revu : 50556b015992dfab9c420d5c2c4a460b98244d56
- Base : 8d68da901634f10662a49e139d0cb648856eba01

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. Des phrases françaises sont recopiées mot pour mot dans les documents d'un chantier anglais | lib/language.mjs, skills/review/SKILL.md:136, skills/close/SKILL.md:46, templates/en/review.md:8, templates/en/report.md:14 | corrigé (a20b69c) : écrit par l'agent dans la langue du document, choix de l'utilisateur |
| RD25. Commentaire périmé : la portée de `review-ids` y est dite « dans la langue du chantier » | lib/review-points-validation.mjs:172 | corrigé (c93b2d5) |

- Informations :
  - Clôture : `/atelier:close minor`, sinon la version serait 0.48.2 alors que le site annonce 0.49.
  - La durée des tests n'a pas été remesurée depuis la fusion de `main` ; aucun appel à `git` ou `node` ajouté dans le code relu.
  - Hors chantier : `list --problems` signale le numéro 131 partagé par EPIC-131 et REF-131 (branche `claude/peaceful-rubin-6appmf`).
- Bilan de la revue : aucun bloquant ; AC-1 à AC-19 couverts. Un chantier anglais complet, un projet français et un projet mêlé menés dans des copies : sorties françaises inchangées, hors ruptures annoncées.

## Revue 2 : chantier : 2026-12-25
- Commit revu : e29a94c230385c7866b2f17b5f6b9226b902b754
- Base : 8d68da901634f10662a49e139d0cb648856eba01
- Corrections depuis la revue 1 : a20b69c (RD24, test 2478e90), c93b2d5 (RD25)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. La consigne fait aussi traduire les références et les noms de tests, à recopier tels quels | lib/language.mjs:108, skills/review/SKILL.md:129 | corrigé (7ec2f22) : exception ajoutée à la consigne, sans troisième revue, choix de l'utilisateur |

- Informations : Aucune
- Bilan de la revue : RD24 et RD25 réglés ; RD26 vient de la correction de RD24, gravité faible.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
