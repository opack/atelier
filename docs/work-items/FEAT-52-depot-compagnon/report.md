# Bilan : FEAT-52 Dépôt compagnon

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
Lot 3 d'EPIC-14. Atelier sait désormais encadrer un dépôt où l'on n'a pas le droit d'ajouter de fichiers, comme une mission chez un client. Configuration, chantiers et décisions vivent dans un dépôt compagnon, retrouvé par un registre de l'utilisateur à partir des remotes du projet. Le dépôt du client ne reçoit que du code, et rien d'atelier n'y apparaît.

Les 26 AC sont livrés en 11 tranches, avec 1071 tests verts. La version passe à 0.20.0. Les AC-4, AC-5 et AC-6 d'EPIC-14 deviennent atteignables.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : normalisation des URL de remote, pas de clé pour un remote local | livré | `companion.test.mjs` |
| AC-2 : `status --json` en compagnon (clone ssh, worktree), chemins absolus écrits avec des `/` | livré | `companion-roots.test.mjs`, `next-step-companion.test.mjs` |
| AC-3 : registre interrogé avec chaque remote, erreur si deux compagnons | livré | `companion-roots.test.mjs` |
| AC-4 : `.claude/atelier.json` du projet prioritaire, compagnon ignoré signalé | livré | `next-step-companion.test.mjs` |
| AC-5 : muet sans configuration, sans compagnon ou sans remote | livré | `companion-roots.test.mjs` |
| AC-6 : enregistrement, fusion, alias, aucune URL brute, refus (sans remote, racines imbriquées) | livré | `companion.test.mjs` |
| AC-7 : compagnon inutilisable : motif au démarrage, refus de la garde, erreur des commandes, `status` et bandeau ; registre illisible sans blocage en projet | livré | `companion-roots.test.mjs`, `next-step-companion.test.mjs`, `write-guard-companion.test.mjs` |
| AC-8 : session lancée dans un compagnon | livré | `next-step-companion.test.mjs` |
| AC-9 : configuration de la copie (`companion setup`), idempotente, refus d'un `settings.local.json` versionné ou illisible | livré | `companion-copy.test.mjs`, `next-step-companion.test.mjs` |
| AC-10 : exclusion de `.atelier/` posée avant toute création, worktree compris | livré | `companion-copy.test.mjs` |
| AC-11 : spec signée du compagnon protégée, configuration et registre refusés | livré | `write-guard-companion.test.mjs` |
| AC-12 : fichiers du client = code, `freePaths` déclarés seulement, `sensitivePaths` et `testPaths` du compagnon | livré | `write-guard-companion.test.mjs` |
| AC-13 : `next-id` lit le compagnon seulement, `reserves-id` répond oui | livré | `companion-roots.test.mjs`, `conventions-companion.test.mjs` |
| AC-14 : parcours TDD complet par la CLI en compagnon | livré | `companion-flow.test.mjs`, `review-companion.test.mjs` |
| AC-15 : amendement commité après la revue : revue périmée | livré | `review-companion.test.mjs` |
| AC-16 : `check-commits` depuis le `merge-base` | livré | `conventions-companion.test.mjs` |
| AC-17 : `commit-docs` : chemins nommés seulement, sujet d'atelier en compagnon, dossier des ADR accepté | livré | `commit-docs.test.mjs` |
| AC-18 : push du compagnon sans invite, borné, avertissement et code 0 | livré | `commit-docs.test.mjs` |
| AC-19 : aucune skill ni agent ne commite un document hors `commit-docs` | livré | `architecture-commits.test.mjs` |
| AC-20 : section Process injectée en compagnon, `check-process` en erreur | livré | `next-step-companion.test.mjs`, `docs-process.test.mjs` |
| AC-21 : suite existante verte, tests figés inchangés hors tolérance | livré | `npm test` (1071) ; retouches tolérées : TEC-39 et trois lignes du dossier du chantier (amendements d'AC-21), 4 tests de RD67 (exception acceptée) |
| AC-22 : variante compagnon de `/atelier:init` | livré | revue (tranche 9, revues 1 à 4) |
| AC-23 : skills et agents en compagnon (chemins absolus, pas de push du projet, clôtures, PR neutre) | livré | revue (tranches 8 et 10) |
| AC-24 : site qui explique le compagnon et ses limites | livré | `npm run build`, revue (tranche 11, revues du chantier) |
| AC-25 : ADR 0016 à 0018, réexamen de l'ADR 0011 | livré | revue ; réexamen ci-dessous (§3) |
| AC-26 : `close-check` d'un SPIKE en compagnon jugé sur le seul dépôt du projet | livré | `close-spike.test.mjs` |

Écarts par rapport à la spec signée, tous amendés :
- AC-2 : les deux dossiers sont absolus et écrits avec des `/`, mais les racines ne le sont pas.
- AC-21 : la tolérance est étendue aux lignes qui lisent ce format.
- AC-17 : le dossier des ADR est accepté.
- AC-22 : l'emplacement n'est redemandé que si le motif porte sur lui.
- AC-23 et §2 : seul l'EPIC sans branche d'intégration se clôt sans PR.
- AC-26 : ajouté en cours de route (SPIKE en compagnon).

La version prévue au plan, 0.19.0, est devenue 0.20.0 après la fusion de main (0.19.1).

## 3. Choix techniques
- **Une configuration résolue qui porte `atelierRoot`.** Les signatures `(projectRoot, config)` restent inchangées : `projectRoot` est la racine du code, et les documents se lisent par `atelierRootOf`. C'est ce qui a permis de garder les tests figés.
- **Une résolution des racines par commande ou hook.** `resolveRoots` lit les remotes et le registre, `decideRoots` (pur) décide. Tous les motifs d'un compagnon inutilisable passent par `roots.problem`, un seul texte pour `status`, le bandeau, les commandes et la garde.
- **Un registre en objet JSON plat `{ clé: chemin }`.** Un registre cassé lève une erreur et n'est jamais lu comme vide. Une clé dont l'hôte garde un `@` ou un `:` est refusée, pour qu'un secret n'entre jamais dans le registre.
- **Des chemins canoniques pour toutes les comparaisons** (`canonicalPath`, `isWithin` sensible à la casse quand il le faut). Le registre garde le chemin tel que donné.
- **Claude se lance à la racine git du projet en compagnon.** Hors de cette racine, le compagnon est inutilisable : la garde ne protégerait plus le reste du dépôt.
- **Une garde d'écriture à deux racines.** `locateFile` place chaque fichier dans une racine, puis `decideWrite` applique les règles de cette racine. Côté projet ne restent libres que les `freePaths` déclarés, `.atelier/**` et `settings.local.json`. Toute erreur de la garde avec un compagnon enregistré refuse l'écriture.
- **`commit-docs` comme seule voie de commit des documents** : `git add -A -- <chemins>` puis `git commit --only`. En compagnon, le sujet suit la convention d'atelier et le push se fait sans invite, en 8 s au plus. Un test d'architecture interdit les autres voies.
- **`reviewed_companion_commit`** permet de détecter un amendement fait après la revue, quand la spec et le code sont dans deux dépôts différents.
- **ADR :**
  - 0016 : les deux racines et le registre ;
  - 0017 : `done` dans un compagnon, en complément de l'ADR 0001 ;
  - 0018 : les commits du compagnon suivent la convention d'atelier.

  Ils sont numérotés après les numéros 0014 et 0015 déjà pris par FEAT-53.
- **Réexamen de l'ADR 0011 (AC-25) : il tient, mais plus pour longtemps.** Atelier ne sert toujours à aucun projet réel autre que ce dépôt. Le chantier s'est d'ailleurs appuyé sur l'ADR 0011 pour écarter des cas sans réalité (OD36, RD31 plink, RD58). En revanche, le compagnon existe précisément pour qu'atelier serve chez un client. Dès la première mission réelle, le registre, la configuration du compagnon et les champs d'en-tête deviennent des formats que quelqu'un utilise, et la règle doit être réexaminée à ce moment-là (suite F5). Aucun nouvel ADR ne remplace l'ADR 0011 aujourd'hui.

## 4. Éléments de code principaux
- `plugins/atelier/lib/companion.mjs` (pur) : `remoteKey`, `parseRegistry`, `mergeRegistry`, `decideRoots`, `locateFile`, `copyState`, `settingsProblem`. À lire en premier.
- `plugins/atelier/lib/cli/companion-roots.mjs` : chemin du registre (`CLAUDE_CONFIG_DIR`), clés des remotes, `canonicalPath`, `resolveRoots`, `registeredAsCompanion`.
- `plugins/atelier/lib/cli/companion.mjs` : `atelier companion register` et `atelier companion setup`, ainsi qu'`ensureAtelierDirectory`, qui pose l'exclusion de `.atelier/` avant chaque création.
- `plugins/atelier/lib/cli/common.mjs` : `resolveConfig`, `requireConfig` et `loadConfigOrFail` passent par la résolution des racines.
- `plugins/atelier/lib/write-guard.mjs` et `plugins/atelier/lib/cli/write-guard.mjs` : `decideWrite` par racine, `unusableCompanionRefusal`, `catch` de `hookGuard`. Côté `plugins/atelier/lib/common.mjs`, `nonCodePaths` selon le mode.
- `plugins/atelier/lib/commit-docs.mjs` et `plugins/atelier/lib/cli/commit-docs.mjs` : `atelier commit-docs`, choix du remote, push sans invite.
- `plugins/atelier/lib/cli/next-step.mjs` : `status --json` (`mode`, `codeRoot`, `atelierRoot`, `workItemsDirectory`, `copyConfigured`, `companionProblem`, `ignoredCompanion`), le bandeau et le démarrage de session. La section Process du compagnon est dans `plugins/atelier/lib/docs.mjs` et `plugins/atelier/lib/cli/docs.mjs`.
- Lecteurs basculés vers la racine d'atelier : `identifiers`, `pointer`, `relations`, `list`, `follow-ups`, `spec`, `tdd`, `review`, `close`, `conventions`. La table du plan dit, pour chaque appel git, quel dépôt il vise.
- Skills : `init` (variante compagnon en section finale), `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `follow-ups`. Elles passent toutes par `status --json` et `commit-docs`.
- Tests : `companion*.test.mjs`, `*-companion.test.mjs`, `commit-docs.test.mjs`, `architecture-commits.test.mjs`, `close-spike.test.mjs`, et les utilitaires de `test/helpers-companion.mjs`. Le projet de test contient des leurres (`[FEAT-9]`, `feat/FEAT-12-x`) qui font échouer un lecteur qui viserait le mauvais dépôt.
- Site : `site/projet/compagnon.md`, avec des renvois depuis l'installation, les commandes, la configuration, les limites et le glossaire.

## 5. Pistes écartées
- Deux FEAT au lieu d'un : écarté, parce que les tranches 2 à 8 dépendaient toutes de la résolution des racines.
- Un objet `roots` à la place de `projectRoot` : diff énorme, et des tests figés cassés.
- Appliquer `url.<base>.insteadOf` : cela coûte un appel git par remote, au-delà de la borne de performance. L'alias du registre en tient lieu.
- Prendre la racine git comme racine du code quand Claude est lancé dans un sous-dossier : Claude Code lit `settings.local.json` dans le dossier de lancement.
- Une commande de la CLI qui écrirait la configuration du compagnon : un concept de plus pour un cas d'installation. L'utilisateur l'écrit lui-même pour un compagnon déjà enregistré.
- La ligne `commit-docs` dans `templates/process.md` : `check-process` l'aurait exigée de tous les projets atelier.
- Commiter l'ADR proposé par git dans la skill `close` : cela aurait recopié en prose la logique du push sans invite. `commit-docs` accepte `decisionsDir` à la place.
- Écrire aussi les racines avec des `/` dans `status --json` : une dizaine de lignes de tests figés hors de la tolérance d'AC-21.
- Étendre la garde au reste des compagnons candidats quand le compagnon est inutilisable (RD78) : probabilité faible pour le prix d'une tranche de plus. La limite est documentée.

## 6. Dette assumée
- Le push de `commit-docs` vise la branche de même nom sur le remote, et non `branch.<b>.merge` (OD41).
- Le délai du push est de 8 s : sur un réseau lent, on obtient un avertissement et le commit reste local (OD42).
- `-o BatchMode=yes` suppose OpenSSH : une `core.sshCommand` vers plink fait échouer le push, avec un avertissement (RD31).
- Sous Windows, un helper d'identifiants externe peut survivre au processus git tué.
- `decisionsDir` n'est pas borné dans `commit-docs` (RD58, exception acceptée).
- Le test d'architecture d'AC-19 a des angles morts : `git add -A`, `git commit -a`, étapes écrites en prose (OD54).
- La ligne `commit-docs` injectée en compagnon est écrite en dur, et reste à reprendre avec la langue réglable (OD33).
- Une erreur de résolution de chemin est annoncée au démarrage comme un « registre illisible ».
- Après un déplacement du compagnon, l'ancien chemin reste dans `additionalDirectories`, sans danger (4D3).
- Avec un compagnon inutilisable, les specs des compagnons candidats ne sont pas protégées ; avec un registre ou un compagnon illisible, rien n'est protégé côté compagnon (RD78).
- Les limites documentées dans la page du compagnon :
  - `insteadOf` n'est pas appliqué ;
  - un `settings.local.json` avec BOM est refusé ;
  - une session lancée dans un sous-dossier du compagnon n'est pas reconnue ;
  - le compagnon ne fonctionne pas en session cloud ;
  - sur une branche partagée avec l'équipe du client, `check-commits` vérifie aussi leurs commits ;
  - un plugin chargé par `--plugin-dir` est signalé à tort comme absent du scope utilisateur.
- Des doubles imports restent dans des tests figés, à fusionner à la prochaine réouverture (RD5, RD36), ainsi que l'import `pointTo` inutilisé (RD26).

## 7. Suites
- F1 : faire refuser par la garde l'écriture du registre `companions.json` dans tous les modes où elle tourne, projet atelier compris. Aujourd'hui, depuis un projet atelier, un agent peut vider le registre, et atelier devient muet chez le client sans aucun signal (RD75, OD21).
- F2 : nommer la branche d'intégration d'un EPIC selon `branchFormat` (ou au choix de l'utilisateur) et la retrouver par le `branch:` de l'EPIC, au lieu de `epic/<ID>-<slug>`. À faire avant le premier EPIC à branche d'intégration chez un client, puisque le nom actuel laisse l'identifiant dans le dépôt du client (spec §2, hors périmètre).
- F3 : isoler l'environnement git des tests (`XDG_CONFIG_HOME`, `GIT_SSH`, configuration globale) et ajouter une intégration continue sous Windows. Trois tests de `setup` dépendent de la configuration git de la machine (decisions.md, tranche 6, RD31).
- F4 : à la fusion avec FEAT-53, adapter les ADR 0016 à 0018 au nouveau modèle d'ADR : dossier `docs/adr/`, pas de statut écrit.
- F5 : réexaminer l'ADR 0011 à la première mission réelle en compagnon. Le registre, la configuration du compagnon et `reviewed_companion_commit` deviennent alors des formats à faire évoluer avec une migration.

## 8. Verdict de revue
Revues : 34 passages du reviewer (de 1 à 4 par tranche, 3 sur le chantier), 2 bloquants et 83 points à discuter. La revue 3 du chantier (`794cbe8`) ne relève aucun point ; revue enregistrée à `e16cbc0`. Aucun point ne reste ouvert. Les points de surapprentissage (OB1 à OB6, OD1 à OD56) sont traités dans `decisions.md`.

| Point | Traitement |
|---|---|
| RB1. Compagnon dans le dépôt du client accepté quand Claude est lancé dans un sous-dossier | corrigé (6938d08) |
| RB2. `close-follow-up` refuse toujours en compagnon (branche unique = branche par défaut), conseil de créer une branche ; `git revert` et « fusionnée » faux en compagnon dans la skill `follow-ups` ; aucun test | corrigé (5774bfb) |
| RD1. Secret dans la clé par préfixe de transport `xxx::` ou `/` dans l'identifiant | corrigé (6938d08) |
| RD2. Chemin relatif enregistré sous sa forme canonique sur macOS (`process.cwd()` physique) | corrigé (b1d70ff) |
| RD3. Garde-fous OB1, OD3, OD4 (et RB1, RD1) sans test | test ajouté (2cc5a24) |
| RD4. `canonicalPath` lève une erreur brute de Node, hors du message de `register` | corrigé (b1d70ff) |
| RD5. Finitions : commentaire de `remoteKey` limité à l'hôte, double import de `node:fs` dans les tests | corrigé (b1d70ff) pour le commentaire ; import à fusionner à la prochaine réouverture des tests, accord de Didier |
| RD6. Résolution logique d'un chemin relatif (RD2) et message de RD4 sans test | test ajouté (5ea7b70), reporté de la tranche 2 |
| RD7. Message d'erreur qui cite le compagnon quand c'est la racine du projet qui échoue | exception acceptée (Didier, 2026-12-02) : le message de Node nomme déjà le vrai chemin, cas rare (droits refusés), rien n'est écrit |
| RD8. Racine du code = sous-dossier quand Claude est lancé dans un sous-dossier du dépôt du client | corrigé (edef527) |
| RD9. Compagnon égal au projet, contenu ou contenant vérifié seulement à l'enregistrement | corrigé (edef527) |
| RD10. `status --band` lit remotes et registre en mode projet sans s'en servir | corrigé (edef527) |
| RD11. Test étiqueté AC-4 (tranche 5) écrit en tranche 2 | corrigé (447f391) |
| RD12. Tests de `next-id` et `reserves-id` dans le fichier de la résolution des racines | corrigé (8d77b6d), reporté de la tranche 2 |
| RD13. Finitions : commentaire faux, expressions recopiées, variable mal nommée, `catch` défensif, double import, alias sans test, ligne vide | corrigé (edef527) pour le code ; tests (0b91f2d) pour le double import, le test des alias et la ligne vide |
| RD14. Compagnon égal au projet : motif « lance /atelier:init », cas « égal » du test qui passait pour une autre raison | corrigé (290f9dc) |
| RD15. Commentaire du `catch` de `resolveRoots` devenu faux, choix de RD8 non consigné | corrigé (290f9dc) |
| RD16. Motif « lance /atelier:init » pour un compagnon sans configuration, que la garde interdit d'écrire (OB3) | corrigé (eb3a240) |
| RD17. `repositoryRoot` en double de `repositoryRoots`, `catch` qui avale d'autres erreurs que « hors de git » | corrigé (eb3a240) |
| RD18. Finitions : commentaires périmés, `stateFileReason` exporté sans usage, `configName` recopié, `candidates` ambigu | corrigé (eb3a240) |
| RD19. `configFile` importé par un ré-export de `cli/companion-roots.mjs` en plus de son module | corrigé (02535a6) |
| RD20. Le refus d'un `.claude/settings.local.json` versionné conseille de modifier le dépôt du client | corrigé (c388ea6) |
| RD21. Tests d'OD16 rangés hors de `write-guard-companion.test.mjs`, import `node:path` en double dans `helpers-companion.mjs` | corrigé (aecc35d), reporté de la tranche 4 |
| RD22. Avec un `.claude/settings.local.json` versionné, l'accès par session conseillé laisse la copie « non configurée » pour toujours | corrigé (9a56c32), reporté de la tranche 4 |
| RD23. Chemin du compagnon non cité dans les commandes proposées | corrigé (a8d864d) |
| RD24. `status` (donc le bandeau) lit le fichier d'exclusion de git en projet atelier, appel git jeté | corrigé (b07b392) |
| RD25. Spec non amendée pour RD22 et 5D1 : §2 demande encore `/atelier:init` avec des réglages versionnés | spec amendée (8fbddc8) |
| RD26. Finitions : code mort de `companionFolderNotice`, double enveloppe du rendu de la section, double résolution de `check-process`, lectures en double au démarrage, commentaire d'`excludeText`, remplacement d'OD29 sur une phrase entière, import `pointTo` inutile dans `companion-copy.test.mjs:6` | corrigé (b07b392) ; l'import `pointTo` inutilisé reste (ligne figée, retrait réservé à une réouverture), exception acceptée par Didier ; le registre reste lu deux fois au démarrage (deux questions distinctes |
| RD27. `decisions.md` cite `renderedProcessFor`, supprimée par la correction de RD26 | corrigé (11b086b) |
| RD28. `close-check` d'un SPIKE en compagnon applique les dossiers du compagnon au dépôt du projet et refuse un SPIKE sans commit dans le projet | corrigé (bae20f5), reporté à la tranche 8 |
| RD29. En compagnon, l'indication de commit de `set-reviewed` suit le `commitFormat` du client au lieu de renvoyer vers `atelier commit-docs` | corrigé (bae20f5), reporté à la tranche 8 |
| RD30. `index.lock` pris : seul le message brut de git, en anglais, est affiché, et il conseille de supprimer le verrou | corrigé (e6e5294) |
| RD31. ssh : `-o BatchMode=yes` toujours ajouté à `core.sshCommand` (plink le refuse), et le test ssh n'isole pas `GIT_SSH` | corrigé (419581c) |
| RD32. Chemins absolus non cités dans les commandes des skills : barres obliques inverses de Windows perdues sous Git Bash, espaces coupés | corrigé (63fb515) |
| RD33. En compagnon, `/atelier:use` §3 et `/atelier:sign` (refus de signer) poussent encore la branche du projet chez le client | corrigé (960d70d), reporté de la tranche 10 |
| RD34. `/atelier:close` propose un ADR dans `docs/decisions/`, chemin relatif au dossier courant | corrigé (63fb515) |
| RD35. Les skills disent lire `workItemsDir` dans `atelier status --json`, qui ne le donne pas | corrigé (63fb515) |
| RD36. Restes de forme dans les skills et les tests | corrigé (63fb515) |
| RD37. Le commentaire de `slashed()` dit tous les chemins absolus de `status --json` écrits avec des `/`, alors que les racines gardent la forme de leur source | corrigé (95c7b72) |
| RD38. En compagnon, l'ADR proposé par `/atelier:close` n'est jamais commité, et rien ne le signale | corrigé (960d70d), reporté de la tranche 10 |
| RD39. `workItemsDirectory` calculé par `resolve`, les autres lecteurs par `join` : justification de `decisions.md` trompeuse | corrigé (e32c12f) |
| RD40. Réparation d'un compagnon inutilisable : « redemande l'emplacement » pour des motifs qu'elle ne règle pas (sous-dossier, configuration ou registre illisible, accès refusé) ; risque de pointer le registre sur un compagnon vide | corrigé (96b51e2) |
| RD41. « Ignore les sections 2 et 3 » laisse le §4 (commit dans le projet) applicable en compagnon | corrigé (96b51e2) |
| RD42. Compagnon existant : rien ne fait vérifier `branchFormat` et `commitFormat` | corrigé (96b51e2) |
| RD43. C2 : le remote exploitable est celui du projet, à vérifier avant de créer le compagnon | corrigé (96b51e2) |
| RD44. Description et introduction restées « une fois par projet », section Process du `CLAUDE.md` | corrigé (96b51e2) |
| RD45. « `setup` met à jour `additionalDirectories` » alors qu'il ajoute sans retirer l'ancien chemin | corrigé (96b51e2) |
| RD46. « Vérifie sans rien exécuter » empêche de lire `CLAUDE_CONFIG_DIR` | corrigé (96b51e2) |
| RD47. « Relance la session » ne suffit pas avec un `.claude/settings.local.json` versionné | corrigé (96b51e2) |
| RD48. Exemple de configuration réduit à `types`, règle des contrôles non rappelée, dossiers créés en dur | corrigé (96b51e2) |
| RD49. AC-22 dit « elle le redemande sinon », la conduite par famille de motifs (RD40) ne redemande pas toujours l'emplacement | spec amendée (b9e9890) |
| RD50. « Ne redemande jamais l'emplacement » contredit le motif de la CLI, qui propose de retirer l'entrée d'un dossier enregistré par erreur | corrigé (dcffac2) |
| RD51. La réparation passe par C4, que la garde refuse au même emplacement que l'entrée enregistrée | corrigé (dcffac2) |
| RD52. Règle des contrôles renvoyée au §2 ignoré en compagnon, seuil devenu « vite » | corrigé (dcffac2) |
| RD53. Compagnon enregistré par erreur : l'exception passe de C2 à C5 sans C4 (création ou vérification des conventions) | corrigé (d254bde) |
| RD54. Recréation au même emplacement : ni dossiers ni commit initial du compagnon, configuration jamais versionnée | corrigé (d254bde) |
| RD55. En compagnon, la clôture saute la PR de tout EPIC, y compris un EPIC à branche d'intégration ; lien de PR demandé pour un EPIC ou un SPIKE | corrigé (a716c96) |
| RD56. `/atelier:new` §7 en compagnon affirme l'identifiant réservé même si `commit-docs` n'a rien poussé | corrigé (a716c96) |
| RD57. Repli `?? DEFAULT_CONFIG.decisionsDir` inutile (`requireConfig` fusionne déjà les défauts), et entrée de `decisions.md` fondée dessus | corrigé (a716c96) |
| RD58. `decisionsDir` non borné : un dossier des ADR large ouvre `commit-docs` à tout l'arbre | exception acceptée (Didier) : aucun cas réel, `init` écrit `docs/decisions` (ADR 0011) ; au plus une ligne de doc en tranche 11 |
| RD59. `init` : commit de la configuration réécrite en échec si elle ne diffère pas de `HEAD`, sujet d'installation pour une réparation | corrigé (a716c96) |
| RD60. AC-23, le §2 de la spec et `decisions.md` disent encore « EPIC : aucune PR » en compagnon, alors que la skill garde la PR d'un EPIC à branche d'intégration (RD55) | spec amendée (9e60c98) |
| RD61. `new` §7 cite « pas de remote » parmi les avertissements de `commit-docs`, qui ne dit rien sans remote | corrigé (dbd6fc4) |
| RD62. `close` §3 : PR d'un EPIC à branche d'intégration « vers la branche par défaut », contraire à la `baseBranch` de la sous-puce (sous-EPIC) | corrigé (dbd6fc4) |
| RD63. `new` §7 : la consigne « sans remote dans le compagnon » ne dit pas comment le constater | corrigé (b7b0fd7) |
| RD64. Site et ADR 0017 : « un SPIKE se clôt sans branche dans le projet », faux (sa branche du projet est exigée) | corrigé (444b83d) |
| RD65. Tableau de la garde d'écriture faux en compagnon (fichiers hors du projet, création de `.claude/atelier.json`) | corrigé (444b83d) |
| RD66. `site/cycle/revue.md` non mis à jour pour `commit-docs` en compagnon, malgré l'annonce de `decisions.md` | corrigé (444b83d) |
| RD67. Tests figés de la tranche 2 modifiés pour le format `{ lines, footer }` de FEAT-65 (ced69a2) ; `decisions.md` se contredit sur leur réouverture | exception acceptée (Didier) : format imposé par le contrat de FEAT-65 venu de main, seule la lecture change, aucune assertion affaiblie (vérifié par le reviewer) ; journal corrigé dans `decisions.md` |
| RD68. Site : « Registre » hors de l'ordre du glossaire et ambigu ; `companion register` présenté comme à lancer soi-même, sans dire que le dossier n'est pas vérifié ; `ignoredCompanion` absent de `commandes.md` | corrigé (444b83d, 5774bfb pour `ignoredCompanion`) |
| RD69. Skill `follow-ups` en compagnon : `git restore <bilan>` lancé depuis le projet échoue, `revert` conseillé non poussé | corrigé (8f32295) |
| RD70. Note de la garde d'écriture : registre dit « régi » sans dire qu'il est refusé, fichiers sensibles et fichiers libres du compagnon absents | corrigé (8f32295) |
| RD71. `close-follow-up` détecte le compagnon par `atelierRoot === projectRoot` au lieu de `config.mode` | corrigé (eba55b6) |
| RD72. Test `companion-follow-ups.test.mjs` hors du schéma `<domaine>-companion`, troisième copie de `GIT_ENV` | corrigé (eba55b6) |
| RD73. Skill `follow-ups` : `git -C "<atelierRoot>" push` après le revert échoue sans branche suivie ni remote (`commit-docs` pousse `<remote> <branche>` sans `-u`) | corrigé (5acf4c0) |
| RD74. Note de la garde d'écriture : « règles 2 à 4 » laisse croire que `.atelier/**` du compagnon est refusé | corrigé (5acf4c0) |
| RD75. ADR 0016 et `configuration.md` disent le registre refusé à l'agent, alors qu'il est libre hors du mode compagnon (limite OD21 non documentée) | corrigé (13b449b) |
| RD76. Limites OD2, OD28, OD34 et RD8 promises pour la tranche 11 absentes de la page du compagnon | corrigé (13b449b) |
| RD77. Pages de référence (CLI, démarrage de session) décrivent le seul mode projet | corrigé (13b449b) |
| RD78. Compagnon inutilisable : la spec signée du compagnon n'est plus protégée par la garde | corrigé (13b449b) |
| RD79. `skills/new` : « dossier des chantiers » du `git show` des EPIC non défini (chemin absolu : `git show` en échec) ; en compagnon, `git show` et `fetch` visent le projet | corrigé (13b449b) |
| RD80. `skills/new` §3.3 : en compagnon, le « fetch du 1. » vise désormais le compagnon, alors que la branche d'intégration est dans le projet | corrigé (7dcac36) |
| RD81. Page du compagnon : « un fichier du client sous `docs/decisions/` est du code à retirer » n'est vrai que hors des `freePaths` déclarés | corrigé (7dcac36) (choix de Didier) |
| RD82. Registre refusé aussi quand le compagnon est inutilisable (non dit dans `configuration.md`) ; compagnon illisible absent des limites | corrigé (7dcac36) (choix de Didier) |
| RD83. `skills/new` §3.3 : retirer le préfixe `atelierRoot` de `workItemsDirectory` échoue à la lettre sous Windows (séparateurs différents) | corrigé (7dcac36) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-05
