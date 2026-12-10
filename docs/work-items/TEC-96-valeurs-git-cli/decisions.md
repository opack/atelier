# Décisions : TEC-96 Valeurs git des skills et du reviewer rendues par la CLI

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : relevé des divergences prose / code et règles retenues (AC-1)
- Contexte : AC-1, avant tout code. Relevé sur l'arbre au commit 1776117 (`main` 8eda450 fusionné). Pour chaque doublon du §3 : ce que dit la prose, ce que fait le code, l'écart, la règle retenue. « R » désigne le remote retenu par la règle 1 ; « la branche concernée » est celle qu'on lit ou qu'on pousse.

1. **Remote d'une branche.**
   - Prose (`new` §3 et §7, `use` §3, `follow-ups`) : remote suivi par la branche courante, sinon `origin`, sinon l'unique ; plusieurs sans issue : demander ; aucun : ni fetch ni push.
   - Code : `pushRemote` (`lib/commit-docs.mjs`) suit la prose, pour le compagnon seulement ; `REMOTE = 'origin'` en dur dans `integrationRefs` (`lib/cli/integration.mjs`) et dans `integrationBase` de `lib/cli/ready.mjs` (`list --ready`), seconde copie du choix entre locale et distante ; `baseRefOf` passe par `defaultBaseRef`, dont `BASE_REF_CANDIDATES` (`lib/cli/identifiers.mjs`) ne connaît que `origin`.
   - Écart : sur un dépôt dont le remote suivi n'est pas `origin` (ou sans `origin`), la skill pousse et fetch sur un remote et les commandes lisent la branche d'intégration et la branche par défaut sur un autre, ou ne les trouvent pas. La prose lie le remote à la branche courante : `set-reviewed` et `close-check` liraient une branche d'intégration sur un remote différent selon la branche où l'on se trouve.
   - Règle retenue : une seule fonction pure (`lib/remote.mjs`). Le remote d'une branche concernée est celui qu'elle suit en local (`branch.<nom>.remote`, s'il existe encore), sinon `origin`, sinon l'unique remote ; sinon aucun. Pour la branche courante (push, fetch), c'est la règle de la prose ; pour une branche d'intégration, la branche concernée est la branche d'intégration elle-même, pas la branche courante. Sans branche concernée (branche par défaut, dépôt), `origin`, sinon l'unique. Cas sans issue (plusieurs remotes, aucun suivi, pas d'`origin`) : la fonction ne choisit pas et rend l'absence de choix (`remote: null` et la liste des remotes), jamais une erreur levée (RD1). Chaque lecteur la traite selon son rôle : `status`, le bandeau et les hooks prennent le chemin existant « branche par défaut inconnue » (rien ne plante), avec un message qui nomme les remotes ; les commandes qui jugent (`check-commits`, `set-reviewed`, `close-check`, `base`, `list --ready`) refusent ; le push du compagnon avertit et ne pousse pas, sans faire échouer `commit-docs` (ADR 0018) ; `atelier remote --json` rend `remote: null` avec la liste, et la skill relaie le message de la CLI sans poser de question (RD20 de la revue 1 de la tranche 2). Le message de refus nomme les remotes et la façon de trancher : renommer l'un d'eux `origin` (`git remote rename <nom> origin`) ou, pour une branche lue ou poussée, régler son suivi ; pour la branche par défaut, qui ignore le suivi, le renommage seul (RD13) ; aucune option ni clé nouvelle (RD5, ADR 0011).
2. **Branche par défaut.**
   - Prose (`use` §3) : `git symbolic-ref --short refs/remotes/<remote>/HEAD` sans le préfixe, à défaut `main`, puis `master`, s'ils existent sur le remote.
   - Code : `defaultBaseRef` essaie `origin/HEAD`, `origin/main`, `origin/master`, puis `main` et `master` en local ; `defaultBranchName` retire `origin/` ; `referenceBranchRef` lit `origin/HEAD`. Lecteurs du nom ou de la ref (RD3) : `baseRefOf` et `baseRefChoiceOf` (`lib/cli/integration.mjs`), `refsToExclude` (`lib/cli/slices.mjs` : `check-commits`, fichiers livrés d'une tranche), `defaultBranchOf` (`status` et bandeau par `workItemBaseOf`, `follow-ups close`, `close-check` dans `lib/cli/close.mjs`), `new-tests` (`default-branch-unknown`).
   - Écart : la prose s'arrête au remote, le code retombe sur les branches locales même quand un remote existe ; le code ne connaît qu'`origin`.
   - Règle retenue : `<R>/HEAD` résolu, sinon `<R>/main`, sinon `<R>/master` ; les branches locales `main` puis `master` seulement sans aucun remote (dépôt local, dépôts de tests : cas réel). Avec un remote où rien n'est trouvé : branche par défaut inconnue (message qui nomme les candidats essayés sur R). Le repli local quand un remote existe n'a pas de cas réel (ADR 0011). Sans `<R>/HEAD` (clones des sessions cloud ; `git fetch` le crée depuis git 2.48) : les tests couvrent les deux cas.
   - Branche locale de même nom quand un remote existe : elle ne *désigne* pas la branche par défaut, mais `refsToExclude` continue d'exclure `refs/heads/<nom>` en plus de `<R>/<nom>` : ses commits non poussés ne sont pas ceux du chantier (RD3, comportement documenté dans `site/reference/limites.md`).
   - Branche par défaut inconnue (`null`), lecteur par lecteur (RD2) : `status` et le bandeau l'affichent comme aujourd'hui ; les commandes qui jugent refusent avec le message de la règle ; `follow-ups close` refuse (« branche par défaut inconnue »), au lieu de laisser passer une fermeture qui pourrait se faire sur elle ; `new-tests` garde `default-branch-unknown`, son message nomme R ; forme du push : voir règle 8.
3. **Branche d'intégration : ref retenue.**
   - Prose (`new` §3, `review` §2, `close`) : la plus avancée entre la locale et `<remote>/<branche>` (celle qui contient l'autre, ou la seule qui existe) ; divergées ou absentes : arrêt et demande de synchroniser (`git merge --no-edit <remote>/<branche>`, puis `git push`) ou de `git fetch`.
   - Code : `integrationRefChoice` (`lib/integration.mjs`) suit la prose, sur `origin` seulement ; le message d'`integrationAction` écrit `origin/<branche>` en dur.
   - Écart : le remote seul.
   - Règle retenue : celle du code, sur R de la branche d'intégration (règle 1) ; le message nomme R.
4. **Base de la revue** (`review` §2).
   - Prose : `git merge-base HEAD <baseBranch>` ; branche d'intégration : règle 3 ; branche par défaut : la locale, sinon `<remote>/<baseBranch>` si la locale n'existe pas ; `baseBranch` nul : indice `git symbolic-ref … origin/HEAD`.
   - Code : `baseRefOf` prend la ref de `defaultBaseRef`, donc la branche distante d'abord ; `check-commits` et `set-reviewed` font de même.
   - Écart : la prose prend la locale d'abord, le code la distante.
   - Règle retenue : celle du code, `<R>/<branche par défaut>` (règle 2) : c'est la référence partagée, et `set-reviewed` juge déjà sur elle ; une locale en retard ou en avance (commits non poussés) fausserait la base. L'indice `symbolic-ref` disparaît au profit du message de la commande.
5. **EPIC à branche d'intégration ouverts** (`new` §3).
   - Prose : branches `epic/*` (`git branch -a --list '*epic/*'`), spec lue par `git show`, `integration_branch: yes`, statut ni `done` ni `abandoned` ; en compagnon, les specs du compagnon.
   - Code : `workItemIndex` (`lib/cli/relations.mjs`) lit les specs de toutes les branches ; `hasIntegrationBranch` (`lib/integration.mjs`).
   - Écart : la prose ne regarde que les branches nommées `epic/*` ; l'index lit toutes les branches.
   - Règle retenue : l'index, EPIC avec `integration_branch: yes` dont la version de sa branche d'intégration (ref de la règle 3) n'est ni `done` ni `abandoned` ; même lecture en compagnon (l'index lit déjà le compagnon). Un EPIC dont la ref de la règle 3 est en erreur (divergée, ou absente sur son R alors que l'index l'a vue sur un autre remote : l'index lit tous les remotes, la règle 3 un seul) est listé avec la raison, comme `list --ready` signale déjà une base indisponible, jamais écarté en silence (RD7).
6. **Point de départ d'un chantier** (`new` §3).
   - Prose : avec parent, `atelier base --parent` puis la ref de la règle 3 ; sans parent, « la branche par défaut à jour ».
   - Code : `atelier base --parent` rend un nom de branche, pas la ref.
   - Écart : « à jour » n'est pas défini en prose (locale ou distante).
   - Règle retenue : la commande rend la ref de départ : règle 3 pour une branche d'intégration, `<R>/<branche par défaut>` après fetch sinon (règle 4). `--no-track` reste à la skill.
7. **Branches de clôture** (`close`).
   - Prose : branche d'un EPIC réutilisée si elle existe, sinon créée depuis `baseBranch` à jour ; branche d'intégration : règle 3 ; branche par défaut fusionnée dans la branche d'intégration par `git merge --no-edit <branche par défaut>` (nom local) ; base fusionnée dans un SPIKE : règle 3 ou `<remote>/<branche>`.
   - Code : `integrationRefChoice`, `baseRefOf`.
   - Écart : la fusion de la branche par défaut dans la branche d'intégration prend la locale, celle du SPIKE la distante.
   - Règle retenue : fusion de la branche par défaut dans la branche d'intégration, et base d'un SPIKE sans branche d'intégration : `<R>/<branche par défaut>` après fetch (règle 4), une locale en retard ferait manquer des commits. Branche d'un EPIC créée : depuis la ref de départ de la règle 6, donc la branche d'intégration du parent (règle 3) pour un sous-EPIC, la branche par défaut sinon (RD7).
8. **Forme du push** (`new` §7, `use` §3).
   - Prose : branche courante = branche par défaut : pas de push ; suivi d'une branche distante autre que la branche par défaut : `git push <remote> HEAD:<nom distant>` (`branch.<b>.merge` sans `refs/heads/`) ; sinon `git push -u <remote> <branche>`.
   - Code : aucun.
   - Règle retenue : celle de la prose, rendue par `atelier remote --json` (remote de la règle 1, branche par défaut de la règle 2) ; la skill lance le push. Branche par défaut inconnue : la forme est « inconnue », la skill ne pousse pas et le dit, au lieu de retomber sur `HEAD:<nom distant>` qui pourrait viser la branche par défaut (RD2).
9. **Présence d'un remote** (`list`, `follow-ups`, `new` en compagnon).
   - Prose : `git remote` vide ou non ; fetch de tous les remotes sinon.
   - Code : lecture de `git remote` dans `pushCompanion`, sans commande.
   - Règle retenue : identique, rendue par `atelier remote --json` (projet ou compagnon) ; `fetch --all` reste à la skill.
10. **Remote exploitable** (`init`).
    - Prose : `git remote -v`, ni aucun, ni seulement des chemins locaux ; sinon proposer `git remote add origin <url>`.
    - Code : `repositoryKeys` (`lib/cli/companion-roots.mjs`) ignore les remotes locaux ; `register` refuse avec le même conseil.
    - Règle retenue : `repositoryKeys`, rendue par `atelier remote --json` ; le conseil devient `git remote add <nom> <url>`.
11. **Spec à commiter** (`use` §2).
    - Prose : `git status --porcelain` de la spec (diffère de `HEAD` : commit), `git diff HEAD` (autres lignes que `branch:`, ou spec non suivie : demander).
    - Code : `atelier use` compare au disque.
    - Règle retenue : `atelier use` compare à `HEAD` et dit : rien à commiter, commit sans demander (seul `branch:` diffère), ou demander (spec non suivie, ou autres lignes) ; la question reste à la skill.
12. **Travail commité, dernier commit poussé** (`review` §1).
    - Prose : `git status --porcelain` « sans code modifié » ; « s'il n'est pas poussé » sans règle.
    - Code : `uncommittedFiles` (`lib/cli/common.mjs`).
    - Règle retenue : la CLI rend les fichiers non commités (la skill s'arrête s'il y en a, hors fichiers ignorés par git) et si `HEAD` est poussé : ancêtre de la branche suivie (`@{u}`), sinon de `<R>/<branche courante>` ; sans l'une ni l'autre, non poussé.
13. **Configuration du compagnon** (`init`).
    - Prose : `git -C <compagnon> status --porcelain -- .claude/atelier.json` : nouvelle, modifiée ou inchangée, donc commit et sujet (`install` jamais commitée, `restore` sinon).
    - Code : aucun.
    - Règle retenue : la CLI rend l'état (nouvelle, modifiée, inchangée) ; la skill commite avec le sujet correspondant.
14. **Mesures du reviewer** (`agents/reviewer.md`).
    - Prose : lignes à la base (`git show <base>:<ancien chemin> | wc -l`, ancien chemin par `git diff --find-renames --name-status <base>...HEAD`, 0 pour un fichier créé) et dans `HEAD`, hors Markdown, JSON et fichiers générés ; fusions de la branche par défaut reconnues à leur second parent (`git merge-base --is-ancestor <commit>^2 <branche par défaut>`), les autres étant des fusions d'enfants.
    - Code : aucun (`isAncestor` sans la règle).
    - Règle retenue : celle de la prose, rendue par `atelier review-measures --json` ; « branche par défaut » = `<R>/<branche par défaut>` (règle 2). Un fichier supprimé compte 0 ligne dans `HEAD`.
15. **Textes affichés qui nomment `origin`.** `commit-docs` (« plusieurs remotes sans « origin » »), `register` (`git remote add origin <url>`), `list --ready` (« ni origin/HEAD, ni origin/main… »), `integrationAction` (`origin/<branche>`), et la prose de `write-tests` (§3, `git remote set-head origin --auto` conseillé pour `default-branch-unknown`, hors inventaire de TEC-95, RD4 : la skill citera le message de `new-tests`, qui nommera R) : construits à partir de la règle (candidats et remote réellement essayés), plus aucun `origin` en dur hors de `lib/remote.mjs` (AC-2).

- Écarté : le remote de la branche courante pour toute lecture (prose actuelle), parce que deux commandes lancées depuis deux branches liraient la même branche d'intégration sur deux remotes ; `origin` seul, parce qu'un dépôt sans `origin` (fork, remote renommé) est un cas réel des dépôts clients d'EPIC-14 ; la branche locale d'abord pour la base, parce que `set-reviewed` juge sur la distante.
- Conséquence : la tranche 1 code les règles 1 à 4 et 15, les tranches 2 à 5 les commandes et la prose (numérotation du plan en 6 tranches). Changement visible : sur un dépôt avec remote, plus de repli sur `main`/`master` locaux ; sans `origin`, les commandes lisent le remote suivi ou l'unique au lieu de ne rien trouver.
- Portée : projet, ADR 0028

## 2026-12-09 : valeurs rendues par trois commandes rangées par usage
- Contexte : plan, approche validée par Didier.
- Écarté : une commande fourre-tout (`atelier git-values`), parce qu'elle mêle quatre domaines dans un module vite au-delà de 400 lignes ; le passage par `status`, parce que `lib/cli/next-step.mjs` est déjà chargé et touché par TEC-101 et TEC-105.
- Conséquence : `atelier remote --json`, `atelier base` étendu, `atelier review-measures --json`.

## 2026-12-09 : tranche 1 fusionnée avec la tranche 2 (plan en 6 tranches)
- Contexte : revue 1 de la tranche 1. `set-reviewed` refuse une tranche qui ne livre que des fichiers du dossier du chantier (« tranche vide », règle de FIX-48, AC-2) : c'est le cas du relevé et de l'ADR proposé, seuls livrables de la tranche 1.
- Écarté : un FIX pour qu'un ADR proposé compte comme livré, parce qu'il revient sur une règle voulue par FIX-48 et bloque TEC-96 ; un livrable artificiel hors du dossier.
- Conséquence : la tranche 1 couvre le relevé, l'ADR 0028 et la règle du remote dans la CLI (AC-1, AC-2, AC-7, TDD oui) ; les tranches 3 à 7 deviennent 2 à 6. La revue 1 de la tranche 1 (documents) est consignée ; la validation de la tranche viendra après le code. Choix de Didier.

## 2026-12-09 : suite pour le bilan, contexte propre après une revue
- Contexte : après la revue de la tranche 1, Didier demande si la méthode dit quand repartir d'un nouveau fil. Elle le dit après `/atelier:plan` et après `/atelier:write-tests`, pas à la fin de `/atelier:review` (passage à la tranche suivante, à la revue du chantier ou à la clôture).
- Conséquence : suite à inscrire au bilan de TEC-96 (accord Didier) : la fin de `/atelier:review` conseille de repartir d'un contexte propre, comme `plan` et `write-tests`, et `site/agent/sessions.md` liste les étapes après lesquelles repartir. Hors du périmètre de TEC-96.

## 2026-12-09 : tests figés d'anciens chantiers complétés pour déclarer leur remote
- Contexte : écriture des tests de la tranche 1. La règle du remote (ADR 0028) ne lit que les remotes déclarés et n'utilise plus `main` ni `master` en local quand un remote existe. 14 tests figés (FEAT-21 AC-6, FEAT-47 AC-10, FEAT-52 AC-16 et AC-26, FEAT-86 AC-4, FIX-54 AC-6, TEC-95 AC-1 et AC-2) simulaient un remote sans le déclarer (refs `origin/*` écrites à la main) ou déclaraient un remote jamais récupéré (dépôt client du compagnon). Mesuré sur un prototype jetable de la règle.
- Écarté : assouplir la règle (remotes déduits de `refs/remotes/*`, repli sur le `main` local), parce que c'est l'alternative que l'ADR 0028 rejette, et pour aucun cas réel.
- Conséquence : 11 lignes ajoutées dans 6 fichiers (`git remote add origin`, `refs/remotes/origin/main` ; dans `helpers-companion.mjs`, après le commit leurre), sans aucune ligne ni assertion modifiée. Choix de Didier.

## 2026-12-09 : implémentation de la tranche 1 et points de surapprentissage
- Contexte : `/atelier:build` de la tranche 1 (règle du remote en code). Décisions de l'implémentation, puis traitement des points OD1 à OD6 du sous-agent overfit-checker.
- `DEFAULT_REMOTE` (`lib/remote.mjs`) est le seul `origin` en dur. `integrationRefChoice` le garde en valeur par défaut, parce que le test figé FEAT-47 AC-14 (`integration.test.mjs`) l'appelle sans remote. `pushRemote` reste exporté par `lib/commit-docs.mjs` (délégation à `remoteChoice`) pour le test figé de `commit-docs`. Le remote d'une branche d'intégration n'entre pas dans le JSON de `list --ready` (contrat figé par `ready-integration.test.mjs`) : il passe par un argument de `formatReady`.
- OD1 (corrigé) : `close-follow-up` refuse quand la branche par défaut est inconnue, hors compagnon (règle 2, RD2). Test ajouté par réouverture (54bb9ec).
- OD2 (corrigé) : une branche d'intégration sans remote choisi (plusieurs remotes, ni `origin` ni suivi) fait refuser `check-commits`, `set-reviewed` et `close-check` (raison `remote-unchosen`) ; `list --ready` ne juge pas les chantiers qui en dépendent et l'écrit sur stderr, sans nouvelle cause JSON. Tests ajoutés par réouverture (54bb9ec).
- OD3 (corrigé en partie) : défaut `origin` retiré d'`integrationAction` et de `formatReady` ; gardé dans `integrationRefChoice` (test figé, voir plus haut).
- OD4 (corrigé) : mesuré, `status` et le bandeau passaient de 21 à 27 lancements de git, `list --ready` de 8 à 10. Remotes et branche par défaut lus une fois par racine et par processus : 18 et 9. Écarté : déduire les remotes des refs déjà lues, qui ferait disparaître un remote jamais récupéré (contraire à l'ADR 0028). Aucune commande ne change un remote en cours de processus : pas d'invalidation.
- OD5 (reporté, tranche 2) : `pushRemote` n'a plus d'usage en production ; le retirer demande de rouvrir le test figé de `commit-docs`, à faire avec `atelier remote --json`.
- OD6 (corrigé) : ponctuation doublée des messages de refus.

## 2026-12-09 : revue 3 de la tranche 1, corrections RD13 à RD16
- Contexte : revue 3 de la tranche 1 (code de la règle du remote), traitement validé par Didier. Tests rouverts (db12723) pour RD13, RD14 et RD16, regelés (cf83737).
- RD13 : `remoteRefusalMessage(remotes, context)` prend un contexte obligatoire : `default` (branche par défaut, qui ignore le suivi) ne propose que le renommage d'un remote en `origin` ; `branch` (branche lue ou poussée) propose le renommage ou le suivi. Un contexte inconnu lève une erreur, pour qu'une faute de frappe se voie ; écarté : traiter toute autre valeur comme `branch`. Le message finit par la commande, sans parenthèse finale, ce qui supprime la double parenthèse chez les appelants qui l'encadrent ; écarté : retoucher chacun des appelants. « celui du dépôt du projet », faux pour le push du compagnon, devient « celui à utiliser ». ADR 0028 et entrée 1 du relevé alignés.
- RD14 : `new-tests --json` rend le motif `remote-unchosen` tel quel ; `write-tests/SKILL.md` §3 et `site/reference/commandes.md` le citent.
- RD15 : les tests de la règle du remote appliquée par les commandes vivent dans `test/remote-git.test.mjs` (la règle pure dans `test/remote.test.mjs`), pas dans les fichiers de tests de chaque commande comme le disait le plan : le domaine testé est la règle, pas la commande. Les tranches 2 à 5, TEC-102 et TEC-105 y ajoutent leurs tests du remote (scission `remote-git-<sous-domaine>` au-delà de 400 lignes). Écarté : déplacer les tests, qui demanderait une réouverture sans gain.
- RD16 : test du repli sans `<R>/HEAD` (retiré par `git remote set-head <R> -d`), indépendant de la version de git.
- OD7 (corrigé, accord Didier) : contrôle de surapprentissage de ces corrections. Le conseil de suivi nommait `<remote>/<branche>` sans la branche locale, que git aurait prise pour la branche courante alors que la branche concernée est souvent la branche d'intégration : `remoteRefusalMessage` reçoit la branche (facultative, placeholders sans elle) et écrit `git branch --set-upstream-to=<remote>/<b> <b>` ; le push du compagnon précise que la commande se lance dans le dépôt compagnon.

## 2026-12-09 : implémentation de la tranche 2 et points de surapprentissage
- Contexte : `/atelier:build` de la tranche 2 (`atelier remote --json`, prose du fetch et du push). Décisions de l'implémentation, puis traitement des points OD8 à OD13 du sous-agent overfit-checker, validé par Didier.
- La commande vit dans `lib/cli/remote-command.mjs` : dans `lib/cli/remote.mjs`, elle créait des cycles d'import (`remote` → `identifiers` / `integration` → `remote`), refusés par `architecture.test.mjs`. La forme du push est la fonction pure `pushPlan` (`lib/remote.mjs`) : `{ args, reason, message }`, raisons `no-remote`, `detached`, `remote-unchosen`, `default-branch-unknown`, `default-branch`. Push du projet : `push <R> HEAD:<distante>` si la branche suit, sur le remote retenu, une branche distante autre que la branche par défaut, sinon `push -u <R> <branche>` ; écarté : lire `branch.<b>.merge` quand `branch.<b>.remote` n'est plus le remote retenu (configuration périmée). Compagnon : toujours `push <R> <branche>`, comme `commit-docs`. `usable` suit la règle de `companion register` (`repositoryKeys`). `companion` vaut `null` sans compagnon ou compagnon inutilisable : la prose relaie alors `companionProblem` d'`atelier status --json`.
- OD5 (reporté de la tranche 1, corrigé) : `lib/commit-docs.mjs` supprimé avec `pushRemote`.
- RD17 et RD18 (reportés de la tranche 1, corrigés) : le conseil de suivi propose aussi `git branch --track <b> <remote>/<b>` (branche locale à créer).
- Prose laissée telle quelle (AC-3) : `git fetch --all --prune` de `follow-ups`, parce qu'il ne choisit aucun remote (règle 9 du relevé) ; recettes de base et de branche d'intégration de `new` §3, qui relèvent de la tranche 3.
- OD8 (corrigé) : `pushCompanion` (`commit-docs`) s'appuie sur `pushPlan`, une seule source pour le push du compagnon.
- OD9 (corrigé) : le message `default-branch-unknown` finit par la marche à suivre (pousser d'abord la branche par défaut, ou `git fetch <R>` puis `git remote set-head <R> --auto`). Le refus de pousser reste celui de RD2.
- OD10 (corrigé) : la prose de `new`, `use` et `follow-ups` nomme `push.reason` ; `project.remote` vaut aussi `null` en HEAD détaché à plusieurs remotes sans choix ; `companion: null` en mode compagnon est relayé.
- OD11 (corrigé) : `init` conseille `git remote add <nom> <url>` (règle 10 du relevé).
- OD12 (reporté, tranche 3) : dans `new` §3, `<remote>` (celui de la branche courante) sert au fetch et à la fusion de la branche d'intégration, alors que l'ADR 0028 veut le remote propre à la branche d'intégration. Écart antérieur, lignes de la tranche 3.
- OD13 (reporté, prochaine réouverture des tests) : `pushPlan` n'a pas de test unitaire ; non couverts : forme `HEAD:<distante>`, suivi d'un remote supprimé, `companion.usable`. Pas de réouverture exprès : le code est juste aujourd'hui.

## 2026-12-09 : revue 1 de la tranche 2, RD19 à RD21
- Contexte : revue 1 de la tranche 2 (`atelier remote --json`, prose du fetch et du push), aucun bloquant ; traitement validé par Didier.
- RD19 (reporté, tranche 3) : le message `default-branch-unknown` conseille `git fetch <R>` et `set-head` même quand la branche par défaut est inconnue faute de remote choisi (plusieurs remotes sans `origin`), où seul le renommage tranche. Corrigé en tranche 3, qui rouvre ses tests (TDD), avec les tests unitaires de `pushPlan` (OD13).
- RD20 (corrigé) : avec plusieurs remotes sans choix, les skills ne posent plus de question : elles relaient le message de la CLI (`push.message`), qui dit quoi régler (renommer un remote en `origin` ou régler le suivi). Écarté : garder la question, puisque la skill devrait ensuite construire le fetch et le push avec le remote choisi, ce que l'ADR 0026 interdit. Entrée 1 du relevé et ADR 0028 alignés ; `new` §3.1 nomme, en HEAD détaché, la vraie cause (aucun remote choisi) et le risque de collision d'identifiant.
- RD21 (corrigé) : précise RD15. Une commande nouvelle propre au remote a son fichier `remote-<commande>.test.mjs` (`remote-command.test.mjs` pour `atelier remote`, calé sur `lib/cli/remote-command.mjs`) ; `remote-git.test.mjs` garde les tests de la règle appliquée par les commandes existantes. Les tranches 3 à 5, TEC-102 et TEC-105 suivent cette répartition. Écarté : déplacer les tests de `atelier remote`, réouverture sans gain.

## 2026-12-10 : implémentation de la tranche 3 et points de surapprentissage
- Contexte : `/atelier:build` de la tranche 3 (`atelier base --json`, RD19, RD22, prose de `new`, `review`, `close`). Décisions de l'implémentation, puis traitement des points OD14 à OD19 du sous-agent overfit-checker, validé par Didier.
- `atelier base --json [--parent <ID> | --no-parent]` vit dans `lib/cli/integration.mjs` (228 lignes, pas de scission). Les erreurs du JSON (`missing`, `diverged`, `remote-unchosen`, `default-branch-unknown`) sortent en code 0 ; sans chantier actif ni option, ou avec les deux options, refus en code 1 avec l'usage. `atelier base --parent <ID>` sans `--json` est inchangé (tests figés de FEAT-21).
- Ref de la branche par défaut : `referenceBranchRef` (nom court, comme `list --ready`) ; écarté : `defaultBaseRef`, qui rend une ref complète. Branche d'intégration : `baseRefChoiceOf` / `integrationRefs`, donc le remote propre à cette branche (OD12, reporté de la tranche 2, corrigé). L'index des chantiers est lu sur toutes les branches.
- EPIC ouverts (`epics`, fonction pure `openIntegrationEpics`) : statut lu sur la version de la ref choisie par la règle, sinon la plus récente d'une branche de ce nom, sinon celle de la branche courante ou de l'arbre ; fermé si `done` ou `abandoned`.
- RD19 (reporté de la tranche 2, corrigé) : `pushPlan` reçoit `defaultRemote` ; à `null`, le message `default-branch-unknown` s'arrête au refus qui conseille le renommage, sans `git fetch` ni `set-head`.
- RD22 (reporté de la tranche 2, corrigé) : en HEAD détaché sans remote choisi, `pushPlan` rend `remoteRefusalMessage(remotes, 'default')` (pas de branche, donc pas de suivi à régler) ; `new` §3.1 relaie `push.message` quand `project.remote` est `null` et `push.reason` vaut `detached`. Écarté : un nouveau contexte du message.
- OD13 (reporté de la tranche 2) : couvert par les tests purs de `pushPlan` ajoutés à l'écriture des tests de la tranche.
- Prose (AC-3) : `new` §3 lit `epics` et `base` (plus de `git branch -a` ni de `git show` des specs) ; `review` §2 lit `base.ref` et `mergeBase` (plus de `git merge-base` ni d'`origin/HEAD`) ; `close` lit `epics`, `base.ref`, `defaultBranch.ref` et `mergeBase`. Restent en prose : les commandes qui agissent (fetch, switch, merge, push) avec les valeurs du JSON ; `baseBranch` d'`atelier status --json` comme cible des PR dans `close`, qui est un nom de branche et pas une ref calculée. Les chaînes `baseBranch` (`review`) et `atelier base --parent` (`new`) restent citées, parce que le test figé FEAT-21 AC-12 (`docs.test.mjs`) les exige.
- OD14 (corrigé) : le conseil de `default-branch-unknown` nomme le remote de la branche par défaut, pas celui de la branche courante ; `defaultRemote` est obligatoire hors compagnon (`pushPlan` lève une erreur sinon), `null` voulant dire « aucun remote choisi ».
- OD15 (corrigé) : `close` passe `--parent <rel_parent de l'EPIC>` ou `--no-parent`, parce que l'EPIC n'est pas encore le chantier actif quand la skill lit sa base ; `epics` se lit avec `--no-parent`.
- OD16 (corrigé) : `new` §3 fait le fetch de `base.remote`, relance `atelier base --json`, puis juge `base.error`, comme `review` et `close`. Le message de `defaultBranchReport` conseille fetch et `set-head` seulement si un remote est choisi pour la branche par défaut.
- OD17 (corrigé) : quand la ref choisie est la branche courante (que l'index exclut), `openIntegrationEpics` prend la version de l'arbre ; un EPIC n'est listé que si la version retenue déclare la branche d'intégration.
- OD18 (corrigé) : `atelier base` refuse toute option inconnue ou argument en trop, avec l'usage, code 1.
- OD19 (reporté, tranche 4) : tests du mode compagnon d'`atelier base --json`, de `base` en `missing` et du cas sans remote, avec ceux d'OD14, OD16 (message de `defaultBranchReport`), OD17 et OD18, à la réouverture des tests de la tranche 4. Écarté : rouvrir les tests maintenant, pour du code juste aujourd'hui.

## 2026-12-10 : implémentation de la tranche 4 et points de surapprentissage
- Contexte : `/atelier:build` de la tranche 4 (`atelier use --json`, `atelier repo-state --json`, RD23, RD24, prose de `use`, `review`, `init`, `new`). Décisions de l'implémentation, réouverture des tests pour RD24, puis traitement des points OD20 à OD26 du sous-agent overfit-checker, validé par Didier.
- RD24 : la forme d'`atelier base` sans `--json` est retirée. Cinq tests figés l'appelaient encore (FEAT-21 AC-4 dans `integration.test.mjs`, quatre tests de la règle du remote dans `remote-git.test.mjs`) : tests rouverts (9cda7aa), passés en `--json` à intention égale (le refus en code 2 devient `base.error` en code 0), relus par Didier, commités 1e3c512 et regelés (10dbfce). Choix de Didier ; écarté : retirer ceux que `integration-base.test.mjs` couvre déjà, ou garder la forme sans `--json`.
- `atelier use <ID> --json` : la décision vient de la fonction pure `specCommitDecision({ inHead, unchanged, branchOnly })` (`lib/pointer.mjs`) ; une spec absente de `HEAD` (non suivie, seulement indexée ou renommée) donne `ask` / `untracked`.
- `atelier repo-state --json` : `lib/repo-state.mjs` (pur, `configState` : `missing` si absent du disque, `new` si non suivi ou seulement ajouté, `modified` s'il diffère de `HEAD`, sinon `unchanged`) et `lib/cli/repo-state.mjs`. `companion.root` vient d'`atelierRoot`, sinon de l'unique compagnon du registre ; `companion` vaut `null` si plusieurs compagnons distincts ou si le dossier n'est pas un dépôt git.
- RD23 : seule `base` passe en `merge-base-missing` (ref et `mergeBase` à `null`) ; `defaultBranch` garde sa ref, que `close` fusionne sans base de fusion.
- OD20 (corrigé) : la spec était comparée au blob de `HEAD` sans les filtres de git (CRLF avec `core.autocrlf`). C'est maintenant git qui juge : `git hash-object --path=<spec>` du fichier comparé au blob de `HEAD` (`unchanged`) et au blob de `HEAD` où la ligne `branch:` du disque est écrite par `withBranchHeader` (`branch-only`). Écarté : une comparaison de texte normalisé en LF, qui classait `branch-only` un fichier entièrement passé en CRLF sans `autocrlf`, alors que git le voit tout entier modifié.
- OD21 (corrigé) : `pushed` vaut vrai si `HEAD` est dans `@{u}` ou dans `<R>/<branche>` (R par `remoteOfBranch`), pour une branche qui suit la branche par défaut et a été poussée sans `-u`.
- OD22 (corrigé) : `merge-base-missing` ne couvre que l'absence d'ancêtre commun (code 1 sans stderr) ; les autres erreurs de git sont relancées. `mergeBaseOf` (`lib/cli/integration.mjs`) et le message pur `mergeBaseMissingMessage(ref, shallow)` (`lib/integration.mjs`) servent à `atelier base` et à `new-tests` : même raison, même message, qui nomme la ref et ne conseille `git fetch --unshallow` qu'en clone superficiel. `review` §2 dit « la base » ; `new` §3 et `close` relaient ce message et s'arrêtent.
- OD23 (reporté, tranche 5) : `review` §1 classe elle-même `project.uncommitted` (code ou documents du chantier), ce que l'ADR 0026 interdit. Un champ calculé par la CLI, avec le tri du refus de `use`, est un nouveau contrat : tests à la réouverture de la tranche 5.
- OD24 (corrigé) : `close` et `plan` lancent `atelier use <ID> --json` et appliquent `use` §2.
- OD25 (corrigé) : `distinctCompanions` est extraite de `decideRoots` (`lib/companion.mjs`) et partagée avec `repo-state`, qui regroupe les chemins du registre par chemin canonique. `init` relaie `companionProblem` quand `companion` vaut `null` en mode compagnon.
- OD26 (corrigé, prose) : `init` ne propose `git restore --source=HEAD --staged --worktree` que si la configuration est suivie et `modified` ou `missing` ; un refus de git (configuration seulement indexée, absente de `HEAD`) se traite comme `new`. Ambiguïté connue : `missing` ne distingue pas une configuration commitée d'une seulement indexée ; écarté : un champ `committed` sans test.
- Tests à ajouter à la réouverture de la tranche 5 : `specCommitDecision` (CRLF, `branch:` ajouté), `configState` (état `A `), `pushed` par `<R>/<branche>` (OD21), `merge-base-missing` en clone superficiel et sur une branche d'intégration, OD23.
- Suites pour le bilan : `site/reference/commandes.md` (`repo-state`, JSON de `base`) complété en tranche 6.

## 2026-12-10 : revue 1 de la tranche 4
- RD27, RD29, RD30 corrigés (47a3209), accord Didier. RD30 : `plan` §6 pousse la branche d'intégration une seule fois, par `project.push.args` du §3 de `/atelier:use` ; la suite « `plan` §6 déduit encore `<remote>` » est retirée.
- Tests ajoutés à la liste de la réouverture de la tranche 5 : RD28 (une version retenue sans `integration_branch` ne liste pas l'EPIC), RD27 (le message `merge-base-missing` de `new-tests` ne cite pas `refs/`), `use --json` quand seule la valeur de `branch:` change dans `HEAD`, `repo-state` avec plusieurs compagnons distincts (`companion: null`). OD23 n'est porté que par cette liste, pas par le plan.
- RD31 (revue 2) corrigé (cd3930a), accord Didier : en compagnon, `plan` §6 pousse quand même la branche d'intégration, qui vit dans le projet ; le §3 de `/atelier:use` ne pousse rien en compagnon parce qu'il ne pousse que la spec.
- RD32 (revue 3) reporté en tranche 5, accord Didier : test de `project.push` d'`atelier remote --json` en compagnon (branche `epic/…` : `push -u origin epic/…` ; branche par défaut : `default-branch`), ajouté à la liste de la réouverture des tests de la tranche 5.
