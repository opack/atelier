# Décisions : FIX-54 Livrables d'un SPIKE perdus faute de fusion

## 2026-12-02 : « code et tests » = tout fichier hors des chemins non-code de la configuration
- Contexte : la garde de clôture d'un SPIKE distingue le code à retirer des autres fichiers à reporter en suite ; `package.json` et `.claude/**` étaient ambigus.
- Écarté : reprendre `reviewCodeFiles` (où `.claude/**` compte comme du code), parce que les réglages de `.claude/` méritent d'être reportés en suite plutôt que jetés.
- Conséquence : `package.json`, `tsconfig.json` sont du code à retirer ; `.claude/**`, `README.md`, `CLAUDE.md` sont des autres fichiers (spec amendée).

## 2026-12-02 : un SPIKE se clôt sur la branche que déclare son `branch:` (AC-13)
- Contexte : sur la branche par défaut, le merge-base vaut `HEAD`, le diff net est vide et la garde ne voit rien.
- Écarté : laisser AC-7 couvrir le cas, parce qu'il ne le couvre que si un autre chantier déclare la branche.
- Conséquence : amendement de la spec, AC-13 dans la tranche 1.

## 2026-12-02 : branche partagée, tous les autres chantiers comptent, clos compris
- Contexte : AC-7 dit « un autre chantier déclare la branche » sans préciser le statut.
- Écarté : ne compter que les chantiers ouverts, parce qu'un chantier clos sur la branche a aussi du travail dans son diff.
- Conséquence : lecture littérale de `branch:` dans toutes les specs de l'arbre courant.

## 2026-12-02 : comparer à `HEAD`, pas à la copie de travail
- Contexte : une restauration non commitée d'un test figé reste signalée par le Stop hook et `tests-changed`.
- Écarté : inclure la copie de travail, parce que le retrait doit être commité et que `/atelier:close` fait retrait et commit dans la même étape.
- Conséquence : aucun amendement ; `set-reviewed` couvert par `testFilesChangedSince` sans AC dédié.

## 2026-12-02 : garde et branche partagée dans une seule tranche
- Contexte : le planner proposait AC-7 dans une tranche à part.
- Écarté : deux tranches, parce que la tranche 2 était minuscule et coûtait une revue de plus.
- Conséquence : 4 tranches ; les tranches 3 (skills) et 4 (site) sont en TDD non, sans rien à tester hors AC-11, ajouté dans la tranche 3.

## 2026-12-02 : tranche 1, calcul git dans `cli/integration.mjs`, règle pure dans `lib/close.mjs`
- Contexte : la garde a besoin d'un merge-base et d'un diff net (E/S) et d'un classement des fichiers (pur).
- Écarté : tout mettre dans `lib/cli/close.mjs`, parce que `cli/review` et `cli/tdd` réutiliseront le diff net en tranche 2.
- Conséquence : `netDiffOf` dans `cli/integration.mjs`, `spikeDeliveryProblems` dans `lib/close.mjs` ; aucune scission (167 et 113 lignes).

## 2026-12-02 : SPIKE sans `branch:` déclaré
- Contexte : AC-13 compare la branche courante au `branch:` du SPIKE.
- Écarté : refuser la clôture, parce qu'on ne peut rien comparer sans valeur déclarée ; seul le contrôle des autres chantiers (AC-7) s'applique.
- Conséquence : une tête détachée avec `branch:` déclaré est refusée : git rend `HEAD` pour branche courante, différente du `branch:` déclaré.

## 2026-12-02 : refus de branche avant les refus du diff (révisé en revue 1, RD1 : le diff est toujours calculé)
- Contexte : sur la mauvaise branche, le diff net ne veut rien dire.
- Écarté : émettre aussi les refus du diff, parce qu'ils seraient trompeurs.
- Conséquence : un seul refus de branche dans ce cas.

## 2026-12-02 : dossier des ADR lu à un seul endroit
- Contexte : `decisionsDir` aujourd'hui, `adrDir` après FEAT-53.
- Conséquence : lecture dans `spikeDeliveryOf` seulement ; le message cite le hash court (7 caractères) de la base.

## 2026-12-02 : points du contrôle de surapprentissage de la tranche 1 (validés par Didier)
- OD1 (SPIKE rattaché à la branche par défaut : diff net vide, garde muette) : corrigé. `netDiffOf` rend `atHead` (merge-base = `HEAD`) et la règle pure refuse : un SPIKE sans commit propre se clôt sur sa propre branche, même si sa spec déclare `branch: main`. Refus évalué après l'erreur de base. Le test sera écrit au write-tests de la tranche 2 (tests figés).
- OD2 (dossiers comparés par simple préfixe : `/` final, `./`, `ignoreCase`) : écarté, aucun cas réel.
- OD3 (commentaire « SPIKE never merged » de `closeProblems`) : corrigé.
- OD4 (tests de libellé lexicaux, cas limites absents) : écarté, tests figés ; seul le test d'OD1 sera ajouté en tranche 2.
- OD5 (un SPIKE en TDD refusé pour du code à retirer est renvoyé vers `/atelier:review` au lieu de `/atelier:close`) : reporté à la tranche 2.

