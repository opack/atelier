# Bilan : FEAT-53 Détecter les ADR au fil du chantier

## 1. Résumé
Lot 2 d'EPIC-50. Un ADR naît au moment de la décision (`atelier adr new`), son état est son emplacement, et seul l'utilisateur l'accepte ou le rejette (`/atelier:adr`), après relecture par le spec-critic en mode ADR ; garde, fin de tour et `close-check` protègent les ADR figés, et les relecteurs reçoivent la liste des ADR en vigueur, en projet comme en compagnon.
Les 20 AC sont atteints en 11 tranches, trois avec un écart à la lettre (AC-14, AC-15, AC-18). Les ADR passent de `docs/decisions/` à `docs/adr/` ; les ADR 0014 à 0022 sont acceptés, 0010 est remplacé par 0015. Version 0.23.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : `adr new`, numéro le plus grand plus un sur toutes les branches, `0001` sans ADR | atteint | `adr-new.test.mjs`, `adr.test.mjs` |
| AC-2 : refus de `adr new` (slug, fichier existant, chantier absent ou clos) | atteint | `adr-new.test.mjs` |
| AC-3 : acceptation (date, déplacement, trace), chemins rendus en JSON, commit par le skill | atteint | `adr-accept.test.mjs` ; revue pour le skill |
| AC-4 : contrôle de forme à l'acceptation | atteint | `adr-form.test.mjs` |
| AC-5 : remplacement, ADR remplacé dans `superseded/` | atteint | `adr-accept.test.mjs`, `adr-form.test.mjs` |
| AC-6 : rejet dans `adr/rejected/`, sans contrôle | atteint | `adr-accept.test.mjs` |
| AC-7 : `/atelier:adr` réservé, CLI appelée sur un « oui » explicite | atteint | `docs-adr.test.mjs` ; revue |
| AC-8 : garde sur les ADR figés, débrayage compris | atteint | `write-guard-adr.test.mjs` |
| AC-9 : fin de tour qui signale un ADR figé modifié | atteint | `stop-hook-adr.test.mjs`, `common.test.mjs` |
| AC-10 : `close-check` sur les ADR (proposé, ligne de portée, doublon) | atteint | `close-adr.test.mjs` |
| AC-11 : ADR 0001 à 0013 lus sans refus | atteint | `adr.test.mjs`, `adr-accept.test.mjs`, `close-adr.test.mjs` |
| AC-12 : `adr list` en texte et en `--json` | atteint | `adr.test.mjs` |
| AC-13 : termes dans `VOCABULARY`, noms dans `FIXED_NAMES` | atteint | `architecture-names.test.mjs`, `vocabulary.test.mjs` |
| AC-14 : relecture par le spec-critic en mode ADR, numéros `AB` et `AD` | atteint avec écart | `review-points-numbering.test.mjs` ; revue ; essai |
| AC-15 : liste des ADR passée aux sous-agents, critère, plus d'ADR à la clôture | atteint avec écart | revue ; essai |
| AC-16 : templates et `CLAUDE.md` | atteint | `docs-process.test.mjs` ; revue |
| AC-17 : site, limites, version montée | atteint | revue ; build |
| AC-18 : ADR de la règle et remplaçant de 0010 acceptés par le `/atelier:adr` de la branche, 0016 à 0018 compris | atteint avec écart | revue |
| AC-19 : ADR en compagnon | atteint | `adr-companion.test.mjs` |
| AC-20 : `commit-docs` d'un ADR jamais commité | atteint | `adr-accept.test.mjs`, `adr-companion.test.mjs` |

