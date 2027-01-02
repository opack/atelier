# Revue : FEAT-114 Monter la version à la clôture

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 72581311bfc85601c73c8029ff396161b5e0adf0
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Un fichier absent du second `git log` est écarté sans preuve qu'une montée de version l'explique | `plugins/atelier/lib/cli/version-bump.mjs:33-35` | corrigé (602e282) : un fichier n'est écarté que s'il figure dans un commit neutre et dans aucun autre ; test ajouté (b023e37) |
| RD2. Deux lectures presque identiques du même `git log` | `plugins/atelier/lib/cli/slices.mjs:75-87`, `plugins/atelier/lib/slices.mjs:240-270` | corrigé (602e282) : `codeCommitsSince` et `commitsOfLog` supprimées |
| RD3. `patchOf` recopie `gitRaw` | `plugins/atelier/lib/cli/version-bump.mjs:20-23` | corrigé (602e282) : `gitRaw` reçoit l'encodage |
| RD4. Deux règles consignées sans test : chemins non écrits comme git les liste, diff lu octet par octet | `plugins/atelier/test/version-bump.test.mjs`, `plugins/atelier/test/version-bump-neutral.test.mjs` | test ajouté (b023e37), avec un témoin neutre choisi par l'utilisateur |

- Informations :
  - `status --json` gagne la clé `versionProblems`, à documenter en tranche 5 comme `checksProblems` (`site/reference/configuration.md`).
  - `versionProblems` s'arrête au premier chemin fautif de `version.files`.
  - Aucun test ne couvre un enfant d'EPIC qui fusionne la branche d'intégration quand elle change un fichier déclaré ; une régression périmerait la revue à tort, de façon visible.
- Bilan de la revue : aucun bloquant, quatre corrections directes, toutes faites.

## Revue 2 : tranche 1 : 2026-12-23
- Commit revu : 7b84f4158b284358291818031330e41302e203ce
- Base : a421f428b9d76a3f8780a0d3b75999585e8b9a10 (origin/main)
- Corrections depuis la revue 1 : b023e37, 602e282

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - L'entrée « écart au plan » de `decisions.md` cite `commitsOfLog`, supprimée depuis par 602e282 : journal daté, rien à corriger.
- Bilan de la revue : corrections RD1 à RD4 vérifiées, aucun point nouveau.

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : cad7fefb5ffc88d67fda73c8079a9a07f70a8500
- Base : 79d049a981c9058eb9a0a14153e6411b7b1aef36 (début de la tranche)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Les accents du texte d'atelier sont corrompus dans le message de refus d'un changement non neutre | `plugins/atelier/lib/cli/version-bump.mjs:98-100` | corrigé (174e1e8) : le jugement reste fait octet par octet, le message vient du diff lu en UTF-8 ; test ajouté (97f9575) |

- Informations :
  - Limites à documenter en tranche 5, ajoutées au plan : fichier déclaré mais ignoré et non suivi, fins de ligne normalisées avec `core.autocrlf`, `bump-index` dans `.atelier/`.
  - Racine de projet dans un sous-dossier du dépôt git : la restauration échoue avec une erreur claire ; la documentation demande de lancer Claude à la racine.
  - `changedPathsBetween` peut rendre `null` sur une erreur git, et `bump-version` planterait sans restaurer ; aucun cas réel trouvé.
  - Refus d'un `commitFormat` invalide avant de lancer la commande : vérifié à la main, sans test ; une régression serait visible.
  - Le niveau est inséré tel quel dans une commande shell : sa validation, en tranche 3 (AC-6), est indispensable.
  - Commit refusé pendant une fusion en cours : non éprouvé.