## 2026-12-02 : tests existants adaptés (SD2 étendu)
- Contexte : SD2 n'annonçait que `close.test.mjs` ; `follow-ups-checks.test.mjs` clôt aussi un SPIKE avec du code dans son diff.
- Conséquence : ce test reçoit lui aussi un commit de retrait avant `close-check`, même motif (la règle change, ce n'est pas un affaiblissement). Revue 1, RD6.

## 2026-12-02 : le diff net d'un SPIKE est toujours calculé (revue 1, RD1)
- Contexte : la couche CLI recalculait la règle « sur sa propre branche » pour décider de lire le diff.
- Écarté : garder ce double calcul, parce qu'une divergence entre les deux ferait accepter un SPIKE avec du code sans message.
- Conséquence : `netDiffOf` est appelé même sur une autre branche ; `spikeDeliveryProblems` reste seul juge et rend le refus de branche avant toute erreur de base.

## 2026-12-02 : tranche 2, fichier ramené à la base = absent du diff net
- Contexte : AC-8 exclut, pour un SPIKE revu, les fichiers ramenés à la base de la péremption de la revue et des tests figés modifiés.
- Écarté : comparer chaque fichier à la base par un `git diff` par fichier, parce que `netDiffOf` donne déjà la réponse (fichier ajouté puis supprimé compris) en un seul appel.
- Conséquence : règle pure `withoutRevertedToBase` dans `lib/close.mjs`, enveloppe git `withoutSpikeRevertedFiles` dans `cli/integration.mjs` (importée par `cli/review` et `cli/tdd`, sans cycle) ; repli sans filtre si la base est introuvable ou est `HEAD` (`atHead`) ; les tests non commités sont toujours signalés (absents du diff base..HEAD, ils passeraient à tort pour ramenés à la base).

## 2026-12-02 : tranche 2, suite d'un SPIKE refusé seulement pour sa livraison (OD5 de la tranche 1)
- Contexte : un SPIKE en TDD revu, refusé pour du code à retirer, était renvoyé vers `/atelier:review`.
- Écarté : renvoyer vers `/atelier:close` pour tout refus d'un SPIKE, parce que c'est faux quand la revue est aussi périmée.
- Conséquence : `/atelier:close` quand tous les refus viennent de `spikeDeliveryProblems`.

## 2026-12-02 : points du contrôle de surapprentissage de la tranche 2
- OB1 (le filtre s'appliquait avant la revue : un test figé supprimé ou une modification figée annulée pendant le build d'un SPIKE en TDD n'était plus signalé) : corrigé. Filtre seulement quand la revue du chantier est enregistrée (`isSpikeWorkItemReviewed` : SPIKE, `reviewed_commit`, revue du chantier ou chantier à tranche unique), et jamais quand la base est `HEAD`.
- OD7 (commentaires de tête de `reviewFacts` et `testFilesChangedSince` muets sur le filtre) : corrigé.

## 2026-12-02 : tranche 3, pas de question TDD pour un SPIKE
- Contexte : le template `spec-spike.md` porte `tdd: no` (AC-11).
- Écarté : poser quand même la question à `/atelier:new`, parce que la spec (§4) dit le contraire.
- Conséquence : le skill dit seulement que `tdd: yes` reste possible (`atelier set-tdd yes`, process complet).

## 2026-12-02 : tranche 3, test de RD14 en tranche unique
- Contexte : RD14 (revue 1 de la tranche 2) vise la branche `single` d'`isSpikeWorkItemReviewed`.
- Écarté : un en-tête sans `slice`, parce qu'avec `reviewed_commit` le chantier passe pour `legacy` et la branche visée n'est pas exercée.
- Conséquence : le test pose `slice: '1'` sans `plan.md` ; ajouté en fin de `close-spike.test.mjs` (tranche « TDD : non », aucune ligne figée modifiée).

## 2026-12-02 : tranche 3, ordre `close-check` puis bilan pour un SPIKE
- Contexte : `/atelier:close` lance `close-check` avant le bilan pour connaître le diff à retirer, or `close-check` signale aussi le bilan absent.
- Conséquence : le skill dit d'ignorer à ce stade les problèmes de bilan et de vérifier que la livraison n'est plus reprochée.

## 2026-12-03 : tranche 3, retrait du code d'un SPIKE par `git restore` (revue 1, RD16)
- Contexte : la spec (§4, SD5) cite `git checkout <base> --` pour les fichiers modifiés et `git rm` pour les ajoutés ; elle oublie les fichiers supprimés, et le message de `close-check` ne dit pas l'état de chaque fichier.
- Écarté : classer les fichiers par `git diff --name-status` puis deux commandes, parce qu'une seule commande couvre les trois cas sans classement.
- Conséquence : `/atelier:close` donne `git restore --source=<base> --staged --worktree -- <fichiers>` (vérifié sur fichiers ajoutés, modifiés et supprimés) ; détail d'exécution, sans amendement de la spec.

## 2026-12-03 : tranche 4, section dédiée à la clôture d'un SPIKE sur le site
- Contexte : `site/cycle/cloture.md` a un §1 « Préalable : une revue à jour » ; le retrait du code d'un SPIKE est une étape à part, avant le bilan.
- Écarté : des ajouts dispersés dans le §1 et le §4, parce que les étapes du retrait (revue d'abord en TDD, diff net, `git restore`, autres fichiers en suite, relance de `close-check`) se lisent dans l'ordre.
- Conséquence : section « Clôture d'un SPIKE » entre le §1 et le §2, ciblée par `fondations/types.md` (ancre `#cloture-d-un-spike`, vérifiée au build) ; `cycle/implementation.md` et la ligne `/atelier:build` de `reference/commandes.md`, exactes, ne changent pas. Version montée à 0.18.1 dans cette tranche (une montée après la revue la périmerait).