Écarts :
- AC-14 : essai tenu par les relectures réelles des ADR de la tranche 11. Le spec-critic en mode ADR a rendu deux bloquants : AB5 sur l'ADR 0016 (un manque du code écrit comme règle) et AB9 sur l'ADR 0017 (contenu de chantier).
- AC-15 : essai sur une démonstration FEAT-99 contraire à l'ADR 0001, avec un code qui l'applique : SB1 du spec-critic et RB1 du reviewer, tous deux bloquants (`decisions.md`, entrée « revue 1 du chantier »).
- AC-14, AC-15 et AC-18 : le plugin de la branche était celui de la session (skills et agents chargés depuis `./plugins/atelier` de ce worktree), sans relance par `claude --plugin-dir`. La revue 2 du chantier a jugé cet écart à la lettre acceptable.
- AC-16 : amendé le 2026-12-08, il ne vise plus `README.md`, réduit sur `main` par TEC-56.
- AC-17 : le build du site réussit sur l'état final. Version 0.22.0, 0.21.0 étant déjà prise par `main` (RB4).
- AC-18 : les ADR 0014 à 0018 sont acceptés. Les relectures ont fait naître 0019 à 0022 par scission : 0019 (numérotation) sort de 0014, 0020 (registre) de 0016, 0021 (neutralité) de 0017, 0022 (sujet des commits) de 0018. L'ADR 0010 est remplacé par 0015. 0019 à 0022 ont été relus ensemble et acceptés en un seul commit (fd934b0). Après la clôture, la fusion de `main` (19d08dd) a apporté l'ADR 0019 de FEAT-74, accepté avant le nôtre : notre 0019 (numérotation) est devenu l'ADR 0023, renvoi de l'ADR 0014 compris, par décision de Didier.
- Écarts au plan : version annoncée 0.19.0 puis 0.21.0, livrée 0.22.0 ; test `agent-settings-docs` prévu, non complété ; tranche 10 (ADR en compagnon) ajoutée après la fusion de FEAT-52 ; acceptation élargie aux ADR 0019 à 0022.

## 3. Choix techniques
- Relecture d'un ADR par le spec-critic en mode ADR, plutôt que par un nouveau sous-agent : c'est le même métier.
- `/atelier:adr` : `adr accept NNNN --check`, relecture, « J'accepte l'ADR NNNN ? », `adr accept NNNN`, commit des chemins rendus. Le rejet se fait sans relecture. Un « non » ne change rien, sauf le commit des retouches de la relecture.
- Créer un ADR n'est pas réservé : Claude le crée dès qu'un choix passe le critère, et le signale.
- Inventaire des autres branches : `for-each-ref`, puis un `git cat-file --batch` par niveau d'arbre ; le nombre d'appels dépend de la profondeur, pas du nombre de branches. `catFileBatch` passe dans `lib/cli/common.mjs`.
- Pour un ADR jamais commité, la CLI marque les chemins non suivis `git add --intent-to-add`, après les contrôles seulement, pour que tous les chemins rendus soient commitables.
- Un refus nomme toutes ses causes d'un coup ; les mots se comptent hors commentaires ; `accept` et `reject` refusent une destination déjà présente.
- `isProtectedAdrPath` (`lib/adr.mjs`) est partagé par la garde et la fin de tour. La fin de tour lit les déplacements avec leurs deux chemins et garde sa propre clé d'état `reportedAdr`, sans blocage répété.
- `closeProblems` est le seul point d'intégration des problèmes d'ADR (RD14). Quand seuls des ADR bloquent, la conclusion renvoie à `/atelier:adr`, pas à une revue.
- La section Process rendue remplace `docs/adr/` par l'`adrDir` du projet, ou par le dossier absolu en compagnon.
- En compagnon : chemins rendus par `atelier adr` absolus ; `commit-docs` écarte les chemins connus ni de l'index ni de `HEAD` et commite un ancien chemin déjà retiré de l'index (RD58) ; l'état de la fin de tour vient d'un index rangé dans `.atelier/adr-index` du projet ; la trace reprend le `user.name` du dépôt du code.
- Le nom fixe `adr` s'écrit `FIXED_NAMES.adr` dans `lib/`.
- L'ADR 0013 n'est pas remplacé : sa règle tient sur le fond.
- Pas de section de migration vers la nouvelle version sur le site (ADR 0011).
- « Une seule commande commite les documents » n'est pas un ADR : c'est une ligne des Conventions de `CLAUDE.md` (AD31).
- Décisions de portée projet :
  - ADR 0014 : Une règle qui s'impose aux autres chantiers ne s'impose qu'une fois son ADR accepté par l'utilisateur ;
  - ADR 0015 : Les noms de fichiers et de dossiers des chantiers et des ADR sont fixes, en anglais, dans toutes les langues (remplace 0010) ;
  - ADR 0016 : Les documents d'atelier peuvent vivre dans un dépôt compagnon, distinct du code, sans rien écrire chez le client ;
  - ADR 0017 : Dans un compagnon, `done` veut dire « clos par atelier », jamais « fusionné chez le client » ;
  - ADR 0018 : Le compagnon se synchronise par un push qui ne bloque jamais, jamais par un pull ;
  - ADR 0023 (accepté sous le numéro 0019, renuméroté à la fusion de `main`) : Le numéro d'un ADR est le plus grand numéro vu sur toutes les branches, plus un, jamais réutilisé ;
  - ADR 0020 : Le compagnon se retrouve par un registre de l'utilisateur, interrogé avec la clé de chaque remote ;
  - ADR 0021 : Rien de ce qu'atelier propose au dépôt du client ne cite atelier, le chantier ou le compagnon ;
  - ADR 0022 : Dans un compagnon, le sujet des commits de documents suit toujours le format par défaut d'atelier.

