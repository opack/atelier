# Bilan : FEAT-62 Langue du projet

## 1. Résumé
Un chantier se mène maintenant en français ou en anglais, de la spec à la clôture. La clé `language` de sa spec fixe la langue de ses documents, celle de la configuration donne le défaut du projet. Sans clé, tout reste en français.
Les valeurs techniques passent en anglais dans toutes les langues, dont `slice: chantier`, qui devient `slice: work-item` : c'est une rupture, sans migration.
16 tranches, dont l'intégration de `main` (0.48.1). `npm test` le 2026-12-25 : 3 575 tests, 3 572 réussis, 0 échec, 3 ignorés ; `npm run build` du site réussi. Les messages de la CLI et les skills restent en français (lots 5 et 6 d'EPIC-14).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Tenu, amendé (OD8, RD3) : titres de spec exigés avec leurs accents et en mots entiers | `language.test.mjs`, `spec-language.test.mjs`, `vocabulary.test.mjs` |
| AC-2 | Tenu | `templates-command.test.mjs`, `docs-language.test.mjs` |
| AC-3 | Tenu | `templates-command.test.mjs`, `companion-language.test.mjs`, `list-language.test.mjs`, `overview-language.test.mjs`, `follow-ups-language.test.mjs`, `next-step-language.test.mjs`, `spec-language.test.mjs`, `write-guard-language.test.mjs` |
| AC-4 | Tenu ; toute commande qui écrit refuse aussi une langue inconnue avant d'écrire (OD9) | `spec-language.test.mjs`, `list-language.test.mjs`, `overview-language.test.mjs`, `follow-ups-language.test.mjs`, `review-language.test.mjs`, `close-language.test.mjs`, `decisions-language.test.mjs`, `stop-hook-language.test.mjs` |
| AC-5 | Tenu, amendé (signature refusée sans `ATELIER_USER`, ADR 0065) | `language-flow.test.mjs` (parcours de bout en bout), `spec-language.test.mjs`, `slices-language.test.mjs`, `tdd-language.test.mjs`, `review-points-language.test.mjs`, `close-language.test.mjs`, `decisions-language.test.mjs`, `pointer-move-language.test.mjs` |
| AC-6 | Tenu, avec les écarts acceptés ci-dessous (OD26, OD30, OD44 et deux titres) | `spec-language.test.mjs`, `slices-language.test.mjs`, `review-points-language.test.mjs`, `review-language.test.mjs`, `close-language.test.mjs`, `adr-language.test.mjs`, `epic-lots-language.test.mjs`, `follow-ups-language.test.mjs`, `decisions-language.test.mjs` |
| AC-7 | Tenu ; sens des consignes vérifié à la revue (tranches 3 et 15) | `templates.test.mjs` |
| AC-8 | Tenu | `templates-command.test.mjs` |
| AC-9 | Tenu | `list-language.test.mjs`, `overview-language.test.mjs`, `follow-ups-language.test.mjs`, `epic-lots-language.test.mjs`, `spec-language.test.mjs`, `history-decisions-command.test.mjs` |
| AC-10 | Tenu | `follow-ups-language.test.mjs` |
| AC-11 | Tenu | `adr-language.test.mjs`, `adr-companion.test.mjs` |
| AC-12 | Tenu, avec l'écart accepté OD39 ; complété par RD24 et RD26 (textes recopiés dans un document) | `language.test.mjs`, `docs-language.test.mjs` |
| AC-13 | Tenu ; aucune spec du dépôt ne porte plus `slice: chantier`, FEAT-62 comprise (contrôlé le 2026-12-25) | `slices-unreadable.test.mjs`, `review-language.test.mjs`, `write-guard-language.test.mjs`, `stop-hook-language.test.mjs`, `integration-close.test.mjs` |
| AC-14 | Tenu, amendé (sources d'`agent-settings`) | `review-language.test.mjs`, `overview-contract.test.mjs`, `agent-settings.test.mjs`, `agent-settings-docs.test.mjs`, `docs-contracts.test.mjs` |
| AC-15 | Tenu | `architecture-vocabulary-calls.test.mjs`, et les fichiers `*-language.test.mjs` qui lisent avec la pseudo-langue |
| AC-16 | Tenu | `architecture-vocabulary.test.mjs` |
| AC-17 | Tenu, amendé (RD3 ; annonce dans la page des mises à jour) | Vérifié à la revue (tranches 13 et 15, chantier) et par `npm run build` dans `site/` |
| AC-18 | Tenu | `write-guard-language.test.mjs` |
| AC-19 | Tenu | `docs-process.test.mjs`, `docs-language.test.mjs`, `companion-language.test.mjs` |

Écarts acceptés par l'utilisateur, tous improbables, sans code ni test :
- AC-6, titres et lignes en français dans un document anglais, que rien ne signale :
  - une section `## Suites` ajoutée à côté d'une section `## Follow-ups` valide (OD26) : ses suites ne sont pas lues ;
  - une section `## Contexte` ajoutée à un ADR qui a déjà ses quatre titres anglais (OD30) : `atelier adr list` le signale ensuite ;
  - `## Amendements` dans une spec en brouillon : la CLI crée `## Amendments` à côté ;
  - « Preuves ponctuelles » dans un plan, « Contestation de » dans une revue ;
  - une ligne `OB` à la fois hors forme et au traitement français (OD44) : le point manque au dossier de décisions.
- AC-12 : la consigne ne donne pas l'équivalent des termes que la CLI écrit elle-même (`decisionEntry`, `process`), dont « Conséquence », que le template anglais donne (OD39).

Amendements de la spec : précisions du plan, sources d'`agent-settings`, titres accentués (RD3), intégration de `main` (RD21).

### Rupture à la mise à jour
Annoncée dans la section « Mise à jour vers 0.49 » de `site/reference/mises-a-jour.md`, sans migration ni double lecture (ADR 0037) :
- `slice: chantier` rend une spec illisible, chantiers clos compris : la remplacer à la main par `slice: work-item`. Les specs de ce dépôt sont corrigées. Les autres branches reçoivent la correction en fusionnant `main` ; les dépôts compagnons se corrigent à la main.
- L'étape `chantier-review` devient `work-item-review` ; la portée de `review-ids`, `work-item` ou `slice N` ; les sources d'`agent-settings`, `user` et `recommended` ; le `schemaVersion` d'`overview --json` passe à 2.
- Un titre de section de spec s'écrit avec ses accents et en mots entiers ; une section qui n'a que des libellés est vide, même sans espace avant les deux-points.
- Une clé `language` déjà présente avec une autre valeur que `fr` ou `en` est refusée.
- Un ADR accepté sans titre de section reconnu (« Context and Problem Statement », par exemple), ou qui mêle les deux langues, est signalé par `atelier adr list` et ne peut plus être remplacé : corriger ses titres à la main.

## 3. Choix techniques
- ADR 0056 : la langue des documents se fixe par chantier, avec un défaut par projet (remplace l'ADR 0009).
- ADR 0057 : les clés et valeurs d'en-tête et les codes JSON sont techniques, en anglais dans toutes les langues.
- ADR 0059 : une seule typographie des deux-points ; l'espace est facultatif à la lecture.
- Vocabulaire passé en dernier paramètre `vocabulary`, français par défaut ; expressions régulières compilées une fois par vocabulaire (`perVocabulary`).
- Une règle d'architecture refuse tout appel de `lib/` qui oublie le vocabulaire ou y met le français en dur.
- Langue ou `slice` inconnus : une seule règle (`headerProblem`), une étape `unreadable` avec sa cause (`file`, `key`, `value`), aucun repli, et un refus avant toute écriture.
- La consigne de langue est engendrée depuis les deux vocabulaires ; elle disparaît avec le lot 6 d'EPIC-14.
- Une consigne qui dit quoi écrire cite les mots de la langue du document ; un affichage d'état reste en français jusqu'à FEAT-63 (U1).
- Clôture d'un EPIC dont un enfant `done` est illisible : avertir et continuer (U23).
- Tranche 15 sans TDD, pour pouvoir résoudre les conflits de la fusion de `main`.

## 4. Éléments de code principaux
- `lib/vocabulary.mjs` : `VOCABULARIES` (`fr`, `en`), `perVocabulary`. À lire en premier.
- `lib/language.mjs` : `workItemLanguage`, `workItemVocabulary`, `projectLanguage`, `acceptedAdrVocabulary`, `languageInstruction` (consigne de langue).
- `lib/cli/language.mjs` : refus et avertissements (`requireWorkItemVocabulary`, `requireProjectLanguage`, `warnUnreadable`).
- `lib/slices.mjs` : `headerProblem`, règle unique du chantier illisible.
- `lib/write-guard.mjs` : `language` figée après signature, amendements et ADR protégés dans les deux langues.
- `lib/cli/common.mjs` (`readTemplate`) et `templates/en/` : les 13 templates anglais.
- `lib/docs.mjs` (`renderProcessSection`) : section Process dans la langue du projet.
- `types/overview.d.ts` : code `unreadable`, `schemaVersion` 2.
- `test/architecture-vocabulary.test.mjs`, `test/architecture-vocabulary-calls.test.mjs` (règles du vocabulaire), `test/language-flow.test.mjs` (parcours anglais complet), `test/templates.test.mjs` (parité des templates).
- Site : `reference/configuration.md` (référence de `language`), `reference/mises-a-jour.md`.

## 5. Pistes écartées
- Une seule langue par projet (ADR 0009) : en changer rendait l'historique illisible.
- Une spec sans clé qui suivrait la langue du projet : toutes les anciennes specs seraient relues dans la mauvaise langue au premier changement.
- Des lecteurs fabriqués par langue : les modules s'appellent entre eux, et une commande traite souvent deux langues.
- Lire une langue inconnue dans une langue de remplacement : contraire à la lecture stricte, et une section pourrait s'écrire dans une autre langue que son document.
- Une ponctuation anglaise des deux-points : rouvrait la décision de REF-34 pour un gain faible.
- Des phrases recopiées traduites par la CLI (RD24) : deux versions de chaque phrase à tenir, puisqu'elles sont aussi affichées en français.
- Livrer sans adapter le code nouveau de `main` au second vocabulaire : mode anglais incomplet.

## 6. Dette assumée
- Un `git switch` lancé hors d'atelier ne redonne pas la consigne de langue (limite prévue par la spec, documentée).
- La tournure des textes recopiés en anglais est laissée à l'agent ; la CLI ne les relit pas.
- « — sans livrable de code », écrit en français dans un plan anglais, passe `check-plan` ; `set-reviewed` refuse ensuite la tranche comme vide, sans citer le terme attendu.
- `new-tests` refuse une langue inconnue sans son objet JSON `error` (OD19, documenté).
- La garde refuse toujours le code pour un `slice` inconnu, mais pour une langue inconnue seulement si elle doit lire le plan ou une réouverture (documenté).
- Performance : aucun `git` ni `node` lancé en plus n'a été relevé à la revue dans les hooks et `list`. La suite de tests lançait environ 10 % de processus en plus après la tranche 14, dus aux tests ajoutés ; elle n'a pas été remesurée depuis la fusion de `main`, qui fausse la comparaison.

## 7. Suites
- F1 : lot 6 d'EPIC-14, à reprendre avec la réécriture des skills et des agents : `planner`, `spec-critic` et `test-reviewer` ne citent pas la consigne de langue parmi leurs entrées ; la skill `build` donne en français le modèle de trace d'une preuve retirée.
- F2 : retirer l'alias `VOCABULARY` de `lib/vocabulary.mjs` avec FEAT-63 ; il sert encore de valeur par défaut aux fonctions de lecture et aux textes affichés en français.
- F3 : corriger à la main `slice: chantier` dans les specs des dépôts compagnons, au moment de les passer à la version livrée ici.

## 8. Verdict de revue
Une ou deux revues par tranche, puis deux revues du chantier, toutes validées ; aucun point ouvert. RD26, une demi-phrase, a été corrigé sans troisième revue, au choix de l'utilisateur.

| Point | Traitement |
|---|---|
| RB1 | corrigé (e6b9ab2) : le template d'ADR demande la langue du chantier |
| RD1 | test ajouté (32f7aab) : règle d'architecture étendue aux termes anglais |
| RD2 | exception acceptée (utilisateur, 2026-12-23) : `ac80b13` amende EPIC-14 et porte à juste titre son identifiant ; contrôle suivi par TEC-72/F1 et FEAT-111/F1 |
| RD3 | spec amendée (2fc128a) : accents et mots entiers |
| RD4 | corrigé (e6b9ab2) |
| RD5 | corrigé (e6b9ab2) |
| RD6 | corrigé (70a4a68) |
| RD7 | corrigé (70a4a68), test ajouté (6c339d3) |
| RD8 | corrigé (4ee2796) |
| RD9 | corrigé (d6260f7) |
| RD10 | corrigé (d6260f7) |
| RD11 | corrigé (f3869fc) |
| RD12 | corrigé (f3869fc) |
| RD13 | corrigé (3159c8f) |
| RD14 | corrigé (9d2dc89), reporté de la tranche 10 |
| RD15 | corrigé (724501a) |
| RD16 | corrigé (9b47d25) |
| RD17 | corrigé (6c02723) |
| RD18 | corrigé (6c02723) |
| RD19 | corrigé (a8a06f4) |
| RD20 | exception acceptée (utilisateur, 2026-12-25) : 58 commits portent l'identifiant du chantier clos dont ils corrigent la spec |
| RD21 | corrigé (876751e), reporté de la tranche 15 : `main` intégrée, dossier de décisions lu dans la langue du chantier |
| RD22 | test ajouté (4d0c0b1) |
| RD23 | corrigé (876751e), reporté de la tranche 15 |
| RD24 | corrigé (a20b69c), test ajouté (2478e90) |
| RD25 | corrigé (c93b2d5) |
| RD26 | corrigé (7ec2f22) |

- Verdict : accepté avec exceptions (écarts d'AC-6 et d'AC-12 listés en section 2, exceptions RD2 et RD20)
- Validé par : Opack
- Date : 2026-12-25
