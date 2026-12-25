# Plan : FEAT-82 Supervision minimal

## Approche
Trois blocs : la règle de validation des revues, la commande `atelier decisions [--json]`, puis les textes. Toute la CLI sauf la lecture des preuves ponctuelles avance avant la fusion de FEAT-81.

- **Validation** : `reviewValidation` distingue `minimal`. Seuls attendent un point sans traitement reconnu, un report non repris vers la tranche en cours ou une tranche passée, et une section illisible. `light` ne change pas ; la revue du chantier et la tranche unique restent `user`.
- **Dossier** : calculé à la demande, en lecture seule. Codes de sortie : 0 (dossier vide compris), 1 sans chantier actif, 2 pour un EPIC ou une spec non signée.
- **Commit de consignation** : `git blame --porcelain` de la copie de travail (`blame.ignoreRevsFile` neutralisé). `review.md` : la ligne de la dernière occurrence du point ; `decisions.md` : le commit le plus récent parmi les lignes de l'entrée ; tranche : sa ligne du plan ; réouverture : sa ligne d'amendement ; `tdd: no` : la ligne `signed_at`. Hash nul : « pas encore commitée » ; limite d'un clone superficiel : « commit inconnu ».
- **Bornes d'une tranche passée** : lues dans l'historique de `spec.md`. La dernière version où `slice` vaut N donne `slice_base` et `slice_tdd` ; la fin est le `slice_base` suivant. Aucun champ nouveau.
- **Assertions perdues** : apparier « tests rouverts (gel quitté : H) » avec le « tests regelés : H2 » suivant, sinon `HEAD`, et comparer par `unmatchedRemovedLines`. Une tranche sans TDD se compare de son début à sa fin ; après une dernière tranche sans TDD, la revue du chantier se compare de même, avec « revue du chantier » pour origine.
- **Entrées sans marqueur depuis la signature** : celles dont le titre est absent de `decisions.md` au commit de signature.
- **Contestation** : le nouveau point s'intitule `RD7. Contestation de <référence> : …`. La CLI en déduit « contestée, voir RD7 », sans réécrire la ligne d'origine (AC-8). Référence d'une entrée : `RB2`, `OB3`, `tranche 3`, gel quitté, ou date et titre.
- **Points `OB`** : une entrée au plus par point. Une ligne `OB` est un élément de liste qui commence par `OBn :`, suivi d'un mot de traitement de `review.md` ; la dernière décide. `corrigé` et `test ajouté` ne donnent rien, un autre traitement va en première catégorie, un mot non reconnu aussi, avec son défaut. Un `OB` sans aucune ligne donne une seule entrée avec son défaut et sa dernière citation ; ses mentions en prose sont ignorées dès qu'il a sa ligne. Une forme proche (`- OB3 corrigé : …`) sort avec son défaut.
- **Preuves ponctuelles** : noms lus dans le code en ligne `fichier › nom` de chaque puce de `## Preuves ponctuelles`, au plan, ou dans la spec si le plan manque ou n'a pas de section `## Tranches`. Rattachement sans connaître le runner :
  - lire le fichier au début de la comparaison ; le nom exact, hors commentaires, avec ou sans étiquette, doit y figurer une seule fois et avoir disparu à la fin ;
  - délimiter le bloc par l'indentation : ligne du nom, lignes plus indentées, fermeture au même niveau, décorateurs collés au-dessus ;
  - retirer ces lignes du résultat d'`unmatchedRemovedLines` par leur texte et en les comptant, jamais par leur numéro dans le diff.
  - Dans le doute (nom introuvable, en double ou encore présent, fichier déplacé, puce illisible), tout figure. Imports, utilitaires, fixtures et `describe` englobant figurent aussi, en une seule entrée par réouverture ou tranche : « retiré avec la preuve X, non rattaché : … ».

