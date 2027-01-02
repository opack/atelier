---
id: FEAT-47
type: FEAT
title: Conventions de branche et de commit déclarées
status: done
branch: feat/FEAT-47-conventions-branche-commit
created_at: 2026-12-01
signed_by: Opack
signed_at: 2026-12-01
rel_parent: EPIC-14
rel_depends_on: FEAT-46
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 78ab02d6c7b6802b93b4475018195e833061ea9f
last_slice: 5
reviewed_commit: 69f884dfc7a6ca0d4509594f3124880ed202cf97
done_at: 2026-12-02
---

# FEAT-47 Conventions de branche et de commit déclarées

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Depuis FEAT-46 (lot 1 d'EPIC-14), atelier ne lit plus le nom de la branche ni les commits pour trouver le chantier actif. Mais il continue d'**écrire** et d'**exiger** ses propres conventions, en dur :
- `/atelier:new` crée une branche `<type>/<ID>-<slug>` dès qu'on part de la branche par défaut ;
- chaque skill écrit ses commits au format `<prefix>(<scope>): [<ID>] <description>` (`docs(work-items): [<ID>] spec draft`, `test(<scope>): [<ID>] add failing tests…`), ses fusions en `[<ID>] merge <branche>` et propose des PR titrées `[<ID>] <titre>` ; la CLI affiche elle aussi ces formats en dur (`set-reviewed`, message de divergence d'une branche d'intégration) ;
- `/atelier:review` et `/atelier:close` vérifient, à la lecture du `git log`, que chaque commit du chantier porte `[<ID>]`, et le reviewer le contrôle (point 8, « Livraison »).

Un dépôt client impose ses propres conventions (`feature/JIRA-123-…`, `JIRA-123: …` vérifié par un hook commitlint) ou n'en a aucune. Si on ne fait rien, atelier y produit des branches et des commits refusés ou étrangers, et y laisse sa marque (`[FEAT-12]`) : l'AC-4 d'EPIC-14 (aucune trace d'atelier chez le client) est inatteignable, et le lot 3 (dépôt compagnon) n'a pas de base.

Le besoin existe aussi dans un projet qui a adopté atelier mais garde ses habitudes de nommage.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Déclarer.** La configuration d'atelier (`.claude/atelier.json`) accepte deux clés facultatives, à côté de la future langue du projet :
- `branchFormat` : modèle du nom de branche d'un chantier, variables `<type>` (type en minuscules), `<ID>` et `<slug>` ;
- `commitFormat` : modèle du sujet de commit, variables `<prefix>`, `<scope>`, `<ID>` et `<description>`.

Clé absente : la convention d'atelier, `<type>/<ID>-<slug>` et `<prefix>(<scope>): [<ID>] <description>`, si bien que rien ne change dans un projet existant. Clé à `null` : aucune convention ; atelier ne crée aucune branche de lui-même (il propose de rester sur la branche courante ou demande un nom) et ne vérifie aucun sujet de commit (il écrit alors `<description>` seule).

Un modèle est refusé, avec un message qui nomme la clé, la règle enfreinte et les variables possibles, quand :
- ce n'est ni une chaîne non vide ni `null` ;
- il contient une variable inconnue (`<ticket>`), ou deux variables collées sans texte entre elles (`<ID><description>`) ;
- `commitFormat` n'a pas `<description>`, ou contient `"`, `` ` ``, `$`, un retour à la ligne, ou un `<` ou un `>` hors d'une variable ;
- `branchFormat` n'a ni `<ID>` ni `<slug>`, ou son texte hors variables sort de `A-Z a-z 0-9 . _ / -`, ou il contient `..` ou `//`, commence ou finit par `/` ou `.`, ou finit par `.lock`.

Un modèle sans `<ID>` est admis. La validation n'a lieu que dans les commandes qui utilisent les conventions (`status`, `conventions`, `check-commits`, `check-process`, `set-reviewed`, `next-id`), jamais dans les hooks d'écriture et de fin : une faute dans la configuration ne bloque pas sa correction.