## 4. Éléments de code principaux
- `plugins/atelier/lib/adr.mjs` (pur), à lire en premier : nom et en-tête d'un ADR (`isAdrFileName`, `parseAdrHeader`), ADR figé (`isProtectedAdrPath`), numéro suivant (`nextAdrNumber`), contrôles de forme et de remplacement (`checkAdrForm`, `checkReplacement`), doublons (`conflictingAdrPaths`), textes accepté et remplacé, entrée de trace, problèmes de clôture (`adrCloseProblems`).
- `plugins/atelier/lib/cli/adr.mjs` : `atelier adr new|list|accept|reject` ; inventaire de l'arbre courant et des autres branches, enregistrement des chemins (`intent-to-add`), chemins rendus (absolus en compagnon).
- `plugins/atelier/lib/write-guard.mjs` : refus d'écrire un ADR figé, avant les chemins libres et le débrayage, borné aux ADR du compagnon en compagnon.
- `plugins/atelier/lib/stop-hook.mjs` et `lib/cli/stop-hook.mjs` : signalement unique d'un ADR figé modifié ; en compagnon, l'arbre se calcule sur `.atelier/adr-index`.
- `plugins/atelier/lib/close.mjs` et `lib/cli/close.mjs` : problèmes d'ADR dans `close-check`, conclusion quand seuls des ADR bloquent.
- `plugins/atelier/lib/cli/commit-docs.mjs` : commit des chemins d'un ADR déplacé, jamais commité ou déjà retiré de l'index (`isInIndex`, `isKnownToGit`).
- Socle : `lib/common.mjs` (`FIXED_NAMES` : `adrDir`, `adr`, `rejected`, `superseded` ; `parsePorcelainPathsWithSources`), `lib/vocabulary.mjs` (bloc `adr`), `lib/review-points.mjs` (préfixes `AB` et `AD`), `lib/docs.mjs` (`adrDir` dans la section Process).
- `plugins/atelier/skills/adr/SKILL.md` : acceptation et rejet, réservés à l'utilisateur (`disable-model-invocation`).
- Skills `new`, `sign`, `plan`, `review`, `close`, `init` et `amend` : liste des ADR passée aux sous-agents, création par `adr new`, plus de ligne ADR à la clôture.
- Agents : `spec-critic.md` (mode ADR) ; `reviewer.md` et `planner.md` (ADR en vigueur, contradiction bloquante, décision non marquée ; le planner signale une décision candidate).
- Templates : `adr.md` (format sans statut), `decisions.md` (ligne de portée), `process.md` (`docs/adr/` et `/atelier:adr`), `report.md` (les choix renvoient aux ADR).