## Fichiers et couches touchés
- `plugins/atelier/lib/review-points-validation.mjs` : règle propre à `minimal`.
- `plugins/atelier/lib/decisions.mjs` : assemblage, ordre, rendu ; `decisions-entries.mjs` : journal, points `OB`, marqueur ; `decisions-slices.mjs` : bornes ; `decisions-frozen-tests.mjs` : réouvertures et assertions perdues ; `decisions-proofs.mjs` (tranche 6) : lecture et rattachement des preuves.
- `plugins/atelier/lib/decisions-slices.mjs` : `sliceTddReasons`, à part, sans ajouter de clé à `planSlices`.
- `plugins/atelier/lib/common.mjs` : borne de fin de `codeLogArguments` ; `vocabulary.mjs` : termes nouveaux ; `cli.mjs` : table des commandes.
- `plugins/atelier/lib/cli/decisions.mjs` : lectures du disque et de git ; `lib/cli/slices.mjs` et `lib/cli/tdd.mjs` : borne de fin ; `lib/slices.mjs` : `SLICES_HEADING` exporté.
- `plugins/atelier/test/` : `review-points-validation*.test.mjs` et nouveaux `decisions*.test.mjs`, avec `helpers-decisions.mjs`.
- Après la fusion de FEAT-81 seulement :
  - skills `plan`, `write-tests`, `build`, `review`, `sign` ; `autopilot` ; agents `planner`, `test-writer`, `test-reviewer`, `implementer`, `overfit-checker`, `reviewer`, `step-runner` ; templates `plan.md`, `review.md`, `spec-ref.md`, `spec-tec.md` ;
  - `site/` : `fondations/supervision.md`, `agent/{autopilot,modes,responsabilites}.md`, `cycle/{conception,signature,tests,implementation,revue}.md`, `reference/{commandes,limites,glossaire,mises-a-jour}.md`, `guide/vue-ensemble.md`, `projet/pret-pour-ia.md` ;
  - citations des ADR 0006 et 0036 dans le code, les tests et le site, et commentaires qui disent le TDD décidé par l'humain (`lib/tdd.mjs`, `lib/cli/tdd.mjs`), `site/cycle/implementation.md` (« test à revoir » à tous les niveaux), `site/cycle/tests.md` (réouverture depuis une tranche sans TDD), `site/cycle/revue.md` (traitements en `minimal`, deux revues, dossier et contestation, ligne `- Validée par :`), `site/reference/commandes.md` (`set-reviewed` après validation).

## Tranches
1. Validation des revues en `minimal` — AC couverts : AC-1, AC-2, AC-3 — TDD : oui
2. `atelier decisions` : points `RB`, `RD` et `OB`, journal, commit de consignation, dossier vide, refus — AC couverts : AC-4, AC-5, AC-8, AC-9 — TDD : oui
3. Tranches sans TDD au dossier : bornes, raison du plan, ligne groupée — AC couverts : AC-4, AC-5, AC-7 — TDD : oui
4. Assertions figées modifiées ou retirées, revue du chantier comprise — AC couverts : AC-4, AC-5, AC-6 — TDD : oui
5. Compagnon, clone superficiel, contestation, mesure des 5 s — AC couverts : AC-5, AC-10, AC-13 — TDD : oui
6. Lecture des preuves ponctuelles et rattachement des lignes retirées — AC couverts : AC-4, AC-6, AC-10 — TDD : oui
7. Skills `plan` et `write-tests`, leurs agents et templates — AC couverts : AC-11, AC-12, AC-14, AC-16 — TDD : non (textes, vérifiés par la revue)
8. Skill `build`, agents `implementer` et `overfit-checker` — AC couverts : AC-12, AC-14 — TDD : non (textes, vérifiés par la revue)
9. Skills `review` et `sign`, agent `reviewer`, template `review.md` — AC couverts : AC-12, AC-13, AC-14, AC-18 — TDD : non (textes, vérifiés par la revue)
10. Site, note de version — AC couverts : AC-14, AC-15, AC-17 — TDD : non (documentation)

**Arrêt entre les tranches 5 et 6.** La tranche 6 ne commence pas tant que FEAT-81 n'est pas `done` et fusionné dans `main`. Rien dans la CLI ne l'impose : avant tout test de la tranche 6, le vérifier et, si ce n'est pas le cas, s'arrêter et le dire à l'utilisateur. Ensuite, dans l'ordre :
- fusionner `main` dans la branche : fait le 2026-12-23 (`8644590`) ;
- vérifier que le format des preuves de FEAT-81 n'a pas changé, et que `spec-ref.md` et `spec-tec.md` ont leur section `## Preuves ponctuelles` (sinon, l'ajouter en tranche 7) : vérifié le 2026-12-23, format inchangé ; les deux templates n'ont pas la section, seulement un rappel en commentaire : l'ajouter en tranche 7 ;
- amender AC-5 : fait le 2026-12-23, en deux fois : toute preuve nommée qu'aucune entrée `(Claude)` ne cite, retirée ou non, sort en quatrième catégorie avec ce défaut.

