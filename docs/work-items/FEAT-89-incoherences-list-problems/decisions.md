# Décisions : FEAT-89 Incohérences des chantiers dans atelier list

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : réponses au cadrage de la spec
- Contexte : trois questions ouvertes de la spec en brouillon, tranchées par Didier.
- `atelier list` sans option, quand des doublons existent : une ligne sur la sortie d'erreur renvoie à `atelier list --problems`. Écarté : le silence complet, parce qu'une collision d'identifiants passerait inaperçue ; l'avertissement détaillé actuel, parce que `--problems` le remplace.
- Un enfant qui déclare l'EPIC pour parent sans figurer au plan est une incohérence, pas une simple mention : FEAT-108 doit inscrire tout enfant qui se rattache à un EPIC dans la colonne « Chantier », en face de son lot. Écarté : une simple mention, parce que la colonne doit rendre le plan exhaustif.
- Un débrayage dont la branche n'est plus celle extraite dans son worktree est signalé comme les autres, avec la branche extraite en plus. Écarté : l'ignorer, parce qu'il redevient actif dès qu'on revient sur sa branche.

## 2026-12-09 : plan en 8 tranches, la famille du plan d'EPIC en dernier, sans scinder le chantier
- Contexte : proposition du planner, validée par Didier ; 8 tranches et 23 AC, les tranches 6 et 7 attendent la fusion de FEAT-108.
- Écarté : sortir la famille du plan d'EPIC dans un chantier à part, parce que FEAT-108 avance en parallèle et que les tranches 1 à 5 ne l'attendent pas ; une CLI qui lit le fichier du script pour la page, parce que la page cesserait d'être une fonction pure du modèle.
- Conséquence : amendement de la spec (problèmes du plan en codes, AC-22 hors des appels admis par l'ADR 0025, chemin d'un worktree en compagnon, enfants par `parentsOf`).

## 2026-12-09 : le JavaScript de la page est un module de lib/ sans import, partagé avec la CLI
- Contexte : premier JavaScript de la page (âge et arrêt jugés à l'affichage) ; le lot 7 (recherche) en ajoutera.
- Écarté : un script de page écrit à part, parce que la règle d'âge existerait en deux copies.
- Portée : projet, ADR 0034

## 2026-12-10 : l'ADR proposé passe de 0032 à 0034
- Contexte : 0032 est pris par FEAT-107, 0033 par TEC-83 (ADR 0023 : plus grand numéro vu, plus un).

## 2026-12-10 : tranche 1, doublons dans un module `lib/problems.mjs`
- Contexte : implémentation de la tranche 1 (AC-3 à AC-6).
- `duplicateProblems` vit dans un module neuf du domaine des incohérences. Écarté : l'ajouter à `relations.mjs`, parce qu'il dépasserait 400 lignes.
- Doublon de branche : la version montrée vient de `shownVersions` ; `declaredName` est exportée de `list-versions.mjs`. Écarté : exporter `chooseVersion`, pour ne pas élargir l'API de `list-versions`.
- OD2 (forme d'identifiant recopiée dans `problems.mjs`) : corrigé, `workItemNumber` exportée d'`identifiers.mjs`.
- OD3 (doc de l'index) : corrigé, `duplicateProblems` exige l'index brut, jamais un index projeté.
- OD1 (test trop faible : la règle « pas clos selon la version montrée » n'est pas départagée de « ignorer les versions closes » ni de « se taire dès qu'une version est close ») : reporté aux tests de la tranche 2, avec le cas d'une ancienne branche `done` et d'une branche montrée `signed`.
- OD4 (chantier re-rattaché par `/atelier:use` alors que l'ancienne branche existe : signalé en doublon de branche) : gardé, conforme à la spec, le signalement désigne une branche à supprimer ; à expliquer dans la skill ou le site en tranche 8.

## 2026-12-10 : tranche 2, une seule section `problems` pour `list --problems` et la vue d'ensemble
- Contexte : implémentation de la tranche 2 (AC-1, AC-2, AC-7).
- `problemsSection` et `formatProblems` vivent dans `lib/problems.mjs`, appelés par `list --problems` et par `overview`, sans calcul en double. Écarté : un module propre à la commande, parce que la section et son texte relèvent du domaine des incohérences.
- Les types de `stale`, `bypasses`, `epicPlans` et `warnings` restent `unknown[]`, à préciser dans les tranches 3, 4 et 6. Écarté : deviner leur forme dès maintenant.
- `--problems` est contrôlé avant `--ready` dans `parseListArguments`, pour que le refus nomme toujours `--problems`. La ligne de renvoi ne dépend que de la présence d'au moins un doublon, quelle que soit sa sorte.
- Un troisième test figé d'avant le chantier attendait l'ancien avertissement (`list-versions`, FEAT-35 AC-15). Choix de Didier : rouvrir les tests et l'adapter (176a27f, f8ac3fc, regel 41ed641). Le test vérifie maintenant la ligne de renvoi, puis les deux dossiers dans `list --problems`.
- OD5 (le texte d'un doublon de numéro répétait le dossier à chaque branche qui le porte) : corrigé, les versions sont regroupées par dossier dans le texte. Choix de Didier : « arbre courant » reste sans article. Le JSON est inchangé.
- OD6 (la skill `/atelier:list` cite encore l'ancien avertissement en exemple) : reporté à la tranche 8, qui réécrit la skill.

## 2026-12-10 : tranche 3, chantiers à l'arrêt et branche introuvable
- Contexte : implémentation de la tranche 3 (AC-8 à AC-12, AC-20), RD1 et RD7.
- Refs datées tirées du `for-each-ref` déjà lancé par `readWorkItemIndex` (`branchRefs`) ; en compagnon, un seul `for-each-ref` de plus dans le dépôt du projet. Écarté : un `git log` par branche, trop coûteux (AC-22).
- Règle d'âge (`ageInDays`, `isStale` : strictement plus de N jours) dans `lib/overview-script.mjs`, sans import, pour la page de la tranche 5. Écart au plan : le tri des chantiers à l'arrêt est fait dans `problems.mjs` (ordre du contrat, par numéro) ; la tranche 5 le déplacera si la page doit trier elle-même.
- Textes des avertissements de `problems` en un seul endroit, `PROBLEMS_WARNING_TEXTS` de `lib/problems.mjs`, repris par `TEXTS.warnings` de la page. Écarté : les laisser dans la page, que `list --problems` aurait dû importer. La valeur s'y écrit par `JSON.stringify` (comme `list --ready` en texte) : une chaîne s'affiche entre guillemets, aussi dans la page.
- Overfit-checker, choix de Didier : OD7 (remote autre qu'`origin`, nom déclaré par `declaredName`) corrigé avec test ; OD8 (`rev-parse` en trop en compagnon) corrigé ; OD9 (`staleDays: null` invalide) corrigé avec test ; OD10 (avertissements sur la sortie d'erreur, « Aucune incohérence trouvée. » jugé sur les familles seules) corrigé avec test ; OD11 (bloc « Branche introuvable » à part du bloc « À l'arrêt ») corrigé avec test ; OD12 (`code: ('branch-not-found')` entre parenthèses pour échapper au test FEAT-87 AC-5) corrigé : tests rouverts (4cc2b04), la regex de ce test ne lit plus que les types `*Warning` (62f9f13, regel 2f2ef0a).