## 5. Pistes écartées
- Statut d'un ADR par sous-dossier dans `docs/decisions`, ou par suffixe du nom : l'ADR changerait de chemin à chaque transition.
- Garder `docs/decisions` : le mot désignait aussi le journal du chantier.
- Un nouveau sous-agent pour relire un ADR, ou le reviewer seul : le reviewer ne voit l'ADR qu'après son acceptation.
- `git ls-tree -r` par branche pour l'inventaire : contraire à l'ADR 0001.
- `git mv` pour un ADR jamais commité, ou le retrait de ses chemins du JSON : le premier échoue sur un fichier non suivi, le second contredit AC-3.
- Un `git add` complet par la CLI : il indexerait le contenu à la place du skill.
- `isProtectedAdrPath` dans `write-guard.mjs`, ou des globs `matchesAny` : la fin de tour dépendrait de la garde, et les globs ne vérifient pas la structure.
- Une option `--adr` pour tenir `AB` et `AD` hors de `review-ids` : elle tordait la conception pour éviter de rouvrir les tests.
- Autoriser la renumérotation ou la réacceptation d'un ADR en vigueur : contraire à « un ADR en vigueur ne doit jamais être modifié ».
- Laisser en vigueur les ADR 0016 à 0018 apportés par la fusion : seule l'acceptation de l'utilisateur fait entrer un ADR dans le dossier des ADR.
- L'index du compagnon pour l'état de la fin de tour : il écrirait un fichier d'état dans son dépôt.
- `git rm --cached` ou `reset` dans `commit-docs` : filtrer la liste passée au commit suffit.
- Déclarer le dossier des ADR dans les chemins non-code : aucun cas réel.
- Les étiquettes `[<ID> AC-x]` comme exception nommée de l'ADR 0021.

## 6. Dette assumée
- Garde et fin de tour sont un garde-fou, pas une barrière (ADR 0004) : elles ne voient ni une modification commitée par le shell, ni un `atelier adr accept` lancé par l'agent. Limite écrite dans `site/reference/limites.md`.
- Une collision entre deux ADR déjà en vigueur n'a aucune sortie prévue et bloque toute clôture (ADR 0023, suite F7 ; le cas s'est produit à la fusion de `main`, réglé à la main). Une collision avec une branche jamais poussée n'est vue qu'à l'acceptation ou à la clôture.
- Un ADR figé modifié et non commité est re-signalé à chaque nouvel état de l'arbre (OD23).
- Les ADR proposés d'un chantier abandonné restent dans son dossier, hors vigueur, sans contrôle.
- Les ADR 0001 à 0013 gardent une ligne `Statut :` inerte.
- Une clé `decisionsDir` oubliée est ignorée sans message (ADR 0011, ADR 0015).
- Exceptions acceptées : `adr-companion.test.mjs` réunit les tests compagnon de quatre domaines (RD53) ; les tests de la fin de tour sur les ADR vivent dans `stop-hook-adr.test.mjs` (RD13) ; un échec de `git add --intent-to-add` après les écritures laisse l'acceptation faite sans JSON (RD9) ; la description `renumber ADR <ancien numéro>` peut rester sans numéro (RD36) ; le commit de tests a modifié des tests de TEC-39 et REF-34 (RD1) ; deux commits portent l'identifiant d'EPIC-50 (RD2).
- Écartés sans correction : `isKnownToGit` ne teste pas le statut de ses appels git (RD55) ; une ligne `Date` insérée à la main peut laisser une ligne vide en trop (OD12) ; deux `git status` par fin de tour (OD20), trois appels git par tour en compagnon (OD41) ; le titre passé à `adr new` n'est pas contrôlé (OD8).
- Le refus « le fichier existe déjà » d'`adr new` est gardé en filet, sans test (OD7).
- Les numéros `AB`, `AD` et `SB` cités dans `spec.md` et `decisions.md` comptent : une première relecture ne commence pas forcément à 1 (OD34).
- `write-guard-companion.test.mjs` prend `docs/decisions/…` comme chemin libre : correct, mais trompeur.

