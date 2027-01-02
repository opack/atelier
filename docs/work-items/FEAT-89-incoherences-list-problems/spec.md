---
id: FEAT-89
type: FEAT
title: Incohérences des chantiers dans atelier list
status: done
branch: feat/FEAT-89-incoherences-list-problems
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-73
rel_depends_on: FEAT-87, FEAT-108
slice_tdd: 
tests_commit: 236a700
slice: work-item
slice_base: 9b5cfdf4c95a3e1f341f0831fb1ca76830237e43
last_slice: 8
reviewed_commit: c21bc5f4e85bd3d33d3012bda05b71b73daa144b
adrs_reviewed: 0034
done_at: 2026-12-13
---

# FEAT-89 Incohérences des chantiers dans atelier list

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 4 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-13, AC-14 (débrayages actifs), AC-15, AC-16 (pour ces fonctions). Hors des AC de l'EPIC, ce chantier prend aussi la vérification croisée entre le plan d'un EPIC et les `rel_parent` de ses enfants (`decisions.md` d'EPIC-73, 2026-12-09), qui s'appuie sur la colonne « Chantier » des plans d'EPIC posée par FEAT-108.

Aujourd'hui, les incohérences des chantiers ne se voient nulle part, ou mal :
- un identifiant porté par deux dossiers n'est signalé que par un avertissement de `atelier list` sur l'arbre courant ; un même numéro sous deux préfixes (FEAT-80 et TEC-80) ou deux branches qui se réclament du même chantier passent inaperçus (collision FIX-42/FEAT-43 déjà arrivée) ;
- un chantier signé dont la branche ne bouge plus depuis des semaines, ou dont la branche a disparu, ne se distingue pas d'un chantier vivant ;
- un débrayage (`atelier bypass on`) laissé actif dans un worktree, ou survivant à sa branche ou à son chantier, ne se voit que par `atelier status` dans ce worktree ;
- rien ne vérifie qu'un EPIC et ses enfants se déclarent mutuellement : un enfant au mauvais `rel_parent`, ou un lot du plan qui cite un chantier qui ne s'y rattache pas, faussent l'avancement de l'EPIC et le titre des sessions (FEAT-107).

Sans ce chantier, ces écarts ne se découvrent qu'en cas de problème (identifiant en double à la fusion, débrayage qui laisse passer une écriture, EPIC qu'on croit terminé).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

`atelier list --problems` (texte, et JSON avec `--json`) et la vue d'ensemble (`atelier overview`, section « Incohérences » de la page et clé `problems` du modèle) signalent quatre familles d'incohérences, sans rien bloquer ni corriger : code de sortie 0 dès que le calcul aboutit, qu'il y ait des incohérences ou non.

