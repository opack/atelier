# Décisions : FEAT-109 Rendre les relectures obligatoires

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : chaque relecture prescrite est exigée par la commande qui clôt l'étape
- Contexte : la spec de FEAT-89 a été signée sans relecture ; aucune relecture par un sous-agent n'est vérifiée par la CLI (Didier).
- Écarté : un EPIC, parce qu'un seul mécanisme (trace, enregistrement, contrôle) sert toutes les étapes.
- Conséquence : `sign`, `freeze-tests`, `set-reviewed` et `adr accept` refusent sans trace de l'étape en cours.
- Portée : projet, ADR 0035

## 2026-12-09 : la trace prouve au moins un passage du relecteur, pas plus
- Contexte : Didier vise l'oubli, pas la triche.
- Écarté : preuve du traitement des points ou archive de la relecture, parce que la relecture de spec n'est pas archivée (décision du 2026-11-28) et que l'oubli n'en demande pas tant.
- Conséquence : une relecture de spec sur une version antérieure du brouillon suffit ; pour les tranches, un passage dans la tranche en cours.

## 2026-12-09 : test-reviewer relit les tests dans tous les niveaux de supervision
- Contexte : en `full`, la relecture de l'utilisateur ne se prouve pas.
- Écarté : garder l'utilisateur seul relecteur en `full`, parce que le mode le plus exigeant donnerait moins de garanties que `light`.
- Conséquence : en `full`, la relecture de l'utilisateur s'ajoute à celle de `test-reviewer`.

## 2026-12-09 : la trace s'enregistre par une commande de la CLI, pas par un hook
- Contexte : dans les fils de Projet, le plugin n'est pas chargé et ses hooks ne tournent pas.
- Écarté : un hook `SubagentStop`, parce qu'il n'écrirait jamais de trace dans les fils, où toutes les commandes gardées seraient refusées ; hook plus commande en secours, parce que deux mécanismes à coder pour une garantie à peine meilleure contre l'oubli.
- Conséquence : la skill lance la commande d'enregistrement juste après chaque passage du relecteur.

## 2026-12-09 : l'ADR 0036 remplace l'ADR 0019 pour le relecteur de tests (relecture de spec, SB1)
- Contexte : l'ADR 0019 réserve en `full` la relecture des tests à l'utilisateur seul, sans trace du relecteur ; la spec lance `test-reviewer` à tous les niveaux avec une trace.
- Écarté : ne rien changer en `full`, parce que le niveau le plus exigeant serait le seul sans preuve de relecture des tests.
- Conséquence : en `full`, les corrections directes de `test-reviewer` sont soumises à l'utilisateur, qui relit ensuite les tests.
- Portée : projet, ADR 0036