L'ADR 0064 cite l'ADR 0058 : l'accepter après cette fusion et avant la tranche 7.

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
- Test existant contraire à l'AC-1 : l'assertion `[FEAT-77 AC-2]` sur `minimal` de `review-points-validation.test.mjs` change en tranche 1 (accord de l'utilisateur, `decisions.md`) ; le titre voisin de `review-points-validation-command.test.mjs` est à ajuster.
- Plugin actif de `main` (ADR 0008) : dès la tranche 1, écrire à la main la ligne `- Validée par :` de chaque revue de tranche (AC-18) et relever le mode de l'autopilot et `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (AC-17).
- Exemption trop large d'une preuve : une assertion perdue deviendrait invisible. Tester surtout les refus : nom en double, preuve affaiblie, ligne partagée avec un test voisin, fichier supprimé qui contient un autre test.
- Tranche 4 : ne pas y figer de test disant qu'une preuve retirée figure au dossier, la tranche 6 devrait le modifier.
- Rebase ou clone superficiel : défaut signalé, jamais une erreur ni un silence.
- Faux positifs sur les tests (fusion, reformulation) : signaler en trop plutôt qu'omettre.
- Performance et Windows : un seul `git cat-file --batch`, un `blame` par document ; mesurer sur un chantier d'environ 11 tranches en tranche 5, puis 6, et noter le résultat dans `decisions.md`. Windows : mesurer dans la CI de la PR, avant la fusion (OD10).
- Question oubliée dans une skill : après la fusion, refaire l'inventaire des sollicitations contre « Ce qui arrête encore », car FEAT-81 réécrit `build`, `write-tests` et `review`. `step-runner` est à vérifier aussi.
- `test-writer` : « décision de Claude (supervision minimale) » devient une troisième exception pour toucher un test figé, aussi fermée que les deux autres.
- Trace de retrait d'une preuve en `minimal` : compléter l'entrée `(Claude)` qui la nomme, sinon elle compterait comme accord humain (tranche 8).
- Forme d'un report écrit par l'IA (RD3) : la skill `review` impose `reporté (Claude, tranche N, pourquoi)`, la tranche visée juste après `Claude`, car la CLI lit la première « tranche N » de la parenthèse ; le motif d'un report vers un autre chantier ne cite aucune « tranche N » (tranche 9).
- Dossier présenté par la skill `review` (OB10) : quand la commande avertit d’un clone superficiel, lancer `git fetch --unshallow` dans le dépôt concerné, puis la relancer, avant toute présentation ; la référence d’une contestation se prend dans le JSON, sans le commit affiché entre parenthèses (tranche 9).
- Limites à documenter : `OB` cité nulle part, ligne seulement supprimée d'une entrée du journal (commit cité trop ancien, OD4), titre qui cite `(Claude)` en code en ligne (OD5), assertion neutralisée par des ajouts, tests antérieurs modifiés avant le premier gel de la tranche 1, ligne identique recopiée ailleurs, tranche 1 absente du dossier si la branche a été fusionnée dans la branche par défaut ensuite, tranches sans TDD antérieures à un renommage du dossier du chantier absentes du dossier (OD6), réouvertures et tranches « introuvables » après une fusion en squash (le dossier se lit avant la fusion), tranche sortie du TDD sans correction du plan et finie avant la limite d’un clone superficiel (D4 de la tranche 5), entrée contestée qui quitte le dossier une fois l’assertion rétablie (D6 de la tranche 5), lignes de test perdues pendant la revue du chantier quand un clone superficiel s’arrête pendant cette revue, puce de `## Preuves ponctuelles` sans `fichier › nom` (signalée seulement par ses lignes perdues), commentaire collé au-dessus d'une preuve, signalé « non rattaché » (OD13), preuve qui porte le nom d'un groupe de tests, exempté en entier (OD14), test voisin annoté sur sa propre ligne et collé à une preuve en C# ou Kotlin compact, retiré avec elle (OD15), preuve renommée et affaiblie dans le même changement, test à modifier dans un chantier signé `tdd: no` dont aucune tranche n'a figé de test (réouverture refusée), `OB` reporté à une tranche et rappelé par aucune commande.
- Skill `plan` (tranche 7) : une preuve nomme un test, jamais un groupe (OD14).
- Skill `plan` (tranche 7) : dans un chantier à tranche unique, le TDD de la tranche est celui du chantier, jamais autre chose (AD1) ; la raison d'une tranche sans TDD n'est demandée que dans un chantier `tdd: yes` (AD7).
- Skills `build` et `review` (tranches 8 et 9) : une preuve ponctuelle ajoutée en cours de route revient à l'utilisateur en `full` et `light`, à l'IA en `minimal`, inscrite au dossier (AD10) ; aligner le site (tranche 10).
- Skill `build` (tranche 8) : `atelier set-tdd` lancé par l'IA écrit une entrée sans `(Claude)` et rend la tranche « reprise » (`resumedSlice`) ; en `minimal`, le commit se fait quand même sans question.
- Skill `review` (tranche 9) : en `minimal`, quand l'IA tranche une décision entre plusieurs options, elle écrit une entrée `(Claude)` dans `decisions.md`, même si le point est traité `corrigé` (AB12).
- Clôture : reprendre dans le bilan qui a validé chaque revue, d'après les lignes `- Validée par :` (AC-18).
- Version : montée à la clôture par `/atelier:close minor`, plus à la main. La note de version annonce la 0.48 : corriger ce numéro si `main` l'a déjà prise.
- Avant la fusion : vérifier qu'aucun chantier du projet en compagnon n'est signé `minimal` (SD14).
- À relire ligne à ligne : `reviewValidation`, appariement des gels et bornes, `decisions-proofs.mjs`, reconnaissance de `(Claude)`, `review` §3 et §5, exceptions de `test-writer`.
