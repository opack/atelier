# Revue : TEC-96 Valeurs git des skills et du reviewer rendues par la CLI

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : e9e8b15 (relevé et ADR 0028 proposé, documents seuls)
- Base : 8eda450 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Refus du cas sans issue non délimité (status, bandeau, hooks, push du compagnon) | decisions.md:20, adr/0028:22 | corrigé (febc089) : la fonction rend l'absence de choix ; seules les commandes qui jugent refusent ; le push du compagnon avertit (ADR 0018) |
| RD2. Branche par défaut inconnue : forme du push et garde de follow-ups | decisions.md:25, :51-54 | corrigé (febc089) : forme « inconnue » sans push ; follow-ups close refuse |
| RD3. Lecteurs de la branche par défaut absents du relevé ; l'ADR interdirait refsToExclude | decisions.md:23-25, adr/0028:23 | corrigé (febc089) : lecteurs listés ; la locale ne désigne plus la branche par défaut mais reste exclue |
| RD4. `origin` en dur dans write-tests/SKILL.md:103, hors relevé | skills/write-tests/SKILL.md:103 | corrigé (febc089) : ajouté à l'entrée 15 ; prose corrigée avec les messages de new-tests (tranche 1, voir RD10) |
| RD5. « L'utilisateur décide » sans moyen de décider | adr/0028:22 | corrigé (febc089) : le message nomme les remotes et la sortie (renommer en origin ou régler un suivi), sans option nouvelle |
| RD6. L'ADR joint deux décisions séparables | adr/0028:1 | corrigé (febc089) : option moins chère, accord Didier : un seul ADR, le Contexte dit que la fin du repli local dépend de l'ADR 0011 et sera réexaminée avec lui |
| RD7. Imprécisions du relevé (baseRefOf, ready.mjs, EPIC en erreur, branche d'un sous-EPIC) | decisions.md:18, :40, :50 | corrigé (febc089) |
| RD8. Incise obscure et frontière avec l'ADR 0020 | adr/0028:20-21 | corrigé (febc089) : incise reformulée ; lectures sur tous les remotes hors de la règle |

- Bilan de la revue : 8 points à discuter, tous corrigés dans le relevé et l'ADR (accord Didier). La tranche ne livrant que des documents du chantier, `set-reviewed` la refuserait (« tranche vide ») : tranche 1 fusionnée avec la tranche 2 (choix Didier), validation après le code.

## Revue 2 : tranche 1 : 2026-12-09
- Commit revu : febc089
- Base : 8eda450 (merge-base avec main)
- Corrections depuis la revue 1 : febc089

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Tranche 1 annoncée en TDD par le plan, mais `slice_tdd: no` dans la spec | spec.md:15, plan.md:20 | corrigé (bcc38a7) : `atelier set-tdd yes`, conforme au choix de Didier |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Conséquence de la décision ADR 0028 dans l'ancienne numérotation | decisions.md:84 | corrigé (bcc38a7) |
| RD10. Prose de `write-tests` (RD4) attribuée à aucune tranche | plan.md:15, :20, review.md | corrigé (bcc38a7) : `write-tests` dans le plan, tranche 1 ; cellule de RD4 corrigée |
| RD11. AC-1 et AC-7 dans une tranche TDD sans moyen de vérification dit | plan.md:20 | corrigé (bcc38a7) : AC-1 par la revue, AC-7 par `atelier adr list`, tests pour AC-2 seulement |
| RD12. Le 3e point de la Décision de l'ADR ramène tout à « branche par défaut inconnue » | adr/0028:22 | corrigé (bcc38a7) : push non fait avec avertissement et question à l'utilisateur ajoutés |

- Bilan de la revue : RB1 et RD9 à RD12, tous causés par les corrections de la revue 1 et par la fusion des tranches, corrigés. Relevé et ADR jugés conformes au code. Validation de la tranche après son code (tranche vide sinon).

Idées (sans traitement) : conseiller `git remote set-head <R> --auto` dans le message « branche par défaut inconnue » ; `site/reference/limites.md` et `commandes.md` citent `origin/main` et la liste des candidats : à revoir en tranche 6 ; nommer dans l'entrée 15 les messages construits avec `BASE_REF_CANDIDATE_NAMES`.

## Revue 3 : tranche 1 : 2026-12-09
- Commit revu : 34574c7 (code de la règle du remote, premier passage sur le code et les tests)
- Base : 8eda450 (merge-base avec main)
- Corrections depuis la revue 2 : tranche fusionnée avec l'ex-tranche 2 ; tests e751a2f, 54bb9ec (gel 447e979) ; code 3d7e3ad ; decisions 34574c7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. Refus « plusieurs remotes sans choix » : le conseil de régler un suivi est inopérant pour la branche par défaut | lib/remote.mjs:26, adr/0028:22, decisions.md:20 | corrigé (240ca52) : message selon le contexte (`default` : renommage seul ; `branch` : renommage ou suivi), ADR et relevé alignés (accord Didier) ; test ajouté (cf83737) |
| RD14. `new-tests` classe « remote non choisi » en `integration-missing` | lib/cli/new-tests.mjs:48 | corrigé (240ca52) : motif `remote-unchosen`, cité par write-tests et le site ; test ajouté (cf83737) |
| RD15. Tests des commandes rangés dans `remote-git.test.mjs`, à l'inverse du plan, sans entrée de décision | test/remote-git.test.mjs, plan.md:12 | corrigé (entrée de decisions.md, revue 3) : emplacement fixé pour les tranches suivantes, TEC-102 et TEC-105 |
| RD16. Repli sans `<R>/HEAD` exercé ou non selon la version de git | test/remote-git.test.mjs:76-87, :178-196 | test ajouté (cf83737) : `<R>/HEAD` retiré par `git remote set-head <R> -d` |

- Bilan de la revue : aucun bloquant, 4 points à discuter traités (accord Didier). Tests rouverts (db12723) et regelés (cf83737). Contrôle de surapprentissage des corrections : OD7 (conseil de suivi sans la branche locale) corrigé dans 240ca52.

Idées (sans traitement) : rendre `remoteName` obligatoire dans `integrationRefChoice` en tranche 2, avec la réouverture d'OD5 ; `cli/ready.mjs` construit `null/<branche>` sans remote (sans effet) ; `formatReady` peut écrire `undefined/<branche>` si la table manque ; l'entrée OD2 annonce des refus testés pour `set-reviewed` et `close-check` que seul `check-commits` teste.

## Revue 4 : tranche 1 : 2026-12-09
- Commit revu : 0c746b5
- Base : 8eda450 (merge-base avec main)
- Corrections depuis la revue 3 : db12723, cf83737 (gel b78e673), 240ca52, 0c746b5

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Le conseil de suivi échoue sans branche d'intégration locale ou poussée sur le remote visé | lib/remote.mjs:35-37 | reporté (tranche 2) : ajouter l'alternative `git branch --track <b> <remote>/<b>`, avec la réouverture des tests d'OD5 (accord Didier) |
| RD18. Forme « branche nommée » du conseil (OD7) couverte par aucun test | lib/remote.mjs:35-36, test/remote.test.mjs:52-57 | reporté (tranche 2) : assertion avec une branche nommée, avec la réouverture des tests d'OD5 (accord Didier) |

- Bilan de la revue : RD13 à RD16 et OD7 vérifiés corrigés ; RD17 et RD18, nés d'OD7, reportés à la tranche 2, qui rouvre déjà les tests pour OD5. Tranche validée par Didier.

Idée (sans traitement) : dans l'avertissement du push du compagnon, placer « (dans le dépôt compagnon) » avant la commande, à reprendre en tranche 2.