## 7. Suites
- F1 : normaliser `adrDir` et `workItemsDir` dans `loadConfig` : un `./` ou un `/` final désactive la garde des ADR sans message (RD39, OD22).
- F2 : faire rendre à `today()` (`lib/cli/common.mjs`) la date locale et non la date UTC ; fonction partagée avec `sign`, `set-status` et les amendements (RD59, OD16).
- F3 : en compagnon, le trailer `Atelier-Bypass:` du débrayage cite atelier dans les commits du client (`lib/cli/write-guard.mjs`, skills `off` et `close`), contrairement à l'ADR 0021 : aucun trailer, ou un trailer neutre (AD29).
- F4 : en compagnon, les skills `write-tests` et `build` et l'agent `implementer` imposent `[<ID> AC-x]` dans les noms de tests, contrairement à l'ADR 0021 (AD33).
- F5 : aligner les specs d'EPIC-73 (signée) et d'EPIC-61 (brouillon) sur le modèle des ADR : `decisionsDir` devient `adrDir`, l'ADR 0010 l'ADR 0015, l'ADR 0018 cité pour le format des commits de documents en compagnon l'ADR 0022 ; un ADR qui « précise » l'ADR 0001 est interdit par l'ADR 0014 ; leurs enfants créent leurs ADR par `atelier adr new` après la fusion de FEAT-53 (RD62, RD66).
- F6 : resserrer `POSTPONED_TO_SLICE` (`lib/review-points.mjs`) : toute parenthèse finissant par « tranche N » est lue comme un report vers une tranche (revue 2 de la tranche 11).
- F7 : renumérotation des ADR : une commande `atelier adr renumber` pour recréer un ADR proposé en double ou mal nommé, aujourd'hui une procédure écrite dans `/atelier:close` (RD33) ; aucun remède pour deux ADR déjà en vigueur avec le même numéro, la garde refusant de les renommer (RD42, RD45, AD5).
- F8 : les apostrophes de `'<titre>'` dans les consignes qui citent `atelier adr new` (revue 2 de la tranche 9, entrée du 2026-12-06).
- F9 : porter dans `VOCABULARY` les libellés des relations (Parent, Dépendances, Origine, Remplace, Enfants) ; « Remplace » partage aujourd'hui `VOCABULARY.adr.fields.supersedes` (OD1).
- F10 : l'argument de `/atelier:adr` (numéro, choix) fait avertir `atelier agent-settings spec-critic` (« Argument … ignoré ») ; accepter un reste pour `spec-critic` (tranche 6).
- F11 : `/atelier:build` ne dit pas de créer l'ADR d'une décision de portée projet prise par l'implementer ; la revue sert aujourd'hui de filet (RD27).
- F12 : un ADR possible pour la règle « une contradiction avec un ADR en vigueur est bloquante en relecture » (AD7).

## 8. Verdict de revue
Revues : tranches 1 et 2, une chacune ; tranche 3, trois ; tranche 4, deux ; tranche 5, trois ; tranche 6, deux ; tranche 7, quatre ; tranche 8, deux ; tranche 9, trois (RB1 à RB3) ; tranche 10, deux ; tranche 11, trois (RB4, RB5) ; chantier, deux (RB6, ex-RD61). Au total 28 revues, 6 bloquants et 69 points à discuter ; la revue 2 du chantier ne relève aucun point et aucun point ne reste ouvert. Les points de surapprentissage (OB, OD) et de relecture d'ADR (AB, AD) sont traités dans `decisions.md`.