- Bilan de la revue : aucun bloquant, une correction directe.

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : 40419379dbc7e81784a6a2fe8ad71788ff47a862
- Base : 79d049a981c9058eb9a0a14153e6411b7b1aef36 (début de la tranche)
- Corrections depuis la revue 1 : 97f9575, 174e1e8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Quand seuls des octets non UTF-8 diffèrent, la ligne citée s'affiche en latin1 ; le refus reste juste. Cas très improbable, sans test.
- Bilan de la revue : correction RD5 vérifiée, aucun point nouveau.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : a22cdb2cb88fc56867c97c3f6b036392266a8108
- Base : 96dba8e8ea056d8941ad192d50c0f353eb43defb (début de la tranche)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. AC-8 et le §2 ne disent ni qu'une montée reçue par fusion ne compte pas, ni que `draft` et `abandoned` sont refusés | `docs/work-items/FEAT-114-monter-version-cloture/spec.md` (§2, AC-8) | spec amendée (dedae9e) : §2 et AC-8 complétés, accord de l'utilisateur ; pas de test pour le refus avec `none` |

- Informations :
  - Quatre imports inutiles dans `version-bump-command.test.mjs` depuis la scission ; à retirer si les tests sont rouverts pour autre chose.
  - Trois règles de `decisions.md` sans test : `draft` refusé même avec `none`, version la plus récente annoncée, commit revu qui n'est plus un ancêtre ; une régression ne changerait qu'un message ou un cas où la revue est déjà périmée.
  - Fichier de version modifié sans être commité alors que la montée est déjà faite : la réponse est « déjà montée », rien n'est perdu.
  - `bump-version patch extra` ignore l'argument en trop.
  - Le commentaire de `bumpSinceReview` ne cite que la branche par défaut, alors que le code exclut aussi la branche d'intégration.
- Bilan de la revue : aucun bloquant, code conforme aux décisions, une décision sur le texte de la spec.

