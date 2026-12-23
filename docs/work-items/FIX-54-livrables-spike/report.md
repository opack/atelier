# Bilan : FIX-54 Livrables d'un SPIKE perdus faute de fusion

## 1. Résumé
Un SPIKE se fusionne toujours et ne fusionne que ses documents (spec, bilan, `decisions.md`, ADR) : son code et ses tests sont retirés par un commit avant le bilan. `atelier close-check` porte la règle sur le diff net depuis la base du SPIKE, refuse une clôture hors de sa propre branche, et ne périme pas la revue d'un SPIKE en TDD quand le retrait ramène code et tests figés à la base. Template `spec-spike.md` en `tdd: no`, skills et site corrigés. Version 0.18.1.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : code du diff net refusé, nommé comme code à retirer | livré | `test/close-spike.test.mjs` « refuse le code et les tests du diff net, package.json compris… [FIX-54 AC-1] » ; « un SPIKE en TDD refusé pour du code à retirer renvoie vers /atelier:close… (OD5) [FIX-54 AC-1] » |
| AC-2 : code retiré, ADR en sous-dossier du dossier des ADR : accepté | livré | `test/close-spike.test.mjs` « accepte un SPIKE dont le code a été retiré par un commit… [FIX-54 AC-2] » |
| AC-3 : fichier hors code désigné comme suite | livré | `test/close-spike.test.mjs` « refuse un fichier hors code hors du chantier et des ADR… [FIX-54 AC-3] » |
| AC-4 : fusion de la branche par défaut sans fichiers signalés | livré | `test/close-spike.test.mjs` « ne signale pas les fichiers apportés par une fusion… [FIX-54 AC-4] » |
| AC-5 : enfant d'un EPIC à branche d'intégration, base = cette branche | livré | `test/close-spike.test.mjs` « compare un SPIKE enfant d'un EPIC à branche d'intégration… [FIX-54 AC-5] » |
| AC-6 : base introuvable ou branche d'intégration divergée : refus | livré | `test/close-spike.test.mjs` « refuse avec un message sur la base… [FIX-54 AC-6] » |
| AC-7 : branche partagée avec un autre chantier : refus | livré | `test/close-spike.test.mjs` « refuse la clôture sur une branche que déclare aussi un autre chantier… [FIX-54 AC-7] » |
| AC-8 : retrait après la revue sans péremption ni test figé signalé | livré | `test/close-spike.test.mjs` « ne périme pas la revue, ne signale aucun test figé et ne bloque pas le hook… [FIX-54 AC-8] » ; même règle en tranche unique (RD14) |
| AC-9 : modification autre qu'un retour à la base : revue périmée, test signalé | livré | `test/close-spike.test.mjs` « périme la revue et signale le test figé… [FIX-54 AC-9] » ; « signale un test figé supprimé… tant que la revue du chantier n'est pas enregistrée (OB1) [FIX-54 AC-9] » |
| AC-10 : un FEAT (ou FIX) garde la règle actuelle | livré | `test/close-spike.test.mjs` « ne s'applique pas à un FEAT ni à un FIX revus… [FIX-54 AC-10] » ; « périme la revue d'un FEAT dont le code est ramené à la base… [FIX-54 AC-10] » |
| AC-11 : `spec-spike` en `tdd: no` | livré | `test/spec.test.mjs` « le template spec-spike porte tdd: no dans son en-tête [FIX-54 AC-11] » |
| AC-12 : site, template, skills et commentaires à jour | livré | vérifié en revue (tranches 3 et 4, revues du chantier) : `site/fondations/types.md`, `site/cycle/cloture.md` (section « Clôture d'un SPIKE »), `site/cycle/revue.md`, `site/cycle/intention.md`, `site/guide/vue-ensemble.md`, `site/reference/commandes.md`, `site/reference/glossaire.md`, `templates/spec-spike.md`, skills `new`, `close`, `review`, `build`, `lib/close.mjs` |
| AC-13 : SPIKE hors de la branche de son `branch:` : refus | livré | `test/close-spike.test.mjs` « refuse la clôture d'un SPIKE hors de la branche que déclare son branch: [FIX-54 AC-13] » ; « refuse un SPIKE sans commit propre… (OD1) [FIX-54 AC-13] » |

Écarts :
- AC-13 et le classement « code = tout fichier hors des chemins non-code » ajoutés par amendement (24810c5) à la conception.
- Tests existants adaptés au-delà de SD2 : `follow-ups-checks.test.mjs` clôt aussi un SPIKE avec du code, il reçoit un commit de retrait (RD6).
- Retrait par `git restore --source=<base> --staged --worktree` au lieu de `git checkout` + `git rm` cités par la spec (RD16) : couvre aussi les fichiers supprimés ; détail d'exécution, sans amendement.

**Cause réelle** : confirmée. La règle « jamais fusionné » confondait le code et le chantier, et rien dans l'outil ne la portait : `closeProblems` ignorait le contenu du diff d'un SPIKE et `/atelier:close` proposait sa PR sans exception. **Autres endroits du schéma** (une règle écrite dans la doc et absente de l'outil) : aucun autre trouvé pendant le chantier ; l'EPIC sans branche d'intégration, autre chantier sans code livré, a déjà sa garde (pas de revue, enfants clos dans la branche).

## 3. Choix techniques
- Base du SPIKE = merge-base avec `baseRefOf` (branche par défaut distante ou branche d'intégration de l'EPIC le plus proche), recalculée à chaque appel ; diff **net** (`--no-renames`), donc insensible aux fusions de la base.
- Calcul git dans `lib/cli/integration.mjs` (`netDiffOf`), règle pure dans `lib/close.mjs` (`spikeDeliveryProblems`), seul juge : le diff est toujours calculé, même hors de la bonne branche (RD1).
- Dossier des ADR lu à un seul endroit (`spikeDeliveryOf`) dans la configuration.
- Un SPIKE se clôt sur la branche de son `branch:` et nul autre chantier, clos compris, ne la déclare ; sans commit propre (`atHead`), refus (OD1).
- Retrait après la revue : un fichier absent du diff net est « ramené à la base » ; filtre réservé au SPIKE dont la revue du chantier est enregistrée (`isSpikeWorkItemReviewed`, OB1), jamais quand la base est `HEAD`, et comparé à `HEAD`, pas à la copie de travail.
- Un SPIKE refusé seulement pour sa livraison est renvoyé vers `/atelier:close`, pas vers `/atelier:review` (OD5).

## 4. Éléments de code principaux
- `plugins/atelier/lib/close.mjs` : `isSpike`, `spikeDeliveryProblems` (classement code et tests / autres fichiers, refus de branche et de base), `isSpikeWorkItemReviewed`, `withoutRevertedToBase`. À lire en premier.
- `plugins/atelier/lib/cli/integration.mjs` : `netDiffOf` (base, fichiers, `atHead` ou erreur), `withoutSpikeRevertedFiles` (enveloppe git du filtre).
- `plugins/atelier/lib/cli/close.mjs` : `spikeDeliveryOf` (collecte : diff net, branche courante, `branch:` des autres chantiers, dossier des ADR), message de suite de `close-check`.
- `plugins/atelier/lib/cli/review.mjs` (`reviewFacts`) et `plugins/atelier/lib/cli/tdd.mjs` (`testFilesChangedSince`) : filtre du retrait, hérité par `status`, `tests-changed`, `set-reviewed` et le Stop hook.
- `plugins/atelier/skills/close/SKILL.md` §1 « SPIKE » et `site/cycle/cloture.md` « Clôture d'un SPIKE » : la procédure de retrait.

## 5. Pistes écartées
- Garder le code d'un SPIKE (étiquette git, branche d'archive) : le bilan se suffit, un extrait utile y est recopié (Didier).
- Reprendre `reviewCodeFiles` pour classer les fichiers : `.claude/**` y compte comme du code, alors qu'il mérite une suite.
- Ne compter que les chantiers ouverts pour la branche partagée : un chantier clos a aussi du travail dans le diff.
- Comparer chaque fichier à la base par un `git diff` par fichier : `netDiffOf` répond en un appel.
- `git checkout` + `git rm` pour le retrait : oublie les fichiers supprimés (RD16).
- Renvoyer vers `/atelier:close` pour tout refus d'un SPIKE : faux quand la revue est aussi périmée.
- Garde et branche partagée en deux tranches : la seconde aurait été minuscule.

## 6. Dette assumée
- Dossiers comparés par simple préfixe (`/` final, `./`, casse) : aucun cas réel (OD2).
- Tests de libellé lexicaux (OD4).
- Une restauration non commitée d'un test figé reste signalée par le Stop hook et `tests-changed` : le retrait se commite dans la même étape.
- SPIKE sans `branch:` déclaré : seul le contrôle de branche partagée (AC-7) s'applique.
- Selon le mode de fusion de la PR, le code d'exploration reste atteignable dans l'historique (commit de fusion) ou disparaît (squash) : seul l'arbre compte.
- Hors périmètre : SPIKE abandonné (SD8), message de garde très long (SD6).

## 7. Suites
- F1 : mettre en commun le helper `hookGate` de `test/close-spike.test.mjs` dans `test/helpers.mjs` à la prochaine réouverture de ces tests (RD13).
- F2 : `TDD_RECOMMENDATION` (`lib/spec.mjs`) n'est plus utilisé nulle part : le supprimer (code mort antérieur au chantier, RD17).
- F3 : étendre le filtre du retrait après revue à un SPIKE sans TDD dont la revue est enregistrée : `isSpikeWorkItemReviewed` exclut aujourd'hui le modèle sans TDD (RD24).
- F4 : FEAT-53, s'il est fusionné après ce chantier, lit le dossier des ADR dans la clé `adrDir` à l'endroit unique (`spikeDeliveryOf`, `lib/cli/close.mjs`) et adapte `test/close-spike.test.mjs` (ADR configuré par `decisionsDir`).

## 8. Verdict de revue
Tranche 1 : revues 1 à 3 (1026832, e68029b, 1df0037), RD1 à RD9. Tranche 2 : revues 1 et 2 (3c38ae0, 12caf93), RD10 à RD14. Tranche 3 : revues 1 et 2 (06123bb, 8f7b434), RD15 à RD17. Tranche 4 : revues 1 à 4 (cb0d9ab, 740d1b7, cacd243, 56fb1f8), RD18 à RD23. Chantier : revues 1 à 5 (ea15bfb, e4b0407, 7c7d923, 2d1391e, f8d1cdb), RD24 à RD29 ; dernière revue sans point. Aucun bloquant sur tout le chantier.

| Point | Traitement |
|---|---|
| RD1. Règle « SPIKE sur sa propre branche » écrite deux fois | corrigé (de5df24) |
| RD2. Hash de la base tronqué dans la couche E/S | corrigé (de5df24) |
| RD3. Tête détachée mal décrite dans decisions.md | corrigé (0c9d99f) |
| RD4. `isReviewExempt` recalcule le type SPIKE | corrigé (de5df24) |
| RD5. Commentaires trop longs ou imprécis | corrigé (de5df24) |
| RD6. Plan et décisions décalés du code | corrigé (0c9d99f) |
| RD7. « À retirer » inadapté à un fichier modifié ou supprimé | corrigé (de5df24) |
| RD8. Titre d'une décision démenti par RD1 | corrigé (136cd7e) |
| RD9. Hash de la base répété dans le message | corrigé (9529014) |
| RD10. `status` dit « aucun code commité » après le retrait | corrigé (d427ae6) |
| RD11. `plan.md` décalé du code livré | corrigé (03cea65) |
| RD12. En-tête de `lib/cli/integration.mjs` | corrigé (d427ae6) |
| RD13. `hookGate` dupliqué, second `import` de `helpers.mjs` | reporté (suite F1) ; second `import` voulu (ligne figée) |
| RD14. SPIKE en TDD à tranche unique non testé | corrigé (0d25cad), reporté de la tranche 2 |
| RD15. « close-check pas avant » contredit par le bloc SPIKE | corrigé (85be4c8) |
| RD16. Retrait : fichiers supprimés oubliés | corrigé (85be4c8) |
| RD17. Commentaires imprécis, `TDD_RECOMMENDATION` | corrigé (85be4c8) ; code mort en suite F2 |
| RD18. Site : question TDD toujours posée | corrigé (278d54a) |
| RD19. Site : retrait d'un SPIKE revu sans péremption non dit | corrigé (278d54a) |
| RD20. Clôture d'un SPIKE imprécise sur le site | corrigé (278d54a) |
| RD21. SPIKE sans TDD renvoyé vers `/atelier:review` | corrigé (278d54a) |
| RD22. Exception du retrait : retrait commité | corrigé (38e5fce) |
| RD23. « Un retrait pas encore commité compte » inexact | corrigé (ed632be) |
| RD24. « SPIKE revu » au lieu de « SPIKE en TDD revu » | corrigé (e3bd284, f03dba1) ; extension du filtre en suite F3 |
| RD25. Suite d'un autre chantier fermée sur la branche d'un SPIKE | corrigé (e3bd284) |
| RD26. Consigne sur une base en retard non livrée | corrigé (e3bd284) |
| RD27. Base en retard, dépendance fusionnée par squash | corrigé (f03dba1) |
| RD28. Base en retard, branche d'intégration de l'EPIC | corrigé (2640446) |
| RD29. Où la dépendance doit être fusionnée | corrigé (6941e1c) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-03