**Exposer et construire.**
- `atelier status --json` donne, dès que `installed` vaut `true` et même sans chantier actif, `conventions.branch` et `conventions.commit` résolus : le modèle déclaré, le défaut, ou `null`. Avec un modèle refusé, il donne le message d'erreur à la place.
- `atelier conventions branch <TYPE> <ID> <slug>` et `atelier conventions commit <prefix> <scope> <ID> <description>` impriment le nom de branche ou le sujet construit selon la convention. Les skills les appellent au lieu de substituer les variables eux-mêmes. `conventions branch` sort en erreur sans convention de branche ; `conventions commit` rend `<description>` seule sans convention de commit. Une valeur vide ou qui contient un retour à la ligne, pour une variable présente dans le modèle, est refusée ; le nom de branche construit doit passer les mêmes règles que le texte de `branchFormat`.
- `atelier conventions reserves-id <ID> [<branche>]` dit si l'identifiant est réservé par le push d'un commit du chantier : vrai quand la branche (par défaut la branche courante) ou le format de commit porte l'identifiant d'une façon que `next-id` lit (les mêmes fonctions décident), faux sinon.
- Les commits de documents prennent le prefix `docs` et le scope `work-items` (noms fixes de `FIXED_NAMES`, qui sépare désormais les deux) : `docs(work-items): [<ID>] spec draft` avec le défaut.