1. **Doublons** (AC-15 de l'EPIC), avec leurs dossiers et leurs branches : un identifiant porté par plusieurs dossiers dans un même arbre ; un même numéro sous deux préfixes, où qu'ils soient ; un chantier pas clos dont deux branches portent chacune une version dont le `branch:` les nomme elles-mêmes. Ne sont pas des doublons : un chantier présent sur plusieurs branches par fusion, un dossier renommé d'une branche à l'autre, une ref locale et sa ref distante. L'avertissement actuel de `atelier list` et de `atelier overview` sur les dossiers multiples disparaît ; `atelier list` en sortie texte (ni `--json` ni `--ready`, filtres permis) le remplace par une ligne qui renvoie à `atelier list --problems` quand il existe au moins un doublon. « Pas clos » s'y juge selon la version que montre `atelier list`. Dans un compagnon, qui n'a qu'une branche, le doublon de branche ne peut pas se produire.
2. **Chantiers à l'arrêt** (AC-13 de l'EPIC) : un chantier commencé (signé, pas clos, selon la version que montre `atelier list`) dont la branche (`branch:`) n'a reçu aucun commit depuis plus de N jours, N valant 14 par défaut et se réglant par la clé `staleDays` de `.claude/atelier.json` ; la date retenue est la plus récente entre la ref locale et la ref distante. Un EPIC se juge sur le dernier commit des branches de ses enfants commencés, jamais sur sa propre branche (sauf EPIC à branche d'intégration, qui se juge aussi sur elle). Un EPIC se juge sur ses enfants directs qui ne sont pas des EPIC, un enfant étant un chantier dont `parentsOf` rend l'EPIC ; un EPIC dont aucun enfant commencé n'a de date n'est pas signalé. Un chantier commencé dont la branche n'existe ni en local ni en distant, ou dont le `branch:` est vide, est signalé « branche introuvable », pas à l'arrêt. Dans le modèle et la sortie `--problems --json`, `stale` liste chaque chantier commencé jugé : soit avec `lastCommitAt` et un booléen `stale` jugé à `generatedAt`, soit avec le code « branche introuvable » ; le texte de `atelier list --problems` ne montre que les chantiers à l'arrêt et ceux dont la branche est introuvable. `atelier list --problems` juge à l'heure de la commande ; la page porte la date du dernier commit de chaque chantier commencé et le seuil, et juge à l'affichage, par son JavaScript (`decisions.md` d'EPIC-73, 2026-12-07).
3. **Débrayages** (AC-14 de l'EPIC, partie locale) : le débrayage de chaque worktree du dépôt du projet (`git worktree list`), avec sa branche, sa raison, sa date et son chantier (celui dont le `branch:` nomme la branche, sinon « sans chantier »), signalé « oublié » si sa branche n'existe plus ou si son chantier est clos selon la version que montre `atelier list` (`decisions.md` d'EPIC-73, 2026-12-07). Un débrayage dont la branche n'est plus celle extraite dans son worktree est signalé comme les autres, avec la branche extraite en plus (« détachée » pour un HEAD détaché). Un worktree `prunable` (dossier disparu) est ignoré. Un `bypass.json` qui n'est pas du JSON, ou auquel manque `branch`, `reason` ou `at`, est signalé « illisible ». Dans le modèle, un worktree est désigné par son chemin relatif à la racine du dépôt des documents, calculé par la CLI (`.` pour le worktree principal d'un projet ; en compagnon, relatif à la racine du compagnon, donc `../…`), jamais par un chemin absolu (ADR 0024) ; le texte de `atelier list --problems` donne le chemin absolu. Un débrayage dont la branche est nommée par le `branch:` de deux chantiers les affiche tous les deux.
4. **Plan d'EPIC et enfants** (hors AC de l'EPIC), pour chaque EPIC pas clos (selon la version que montre `atelier list`) dont le plan a la colonne « Chantier » (FEAT-108). Le plan se lit dans la branche de base de l'EPIC (sa branche d'intégration s'il en a une, sinon la branche de référence, ADR 0041), un lot se désigne par son ordre, et le parent d'un chantier est celui que rend `parentsOf` (version montrée, sinon toute version qui en déclare un, ADR 0041). Sont signalés : un chantier cité au plan qui est inconnu ou dont le parent n'est pas cet EPIC ; un chantier cité par deux lots ; un chantier qui déclare l'EPIC pour parent sans figurer au plan, sauf si le plan de l'EPIC, dans la version que porte la branche de ce chantier, le cite déjà (inscription par FEAT-108 pas encore fusionnée). Un plan sans section « Lots », sans tableau ou sans colonne « Chantier » n'est pas vérifié et rien n'est signalé. Un plan dont la section « Lots » a plusieurs tableaux, ou dont le tableau a la colonne mais aucune ligne de lot, un lot sans ordre, d'ordre non entier ou en double, une cellule « Chantier » mal formée ou un nombre de cellules différent de l'en-tête, est signalé « plan invalide », avec ses problèmes en codes (code, ordre du lot, identifiants), tirés d'un lecteur structuré du tableau (celui de FEAT-108, complété par ce chantier s'il ne rend que des phrases) : jamais de phrase dans le modèle (ADR 0024). La vérification croisée est alors sautée pour cet EPIC. Ce dernier cas est une incohérence et non une simple mention : la colonne rend le plan exhaustif, et FEAT-108 y inscrit tout enfant qui se rattache à l'EPIC. Un chantier cité deux fois, dans un même lot ou dans deux lots, que le contrôle de FEAT-108 refuse aussi, n'invalide pas le plan : c'est un écart de la vérification croisée, avec les lots qui le citent.

La page gagne une section « Incohérences », après « Suites ouvertes » (FEAT-88) si elle existe, sinon après « Prêts et bloqués », et avant « Relations », avec une sous-section par famille. C'est le premier JavaScript de la page : un module sans import (`lib/overview-script.mjs`), testé sous node et embarqué dans la page comme `hooks/band.mjs` l'est dans le mod du bandeau. Sans JavaScript, la page montre les chantiers commencés avec la date de leur dernier commit et le seuil, sans les trier.

Dans un projet suivi par un compagnon (AC-16 de l'EPIC), les chantiers se lisent dans le compagnon, les branches, les dates de commit et les débrayages dans le dépôt du projet.

Hors périmètre :
- Les refs supprimables (AC-12 de l'EPIC) : lot 6.
- Les commits `Atelier-Bypass:` de l'historique (AC-14, première partie) : lot 5.
- Les débrayages des autres postes (hors périmètre de l'EPIC).
- Toute correction automatique : lever un débrayage, renommer un dossier, écrire un `rel_parent` ou une cellule du plan.
- La colonne « Chantier » elle-même (template, `check-plan`, commande qui écrit la cellule, `/atelier:new`, remplissage des EPIC ouverts) : FEAT-108.
- Les filtres de `atelier list` (statut, type, mots) : ils ne s'appliquent pas à `--problems`, qui ne se combine qu'avec `--json`.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Logique pure dans un module de domaine `lib/problems.mjs` (doublons, arrêt, débrayages, plan d'EPIC), à partir de l'index des chantiers (`readWorkItemIndex`, déjà lu une fois par `list` et `overview`), des dates des refs (déjà dans l'index : `date`, `local` ; la date de la branche courante, que l'index écarte, se prend dans la sortie du `for-each-ref` déjà lu, sans appel de plus) et des faits lus par la CLI. Lectures dans `lib/cli/problems.mjs` (ADR 0026) : `git worktree list --porcelain`, puis `.atelier/bypass.json` de chaque worktree sur le disque.
- Index : `buildWorkItemIndex` ne garde aujourd'hui qu'un dossier par chantier pour les versions de branche ; les doublons « même arbre » et « dossier renommé » demandent le dossier de chaque version de branche (FEAT-88 prévoit le même ajout : premier fusionné, l'autre le reprend).
- Plan d'EPIC : lu dans la version de la branche de base de l'EPIC, et dans celle de la branche de chaque enfant pour l'inscription pas encore fusionnée, toutes déjà présentes dans l'index (plans lus par `cat-file --batch`). `versionFacts` gagne les lots du plan d'un EPIC (ordre et chantier de chaque ligne), lus par le lecteur que livre FEAT-108 (termes par `VOCABULARY`, ADR 0009) : une cellule vide ou une liste d'identifiants séparés par « , » ; un lot qui cite plusieurs chantiers est valide. Aucun appel git de plus pour lire le plan : il est déjà lu par lot de `cat-file --batch` ; seul le choix de la branche d'intégration d'un EPIC qui en a une peut en ajouter, ceux que l'ADR 0041 admet.
- Compagnon : l'index lit les refs du compagnon ; les dates des branches de chantier et l'existence des branches se lisent dans le dépôt du projet, par un `for-each-ref` de plus (un seul, quel que soit le nombre de branches).
- Coût git constant (ADR 0041, plan de l'EPIC) : au plus deux appels de plus que `atelier list` (`worktree list` ; hors compagnon, `git remote`, qui désigne la branche de référence parmi les refs déjà lues ; en compagnon, `for-each-ref` du projet), indépendants du nombre de chantiers, de branches et de worktrees ; s'y ajoutent, pour un EPIC à branche d'intégration, les appels que l'ADR 0041 admet pour choisir cette branche.
- Modèle (ADR 0024) : clé `problems` de premier niveau, son type dans `types/overview.d.ts`, `schemaVersion` reste 1 ; la sortie `--problems --json` est exactement cette section. `staleDays` invalide (pas un entier strictement positif) : ignoré au profit de 14 et signalé par un avertissement en code, comme `wipLimit` (`lib/ready.mjs`).
- Page : fonction de rendu de la section dans `lib/overview-page.mjs` (322 lignes : scinder en `overview-page-<section>.mjs` si elle dépasse 400), textes dans `TEXTS` par code, échappement par l'utilitaire unique ; `lib/overview-script.mjs` (`ageInDays`, et le tri des chantiers à l'arrêt) embarqué dans un `<script>` sans import.
- `warnDuplicates` (`lib/cli/relations.mjs`) disparaît ; `locateError` de `/atelier:open` (`lib/list-open.mjs`) garde son refus, qui n'est pas un avertissement de liste.
- Worktrees : FEAT-100 (pas encore fusionné) lit `git worktree list` pour ses verdicts ; si FEAT-100 est fusionné avant la tranche concernée, réutiliser sa lecture plutôt qu'en écrire une seconde.
- Skill `/atelier:list` (demande des incohérences en langage naturel), skill `/atelier:overview`, site (Référence > Commandes, Configuration pour `staleDays`) dans la même PR.
- ADR à respecter : 0024, 0041, 0026, 0009, 0015, 0016 (rien n'est écrit dans les fichiers suivis du projet en compagnon).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune : réponses de Didier du 2026-12-09 dans `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

Commande et contrat
- [ ] AC-1 : Étant donné un dépôt, quand on lance `atelier list --problems --json`, alors la sortie est un objet aux clés `duplicates`, `stale`, `bypasses`, `epicPlans`, `staleDays` et `warnings`, où `stale` liste chaque chantier commencé jugé (`lastCommitAt` et booléen `stale` jugé à l'heure de la commande, ou code « branche introuvable ») et où aucune valeur n'est un chemin absolu, identique à la clé `problems` de `atelier overview --json`, déclarée dans `types/overview.d.ts` ; `schemaVersion` vaut toujours 1 ; le code de sortie est 0 avec ou sans incohérence. `--problems` combiné à une autre option que `--json` ou à des mots est refusé (message, code 1), comme `--ready`.
- [ ] AC-2 : Étant donné un dépôt sans incohérence, quand on lance `atelier list --problems`, alors la sortie texte dit qu'aucune incohérence n'est trouvée, et la section « Incohérences » de la page le dit aussi ; chaque famille vide est omise du texte.

Doublons
- [ ] AC-3 : Étant donné un identifiant porté par deux dossiers dans l'arbre courant, ou dans l'arbre d'une même branche, quand on lance `--problems`, alors un doublon est signalé avec l'identifiant, les dossiers et l'arbre (« arbre courant » ou la branche).
- [ ] AC-4 : Étant donné FEAT-80 sur une branche et TEC-80 sur une autre (ou dans le même arbre), alors un doublon de numéro est signalé avec les deux identifiants, leurs dossiers et leurs branches.
- [ ] AC-5 : Étant donné un chantier pas clos dont deux branches portent chacune une version dont le `branch:` nomme la branche qui la porte, alors un doublon de branche est signalé avec les deux branches ; un chantier clos dans ce cas n'est pas signalé.
- [ ] AC-6 : Étant donné un chantier présent sur plusieurs branches par fusion (même `branch:` partout), un dossier renommé d'une branche à l'autre (même identifiant, un dossier par arbre), une ref locale et sa ref distante, alors aucun doublon n'est signalé.
- [ ] AC-7 : Étant donné un identifiant porté par deux dossiers dans l'arbre courant, quand on lance `atelier list` ou `atelier overview --json`, alors l'ancien avertissement « a plusieurs dossiers dans l'arbre courant » n'est plus écrit ; `atelier list` en sortie texte (sans `--problems`, `--ready` ni `--json`) écrit à la place une seule ligne sur la sortie d'erreur, qui annonce des doublons et renvoie à `atelier list --problems`, sans changer sa sortie ni son code de sortie ; sans doublon, rien n'est écrit ; `atelier overview` n'écrit rien.

Chantiers à l'arrêt
- [ ] AC-8 : Étant donné un chantier commencé dont la branche a son dernier commit il y a 15 jours, et un autre il y a 13 jours, sans `staleDays`, quand on lance `--problems`, alors seul le premier est signalé à l'arrêt, avec la date de son dernier commit (en JSON, les deux figurent dans `stale`, seul le premier avec `stale: true`) ; avec `staleDays: 20`, aucun ne l'est ; le résultat est le même quand la branche du premier est la branche courante.
- [ ] AC-9 : Étant donné une ref locale ancienne et sa ref distante récente (ou l'inverse), alors la date retenue est la plus récente des deux.
- [ ] AC-10 : Étant donné un chantier commencé dont la branche n'existe ni en local ni en distant, ou dont le `branch:` est vide, alors il est signalé « branche introuvable » et pas à l'arrêt ; un chantier non commencé (brouillon, à planifier sans signature) ou clos n'est jamais signalé.
- [ ] AC-11 : Étant donné un EPIC sans branche d'intégration dont la branche n'existe plus et dont un enfant commencé a reçu un commit il y a 2 jours, alors l'EPIC n'est ni à l'arrêt ni « branche introuvable » ; si le dernier commit de tous ses enfants commencés a plus de N jours, il est signalé à l'arrêt avec la date du plus récent ; sans enfant commencé, ou si aucun de ses enfants commencés n'a de date (branches introuvables), il n'est pas signalé ; un enfant qui est un EPIC n'entre pas dans le calcul.
- [ ] AC-12 : Étant donné `staleDays` qui vaut `0`, `-3`, `1.5` ou `"14"`, alors le seuil de 14 jours s'applique et un avertissement `invalid-stale-days` porte la valeur, en texte comme en JSON, sans changer le code de sortie.
- [ ] AC-13 : Étant donné un modèle fourni (sans dépôt git) dont un chantier a son dernier commit 10 jours avant `generatedAt`, avec un seuil de 14, quand la page est ouverte 5 jours après `generatedAt`, alors son script le montre à l'arrêt avec un âge de 15 jours (vérifié en testant sous node les fonctions de `lib/overview-script.mjs` avec une date d'affichage fournie, et en vérifiant que la page embarque ce module sans import) ; sans JavaScript, la page montre la date du dernier commit et le seuil.

Débrayages
- [ ] AC-14 : Étant donné deux worktrees du dépôt, chacun avec un `.atelier/bypass.json`, quand on lance `--problems` depuis l'un d'eux, alors les deux débrayages sont signalés avec leur worktree (chemin relatif à la racine du dépôt des documents dans le JSON, `.` pour le principal ; absolu dans le texte), leur branche, leur raison, leur date et leur chantier (« sans chantier » si aucun `branch:` ne nomme la branche) ; un débrayage dont la branche n'est pas celle extraite dans son worktree est signalé aussi, avec la branche extraite (« détachée » pour un HEAD détaché) ; un worktree `prunable` est ignoré.
- [ ] AC-15 : Étant donné un débrayage dont la branche n'existe plus, ou dont le chantier est `done` ou `abandoned` dans la version que montre `atelier list`, alors il est signalé « oublié » ; un débrayage sur une branche vivante d'un chantier pas clos est signalé actif, pas oublié.
- [ ] AC-16 : Étant donné un `.atelier/bypass.json` illisible (JSON invalide, ou JSON auquel manque `branch`, `reason` ou `at`) dans un worktree, alors il est signalé comme débrayage illisible avec son chemin, et le reste du calcul aboutit.

Plan d'EPIC et enfants
- [ ] AC-17 : Étant donné un EPIC pas clos dont la colonne « Chantier » du plan cite FEAT-1 (`rel_parent` : cet EPIC), FEAT-2 (`rel_parent` : un autre EPIC), FEAT-3 (inconnu) et FEAT-1 une seconde fois, et un FEAT-4 qui déclare l'EPIC pour parent sans figurer au plan, quand on lance `--problems`, alors sont signalés, avec l'EPIC, le lot et le chantier : FEAT-2 (parent différent, avec son parent), FEAT-3 (inconnu), FEAT-1 (cité par deux lots, avec les deux lots ; de même un chantier cité deux fois dans un même lot, avec ce lot) et FEAT-4 (absent du plan) ; FEAT-1 n'est signalé que pour la double citation ; un FEAT-5 dont la version montrée ne déclare pas de parent mais dont une autre version déclare l'EPIC, cité au plan, n'est pas signalé ; un FEAT-6 qui déclare l'EPIC, absent du plan de la branche de base mais cité par le plan de l'EPIC dans la version de sa propre branche, n'est pas signalé.
- [ ] AC-18 : Étant donné un lot dont la cellule « Chantier » cite deux chantiers au format de FEAT-108 (`FEAT-88, FEAT-100`), chacun avec l'EPIC pour `rel_parent`, alors aucun écart n'est signalé pour ce lot.
- [ ] AC-19 : Étant donné un EPIC clos, ou dont le plan n'a pas de colonne « Chantier », ou sans plan, alors aucun écart de plan n'est signalé pour lui ; le plan se lit dans la branche de base de l'EPIC, jamais dans une autre branche que nomme son `branch:` (un EPIC dont la branche de base a la colonne est vérifié même si une autre de ses branches a un plan sans colonne) ; un plan dont deux lots ont le même ordre, dont une cellule « Chantier » est mal formée, dont une ligne n'a pas autant de cellules que l'en-tête, dont le tableau n'a aucune ligne de lot ou dont la section a plusieurs tableaux est signalé « plan invalide » avec ses problèmes en codes, sans autre écart pour cet EPIC ; un plan sans section « Lots » ou sans tableau n'est pas vérifié.

Compagnon, page, coût
- [ ] AC-20 : Étant donné un projet suivi par un compagnon, quand on lance `--problems`, alors les doublons et le plan d'EPIC se jugent sur les chantiers du compagnon, l'arrêt et « branche introuvable » sur les refs du dépôt du projet, les débrayages sur les worktrees du dépôt du projet ; aucun doublon de branche n'y est cherché ; le chemin d'un worktree y est relatif à la racine du compagnon ; aucun fichier suivi du dépôt du projet n'est modifié.
- [ ] AC-21 : Étant donné un modèle fourni (sans dépôt git) avec une incohérence de chaque famille, quand la page est générée, alors la section « Incohérences » vient avant « Relations » et après les sections « Prêts et bloqués » et « Suites ouvertes » présentes, montre chaque incohérence avec ses éléments, et un identifiant, un dossier, une branche ou une raison qui contient `</script>`, `"`, `&` ou U+2028 est échappé, dans la section comme dans le modèle embarqué.
- [ ] AC-22 : Étant donné un dépôt avec 1 puis 3 worktrees et 1 puis 3 branches de chantier, quand on lance `atelier list --problems --json`, alors le nombre d'appels à git est le même dans les quatre cas et dépasse d'au plus deux celui de `atelier list --json`, hors des appels que l'ADR 0041 admet par branche d'intégration utilisée (vérifié par un test qui compte les appels à git, sans branche d'intégration).
- [ ] AC-23 : Étant donné la skill `/atelier:list`, la skill `/atelier:overview` et le site (Référence > Commandes, page de configuration), quand ce chantier est livré, alors ils décrivent `--problems`, ses quatre familles, la section de la page et `staleDays`, en vouvoyant le lecteur (vérifié par revue et `npm run build` dans `site/`).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : identifiants, dossiers, branches et raisons de débrayage viennent de branches que n'importe qui peut pousser, ou de fichiers locaux : échappés par l'utilitaire unique de la page (AC-21) ; le script de page ne lit que le modèle embarqué, jamais le DOM rendu ni le réseau.
- Performance : coût git constant, au plus deux appels de plus que `atelier list` (AC-22).
- Accessibilité : listes HTML sémantiques, nature de l'incohérence écrite en toutes lettres, jamais portée par la seule couleur ; contenu lisible sans JavaScript (AC-13).
- Données personnelles : aucune adresse mail ; raisons de débrayage montrées telles qu'écrites, page locale seulement (la publication est le lot 8).
- Compatibilité : section ajoutée au contrat, `schemaVersion` inchangé (ADR 0024) ; chemins de worktrees Windows et Linux ; Node 22 et 24 (CI).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables des tests de `list` et de la vue d'ensemble : branche de référence `main` et sa ref distante, branches de chantier aux dates de commit fixées (`GIT_COMMITTER_DATE`), un second worktree (`git worktree add`), des `.atelier/bypass.json` écrits à la main, un EPIC avec un plan à colonne « Chantier » au format de FEAT-108. Sur ce dépôt : la collision FIX-42/FEAT-43 n'est plus dans l'historique, mais `atelier list --problems` lancé avant la fusion de ce chantier sert de mesure de référence, consignée dans le bilan.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-09 : relecture de rattrapage (la spec avait été signée sans relecture) : plan d'EPIC lu dans la branche de base de l'EPIC et inscription pas encore fusionnée admise (SB1), parent jugé par `parentsOf` (SB2), worktree en chemin relatif dans le modèle (SB3), forme de `stale` (SD1), plan invalide (SD2), cas limites du débrayage (SD3) et de l'arrêt (SD4), date de la branche courante (SD5) ; précisions sur la ligne de renvoi, « pas clos », le compagnon et un débrayage à deux chantiers. AC-1, 7, 8, 10, 11, 14, 16, 17, 19 et 20 modifiés, §2 et §3 complétés.
- 2026-12-09 : conception (planner) : problèmes d'un plan invalide en codes et plan sans tableau non vérifié (ADR 0024), coût de l'AC-22 hors des appels que l'ADR 0025 admet par branche d'intégration, chemin d'un worktree en compagnon relatif à la racine du compagnon, enfants d'un EPIC par `parentsOf` pour l'arrêt. AC-19, 20 et 22 modifiés, §2 complété.
- 2026-12-10 : tests rouverts (gel quitté : efeb363) : AC-7 et AC-1 : adapter deux tests figés d'avant le chantier, l'ancien avertissement des doublons sous --ready (ready-git) et la clé problems du modèle (TOP_LEVEL_KEYS d'overview-command)
- 2026-12-10 : tests regelés : b4bcbea
- 2026-12-10 : tests rouverts (gel quitté : b4bcbea) : AC-7 : adapter le test figé FEAT-35 AC-15 de list-versions, qui attend l'ancien avertissement des doublons dans la sortie de list (oublié à la réouverture précédente)
- 2026-12-10 : tests regelés : f8ac3fc
- 2026-12-10 : tests rouverts (gel quitté : 20c61a33a320105b770474413c5a02b6bb6e1e60) : AC-1 : ajouter la clé problems au test figé FEAT-88 AC-1 d'overview-follow-ups, qui attend la liste exacte des clés du modèle (fusion de main)
- 2026-12-10 : tests regelés : 039fabd
- 2026-12-10 : tests rouverts (gel quitté : 039fabd) : OD7 (remote autre qu'origin), OD9 (staleDays null), OD10 (avertissement sur stderr, « aucune incohérence » jugé sur les familles), OD12 (regex FEAT-87 AC-5 limitée aux avertissements) : choix de Didier
- 2026-12-10 : tests regelés : 62f9f13
- 2026-12-10 : tests rouverts (gel quitté : 4f6d184) : AC-22 : adapter le test figé FEAT-88 AC-10 d'overview-follow-ups-command, qui exige autant d'appels git qu'avec list --ready ; la lecture des worktrees en ajoute un (choix de Didier)
- 2026-12-10 : tests regelés : 3730706
- 2026-12-10 : tests rouverts (gel quitté : 3730706) : OD13 (test pur du lecteur de git worktree list) et OD14 (bypass.json illisible par le système, AC-16) : ajouts seulement, choix de Didier
- 2026-12-10 : tests regelés : ecae12a
- 2026-12-10 : tests rouverts (gel quitté : ecae12a) : revue 1 de la tranche 4 : RD15 ordre des chantiers d'un débrayage par numéro puis identifiant, RD16 texte en compagnon (chemin absolu du worktree du projet), accord Didier
- 2026-12-10 : tests regelés : bdc8805
- 2026-12-10 : tests rouverts (gel quitté : a9cbe815436c42128a176b1d330366028beafb08) : le premier script de la page (FEAT-89 AC-13) et la section Incohérences entre Suites et Relations (AC-21) rendent fausses 4 assertions figées : aucun script exécutable (FEAT-87 AC-5), un seul </script> et & nu (FEAT-87 AC-7), Prêts, Suites et Relations contigus (FEAT-88 AC-8)
- 2026-12-10 : tests regelés : 2d9e7f6
- 2026-12-10 : tests rouverts (gel quitté : 2d9e7f6) : OB1 (page sans incohérence avec des chantiers commencés récents), OD19 (marquage par le script testé sous node), OD20 (accord de la règle d'âge entre CLI et page), OD22 (chantiers à l'arrêt en tête par le script) : tests ajoutés, décision Didier
- 2026-12-10 : tests regelés : efc74ec
- 2026-12-10 : tests rouverts (gel quitté : efc74ec) : revue 1 de la tranche 5, choix Didier : RD17 test qui exécute le script de page, RD18 retrait de ageInDays et de son assertion AC-13
- 2026-12-10 : tests regelés : cd5135f
- 2026-12-11 : plan invalide et double citation alignés sur le contrôle livré par FEAT-108 (qui refuse aussi un chantier cité deux fois, un nombre de cellules faux et un tableau sans ligne) : une double citation, dans un lot ou entre deux lots, reste un écart de la vérification croisée (AC-17) ; « plan invalide » est la liste fermée des autres refus ; suite FEAT-108/F3 tranchée par la lecture dans la branche de base (ADR 0041), choix Didier. renvois à l'ADR 0025 du §2 sur cette famille remplacés par l'ADR 0041 qui le remplace. AC-17 et AC-19 modifiés, §2 précisé.
- 2026-12-11 : tests rouverts (gel quitté : 56587c5) : overfit-checker de la tranche 6 : OD25 plan à colonne « Chantier » sans colonne « Ordre » (accord Didier)
- 2026-12-11 : tests regelés : 8962342
- 2026-12-11 : renvois à l'ADR 0025 (et à l'ADR 0001) d'AC-22 et du §3 remplacés par l'ADR 0041, qui remplace l'ADR 0025 et garde la même exception de coût par branche d'intégration (RD21 de la revue de la tranche 6). AC-22 modifié, §3 corrigé.
- 2026-12-12 : tests rouverts (gel quitté : 80c4bf6) : OD26 base d'un EPIC à branche d'intégration selon ADR 0041 (integrationBase, integrationBranchName) ; OD27 tests de defaultBranchAmong et accord list --problems / overview ; OD28 texte de la double citation dans un même lot (choix Didier)
- 2026-12-13 : tests regelés : 9ac960c
- 2026-12-13 : tests rouverts (gel quitté : 9ac960c) : OD29 accord « les lots » ; OD30 nombre réel de citations dans un même lot ; OD32 branche d'intégration de l'EPIC jugée comme workItemBase ; OD33 avertissement no-reference-branch dans --problems (choix Didier)
- 2026-12-13 : tests regelés : b58af92
- 2026-12-13 : tests rouverts (gel quitté : b58af92) : revue 1 de la tranche 7 : RD26 (test de refs divergées où la distante porte un écart) et RD28 (texte « lot sans ordre »)
- 2026-12-13 : §3 corrigé : le second appel git hors compagnon est `git remote` (branche de référence désignée parmi les refs déjà lues), et le choix de la branche d'intégration d'un EPIC peut ajouter les appels qu'admet l'ADR 0041 (RD27 de la revue 1 de la tranche 7). Aucun critère modifié.
- 2026-12-13 : tests regelés : 6f83890
- 2026-12-13 : tests rouverts (gel quitté : 9b5cfdf4c95a3e1f341f0831fb1ca76830237e43) : revue 1 du chantier : RB1 worktree sur un autre volume hors du modèle (ADR 0024) avec avertissement worktree-other-volume, RD42 option d'intégration d'un EPIC jugée sur headerOf pour l'arrêt, accord Didier
- 2026-12-13 : tests regelés : 236a700
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