## Revue 2 : tranche 3 : 2026-12-23
- Commit revu : abd213d505d2f9666472f765f824809f5df38e68
- Base : 96dba8e8ea056d8941ad192d50c0f353eb43defb (début de la tranche)
- Corrections depuis la revue 1 : dedae9e (RD6, spec amendée)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - AC-6 et AC-7 ne rappellent pas l'exception `draft` / `abandoned` ; AC-8 la pose explicitement, `none` compris.
- Bilan de la revue : RD6 réglé, le texte de la spec correspond au code et aux tests.

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : 386bda524bd26b21eed71d9c191089fb9048e3e0
- Base : d6a6dcbd480f530e6f0814903f759141c7b620a6 (début de la tranche)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Avec plusieurs chantiers `signed`, le message reste au singulier (« n'est pas clos »).
  - Le refus « code sans chantier » liste tous les fichiers de code, sans limite, comme `stop-hook.mjs`.
  - Une base locale sans préfixe de remote n'a pas de test ; vérifiée à la main.
  - Un EPIC à branche d'intégration encore `draft`, accompagné d'enfants `done`, passe : règle générale de la spec sur `draft`.
  - Les arguments en trop sont ignorés, comme pour `bump-version`.
  - Une `--base` qui désigne un tag vers un arbre donne l'erreur brute de git ; aucun usage réel.
- Bilan de la revue : aucun point ; les 45 dernières fusions de `main` rejouées, 44 acceptées, une refusée à raison (#58, montée de version sans chantier).

## Revue 1 : tranche 5 : 2026-12-23
- Commit revu : d76592503a09360f09cbe3807c313ae5f7890d97
- Base : 49bc9aeed638e34f0be63ac67eac04137107295e (début de la tranche)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. La remontée avec conflit peut effacer sans bruit une autre modification du chantier dans le même fichier | `plugins/atelier/skills/close/SKILL.md:70` | corrigé (751d4e9) |
| RD8. La remontée après `done` ne dit pas de pousser la branche | `plugins/atelier/skills/close/SKILL.md:70` | corrigé (751d4e9) |
| RD9. Le commentaire de `bump-version.mjs` donne encore l'ancienne consigne | `scripts/bump-version.mjs:1` | corrigé (751d4e9) |
| RD10. Le sujet du commit d765925 ne porte pas `[FEAT-114]` | commit d765925 | exception acceptée (d765925) par l'utilisateur : contenu juste, commit déjà poussé, réécrire l'historique est disproportionné |

- Informations :
  - « Une relance après un refus ne monte pas deux fois » (`cycle/cloture.md`) est vrai sauf si une nouvelle revue a suivi la montée, ce que `limites.md` dit déjà (M5).
  - Les scripts npm `version:patch` et `version:minor` ne sont plus cités par la documentation ; ils restent utilisables.
  - Le job `tests` ne se relance pas quand la branche cible d'une PR change : `check-merge` garde le résultat de l'ancienne base jusqu'au prochain push.
  - AC-14 reste à constater sur la PR, la montée `minor` d'AC-15 à la clôture.
- Bilan de la revue : aucun bloquant ; clôture, montée, remontée et `check-merge` éprouvés de bout en bout en dépôt jetable.

## Revue 2 : tranche 5 : 2026-12-23
- Commit revu : 373c07ae5cd3c078ad53216c34bdd8636f5fb2ec
- Base : 49bc9aeed638e34f0be63ac67eac04137107295e (début de la tranche)
- Corrections depuis la revue 1 : 751d4e9 (RD7, RD8, RD9)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `site/cycle/cloture.md` résume la remontée sans citer `-X theirs` ni le push final : exact, moins précis que la skill.
- Bilan de la revue : RD7, RD8 et RD9 réglés ; recette de la remontée éprouvée avec le vrai `plugin.json`.

## Revue 1 : chantier : 2026-12-23
- Commit revu : 90c8b5d40d3bd9e113f27df4800fd236f010275f
- Base : 8644590ad3f9249b50f097044c2098321aa4481e (base de fusion avec `main`, après la fusion cea5fe5)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. La fusion a perdu la mention de la montée de version dans la garantie de clôture | `site/reference/limites.md:9` | corrigé (4b92922) |
| RD12. Dans un clone neuf, la remontée après `done` est impossible : aucun chantier actif, et `use` refuse un chantier clos | `plugins/atelier/skills/close/SKILL.md:76`, `site/reference/limites.md:69` | corrigé (4b92922) |

- Informations :
  - `site/cycle/cloture.md` résume la remontée sans `-X theirs`.
  - Une PR de code sans chantier qui ferme une suite d'un chantier `done` passe `check-merge` : conséquence de la règle voulue.
  - `helpers-version-bump.mjs` importe deux fois `node:fs` et `./helpers.mjs` : à regrouper si les tests sont rouverts.
  - `atelier check-spec` sans argument affiche une erreur Node brute : hors du chantier.
  - La suite prévue par M6 reste à inscrire au bilan.
  - AC-14 reste à constater sur la PR, la montée `minor` d'AC-15 à la clôture.
- Bilan de la revue : aucun bloquant ; résolutions de conflits relues, rien de `main` perdu ; AC-1 à AC-12 couverts par des tests verts, AC-13 et AC-16 vérifiés par lecture.

## Revue 2 : chantier : 2026-12-23
- Commit revu : 88753c06dbcf4dfa7bb3407d24de7e6bba8f8470
- Base : 8644590ad3f9249b50f097044c2098321aa4481e
- Corrections depuis la revue 1 : 4b92922 (RD11, RD12)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La recette du clone neuf ne passe pas par les contrôles de `bump-version` : conséquence du choix de documenter sans code.
  - La skill nomme `.claude/atelier.json` sans préciser qu'en compagnon ce fichier vit dans le compagnon.
  - `CLAUDE.md` dit « jamais à la main avant la fusion » sans citer cette exception, écrite dans la skill et sur le site.
  - Le cas de l'enfant d'un EPIC à branche d'intégration (`--parent <ID>`) est vérifié par lecture seulement.
- Bilan de la revue : RD11 et RD12 réglés ; recette du clone neuf déroulée de bout en bout en dépôt jetable.