| Point | Traitement |
|---|---|
| RB1. En compagnon, `atelier adr` travaille dans le dépôt du client | corrigé (8a10483, tranche 10) |
| RB2. En compagnon, garde, fin de tour et close-check jugent les ADR du client | corrigé (8a10483, tranche 10) |
| RB3. La fusion a mis en vigueur les ADR 0016 à 0018 sans acceptation | corrigé (7be88b2) : remis proposés, acceptés en tranche 11 |
| RB4. Version 0.21.0 déjà prise par main | corrigé (96dc54f, e8b764f : 0.22.0) |
| RB5. La skill init dit « un compagnon par mission », contraire à l'ADR 0016 | corrigé (f7de992) |
| RB6 (ex-RD61). Essai d'AC-15 jamais mené | corrigé (essai consigné dans decisions.md : SB1 et RB1 sur FEAT-99) |
| RD1. Tests de TEC-39 et REF-34 modifiés par le commit de tests | exception acceptée (Didier, migration voulue par la spec) |
| RD2. Commits signalés par check-commits (ID d'EPIC-50) | exception acceptée (Didier, historique poussé non réécrit) |
| RD3. Lignes de champ d'exemple dans un commentaire du template | corrigé (66b0d55, dfa1ee7) |
| RD4. Chemins rendus non commitables pour un ADR jamais commité | corrigé (bf1937d, tests 6073806, b96072c) |
| RD5. Test du remplacement de 0010 cassé une fois 0010 dans superseded/ | test ajouté (6073806) |
| RD6. ADR remplacé cherché deux fois, refus en double | corrigé (bf1937d, 6073806) |
| RD7. Valeur de retour de registerPaths inutile | corrigé (f918b12) |
| RD8. readdirSync importé sans usage | corrigé (c3b3de6) |
| RD9. Échec de intent-to-add après les écritures | exception acceptée (Didier, échec bruyant et rare) |
| RD10. Refus de la garde qui conseille « Remplace » pour un ADR rejeté | corrigé (8c644c5) |
| RD11. Commentaire de isProtectedAdrPath contraire au code | corrigé (8c644c5) |
| RD12. Deux lecteurs de git status presque identiques | corrigé (53c2870) |
| RD13. Tests de fin de tour dans stop-hook-adr.test.mjs | exception acceptée (Didier, rangement sans rouvrir les tests) |
| RD14. adrFacts utilisé seulement par les tests | corrigé (d3868a3) |
| RD15. Conclusion et message de close-check qui orientent mal | corrigé (d3868a3) |
| RD16. Tests de parsePorcelainPathsWithSources mal rangés | corrigé (fccf40f) |
| RD17. Conclusion « seuls des ADR bloquent » sur une spec non signée | corrigé (7a7b899) |
| RD18. Message « sans numéro » incomplet | corrigé (7a7b899) |
| RD19. Import devenu inutile dans stop-hook-adr.test.mjs | corrigé (b4ddb7e, RD69), après une exception acceptée |
| RD20. Le spec-critic renvoie au §4 d'EPIC-50 | corrigé (15426b7) |
| RD21. OD34 annonce des numéros qu'il consomme | corrigé (decisions.md) |
| RD22. ADR et decisions.md du cadrage jamais commités par /atelier:new | corrigé (39d17de) |
| RD23. Les agents ne savent pas où sont les ADR proposés | corrigé (39d17de) |
| RD24. Consigne d'attente déplacée dans /atelier:plan | corrigé (39d17de) |
| RD25. Liste des ADR absente des entrées du reviewer | corrigé (39d17de) |
| RD26. /atelier:close muet sur le doublon et le nom non reconnu | corrigé (39d17de) |
| RD27. Rien ne dit de créer l'ADR à sign ni à build | corrigé (39d17de) pour sign ; reporté pour build (F11) |
| RD28. Forme « doit / ne doit jamais » mal placée | corrigé (39d17de) |
| RD29. Phrase coupée dans reviewer et spec-critic | corrigé (733496b) |
| RD30. /atelier:sign ne commite pas l'ADR | corrigé (733496b) |
| RD31. Renumérotation incomplète dans /atelier:close | corrigé (733496b) |
| RD32. « Commite la spec seule » contredit dans /atelier:new | corrigé (733496b) |
| RD33. Suppression de l'ancien fichier jamais commitée | corrigé (4abc7ab) ; commande `adr renumber` reportée (F7) |
| RD34. Report du contenu qui écrase le titre renuméroté | corrigé (4abc7ab) |
| RD35. /atelier:sign ne commite qu'un ADR créé | corrigé (4abc7ab) |
| RD36. Description de renumérotation sans numéro | exception acceptée (Didier, sans effet sur le commit) |
| RD37. README muet sur les ADR | corrigé (e8acacf) ; README réduit ensuite par la fusion de main (AC-16 amendé) |
| RD38. Rendu de `adrDir` non dit par init ni le site | corrigé (e6a1cb5, site en tranche 9) |
| RD39. `adrDir` à `/` final non normalisé | reporté (F1) |
| RD40. README : liste des refus de la clôture | corrigé (e8acacf) ; README réduit ensuite par la fusion de main |
| RD41. Page de clôture qui renvoie à /atelier:review | corrigé (1457220) |
| RD42. Limite des numéros en double trop promettante | corrigé (1457220, 1a97092) ; ADR en vigueur en double reporté (F7) |
| RD43. Refus de la CLI omis dans commandes.md | corrigé (1457220) |
| RD44. Imprécisions de rédaction du site | corrigé (1457220) |
| RD45. L'ADR 0014 fait renuméroter un ADR en vigueur | corrigé (6976c49) ; collision de deux ADR en vigueur reportée (F7) |
| RD46. Renvoi de close-check incomplet | corrigé (6976c49) |
| RD47. Section Process en compagnon avec l'`adrDir` du client | corrigé (8a10483, tranche 10) |
| RD48. commit-docs échoue sur un ADR jamais commité | corrigé (8a10483, tranche 10) |
| RD49. L'ADR 0014 muet sur la collision de deux ADR en vigueur | corrigé (7be88b2) |
| RD50. Choix de la fusion non consignés | corrigé (7be88b2) |
| RD51. Lecture de decisions.md en compagnon sans test | corrigé (160e59c, tranche 11) |
| RD52. Paramètres projectRoot qui reçoivent la racine d'atelier | corrigé (58968d4) |
| RD53. adr-companion.test.mjs réunit quatre domaines | exception acceptée (rangement sans rouvrir les tests) |
| RD54. Trois imprécisions du site | corrigé (58968d4) |
| RD55. isKnownToGit sans statut | écarté (échec quasi impossible) |
| RD56. OD36 et OD39 absents du journal | corrigé (journal du 2026-12-07) |
| RD57. Ligne commit-docs fausse pour un fichier neuf | corrigé (624d4b8) |
| RD58. commit-docs échoue sur un ancien chemin déjà retiré de l'index | corrigé (72578d9) |
| RD59. today() en UTC | reporté (F2) |
| RD60. Neutralité chez le client présentée comme acquise | corrigé (89c87e1) |
| RD61. Essais d'AC-14 et AC-15 sans trace | requalifié (RB6) |
| RD62. Spec d'EPIC-73 sur l'ancien modèle des ADR | reporté (F5) |
| RD63. Tests de RD58 : GIT_ENV recopié, étiquette AC-20 à tort | corrigé (6890659) |
| RD64. AC-16 non tenu pour README.md | spec amendée (7db0216) |
| RD65. FIX-54/F4 faite mais restée ouverte | spec amendée (7db0216) |
| RD66. EPIC-61 oublié par la suite RD62 | reporté (F5) |
| RD67. Options du spec-critic et page des sous-agents muettes sur /atelier:adr | corrigé (4770169) |
| RD68. Build du site non tracé | corrigé (build réussi, consigné dans decisions.md) |
| RD69. Import mort de l'exception RD19 | corrigé (b4ddb7e) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-08