## 2026-12-09 : la trace vit dans l'en-tête de la spec, effacée par les commandes quand elle devient sans objet (relecture de spec, SD2, SD3, SD5)
- Contexte : une date au jour près ne dit pas si une relecture suit une réouverture du même jour ; l'empreinte de la spec n'avait aucun rôle ; la trace d'un ADR n'avait pas de place.
- Écarté : comparer des dates, parce que fragile ; ranger la trace d'un ADR dans l'ADR (figé une fois accepté) ou dans `decisions.md` (contraire à l'ADR 0003).
- Conséquence : `reopen-tests` et le passage de tranche effacent les traces ; les commandes gardées vérifient seulement leur présence ; l'empreinte est retirée.

## 2026-12-10 : une revue du chantier périmée exige une nouvelle section postérieure au commit revu (relecture de spec, SD12)
- Contexte : une section « chantier » existe dès la première revue du chantier ; du code commité ensuite se réenregistrerait sans nouveau passage du reviewer.
- Écarté : documenter la limite, parce que la rigueur est le but du chantier et que la correction coûte une vingtaine de lignes.
- Conséquence : `set-reviewed` exige une section dont le commit revu est postérieur au `reviewed_commit` déjà enregistré (AC-22) ; `reopen-tests` efface aussi la trace du surapprentissage (SD11) ; les titres sans portée des chantiers en cours se renomment à la main (SD10).

## 2026-12-10 : choix du plan (proposition du planner, validée par Didier)
- Contexte : questions laissées au plan et manques relevés par le planner.
- Commande `atelier record-review <relecteur> [--adr NNNN]`, quatre champs d'en-tête (`spec_reviewed_at`, `tests_reviewed_at`, `overfit_checked_at`, `adrs_reviewed`). Écarté : un champ composé unique, plus lourd à protéger et à effacer.
- Titres de `review.md` lus avec tolérance : `Revue[ N] : <portée>[ : <date>]`. Écarté : une forme stricte, qui casserait des tests existants sans gain.
- `adr accept --check` n'exige pas la trace (la skill le lance avant la relecture) ; seule l'acceptation réelle l'exige.
- Tranche 2 (migration des tests existants) et tranche 10 (skills, site, version) en « TDD : non ».

## 2026-12-10 : tranche 1, choix d'implémentation (implementer)
- Contexte : build de la tranche 1 (`record-review`, garde des champs de trace, `reviewTraces`).
- Domaine à part `lib/review-traces.mjs` et `lib/cli/review-traces.mjs`. Écarté : l'ajout à `review.mjs`, qui porte la revue de `review.md`, pas les traces.
- `record-review` lit le chantier par `activeWorkItem` et sort en code 2 sans chantier actif. Écarté : `requireActiveWorkItem`, qui sort en code 1 alors qu'AC-4 exige 2.
- `adrs_reviewed` : numéros séparés par « , », sans doublon. `--adr` n'est accepté qu'avec `spec-critic`, brouillon ou spec signée, pour un fichier `NNNN-*.md` à la racine du dossier `adr` du chantier.
- Noms des quatre champs en dur dans `lib/review-traces.mjs`, comme les autres champs de `COMMAND_SPEC_FIELDS` : ni termes de `VOCABULARY` ni noms de `FIXED_NAMES`.

## 2026-12-10 : tranche 1, points de surapprentissage OB1, OD1, OD2 corrigés (accord Didier)
- OB1 : `test-reviewer` était accepté sur une spec en brouillon `tdd: yes` (`testDrivenPhase` ignore le statut), ce qui aurait laissé passer le gel de la tranche 4 sans vraie relecture. `test-reviewer` et `overfit-checker` exigent désormais une spec signée.
- OD1 : `overfit-checker` accepté sur une spec close, réglé par la même condition.
- OD2 : le refus de la garde sur un champ de trace renvoie aussi vers `atelier record-review <relecteur>`.
- Test trop faible : aucun test d'AC-4 ne couvre un brouillon. Écarté : rouvrir les tests de la tranche 1. Conséquence : le cas « record-review test-reviewer sur un brouillon refusé » s'ajoute aux tests de la tranche 4.

## 2026-12-10 : tranche 2, migration des tests existants (accord Didier)
- Contexte : les gardes des tranches 3 à 8 casseraient les tests qui lancent `sign`, `freeze-tests`, `set-reviewed` et `adr accept` sans trace ni section de revue à portée.
- Méthode : des gardes temporaires imitant les refus de T3 à T8 ont été posées dans `lib/`, d'abord après puis avant les refus existants (66 tests, plus 23 tests de refus qui auraient échoué pour une autre raison), puis retirées ; tous passent avec et sans elles. Aucune assertion changée.
- Helpers `tracedSlice`, `writeReview` (sections numérotées par portée, HEAD réel comme commit revu) et `reviewedAdrRepository`. Écarté : ajouter les traces par défaut à `implementedSlice` et `adrRepository`, parce que les tests de la tranche 1 vérifient l'absence de trace.
- Écarté : renommer en « tranche 2 » la section du test du point reporté (scénario changé) ; une section vide de la tranche 2 s'ajoute à la section d'origine. Écarté : un `commit-docs` à échec toléré dans le parcours compagnon (masquerait une panne).
- Conséquence : en tranche 4, l'étape `review 2` du parcours compagnon doit commiter la trace du surapprentissage (`commit-docs`) une fois que `set-reviewed` l'efface, sinon `set-reviewed` refuse une spec non commitée.

## 2026-12-10 : revue 1 de la tranche 2 (accord Didier)
- RD5, RD6 : fixtures de prochaine étape (tranche 9) et cas « propre » du test pur de `setReviewedRefusal` (tranches 5 et 6) migrés à leur tour : trace de surapprentissage et section de revue « chantier » ajoutées, assertions inchangées.
- RD7 : la trace `tests_reviewed_at` retirée de la fixture de tranche sans TDD (état impossible). Conséquence pour la tranche 4 : dans `freeze-tests`, le refus « tranche sans TDD » passe avant la garde de la trace de relecture des tests.
- RD8 : le parcours compagnon (`companion-flow`, étape `review 2`) reste tel quel ; la tranche 4 rouvrira ce test pour y ajouter le `commit-docs` de la trace, une fois que `set-reviewed` l'efface.

## 2026-12-10 : tranche 3, choix d'implémentation (implementer)
- Contexte : build de la tranche 3 (`sign` exige la trace `spec_reviewed_at`).
- Fonction pure `signTraceRefusal` dans `lib/review-traces.mjs`, appelée par `commandSign`. Écarté : `lib/spec.mjs`, parce que la règle porte sur les traces de relecture.
- La trace est vérifiée après le refus « déjà signée » et après les lacunes de contenu : spec-critic ne se demande qu'une fois la spec complète. Écarté : vérifier la trace en premier, qui ferait relire un brouillon encore à retoucher.
- Seule la présence d'une trace non vide compte : ni date, ni type, ni débrayage.
- Vérification du surapprentissage : aucun point.

## 2026-12-10 : tranche 4, écriture des tests (accord Didier)
- Rangement des tests du domaine des traces : un fichier par commande gardée, `review-traces-<commande>.test.mjs` (`-sign`, `-freeze` ; à venir pour `set-reviewed` et `adr accept`), `review-traces.test.mjs` gardant `record-review` et `reviewTraces`. Un test d'une autre commande qui vérifie l'absence de garde va dans le fichier de cette commande : le bloc `close-check` d'AC-17 déplacé tel quel dans `close.test.mjs` (RD12). Écarté : un seul fichier `review-traces.test.mjs`, qui dépasserait 400 lignes.
- `review-traces-freeze.test.mjs` couvre aussi l'effacement par `set-reviewed` et `reopen-tests` (AC-7, AC-8) : ce qu'il vérifie, c'est le gel qui suit.
- Engagement RD8 tenu : tests rouverts (ead1c45) pour ajouter dans `companion-flow` (étape `review 2`) le `commit-docs` de la trace du surapprentissage, que `set-reviewed` efface désormais ; vérifié avec une implémentation simulée puis retirée.
- Cas promis en tranche 1 ajouté : `record-review test-reviewer` refusé sur un brouillon en TDD (AC-4), qui passe déjà depuis OB1.

## 2026-12-10 : tranche 4, choix d'implémentation (implementer, accord Didier)
- Fonction pure `freezeTraceRefusal` dans `lib/review-traces.mjs`, appelée par `commandFreezeTests` après le refus de phase (dont « sans TDD », engagement RD7) et avant les contrôles git : aucun `git` de plus pour un refus.
- Seule la présence d'une trace non vide compte : ni supervision ni débrayage, comme pour `signTraceRefusal`.
- Effacement par valeurs vides (`ERASED_TEST_TRACES`), comme `tests_commit: ''`, dans les deux branches de `setReviewedUpdate` et dans `reopen-tests`. Écarté : supprimer les clés de l'en-tête, mécanisme absent du code.
- Vérification du surapprentissage : aucun point. Information reportée à la tranche 9 : tirer les noms de `ERASED_TEST_TRACES` de `REVIEWER_FIELDS` avec l'unification du prédicat de trace. Rappel pour la tranche 10 : `write-tests` commite la trace avant le commit des tests.

## 2026-12-10 : tranche 4, revue (accord Didier)
- RD13 reporté à la tranche 10 : retirer de `review-traces-sign.test.mjs` les imports inutiles (`git`, `headOf`, `writeReview`, `commitFiles`, `makeSlicedRepository`) laissés par le déplacement du bloc `close-check`. Écarté : rouvrir les tests figés de la tranche 4 pour une ligne cosmétique.

## 2026-12-10 : tranche 5, écriture des tests (accord Didier)
- Tests dans `review-traces-set-reviewed.test.mjs` (découpage `review-traces-<commande>`).
- Un chantier TDD à tranche unique exige la trace du surapprentissage (AC-9 : « tranche en TDD ») ; la dispense d'AC-10 pour « la revue du chantier » vise la revue qui suit la dernière tranche d'un chantier en tranches.
- La garde suit le TDD effectif de la tranche (`slice_tdd` prime sur `tdd`) : une tranche « TDD : oui » d'un chantier `tdd: no` exige la trace, une tranche unique « TDD : non » d'un chantier TDD ne l'exige pas ; AC-10 se lit « chantier sans aucune tranche en TDD » (décision du test-reviewer, recommandée et acceptée). Écarté : une garde fondée sur le `tdd` du chantier.
- Test « trace vide » renommé « trace du surapprentissage vide » : à l'étiquette près homonyme du test d'AC-6, `new-tests` le confondait avec lui.
- Garde simulée puis retirée (TDD effectif, hors revue du chantier, après les refus « pas figés » et « tests changés ») : les 11 tests et toute la suite passent.

## 2026-12-10 : tranche 5, choix d'implémentation (implementer, accord Didier)
- Contrat du refus : fragment, comme `freezeTraceRefusal`, le préfixe « Revue non enregistrée : » étant commun à tous les refus de `set-reviewed`. Écarté : le message complet de `signTraceRefusal`, justifié seulement par l'absence de préfixe commun dans `sign`.
- Fonction pure `reviewTraceRefusal(workItem, testDriven)` dans `lib/review-traces.mjs`, appelée par `setReviewedRefusal` juste après les refus « tests pas figés » et « tests changés », avant `slice_base` et « tranche vide » ; elle reçoit le TDD effectif déjà calculé par `commandSetReviewed` : aucun `git` de plus. Écarté : une garde dans `lib/cli/review.mjs`, qui sortirait la règle du code pur.
- La dispense de la revue du chantier est lue dans la fonction (`sliceState(...).slice === 'chantier'`) ; seule la présence d'une trace non vide compte, ni supervision ni débrayage.
- Vérification du surapprentissage : aucun point bloquant. OD3 (aucun test unitaire de `reviewTraceRefusal`) reporté à la tranche 9 : tester ensemble les trois refus de trace (`signTraceRefusal`, `freezeTraceRefusal`, `reviewTraceRefusal`) avec l'unification du prédicat. Écarté : rouvrir les tests figés de la tranche 5. Information : la valeur par défaut `testDriven = false` de `setReviewedRefusal` couperait la garde si un futur appelant oubliait le paramètre ; l'unique appelant le passe.

## 2026-12-10 : tranche 6, écriture des tests (accord Didier)
- Tests dans `review-sections.test.mjs` (domaine : sections de `review.md` par portée), 26 tests ; test-reviewer passé avant Didier, trace enregistrée (0f054a4).
- Portée en cours : `tranche N` pendant la tranche N, `chantier` pour la revue du chantier et un chantier à tranche unique, `ensemble` pour la revue d'ensemble d'un EPIC à branche d'intégration ; aucune autre portée ne compte (une section `chantier` ne vaut pas pour un EPIC, `ensemble` ne vaut pas hors EPIC, `tranche 1` ne vaut pas pour une tranche unique, `tranche 12` ne vaut pas pour la tranche 2).
- La garde vaut avec ou sans TDD, et se place après les refus « tests pas figés » et « tests changés » (tests d'ordre).
- Le message d'un titre mal formé cite le titre et la forme attendue, mot pour mot `## Revue N : <portée> : <date>` ; `## Revue : tranche 2` (sans numéro ni date) est lu, les autres titres de niveau 2 sont ignorés.
- Test-reviewer : trois ajouts (refus hors TDD, ordre après « tests changés », `ensemble` hors EPIC) et la citation du titre vérifiée hors de la forme attendue (option A ; écartés : changer le titre `Revue`, ne rien faire).
- Laissé au build, à consigner : `## Revues …` ou `## Revue de code` (mal formé ou ignoré), un titre dans un commentaire HTML ou un bloc de code, une date mal formée.
- Garde simulée puis retirée : les 26 tests et toute la suite passent (hors test d'architecture du vocabulaire, attendu pour le simulacre écrit en dur).

## 2026-12-10 : tranche 6, implémentation (accord Didier)
- Module `lib/review-sections.mjs`, domaine du fichier de tests `review-sections.test.mjs` (écarté : `review-points.mjs`, qui porte les points partagés avec `close-check` ; la spec §4 citait `review-points.mjs`, le rangement suit CLAUDE.md : un domaine par fichier de tests).
- Titres relus par `parseReviewPoints`, donc par `visibleLines` : un titre dans un commentaire HTML ou un bloc de code est ignoré (écarté : un second parseur de titres).
- Grammaire tolérante : `Revue[ N] : <portée>[ : <date>]`, espaces libres autour de « : », numéros à partir de 1, casse exacte ; « tranche 12 » ne vaut pas pour la tranche 2.
- Seul un titre de niveau 2 dont le premier mot est exactement « Revue » est lu : `## Revues …` et `## revue …` sont ignorés, `## Revue de code` est refusé comme mal formé.
- Une date doit être une vraie date AAAA-MM-JJ, sinon le titre est mal formé ; `isRealDate` déplacé tel quel de `follow-ups.mjs` dans `common.mjs` (écarté : une seconde fonction de date).
- Portée en cours : `ensemble` pour un EPIC à branche d'intégration, `tranche N` pendant la tranche N, `chantier` dans tous les autres cas (revue du chantier, tranche unique, SPIKE sans TDD, EPIC sans branche d'intégration).
- Ordre : la garde passe après « tranche vide », juste avant le contrôle des points (écarté : juste après la trace overfit, qui exigerait une section pour une tranche encore vide). Les titres mal formés sont refusés avant la section manquante.
- `VOCABULARY.review.heading` et `VOCABULARY.review.scopes` ajoutés ; « chantier » entrant dans `VOCABULARY`, le test d'architecture refuse le littéral : remplacé par `WORK_ITEM_REVIEW` (`slices.mjs`) dans 9 modules, sans changement de comportement (écartés : la portée en dur, deux termes pour une même valeur).
- OD4 (un commentaire ou un bloc de code non fermé masque la section, et le refus renvoie à tort vers `reviewer`) : reporté aux tests de la tranche 7 (même domaine), détection par `hasUnclosedComment` / `hasUnclosedCodeBlock`.
- OD5 (les choix ci-dessus ne sont protégés par aucun test) : consignés ici ; la tranche 7 ajoute au moins le cas « titre dans un commentaire ou un bloc de code ».
- OD6 (`WORK_ITEM_REVIEW` lie la valeur d'en-tête `slice: chantier` au terme du vocabulaire) : aucun changement ; le chantier qui rendra la langue des documents réglable devra séparer les deux valeurs.

## 2026-12-10 : tranche 7, écriture des tests (accord Didier)
- Tests d'AC-22 dans `review-sections-stale.test.mjs` (sous-domaine : revue périmée), cas compagnon dans `review-companion.test.mjs`, OD4 et OD5 à la suite de `review-sections.test.mjs` (étiquettes AC-11 et AC-14, critères de la tranche 6).
- `head` au premier niveau de `status --json`, à côté de `branch` : hash complet du HEAD du dépôt du code (du projet en compagnon), donné dans tous les états.
- Test-reviewer, D1 (amendement) : « postérieur » = HEAD ou un de ses ancêtres, sans être le `reviewed_commit` ni un de ses ancêtres ; contrôle seulement si HEAD diffère du `reviewed_commit`. Écarté : « descend du `reviewed_commit` », qui bloquait pour toujours `set-reviewed` après un amendement seul en compagnon (HEAD du projet inchangé) ou un rebase.
- D2 (amendement) : la règle vaut aussi pour la revue d'ensemble d'un EPIC à branche d'intégration. Écarté : la limiter à « chantier », qui laissait une revue d'ensemble périmée se réenregistrer.
- D3 : `head` vérifié aussi pendant une tranche et avant la première revue du chantier.
- D4 (amendement) : seul un hash (complet ou abrégé) compte comme commit revu ; `HEAD` ou un nom de branche, qui se résolvent toujours au HEAD, ne comptent pas.
- D5 (amendement) : le refus cite le `reviewed_commit` enregistré et `atelier status --json`, pour ne pas se confondre avec le refus d'AC-11 (« aucune section »).
- Un commit postérieur qui n'est pas HEAD compte (les commits de correction suivent la revue) ; un hash abrégé compte (la skill `review` écrit aujourd'hui `git rev-parse --short HEAD`, la tranche 10 lui fera écrire `head`).
- OD4 : un commentaire HTML ou un bloc de code non refermé dans `review.md` est refusé où qu'il soit, avec les libellés de `lib/follow-ups.mjs`, sans renvoyer vers `reviewer`.

## 2026-12-11 : tranche 7, implémentation (accord Didier)
- Réouverture des tests (e0e6d76, regel a41f4c7) : le test « précède le reviewed_commit ou n’en descend pas » lançait `git switch` avec un review.md non commité et plantait dans sa mise en place ; la création de la branche `side` passe avant l’écriture de review.md, assertions inchangées (test-reviewer : aucun point).
- Refus d’AC-22 dans `setReviewedRefusal` (paramètre `laterSection`, après le refus de section manquante, avant les points), la logique pure dans `lib/review-sections.mjs` (`laterSectionCandidates`, `anyCandidateIn`, `noLaterSectionRefusal`), git dans `lib/cli/review.mjs` (écarté : le contrôle dans `reviewSectionRefusal`, qui deviendrait dépendant de git).
- Contrôle seulement en portée `chantier` ou `ensemble`, avec un `reviewed_commit` différent de HEAD ; aucun git sinon.
- Commit revu d’une section lu par `parseReviewPoints` (champ `commit`), terme `VOCABULARY.review.reviewedCommit` (écarté : un second parseur de review.md).
- `head` calculé seulement pour `status --json` (ni bandeau ni texte, pour ne pas ajouter de git au bandeau) ; présent aussi dans l’état « problème de compagnon ».
- OD4 : libellés « commentaire HTML / bloc de code non refermé » factorisés dans `unclosedBlockProblems` (`common.mjs`), partagés avec le bilan (écarté : les dupliquer).
- Overfit-checker, aucun bloquant ; OD7 à OD10 corrigés (accord Didier) :
  - OD7 (plus de git que le §6) et OD8 (une erreur git sur une section annulait les autres) : HEAD lu une fois dans `commandSetReviewed` ; un seul `git rev-list <reviewed_commit>..HEAD` (`git rev-list HEAD` si le `reviewed_commit` a disparu), un candidat compte s’il est égal ou préfixe d’une ligne ; une erreur git vaut « pas de section postérieure » (écarté : résoudre chaque section, qui laissait passer une branche au nom hexadécimal, contraire à D4).
  - OD9 : le hash est lu en tête de la valeur de `- Commit revu :`, accents graves tolérés (cas réel : `3dd4188, corrections f1edfac`) ; une valeur qui ne commence pas par un hash donne `commit: null`.
  - OD10 : commentaire de `commandSetReviewed` remis à sa place.
  - Limite acceptée : un hash abrégé de 4 caractères peut, par hasard, préfixer un commit postérieur ; un nom de branche tout hexadécimal se lit comme un hash mais ne compte que s’il préfixe un vrai commit postérieur.

## 2026-12-11 : tranche 7, revue 1 (accord Didier)
- RD17 et RD18 corrigés (fd44297) : `head` calculé seulement avec `--json` dans l’état « problème de compagnon » aussi ; quatre commentaires réécrits.
- RD19, limite acceptée : si HEAD revient sur un ancêtre du `reviewed_commit` (`git reset` en compagnon), aucune section ne peut compter et le refus persiste ; faire un commit avant de relancer la revue du chantier (écartés : une phrase de refus dédiée, qui rouvrait les tests pour un cas rare ; un amendement qui ferait compter HEAD, ce qui réenregistrerait une revue sur un code jamais revu tel quel).

## 2026-12-11 : tranche 8, tests (accord Didier)
- Tests dans `test/review-traces-adr.test.mjs` (rangement `review-traces-<commande>`) : refus en code 2 sans rien écrire, trace d’un autre ADR refusée, ADR relu au milieu de `adrs_reviewed` accepté, `--check` sans trace, refus identique sous débrayage.
- Correction de test-reviewer acceptée : l’ADR accepté est placé au milieu de trois numéros relus, pour qu’une garde qui ne lirait que le premier ou le dernier numéro échoue.
- Ordre des refus non fixé par les tests : le build suit `sign` (forme de l’ADR d’abord, puis trace).

## 2026-12-11 : tranche 8, implémentation (accord Didier)
- `adrTraceRefusal(workItem, number)` dans `lib/review-traces.mjs`, appelé par `adrAccept` après les refus de forme et après le retour de `--check`, avant toute écriture ; refus en code 2 par `console.error` puis `process.exit(2)`, comme `sign` (écarté : changer `fail`, qui sort en code 1 pour les autres refus de l’ADR).
- `/atelier:adr` construit avec `FIXED_NAMES.adr` (le mot écrit en dur est refusé par `architecture-names`) ; le champ `adrs_reviewed` nommé dans le message, `REVIEWER_FIELDS` ne couvrant que les champs de date.
- Overfit-checker, aucun bloquant ; OD11 REPORTÉ (tranche 9) : test unitaire de `adrTraceRefusal` (valeur absente, numéro proche `014`/`00140`, séparateurs mêlés), à ajouter avec OD3.

## 2026-12-11 : tranche 9, tests (accord Didier)
- Tests AC-18 dans `test/next-step-review-traces.test.mjs` (domaine `next-step`), un cas CASES ajouté dans `next-step-command.test.mjs` pour la branche du surapprentissage ; OD3 et OD11 repris dans `review-traces.test.mjs` (fonctions pures des quatre refus de trace : passent déjà, comportement en place).
- Corrections de test-reviewer acceptées : variantes à trace vide (`''`, état réel après `ERASED_TEST_TRACES`), revue à jour d’un chantier TDD sans trace → `/atelier:close` (aucune trace exigée rétroactivement), « faire relire » vérifié au moment de la revue.
- D1 : le libellé de la revue de code ne nomme pas `reviewer` ; « faire relire : /atelier:review » nomme la relecture à faire (AC-18 dit « la relecture »). Écarté : exiger `reviewer`, qui rouvrait six assertions figées de FIX-26 pour un gain de forme.
- D2 : chantier TDD à tranche unique, revue obsolète (tests rouverts après une revue), sans trace de surapprentissage → `/atelier:build` et `overfit-checker`, avec la trace → `/atelier:review`. Écarté : laisser « refaire relire », qui perd un passage du reviewer avant le refus de `set-reviewed`.
- Implémentation simulée puis retirée : toute la suite passe (1644 tests), aucun test figé ne casse.

## 2026-12-12 : tranche 9, build (accord Didier)
- `hasTrace(data, reviewer)` dans `lib/review-traces.mjs` : le prédicat unique de « trace présente » (valeur vide ou blanche = absente), utilisé par les refus de `sign`, `freeze-tests` et `set-reviewed`, par `reviewTraces` (helper privé `traceValue`, contrat JSON inchangé) et par la prochaine étape. Écarté : un second prédicat dans `next-step.mjs`, ou `reviewTraces().x` (sans `trim`).
- Prochaine étape : la trace d’overfit exigée est calculée par `reviewTraceRefusal(workItem, phase === 'implementing')`, la règle de `set-reviewed` (OD13) ; libellés des relecteurs écrits dans `next-step.mjs`, comme les autres libellés du module (les noms des relecteurs ne sont pas dans `VOCABULARY`). Pas de trace exigée pour une revue `current` (pas de rétroactivité), hors TDD, en revue du chantier, ni dans le cas « exempté de revue ».
- Overfit-checker, aucun bloquant. Retenus par Didier : OD12 (cas `CASES` de la revue obsolète sans trace), OD15 (`reviewTraces` par `hasTrace`, test des espaces) et OD17 option A (le libellé « à implémenter » en TDD sans trace nomme overfit-checker avant `/atelier:review`) par une réouverture des tests (db168c6, trace test-reviewer c208e48, tests 418fe89, gel 3027400) ; OD13, OD14 (variable renommée `testReviewHint`), OD16 (`ERASED_TEST_TRACES` tiré de `REVIEWER_FIELDS`) corrigés dans le code. Relance : OD18 (libellé de build recopié pour OD17) corrigé par une base commune `buildLabel`.

## 2026-12-13 : relecture des ADR 0035 et 0036 (tranche 10)
- spec-critic en mode ADR, deux passages. 0035 : AB1 (consigne de livraison remplacée par sa forme durable, ADR 0011), AD1 (seules les relectures de sous-agents sont exigées), AD2 (trace sans contenu, décision FEAT-35/F6 citée), AD3 (commande qui clôt l'étape ou, à défaut, la suivante), AD4 (alternatives dispense et relecture liée à la version) : corrigés.
- 0036 : AB22, AB23, AD22 à AD26 et AD27 corrigés ; AD21 (plusieurs décisions dans un ADR) laissé tel quel, la table lie le niveau et le relecteur. AB21 (TDD confié à l'IA en `minimal`, contraire à l'ADR 0006) : choix de Didier, la règle de 0019 est gardée (l'IA décide du TDD en `minimal`, principe de délégation de la partie technique) ; 0036 dit que ce comportement arrive avec le lot 4 d'EPIC-68, qui devra remplacer l'ADR 0006. AB24 (relance) sans objet avec ce choix.
- 0036 raccourci sous 1 500 mots (`adr accept --check`).

## 2026-12-13 : ADR 0035 acceptée par Opack

## 2026-12-13 : ADR 0036 acceptée par Opack

## 2026-12-13 : tranche 10, lecture des titres de revue après la fusion de main 0.32.0 (accord Didier, RD27)
- Contexte : FEAT-77 (`lib/review-points-validation.mjs`) lisait ses propres titres de revue, avec `## Revue N : <date>` sans portée pour un chantier à tranche unique ; FEAT-109 (AC-12, AC-13) exige « chantier » comme portée, et `set-reviewed` refusait déjà le titre sans portée.
- Choix : « chantier » partout pour une tranche unique ; `review-points-validation` lit les titres par `reviewTitleScope` et `currentReviewScope` (`review-sections.mjs`), un seul lecteur de titres (ec1215d). FEAT-77 AC-3 est remplacé sur ce point.
- Tests de FEAT-77 adaptés dans `review-points-validation.test.mjs` (5 titres) : titres sans portée réécrits avec « chantier » ; le cas « titre sans numéro » (`Revue : tranche 2 : <date>`, devenu valide avec la grammaire tolérante) remplacé par une date invalide, l'assertion gardant son sens. `tdd-slice.test.mjs` : 2 lignes `record-review` ajoutées.
- Écartés : lire aussi la forme sans portée (deux formes, contraire à l'ADR 0011), garder la forme de FEAT-77 (amender AC-12, rouvrir des tests figés des tranches 6 et 7).
