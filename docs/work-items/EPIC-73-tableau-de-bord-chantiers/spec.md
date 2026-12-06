---
id: EPIC-73
type: EPIC
title: Tableau de bord des chantiers
status: signed
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-73-tableau-de-bord-chantiers
integration_branch: no  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-06
signed_by: Opack
signed_at: 2026-12-06
rel_depends_on: EPIC-17, FEAT-47, FEAT-52
---

# EPIC-73 Tableau de bord des chantiers

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-73` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

L'utilisateur d'atelier ouvre une page qui montre tous les chantiers du projet : prévus, en cours et terminés. Pour un chantier en cours, la page donne l'étape, la tranche et la branche. Elle montre aussi les relations entre chantiers (parent, dépendances, origine, remplacement) sous forme de graphe, ainsi qu'un historique récent des actions, où les décisions humaines se distinguent du reste.

Elle dit aussi quoi prendre ensuite : les chantiers prêts à démarrer, ceux qui sont bloqués avec ce qui les bloque, et si la limite de travaux en cours du projet est atteinte. Cette réponse existe aussi dans `/atelier:list`, sans ouvrir la page.

Elle exploite enfin ce qui dort dans les documents : les suites encore ouvertes des bilans (le backlog qui émerge des chantiers clos), une recherche dans les décisions et les ADR, et les incohérences à corriger (branches supprimables, chantiers à l'arrêt, débrayages, identifiants en double), signalées sans rien bloquer.

Personne n'a à tenir cette page à jour : elle se déduit de git. Elle s'ouvre en local, sans rien installer de plus que le plugin, y compris pour un projet suivi par un dépôt compagnon. Si le projet le choisit, et en sachant qu'elle sera publique, elle est aussi publiée en ligne, y compris à côté d'un site existant.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->

L'état fin d'un chantier (étape, tranche) vit dans ses fichiers, sur une branche non fusionnée : la branche par défaut ne le voit pas. Aujourd'hui, la vue d'ensemble demande de lancer `/atelier:list` dans une session, et rien ne montre les dépendances ni l'historique. Tenir un tableau à la main, ou le faire écrire par un hook dans un outil externe, créerait une seconde source de vérité qui finirait par diverger de git.

Mener plusieurs EPIC en parallèle pose le même problème. Les prérequis sont déclarés (`rel_depends_on`) et atelier refuse déjà de clore un chantier dont une dépendance n'est pas livrée, mais rien ne dit quels chantiers sont prêts à démarrer : la coordination tient dans une file tenue à la main, recalculée à chaque fusion.

Les bilans, les journaux de décisions et l'historique contiennent déjà un backlog, une mémoire des choix et les traces des écarts au process, mais personne ne les relit : `/atelier:follow-ups` ne sert qu'à qui pense à le lancer, retrouver une décision demande de savoir dans quel chantier elle a été prise, et une branche oubliée ou un débrayage laissé actif ne se voient nulle part.

Plusieurs chantiers, parce qu'il y a des livrables indépendants : les chantiers prêts à démarrer dans `atelier list` (utiles tout de suite, sans page), la page elle-même avec le backlog des suites (utile seule, en local), les incohérences (dans `atelier list` et la page), la recherche dans les décisions, puis la publication optionnelle, qui touche `/atelier:init` et la CI.

Le modèle retenu (un push arrive, l'index des chantiers est recalculé) est celui du futur webhook de l'app de gestion atelier : le jour où l'app existe, elle remplace la publication sans rien changer au reste.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un projet atelier avec des chantiers sur plusieurs branches, locales ou distantes, quand l'utilisateur lance `/atelier:dashboard`, alors une page HTML autonome est écrite dans `.atelier/` (non versionné) et s'ouvre dans le navigateur ; elle montre chaque chantier avec son statut, et pour un chantier en cours son étape, sa tranche et sa branche. Si aucun navigateur ne peut s'ouvrir (session cloud), le chemin du fichier est affiché.
- AC-2 : Étant donné des chantiers liés par `rel_parent`, `rel_depends_on`, `rel_origin` ou `rel_replaces`, quand la page est générée, alors elle montre ces relations sous forme de graphe, et aussi sous forme d'une liste texte (source, relation, cible) que les tests vérifient et qu'un lecteur d'écran lit.
- AC-3 : Étant donné l'historique git de toutes les refs connues, quand la page est générée, alors elle montre les actions des 30 derniers jours par chantier (fenêtre affichée sur la page), chaque commit une seule fois, avec sa date et son auteur git. Les décisions humaines sont distinguées et datées par les documents : signature (commit où l'en-tête de `spec.md` passe à `signed`, avec `signed_by`), verdict du bilan (commit qui l'écrit dans `report.md`), fusion (premier commit de la branche de référence, en suivant le premier parent, où le chantier passe à `done`). Les autres commits sont rattachés à un chantier par la convention de commit du projet, ou par celle des commits de documents dans un compagnon ; sans convention qui porte l'identifiant, seules les décisions humaines sont montrées. Aucun commit n'est attribué à Claude ou à un humain d'après son auteur git.
- AC-4 : Étant donné un projet qui n'a pas activé la publication, quand on y travaille avec atelier, alors aucun fichier de tableau de bord n'est ajouté au dépôt suivi et rien n'est publié.
- AC-5 : Étant donné un projet qui a activé la publication, quand une branche est poussée, alors la page publiée reflète ce push sans commit supplémentaire : le push déclenche la génération et le déploiement depuis la branche par défaut. Vérifié sur ce dépôt (mode injecté dans le site existant) par le déploiement observé après le push d'une branche de chantier.
- AC-6 : Étant donné `/atelier:init` qui propose la publication, quand l'utilisateur l'accepte, alors `/atelier:init` a d'abord annoncé que la page sera publique, même pour un dépôt privé (sauf Pages privées de l'hébergeur), et listé ce qu'elle contient (titres, branches, noms des signataires et des auteurs, raisons de débrayage, décisions), et n'active rien sans confirmation explicite. La page publiée ne contient aucune adresse mail. Dans un projet suivi par un compagnon, la publication n'est pas proposée.
- AC-7 : Étant donné des chantiers non commencés, c'est-à-dire à l'étape « brouillon » ou « à planifier » de `atelier list` (EPIC exclus), quand l'utilisateur lance `atelier list --ready` (ou demande les chantiers prêts à `/atelier:list`) ou ouvre la page, alors sont montrés prêts à démarrer ceux dont chaque dépendance de `rel_depends_on` est `done` dans l'arbre de leur branche de base, et bloqués les autres, avec la cause pour chaque dépendance : pas livrée (avec son statut), livrée mais pas dans la branche de base (avec sa branche), abandonnée ou introuvable.
- AC-8 : Étant donné une limite de travaux en cours déclarée dans la configuration du projet, quand le nombre de chantiers commencés (signés, pas clos, EPIC exclus) l'atteint, alors `atelier list --ready` et la page le signalent ; sans limite déclarée, rien n'est signalé ; une valeur qui n'est pas un entier strictement positif est refusée par un message clair.
- AC-9 : Étant donné un ordre de priorité des EPIC déclaré dans la configuration du projet, quand des chantiers sont prêts ou bloqués, alors chaque liste est triée selon la priorité du premier EPIC ancêtre présent dans l'ordre déclaré, puis par numéro d'identifiant (FIX-8 avant FEAT-74) ; les chantiers sans EPIC listé viennent après, par numéro ; sans ordre déclaré, tous sont triés par numéro. Un EPIC inconnu dans l'ordre déclaré est signalé par un message clair.
- AC-10 : Étant donné des chantiers clos dont le bilan liste des suites dans sa section « Suites » (`VOCABULARY`), quand la page est générée, alors elle montre chaque suite ouverte ou en cours, jugée dans l'arbre de la branche de référence, avec son chantier d'origine et son état : ouverte, ou en cours avec le ou les chantiers qui la citent par `rel_origin` et leur `branch:` ; une suite fermée (ligne de fermeture, ou chantier qui la cite `done`) n'y figure pas. États et entrées sont ceux de `atelier follow-ups --json`.
- AC-11 : Étant donné les `decisions.md` des chantiers et les ADR du dossier des ADR (`decisionsDir`) dans l'arbre de la branche de référence, quand l'utilisateur tape des mots dans le champ de recherche de la page, alors elle liste, sans réseau, les entrées dont un mot commence par chacun des mots tapés, sans tenir compte de la casse ni des accents (« shell » trouve « shell » et « shells », pas « PowerShell »). Une entrée est une décision d'un `decisions.md` (une section `## date : décision`, hors exemple du modèle en commentaire), datée par son titre, ou un ADR entier, daté par sa ligne « Date ». Chaque résultat donne son titre, son chantier ou son numéro d'ADR, sa date et un lien vers sa source : le chemin du fichier en local, son URL sur l'hébergeur à la branche de référence en publication. Vérifié sur ce dépôt : la recherche de « shell » ramène exactement les entrées qui ont un mot commençant par « shell ».
- AC-12 : Étant donné une ref, locale ou distante, autre que la branche de référence, nommée par le `branch:` d'un chantier `done` dans l'arbre de la branche de référence, quand l'utilisateur lance `atelier list --problems` ou ouvre la page, alors la ref est signalée supprimable si chaque fichier qu'elle modifie depuis sa base commune avec la branche de référence est identique dans l'arbre du commit de la branche de référence (premier parent) qui a passé ce chantier à `done`, que la fusion ait été faite par commit de fusion, par squash ou par rebase. Une ref qui porte un changement absent de ce commit n'est pas signalée ; une ref nommée par aucun chantier non plus. La ref locale et la ref distante sont signalées chacune.
- AC-13 : Étant donné un chantier signé et pas clos dont la branche (`branch:`) n'a reçu aucun commit depuis plus de N jours (14 par défaut, réglable dans la configuration du projet ; date de commit la plus récente entre la ref locale et la ref distante), quand l'utilisateur lance `atelier list --problems` ou ouvre la page, alors le chantier est signalé à l'arrêt avec la date de son dernier commit. Un EPIC se juge sur le dernier commit de ses enfants. Un chantier dont la branche n'existe plus est signalé « branche introuvable », pas à l'arrêt. Dans la page, l'âge se calcule au moment de l'affichage, pas de la génération.
- AC-14 : Étant donné des commits portant le trailer `Atelier-Bypass:` dans la fenêtre de l'AC-3, quand la page est générée, alors chacun est montré avec son chantier (identifiant du sujet, sinon chantier dont le `branch:` nomme sa branche, sinon « sans chantier »), sa date, son auteur et sa raison. De plus, `atelier list --problems` et la page locale signalent les débrayages actifs de tous les worktrees du dépôt, avec leur branche, leur raison et leur chantier (celui dont le `branch:` nomme la branche, sinon « sans chantier »), comme oubliés si leur branche n'existe plus ou si leur chantier est clos.
- AC-15 : Étant donné l'index des chantiers, quand l'utilisateur lance `atelier list --problems` ou ouvre la page, alors sont signalés comme doublons, avec leurs dossiers et leurs branches : un identifiant porté par plusieurs dossiers dans un même arbre ; un même numéro sous deux préfixes (FEAT-80 et TEC-80), où qu'ils soient ; un chantier pas clos dont deux branches portent chacune une version dont le `branch:` les nomme elles-mêmes. Ne sont pas des doublons : un chantier présent sur plusieurs branches par fusion, un dossier renommé d'une branche à l'autre, une ref locale et sa ref distante. Ce signalement remplace l'avertissement actuel de `atelier list` sur les dossiers multiples.
- AC-16 : Étant donné un projet suivi par un dépôt compagnon, quand l'utilisateur lance `/atelier:dashboard` ou `atelier list --ready` / `--problems`, alors les chantiers sont lus dans le compagnon, les branches, commits et débrayages dans le dépôt du projet, et rien n'est ajouté aux fichiers suivis du dépôt du projet (la page s'écrit dans son `.atelier/`, exclu par git, ADR 0016) ; une fonction qui ne peut pas être calculée est absente de la page avec la mention « non disponible », jamais montrée vide ; c'est le cas des refs supprimables (AC-12), faute de base commune entre les refs du projet et la branche du compagnon (SD1).

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

- **Git est la seule source.** Rien n'est écrit pour alimenter la page : elle se calcule depuis l'index des chantiers de toutes les branches (celui de `atelier list`) et depuis `git log`. Sa fraîcheur est celle du dernier push.
- **Le cœur est une commande du plugin**, `atelier dashboard`, qui produit un fichier HTML autonome : données et rendu dans le même fichier, sans dépendance ni réseau. Le skill `/atelier:dashboard` l'ouvre en local. La publication n'est qu'une option branchée par-dessus.
- **Toute donnée injectée dans la page est échappée** (titres, raisons, décisions, noms) : en mode injecté, la page partage l'origine du site. Un test le vérifie avec un titre qui contient `</script>`.
- **Branche de référence** : la branche par défaut telle que la résolvent déjà les commandes (`defaultBaseRef`, `lib/cli/identifiers.mjs` : `origin/HEAD`, puis `origin/main`, `origin/master`, `main`, `master`, car `origin/HEAD` manque dans les clones cloud) ; dans un compagnon, sa branche unique. Si elle est inconnue, `atelier list --ready` / `--problems` et la page le disent par un message clair et omettent ce qui en dépend : aucune devinette (ADR 0011).
- **« Livré » se juge dans l'arbre de la branche de base du chantier candidat** : la branche d'intégration de son EPIC s'il en a une, sinon la branche de référence. Même lecture que `relationCloseProblems` (`lib/relations.mjs`, `integration.mjs`), rapportée à cette branche. Dans un compagnon, `done` veut dire clos par atelier (ADR 0017).
- **Les dépendances ne viennent que de `rel_depends_on`.** Le plan d'un EPIC n'est jamais lu pour les dépendances : un lot n'entre dans le calcul des prêts et des bloqués qu'une fois ouvert. Les lots dont l'enchaînement compte s'ouvrent donc tôt, en spec brouillon, avec leur `rel_depends_on` (y compris vers d'autres EPIC). Ils s'ouvrent dans l'ordre du plan, ce qui donne à leurs numéros l'ordre de préférence au sein de l'EPIC. Les lots écartés passent en `abandoned`.
- **Commencé, non commencé.** Le statut d'un chantier est celui de la version que montre `atelier list`. Non commencé : étape « brouillon » ou « à planifier ». Commencé : signé et pas clos (`done` ou `abandoned`), EPIC exclus. Un FEAT ou un REF signé « à planifier » est donc les deux à la fois : compté dans la limite et montré parmi les prêts. Un FIX, TEC ou SPIKE signé n'a pas d'étape de plan : il est commencé dès sa signature. Un chantier `done` sur sa branche mais pas encore fusionné ne compte plus dans la limite.
- **La limite de travaux en cours, l'ordre de priorité des EPIC et le seuil d'arrêt se règlent par projet**, dans `.claude/atelier.json`, tous facultatifs. Le tableau trie et signale, il ne choisit pas : départager deux prêts reste une décision humaine.
- **`atelier list` garde sa sortie** (texte, et tableau JSON des chantiers) ; les prêts et les bloqués viennent par `--ready`, les incohérences par `--problems`, en texte et en JSON. Les filtres de `list` (statut, mots) ne s'appliquent pas à ces deux sorties. La page reprend leur JSON.
- **Les incohérences se signalent, elles ne bloquent jamais** : ni code de sortie en erreur, ni refus d'un hook, ni avertissement dans le bandeau.
- **Un ADR précise l'ADR 0001 pour le tableau de bord**, écrit par le premier enfant : le statut se juge dans la branche de base ou de référence, pas dans l'arbre courant, et le coût de l'AC-12 (une comparaison par ref) est borné aux refs nommées par un chantier `done`.
- **Le backlog reprend `atelier follow-ups --json`** sans recalculer les états des suites ; la recherche n'indexe que la branche de référence (les décisions d'un chantier en cours la rejoignent à sa fusion) et cherche des débuts de mots, pas un sens : la page reste autonome, sans dépendance ni réseau.
- **Un débrayage est un état local à chaque worktree** (`.atelier/` n'est pas versionné) : la page locale lit ceux de tous les worktrees du dépôt (`git worktree list`) ; seuls les commits `Atelier-Bypass:` se voient de partout, y compris dans la page publiée.
- **Les relations viennent du JSON de `list`**, complété de `rel_depends_on`, `rel_origin`, `rel_replaces` et de la date de création (`created_at`) ; la page ne relit pas les specs elle-même.
- **L'historique se lit dans git selon les conventions du projet** (`commitFormat`, et le format fixe des commits de documents dans un compagnon, ADR 0018), via les fonctions existantes, jamais un motif en dur. Les décisions humaines se datent par les documents (AC-3), jamais par l'auteur git, qui est l'utilisateur en local pour les commits de Claude comme pour les siens.
- **Publication optionnelle**, active seulement si le dépôt contient le workflow fourni par atelier ; `/atelier:init` la propose, avertit qu'elle sera publique (AC-6), et l'utilisateur peut refuser. Deux modes : *autonome* (le workflow publie lui-même sur GitHub Pages) et *injecté* (la page est écrite dans le dossier statique d'un site existant, par exemple `site/public/atelier/`, puisqu'un dépôt n'a qu'un site Pages). Le push d'une branche déclenche une génération et un déploiement depuis la branche par défaut, seule autorisée à déployer. Le workflow récupère atelier à la version qu'il fixe lui-même (écrite par `/atelier:init`) ; sur ce dépôt, le plugin de la branche par défaut (ADR 0008).
- **Compagnon : page locale seulement.** Les chantiers se lisent dans le compagnon (FEAT-52, ADR 0016), les branches, commits et débrayages dans le dépôt du projet ; rien n'est ajouté aux fichiers suivis du dépôt du projet (la page s'écrit dans son `.atelier/`, exclu par git) ; la publication n'est pas proposée.
- Les termes lus dans les documents de chantier passent par `VOCABULARY` ; les textes de la page sont en français, regroupés en un seul endroit pour être traduits ensuite. Traduite, la page publiée suivra la langue du projet, la page locale celle de l'utilisateur (ADR 0009).

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Toute action depuis la page (signer, rendre un verdict, lancer une étape) : c'est le rôle de l'app de gestion atelier.
- L'alimentation d'un outil externe (Notion, artifact avec base de données) : écartée au cadrage, seconde source de vérité.
- Le webhook de l'app de gestion.
- D'autres hébergeurs que GitHub Pages pour la publication autonome.
- La publication d'un projet suivi par un compagnon : la page y reste locale. Un chantier la reprendra si un vrai compagnon la demande (ADR 0011).
- Un historique complet : seulement les 30 derniers jours.
- La traduction de la page : reprise par les lots de langues d'EPIC-14, dont EPIC-73 ne dépend pas.
- La lecture des dépendances dans le plan d'un EPIC, et tout ordre entre chantiers qui ne se déduit pas des relations, de la priorité des EPIC et des numéros (un lot qui « en allège un autre ») : jugement humain.
- Une limite de travaux en cours par personne : seulement par projet.
- Une recherche sémantique (synonymes, questions en langage naturel) et la recherche dans les décisions des branches non fusionnées.
- Les débrayages actifs sur d'autres postes que celui qui génère la page.
- Toute correction automatique des incohérences (supprimer une branche, lever un débrayage) : la page signale, l'utilisateur agit.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