**Appliquer.**
- `/atelier:new` propose de **rester sur la branche courante** ou de **créer une branche selon `branchFormat`**. Depuis la branche par défaut, il crée la branche (jamais de brouillon sur la branche par défaut) ou, sans `branchFormat`, demande un nom.
- Les skills passent les sujets à git sans interprétation par le shell (`git commit -F -` ou équivalent), puisqu'une description peut contenir `` ` ``, `$` ou `"`.
- Les messages de commit des skills (`new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`) et ceux que la CLI propose (`set-reviewed`) suivent `commitFormat`. Un commit qui corrige un point de revue le cite en tête de `<description>` (`RB2 …`).
- Le commit d'installation proposé par `/atelier:init` n'a pas de chantier : il reste hors convention, proposé tel quel à l'utilisateur qui l'adapte.
- Titre de PR proposé par `/atelier:close` : sans `commitFormat` déclaré, `[<ID>] <titre>` comme aujourd'hui ; avec un `commitFormat` déclaré, le sujet construit avec le prefix et le scope d'un commit de code du chantier et le titre pour description, parce qu'une fusion par squash en fait le sujet du commit livré ; avec `null`, le titre seul.
- Les fusions que les skills demandent (branche par défaut ou d'intégration dans une branche) se font par `git merge --no-edit`, avec le message par défaut de git, et ne sont pas vérifiées. Les messages de la CLI qui en demandent une (divergence d'une branche d'intégration) n'imposent plus de message. Dans la revue d'ensemble d'un EPIC, le reviewer reconnaît une fusion de la branche par défaut à son second parent, atteignable depuis la branche par défaut, et non plus à son message.
- La branche de clôture d'un EPIC sans branche d'intégration est celle que rend `atelier conventions branch` (réutilisée si elle existe) ; sans convention de branche, comme `/atelier:new` : rester sur la branche courante si ce n'est pas la branche par défaut, sinon demander un nom. La branche d'intégration, elle, garde son nom (voir hors périmètre).

**Vérifier.** `atelier check-commits` lit les commits du chantier : premier parent depuis sa base (la base de la revue, prise dans la référence la plus avancée entre locale et distante pour une branche d'intégration, comme `set-reviewed`), à partir du commit qui a ajouté sa spec quand ce commit est dans cette plage, commits de fusion exclus. `<ID>` y accepte l'identifiant de tout chantier, clos ou non, dont l'en-tête `branch:` porte la branche courante : sur une branche partagée (`dev`), les commits des autres chantiers de la branche sont conformes. Il tolère les sujets `Revert "…"` et `fixup! …` dont le reste suit le format. Il ne signale pas non plus un commit qui ferme une suite d'un autre chantier (FEAT-45) : un sujet construit selon le format avec le prefix `docs`, le scope `work-items`, l'identifiant d'un chantier à la place de `<ID>` et `close <ce même identifiant>/F<n>` pour description (`docs(work-items): [FIX-22] close FIX-22/F1` avec le défaut) ; ce chantier n'en devient pas accepté pour les autres commits. Codes de sortie :
- 0 : tous conformes, ou aucune convention de commit ;
- 2 : il liste les commits non conformes (hash court et sujet) et rappelle le format attendu ;
- 1 : base introuvable ou divergée, avec le message de la base (comme `set-reviewed`).

`/atelier:review` et `/atelier:close` s'appuient sur `check-commits` au lieu de compter les `[<ID>]` à la main. Sur un code 2, `/atelier:review` présente les commits à l'utilisateur : seul le dernier commit, s'il n'est pas poussé, se corrige (`git commit --amend`) ; tout autre commit non conforme devient un point de revue qui cite ses hashs courts, traité « exception acceptée » si l'utilisateur l'accepte. Le gel, les tranches et la revue reposent sur les commits passés (`tests_commit`, `slice_base`, `reviewed_commit`) : ils ne se réécrivent jamais. `review` et `close` écartent ensuite les commits déjà couverts par une exception acceptée de `review.md` ; à la clôture, un commit non conforme non couvert renvoie vers `/atelier:review`, qui le consigne. Le reviewer contrôle la conformité au format déclaré, et rien s'il n'y en a pas.

**Réserver l'identifiant.** `atelier next-id` lit aussi les identifiants des sujets de commit conformes au `commitFormat` déclaré (la valeur à la place de `<ID>`, limitée aux types d'atelier), en plus des `[<ID>]` d'aujourd'hui. Quand `atelier conventions reserves-id` répond non, `/atelier:new` prévient que le push du brouillon ne réserve pas l'identifiant : seul le dossier du chantier, une fois fusionné, le fera.

**Documenter.**
- La section « Process (atelier) » est rendue par une fonction pure à partir du modèle et de la configuration : `workItemsDir`, conventions déclarées, et une formulation propre au cas `null` (« branche au choix », « sujets de commit libres », termes de `VOCABULARY`). `templates/process.md` garde les défauts en clair, remplacés au rendu comme `docs/work-items` l'est par `workItemsDir`, pour que la page Templates du site reste lisible. `atelier template process` l'imprime rendue, `atelier check-process` la compare au `CLAUDE.md`, et le lot 3 la réutilisera pour l'injecter au démarrage.
- `/atelier:init` mentionne les deux clés. Le site et le `README.md` expliquent comment les déclarer et ne présentent plus `<type>/<ID>-<slug>` ni `[<ID>]` comme des obligations ; `site/reference/limites.md` dit quand l'identifiant n'est pas réservé et quand `check-commits` ne vérifie rien.

**Hors périmètre.**
- Le nom de la branche d'intégration d'un EPIC (`epic/<ID>-<slug>`) : atelier le calcule lui-même pour trouver la base d'un enfant (cadre d'EPIC-14), il ne suit pas `branchFormat`.
- Une variable pour un identifiant externe (ticket client `JIRA-123`) : sans `<ID>` dans le modèle, l'utilisateur reste sur une branche qu'il a nommée lui-même.
- Le format des commits du dépôt compagnon et l'emplacement des commits de documents quand les fichiers d'atelier n'y sont pas (lot 3) : ici, `commitFormat` régit les commits du dépôt du projet.
- Le trailer `Atelier-Bypass:` des commits en débrayage.
- La réécriture des commits existants qui ne suivraient pas une convention déclarée après coup.
- L'attribution des commits d'une branche partagée à leur chantier.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Nouveau domaine pur `lib/conventions.mjs` : défauts, validation d'un modèle, construction d'un nom de branche ou d'un sujet, test d'un sujet contre un modèle (texte littéral échappé ; variables autres que `<ID>` : texte non vide sur une ligne ; `<ID>` : l'identifiant exact du chantier), extraction de l'identifiant d'un sujet, rendu de la section Process. Entrées / sorties dans `lib/cli/conventions.mjs` (`conventions`, `check-commits`, lecture du `git log`), table de `lib/cli.mjs`.
- `DEFAULT_CONFIG` et `FIXED_NAMES` (`lib/common.mjs`) : défauts des conventions, `commitScope` scindé en prefix `docs` et scope `work-items` ; `test/architecture-names.test.mjs` suit.
- Points de la CLI qui écrivent un format en dur : `lib/review.mjs` (indication de commit de `set-reviewed`), `lib/integration.mjs` (message de divergence), `lib/identifiers.mjs` et `lib/cli/identifiers.mjs` (`next-id`), `lib/docs.mjs` et `lib/cli/docs.mjs` (`template process`, `check-process`).
- Skills et agent touchés : `new`, `use`, `sign`, `amend`, `plan`, `write-tests`, `build`, `review`, `close`, `init`, `agents/reviewer.md` ; règle `[<ID>] merge …` de FEAT-21 retirée (`new`, `review`, `close`, reviewer).
- Site : pages qui citent les formats en dur (`fondations/chantier.md`, `cycle/intention.md`, `cycle/signature.md`, `cycle/revue.md`, `cycle/cloture.md`, `reference/commandes.md`, `reference/limites.md`) et la page de configuration ; `README.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné une configuration sans `branchFormat` ni `commitFormat` et aucun chantier actif, quand on lit `atelier status --json`, alors `conventions.branch` vaut `<type>/<ID>-<slug>` et `conventions.commit` vaut `<prefix>(<scope>): [<ID>] <description>`.
- [ ] AC-2 : Étant donné `"branchFormat": "feature/<ID>-<slug>"` et `"commitFormat": "<ID>: <description>"`, quand on lit `atelier status --json`, alors il donne ces deux modèles ; avec une clé à `null`, il donne `null` pour elle.
- [ ] AC-3 : Étant donné chacun des modèles refusés par la spec (non-chaîne, chaîne vide, variable inconnue `<ticket>`, variables collées, `commitFormat` sans `<description>` ou avec `$`, `branchFormat` sans `<ID>` ni `<slug>`, avec une espace, `..`, `//`, un `/` final ou `.lock` final), quand on lance `atelier conventions` ou `atelier check-commits`, alors la commande sort en erreur (code 1) en nommant la clé, la règle enfreinte et les variables possibles ; un modèle sans `<ID>` (`feature/<slug>`, `<prefix>: <description>`) est accepté.
- [ ] AC-4 : Étant donné un `.claude/atelier.json` au modèle refusé, quand l'agent écrit dans `.claude/atelier.json` ou dans un fichier libre, alors la garde d'écriture ne refuse pas pour cette raison.
- [ ] AC-5 : Étant donné `branchFormat` `feature/<ID>-<slug>`, quand on lance `atelier conventions branch FEAT FEAT-12 export-csv`, alors il imprime `feature/FEAT-12-export-csv` ; avec le défaut et `FIX FIX-3 crash`, `fix/FIX-3-crash` ; avec `branchFormat` à `null`, il sort en erreur en disant qu'aucune convention de branche n'est déclarée ; avec un slug vide ou qui contient une espace, il sort en erreur (code 1).
- [ ] AC-6 : Étant donné `commitFormat` `<ID>: <description>`, quand on lance `atelier conventions commit docs work-items FEAT-12 "spec draft"`, alors il imprime `FEAT-12: spec draft` ; avec le défaut, `docs(work-items): [FEAT-12] spec draft` ; avec `null`, `spec draft` ; avec une description vide ou sur deux lignes, il sort en erreur (code 1) ; une description qui contient `` ` ``, `$` ou `"` est imprimée telle quelle.
- [ ] AC-7 : Étant donné le format par défaut et le chantier `FEAT-12`, quand on teste les sujets `feat(cli): [FEAT-12] add export`, `Revert "feat(cli): [FEAT-12] add export"`, `fixup! feat(cli): [FEAT-12] add export`, `feat(cli): [FEAT-13] add export`, `feat: [FEAT-12] add export`, `feat(cli): [FEAT-12] ` et `feat(cli): [FEAT-120] add export`, alors seuls les trois premiers sont conformes ; avec `commitFormat` `[<ID>] (<scope>) <description>`, le sujet `[FEAT-12] (cli) add export` est conforme (le texte littéral, crochets et parenthèses compris, est lu tel quel).
- [ ] AC-8 : Étant donné une branche de chantier qui porte, depuis sa base, un commit d'un autre chantier antérieur au commit qui a ajouté la spec, puis des commits conformes, un commit non conforme et une fusion de la branche par défaut au message par défaut de git, quand on lance `atelier check-commits`, alors il liste le seul commit non conforme (hash court et sujet), rappelle le format attendu et sort avec le code 2 ; ni le commit antérieur à la spec ni les commits apportés par la fusion ne sont lus.
- [ ] AC-9 : Étant donné `commitFormat` à `null`, ou une branche dont tous les commits du chantier sont conformes, quand on lance `atelier check-commits`, alors il ne signale rien et sort avec le code 0.
- [ ] AC-10 : Étant donné une branche `dev` déclarée par `branch:` dans FEAT-12 (clos) et FEAT-13 (en cours), et un commit conforme de FEAT-12 postérieur au commit qui a ajouté la spec de FEAT-13, quand on lance `atelier check-commits` pour FEAT-13, alors ce commit est conforme ; un commit conforme d'un chantier dont `branch:` ne porte pas `dev` ne l'est pas. Étant donné une base introuvable (branche par défaut inconnue, branche d'intégration absente ou divergée), il sort avec le code 1 et le message de la base.
- [ ] AC-11 : Étant donné `commitFormat` `<ID>: <description>` et un commit `FEAT-60: spec draft` sur une branche `wip`, quand on lance `atelier next-id FEAT`, alors il rend `FEAT-61` ; avec ce même format, un sujet `[FEAT-70] x` compte toujours (`FEAT-71`), tandis que `JIRA-99: x` (type étranger à atelier) et `FEAT-80 x` (non conforme : sans `:`) ne font pas avancer le compteur ; avec le défaut, seuls les `[<ID>]` des sujets comptent, comme aujourd'hui.
- [ ] AC-12 : Étant donné un `commitFormat` déclaré, quand `atelier set-reviewed` rend son indication de commit, alors le sujet proposé suit ce format ; sans clé, il reste `docs(work-items): [<ID>] review <tranche>` ; avec `null`, `review <tranche>`.
- [ ] AC-13 : Étant donné des conventions déclarées, puis des conventions à `null`, quand on lance `atelier template process`, alors la section rendue cite ces conventions, puis la formulation propre à l'absence de convention ; `atelier check-process` ne signale rien sur un `CLAUDE.md` qui contient la section rendue, et signale la ligne des commits et celle de la branche quand le `CLAUDE.md` cite encore les formats par défaut ; sans clé, la section est identique à celle d'aujourd'hui.
- [ ] AC-14 : Étant donné la divergence d'une branche d'intégration, quand la CLI la signale, alors son message demande une fusion sans imposer de message de commit.
- [ ] AC-15 : Étant donné les skills et l'agent reviewer, quand on les relit, alors aucun ne recopie un format de branche ou de commit en dur : `new` propose de rester sur la branche courante ou d'en créer une par `atelier conventions branch` (et ne crée rien de lui-même sans convention de branche), prévient quand l'identifiant n'est pas réservé, les commits passent par `atelier conventions commit` (point de revue en tête de description), le titre de PR suit la règle de la spec, les fusions se font par `git merge --no-edit`, `review` et `close` s'appuient sur `atelier check-commits` et traitent son code 2 comme la spec le dit (seul le dernier commit non poussé se corrige, les autres deviennent des exceptions citant leurs hashs, écartées ensuite), les sujets passent à git sans interprétation par le shell, la branche de clôture d'un EPIC sans intégration suit la règle de la spec, le commit d'installation d'`init` reste hors convention, et le reviewer contrôle le format déclaré (rien s'il n'y en a pas) et reconnaît les fusions de la branche par défaut par leur second parent. Vérifié en revue, hors test.
- [ ] AC-16 : Étant donné le site et le `README.md`, quand on lance `npm run build` dans `site/`, alors il réussit et le site explique les deux clés (défauts, `null`, variables, modèles refusés), le choix offert par `/atelier:new`, `atelier conventions`, `atelier check-commits` et ses codes, et les limites (identifiant non réservé, branche partagée) ; ni le site ni le README ne présentent plus `<type>/<ID>-<slug>` ni `[<ID>]` comme une obligation. Vérifié par le build et en revue.
- [ ] AC-17 : Étant donné le chantier FEAT-12, quand on lance `atelier conventions reserves-id FEAT-12 <branche>`, alors il répond oui pour `feature/FEAT-12-export` avec n'importe quel format de commit, oui pour `wip` avec le format par défaut ou `<ID>: <description>`, non pour `wip` avec `commitFormat` `<prefix>: <description>` ou `null`, et non pour `feature/export-FEAT-12` avec `null` ; sans branche donnée, il juge la branche courante.
- [ ] AC-18 : Étant donné le format par défaut et le chantier FEAT-13, dont la branche porte les commits `docs(work-items): [FIX-22] close FIX-22/F1`, `docs(work-items): [FIX-22] spec draft` et `docs(work-items): [FIX-22] close FIX-23/F1`, quand on lance `atelier check-commits`, alors il signale les deux derniers et pas le premier ; avec `commitFormat` `<ID>: <description>`, `FIX-22: close FIX-22/F1` n'est pas signalé.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les modèles viennent d'un fichier commité du projet, de confiance comme les commandes de `checks`. La validation couvre le modèle (liste blanche pour la branche ; `"`, `` ` ``, `$` et retours à la ligne refusés dans le format de commit) et les valeurs (aucune vide ni multi-ligne ; nom de branche construit soumis à la liste blanche). Les sujets, dont la description peut contenir des métacaractères, passent à git sans interprétation par le shell. Le texte littéral est échappé dans les expressions régulières.
- Performance : un `git log` sur les commits du chantier (quelques dizaines) ; `next-id` teste en plus chaque sujet lu (5000 au plus, déjà lus aujourd'hui) ; négligeable.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : N/A, aucune donnée lue hors des sujets de commit.
- Compatibilité : sans clé déclarée, noms, sujets et titre de PR identiques à aujourd'hui. Changent : les fusions demandées par les skills (message par défaut de git au lieu de `[<ID>] merge …`), et la vérification des commits, plus stricte que la seule présence de `[<ID>]` (un `feat: [FEAT-12] x` sans scope devient non conforme ; les chantiers ouverts à la fusion traitent un tel écart comme une exception de revue). Node ≥ 20, aucune dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Dépôts jetables des tests existants (`test/helpers.mjs`), avec `.claude/atelier.json` portant ou non les deux clés.
- Formats de référence : `feature/<ID>-<slug>` et `<ID>: <description>` (style client), défauts d'atelier, `null`, modèles refusés de AC-3.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-01 : `commitFormat` refusé aussi quand il contient un `<` ou un `>` hors d'une variable, pour qu'une variable mal fermée (`<ID: …`) ne passe pas pour du texte littéral et que la règle soit documentée en tranche 5 (RD1 de la revue de la tranche 1, RD5 de la revue de la tranche 2).
- 2026-12-01 : tests rouverts (gel quitté : ac10385) : RD8 de la revue 1 de la tranche 3 : import de helpers au milieu de conventions.test.mjs et en-tête muet sur reserves-id
- 2026-12-01 : tests regelés : 2e73710
- 2026-12-02 : tests rouverts (gel quitté : dd45fb5) : OD14 et OD17 du contrôle de surapprentissage de la tranche 4 : formulations du cas null dans VOCABULARY (clé process du test REF-34), titre de PR rendu et ligne de branche sans « convention recommandée » (OD13)
- 2026-12-02 : tests regelés : c340e7b
- 2026-12-02 : `check-commits` ne signale pas un commit qui ferme une suite d'un autre chantier (`docs(work-items): [FIX-22] close FIX-22/F1`, FEAT-45), et AC-18 le vérifie, pour que `/atelier:review` et `/atelier:close`, qui s'appuient désormais sur `check-commits`, gardent la dispense que FEAT-45 a écrite dans leurs consignes (décision de la tranche 2).
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
