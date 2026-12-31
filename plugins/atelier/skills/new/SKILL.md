---
description: Ouvre un chantier atelier (FEAT, FIX, REF, TEC, SPIKE, EPIC) — identifiant, branche, dossier — et construit la spec en posant des questions uniquement sur ce qui manque.
argument-hint: "[type] [titre, description, lien Notion ou Sentry] [--switch | --no-switch]"
---

# Ouvrir un chantier

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Arguments reçus : `$ARGUMENTS`

## 1. Préalables

- Lance `atelier status --json`. Si `installed` vaut `false`, arrête-toi et propose `/atelier:init`.
- **Bascule après la création**, avant toute question et toute création. Repère toi-même dans les arguments `--switch` (rester sur la branche créée) ou `--no-switch` (revenir sur la branche d'origine), ou une demande équivalente en langage naturel (« sans basculer ») ; ni l'un ni l'autre ne fait partie du titre ou de la description. Puis lance la commande, suivie de `--switch` et/ou `--no-switch` selon ce que tu as repéré, et d'aucun autre texte des arguments :

  ```
  atelier switch-after-new --user '${user_config.switch_after_new}'
  ```

  Si la valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : elle est placée entre guillemets simples. Une apostrophe dans le titre ou la description n'arrête rien. Si la commande sort en erreur, rapporte son message et arrête-toi. Sinon, rapporte ses avertissements et retiens `mode` (`stay`, `return` ou `ask`) pour le §7.
- Si un chantier actif non clos existe (`workItem` non nul et `status` ni `done` ni `abandoned` dans `atelier status --json`), demande s'il faut en ouvrir un nouveau ou continuer celui-ci. Si tu continues un chantier dont la spec est en brouillon, toute retouche de la spec est commitée et poussée comme au §7 (Fin), avec le même message, et sans retour : aucune branche n'a été créée.
- Si le dépôt a des modifications non commitées, signale-le avant de changer de branche.

## 2. Type

Déduis le type des arguments s'il est donné ou évident, sinon demande-le :

| Type | Pour |
|---|---|
| `FEAT` | Fonctionnalité à créer ou améliorer (impact utilisateur) |
| `FIX` | Correction d'un bug |
| `REF` | Restructuration du code, comportement inchangé |
| `TEC` | Technique sans impact utilisateur direct : CI, outillage, dépendances, config, sécurité, infra, migration, petite maintenance |
| `SPIKE` | Exploration bornée dans le temps ; code jetable : le code n'est jamais fusionné, le chantier l'est (spec, bilan, ADR) |
| `EPIC` | Chantier d'organisation : une vision que plusieurs chantiers rattachés réalisent ; n'implémente rien |

**EPIC ou pas ?** Si la demande couvre plusieurs livrables indépendants (types différents, ou plusieurs PR inévitables), propose d'ouvrir d'abord un `EPIC`, puis les chantiers qui s'y rattachent. À l'inverse, un EPIC demandé pour un seul livrable est un `FEAT` : dis-le. L'utilisateur tranche.

## 3. Identifiant, branche, dossier

Dans cet ordre : type (§2), titre, parent, branche à créer ou à garder, **puis** la numérotation, puis le nom de la branche.

**Remote** (ici et en §7) : lis `atelier remote --json` (sans `2>&1`). Retiens le `project.branch` de cette lecture, faite avant toute création : c'est la **branche d'origine** du §7 (`null` : HEAD détachée, il n'y en a pas). `project.remote` (`companion.remote` pour le compagnon) est le remote à utiliser ; il vaut `null` sans remote (`remotes` vide, `push.reason` vaut `no-remote`) : ni fetch ni push, sans rien dire. Il vaut aussi `null` avec plusieurs remotes sans choix possible : ni fetch ni push, et ne choisis pas à la place de l'utilisateur. Avec `push.reason` à `remote-unchosen`, relaie `push.message`, qui dit quoi régler ; en HEAD détaché (`push.reason` vaut `detached`) avec `project.remote` à `null`, relaie `push.message`, qui nomme les remotes et le renommage à faire et dis que rien n'est récupéré. En mode compagnon, `companion` vaut `null` quand le compagnon est inutilisable : relaie `companionProblem` de `atelier status --json` avant de t'arrêter.

1. **Titre** : celui des arguments ou de la source quand elle le donne (une page Notion, par exemple : lis-la maintenant), sinon demande-le. Une seule ligne.
2. **Parent d'abord** : avant de numéroter et de créer la branche, cherche les EPIC à branche d'intégration ouverts avec `atelier base --json --no-parent` : le champ `epics` les liste (`id`, `branch`, `remote`, `ref`, `error`), lus sur toutes les branches (et, en compagnon, dans le compagnon), selon la version de leur branche d'intégration : ne lance ni `git branch` ni `git show` pour les chercher. Un EPIC dont `error` est renseigné (branche divergée de sa distante, ou introuvable sur son remote) est listé quand même : relaie `error.message`, il ne se perd pas en silence. S'il y en a un et que le parent n'est pas déjà donné, **demande** si le chantier se rattache à lui (ou à un EPIC enfant de celui-ci) ; le parent retenu s'écrit en `rel_parent` dans la spec (étape 8). Le point de départ se lit dans `atelier base --json --parent <ID du parent>` (sans parent : `atelier base --json --no-parent`) : `base.ref` est la référence où partir (la branche d'intégration de l'EPIC à branche d'intégration le plus proche en remontant les parents, la plus avancée entre sa locale et sa distante ; sinon la branche par défaut sur son remote), `base.branch` son nom et `base.remote` son remote. Présente à l'utilisateur un éventuel `warning` (parent introuvable, cycle). Quand `base.remote` est renseigné, fais `git fetch <base.remote>` (sans relire `project.remote` : ce remote est celui **propre à la branche de départ**, pas celui de la branche courante, ni, en compagnon, celui du compagnon : la branche d'intégration vit dans le projet), puis relance la même commande `atelier base --json` pour lire la `base.ref` à jour ; partir d'une référence sans ce fetch ferait partir d'une copie périmée. Ensuite seulement, si `base.error` est renseigné (`ref` vaut `null`), arrête-toi et relaie `base.error.message`, qui dit quoi faire (synchroniser la branche d'intégration par une fusion depuis son remote, la récupérer, ou renommer un remote). `base.error.reason` vaut aussi `merge-base-missing` quand la base n'a aucun ancêtre commun avec `HEAD` : arrête-toi de même et relaie le message ; ne déduis jamais la référence toi-même.

3. **Branche : créer ou garder**, avant la numérotation ; le nom vient après, puisqu'il porte l'identifiant. La branche du chantier se crée et devient la branche courante, quelle que soit celle du lancement (branche par défaut, branche imposée par l'environnement comme `claude/...`, branche d'un autre chantier, HEAD détachée) : ne pose aucune question sur ce choix. Seule exception, **garder la branche courante** : l'utilisateur le demande explicitement, dans les arguments ou la conversation (« reste sur cette branche »), et aucune branche n'est créée. Cette demande ne fait partie ni du titre ni de la description, et n'est pas un `--switch` au §1. Ne la remplacent pas : une branche imposée par l'environnement, `--switch`, `--no-switch` ni l'option `switch_after_new`, qui règlent ce qui suit la création. Quand l'utilisateur la fait :
   - **Branche par défaut ou HEAD détachée** : ne la garde pas, dis pourquoi (le brouillon ne s'écrit jamais sur la branche par défaut ; une HEAD détachée n'est sur aucune branche) et crée la branche du chantier. La branche courante est la branche par défaut quand `project.branch` d'`atelier remote --json` (voir « Remote » ci-dessus) est égale à `defaultBranch.branch` d'`atelier base --json` (lus ci-dessus), et la HEAD est détachée quand `project.branch` vaut `null` : ne le déduis pas de git.
   - **Un chantier, ouvert ou clos, déjà rattaché à la branche courante** : garde-la, et signale-le en une phrase.
4. **Identifiant** : il vient du registre des numéros (branche `atelier` du dépôt qui porte les chantiers, le compagnon s'il y en a un), que la CLI récupère et pousse elle-même : ne lance ni `git fetch` ni `atelier next-id` pour numéroter. Le titre passe en un seul argument entre apostrophes (une apostrophe s'y écrit `'\''`).
   - **Sans identifiant fourni** : `atelier reserve <TYPE> '<titre>'`, une seule fois (chaque appel consomme un numéro). La sortie standard est l'identifiant, à reprendre tel quel.
     - Code 0 : réservé ; dans un dépôt sans aucun remote, numéroté sans registre, rien à dire. Rapporte ce que dit la sortie d'erreur (branche `atelier` créée, numéros rattrapés).
     - Code 3 : l'identifiant n'est **pas réservé** ; il est noté en attente, sauf message contraire. Signale-le avec la raison et continue avec lui, sans bloquer.
     - Code 5 : **collision** au rattrapage d'un numéro en attente de ce clone (ou numéro sous le compteur sans réservation). Rapporte chaque cas tel quel et continue avec l'identifiant donné ; s'il n'est pas réservé non plus, dis-le.
     - Code 1 : erreur d'usage, rien n'est consommé : corrige les arguments.
   - **Identifiant fourni** (reprendre un numéro réservé dont le chantier n'a pas été créé) : `atelier reserve --check <ID> '<titre>'`, qui ne change jamais le registre.
     - Code 0 : réservé sans dossier. Affiche la réservation (identifiant, titre, auteur, date) et **demande une confirmation explicite** : rien ne dit quel clone ou quelle session l'a faite, peut-être encore en cours. Sans un « oui », arrête-toi.
     - Code 2 : refusé. Arrête-toi, rapporte le message et dis de réserver un identifiant (relancer sans en fournir).
     - Code 3 : non vérifié. Avertis l'utilisateur avec la raison, puis continue ; la sortie dit s'il est noté en attente (jamais sans aucun remote).
     - Code 1 : erreur d'usage : arrête-toi et rapporte le message.
5. Slug : 2 à 5 mots du titre, en minuscules, sans accents, séparés par des tirets.
6. **Branche : le nom**. Sa forme est la sortie de `atelier conventions branch <TYPE> <ID> <slug>`, construite selon la convention du projet (`branchFormat`) : ne le compose jamais toi-même. `conventions.branch` de `atelier status --json` dit seulement s'il y a une convention de branche (un modèle) ou non (`null`) ; tout autre texte est le message d'un modèle refusé : arrête-toi et rapporte-le, sans le lire comme un modèle. Sans convention de branche (`null` : `conventions branch` sort en erreur), demande à l'utilisateur le nom de la branche à créer. Branche courante gardée : ni nom ni création, `atelier use` (étape 9) y rattache le chantier.

   Pour créer, dans cet ordre : lis d'abord le nom ; écris-le, avec le point de départ, dans un message à l'utilisateur ; puis seulement, sans attendre de réponse, lance `git switch --no-track -c <nom> <point de départ>` dans une commande séparée, jamais dans celle qui calcule le nom. Le point de départ est `base.ref` (lue après le fetch ci-dessus). `--no-track` est indispensable : partie de la référence distante `base.ref` (par exemple `<remote>/<branche par défaut>`), la branche la suivrait sinon, et le push du §7 enverrait le brouillon sur la branche par défaut. Ne contrôle rien d'avance. Si la commande échoue (nom déjà pris, modifications locales en conflit), arrête-toi : rapporte le message de git et l'identifiant réservé, à fournir à `/atelier:new` pour reprendre. N'écris pas le brouillon et ne te rabats pas sur la branche courante.

   **Branche courante gardée** et point de départ qui est une branche d'intégration : fusionne-la dans la branche courante (`git merge --no-edit <référence choisie ci-dessus>`) avant le commit du brouillon, pour que l'enfant parte bien d'elle.
7. Dossier : `<workItemsDirectory>/<ID>-<slug>/` (`workItemsDirectory` lu dans `atelier status --json`).
8. Spec : `atelier template spec-<type en minuscules>` ; remplace `{{ID}}`, `{{TITLE}}`, `{{DATE}}` (AAAA-MM-JJ) et écris `spec.md`. La spec sort dans la langue du projet : ne pose pas de question ; seulement si l'utilisateur demande explicitement une autre langue pour ce chantier, ajoute `--language <fr|en>`.
9. **Rattacher** : une fois la spec écrite, lance `atelier use <ID>` : il rattache le chantier à la branche courante (pointeur local et `branch:` dans la spec ; le chantier est neuf, `branch:` est vide). Si `use` refuse, arrête-toi et rapporte le message. Un chantier neuf n'a pas de bascule à faire : si `use` rend des actions git (`{ id, actions }` avec `--json`, ou des commandes à lancer), ne les lance pas, rapporte-le comme une erreur et arrête-toi. Rapporte aussi ses avertissements. La spec est commitée et poussée au §7 (Fin) (`branch:` y est déjà écrit). Un conteneur éphémère perd ce qui n'est pas poussé, quelle que soit la branche : chaque retouche de la spec après le §7 est commitée, puis poussée selon les mêmes règles (après un retour, sur la branche du chantier seulement, voir §7).
10. **Supervision** (hors EPIC, qui n'a pas de champ `supervision`) : relance `atelier status --json` après `atelier use`. Si `workItem.supervision` vaut `null`, arrête-toi sans supposer de niveau : cite `workItem.supervisionProblem` et demande à l'utilisateur de le corriger (la configuration du projet, le fichier que nomme le problème, que seul lui écrit ; la valeur du champ `supervision:` de la spec, en brouillon) ; recommande `full` (le défaut) sauf intention contraire, et précise que la skill reste arrêtée tant que ce n'est pas corrigé. Sinon, écris ce niveau, le défaut du projet (`full` si le projet n'en déclare pas), dans le champ `supervision:` de la spec, sans poser de question. Il reste visible et modifiable en brouillon ; `/atelier:sign` l'annonce et le fige.

## 4. Remplir la spec

Sources possibles, à exploiter avant de poser la moindre question :

- **Lien Notion** : récupère la page avec l'outil Notion et reporte son contenu dans les sections correspondantes. Ne recopie pas le brouillon tel quel : reformule dans la structure du template, sans rien inventer. Note le lien dans l'en-tête (`notion:`).
- **Lien Sentry ou issue** (surtout pour un `FIX`) : récupère trace, breadcrumbs, release, volume, et rédige problème, reproduction et cause probable avec sa preuve. Note la source dans l'en-tête (`source:`).
- **Description dans les arguments ou la conversation.**
- **Le code** : lis les fichiers concernés pour ancrer la spec dans la réalité (noms exacts, couches, contraintes).

Puis, **section par section**, pose des questions **uniquement** quand une section est :
- absente ou vide ;
- imprécise (ex. « rapide », « simple », sans valeur ni seuil) ;
- invérifiable (un critère d'acceptation qu'aucun moyen observable ne permet de vérifier ; un critère que la spec dit vérifié hors test, par revue, CI, déploiement ou mesure, n'est pas invérifiable pourvu que ce moyen soit observable) ;
- contredite par le code ;
- marquée « N/A » sans raison.

**Relations** (en-tête, préfixe `rel_`, un identifiant ou plusieurs séparés par des virgules) : `rel_parent` (l'EPIC auquel le chantier appartient, un seul), `rel_depends_on` (chantiers à livrer avant celui-ci), `rel_origin` (le chantier dont il découle : SPIKE, régression, suite d'un bilan), `rel_replaces` (chantier abandonné qu'il reprend). Le lien se déclare chez l'enfant seulement. Ne pose une question sur les relations que si le contexte en suggère une (un EPIC ouvert sur le sujet, un SPIKE cité, un chantier prérequis), sauf le parent quand un EPIC à branche d'intégration est ouvert : il a déjà été demandé au §3, avant la branche. Un EPIC peut avoir un EPIC pour parent : au-delà de deux niveaux d'imbrication, mets en garde (découpage sans doute trop fin).

Au cadrage, lance `atelier follow-ups` : il liste les suites des bilans (« Suites », identifiants `F1`, `F2`…) des chantiers `done`. N'en retiens que les suites ouvertes : une suite en cours est déjà traitée par le chantier indiqué. Quand le nouveau chantier en traite une, propose `rel_origin: <ID>/Fn` (par exemple `rel_origin: FIX-22/F1`) : la suite se ferme alors automatiquement à la clôture du chantier. Si la commande échoue (ou est introuvable), poursuis sans proposition et signale-le à l'utilisateur.

Au cadrage aussi, lance `atelier adr list` (les ADR en vigueur) et ouvre ceux qui touchent au sujet. Si la spec en contredit un, dis-le à l'utilisateur : soit la spec change, soit un nouvel ADR le remplace. Si une décision qui s'impose aux chantiers suivants se prend au cadrage, crée l'ADR par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new` en réserve le numéro ; ses codes 3 et 5 se rapportent sans bloquer), ligne `- Portée : projet, ADR NNNN` dans l'entrée de `decisions.md` (créé depuis `atelier template decisions` s'il manque), et signale-le à l'utilisateur ; l'ADR reste proposé jusqu'à `/atelier:adr NNNN`, à faire avant la clôture. Si `atelier adr list` échoue, poursuis et signale-le.

**EPIC à branche d'intégration** (`epic_delivery: whole`, EPIC seulement, absent ou `by_lot` par défaut) : propose-la quand les lots ne doivent rejoindre la branche par défaut qu'ensemble (fonctionnalité incomplète tant que tous les lots ne sont pas livrés). La branche de l'EPIC devient alors la base de ses enfants : ils en partent, y sont fusionnés par commit de fusion, et une revue d'ensemble précède la fusion de l'EPIC dans la branche par défaut. L'option se fige à la signature et impose des fusions par commit de fusion : un dépôt réglé pour n'accepter que le squash ne peut pas l'utiliser. Ne la propose pas si rien ne suggère ce besoin.

Ne fais jamais confirmer ce qui est déjà écrit et correct. Les commentaires `<!-- -->` du template donnent les questions utiles par section. Pose au plus 5 questions à la fois, groupées, en citant la section.

Règles d'écriture :
- Critères d'acceptation numérotés `AC-1`, `AC-2`… au format « Étant donné …, quand …, alors … », chacun vérifiable : par un test automatique, ou, quand la spec le dit, hors test (revue, CI, déploiement, mesure) par un moyen observable. Ne force pas en test un critère de ce second type.
- Un objectif de réduction (taille, durée, nombre de tests…) s'écrit en ratio par rapport à une mesure de départ notée dans la spec (« 30 % de moins »), jamais en valeur précise ; un écart se justifie au bilan, sans se combler à tout prix. N'en sont pas : une limite imposée de l'extérieur (quota, délai contractuel), un plafond qui garde un résultat déjà obtenu.
- Laisse les commentaires du template en place : ils guident les relectures suivantes.
- Ne tranche pas le périmètre à la place de l'utilisateur : propose, il décide.

## 5. Décider : TDD ou pas ?

Cette décision appartient à l'utilisateur : **pose toujours la question**, même si tout le reste de la spec est complet, sauf s'il y a déjà répondu (champ `tdd` renseigné ou réponse explicite dans la conversation). Exception : un `SPIKE`, voir plus bas.

Formule-la avec ta recommandation, en une ou deux lignes : « Faut-il mener ce chantier en TDD (tests écrits, commités et figés avant l'implémentation) ? Je recommande oui / non, parce que … ».

Repères pour recommander :
- **Oui** quand le comportement se décrit en paires entrée / sortie vérifiables : logique métier, calculs, règles d'autorisation, transformations de données, bug reproductible, refactor d'un code sensible.
- **Non** quand un test coûterait plus qu'il ne protège : configuration, montée de version, changement de texte ou de mise en page, prototype, exploration, câblage trivial déjà couvert ailleurs.
- Par défaut selon le type : `FEAT`, `FIX`, `REF` → plutôt oui ; `TEC` → plutôt non. Le contenu du chantier prime sur le type.

« Non » ne veut pas dire « aucun test » : des tests peuvent être ajoutés là où ils ont de la valeur, simplement sans phase imposée. Pas de test pour le principe.

Ce `tdd` du chantier est la valeur par défaut des tranches : le plan pourra déclarer chaque tranche « TDD : oui » ou « TDD : non ».

Enregistre la réponse : `atelier set-tdd yes` ou `atelier set-tdd no [raison]`.

**SPIKE** : ne pose pas la question, le template porte `tdd: no` (son code est jetable). Dis seulement que `tdd: yes` reste possible : le chantier suit alors le process complet (tranches, gel des tests, revues), et l'utilisateur le demande par `atelier set-tdd yes`.

**EPIC** : ne pose pas la question. Un EPIC n'implémente rien, il est toujours en `tdd: no` (déjà dans son template ; `atelier set-tdd yes` est refusé).

## 6. Vérifier

Lance `atelier check-spec "<workItemsDirectory>/<ID>-<slug>/spec.md"`. Il vérifie aussi les relations (identifiants connus dans les branches, parent unique et EPIC non clos, ni auto-référence ni cycle). Tant qu'il reste des points, traite-les avec l'utilisateur ou note ceux qu'il choisit de laisser pour plus tard.

**Choisir le lot** (enfant d'EPIC seulement : la spec porte `rel_parent`). Pars de la ligne « Avertissement : … » de `atelier check-spec`, qui nomme l'EPIC et propose `atelier epic-lot` quand l'enfant n'est dans aucun lot, ou du `rel_parent` de la spec. `/atelier:sign` et `/atelier:amend` reprennent cette procédure quand `atelier check-spec` avertit. Si l'avertissement dit que le plan de l'EPIC est à corriger, dis-le seulement, sans rien écrire.
   - Lance `atelier epic-lot --json <ID>` : il rend `{ epic, workItem, lots[{order,text,workItems}], inLot, replacedLots[{id,order}], elsewhere[{id,branches}] }`. S'il refuse (pas de plan d'EPIC dans l'arbre courant, EPIC clos, plan à problèmes, parent qui n'est pas un EPIC…), rapporte son message et continue sans rien écrire au plan. Si `inLot` n'est pas nul, l'enfant est déjà inscrit : rien à faire.
   - **Concordance d'objectif** (ADR 0030) : ne propose que les lots dont l'objectif concorde avec celui du chantier (même intention, même si la formulation diffère), chacun avec la raison en une phrase ; jamais « le moins mauvais ». Signale les chantiers déjà inscrits dans un lot : un lot occupé reste choisissable, plusieurs chantiers peuvent réaliser un lot. Si aucun lot ne concorde, propose d'en ajouter un : `atelier epic-lot --add '<objectif du chantier en quelques mots>' <ID>` (objectif sans `|` ni saut de ligne ; une apostrophe s'y écrit `'\''`). Tu proposes, l'utilisateur décide : l'enfant ne reste jamais hors du plan, mais rien n'est écrit sans son choix.
   - **Reprise** : quand `replacedLots` n'est pas vide, dis que ce lot contient un chantier que celui-ci remplace (`rel_replaces`) et que le choisir met le chantier à la place de l'ancien. La reprise n'agit que dans ce lot : choisi pour un autre lot, le chantier y est ajouté et l'ancien reste dans le sien.
   - **Autres branches** : cite les enfants de `elsewhere` (connus sur d'autres branches, absents du plan courant) : ils ont peut-être déjà pris un lot là-bas, et deux branches peuvent prendre le même lot sans que le conflit n'apparaisse avant la fusion.
   - **Écriture** : `atelier epic-lot <ordre> <ID>` ou `--add` comme ci-dessus. Le plan de l'EPIC se commite alors avec la spec, dans le même commit (§7, variante avec le plan). Son chemin : le `path` de l'entrée de l'EPIC dans `atelier list --json`, suivi de `/plan.md` (jamais déduit de git ni composé à la main). Sans lot retenu, rien n'est écrit et le plan ne va pas au commit.

## 7. Fin

D'abord, lance `atelier reserve --sync` : il rattrape au registre les numéros donnés sans réservation dans ce clone, avant que le brouillon ne soit poussé. Il rend 0, 3 (rattrapage impossible faute de réseau) ou 5 (collision ou numéro sous le compteur) : rapporte ce qu'il dit, et **continue dans tous les cas**, commit et push compris, même en cas de collision.

Puis commite la spec seule (avec l'ADR du cadrage s'il y en a un : bloc ADR ci-dessous, le dernier, à la place du premier), même en brouillon (si tout est déjà commité et poussé, il n'y a rien à faire), avec la description `spec draft` :

```
atelier commit-docs <ID> 'spec draft' "<dossier du chantier>/spec.md"
```

Si le §6 a écrit au plan de l'EPIC, ce plan est commité dans le même commit `spec draft` (ajoute son chemin à celle des commandes de ce paragraphe qui s'applique, bloc ADR compris) :

```
atelier commit-docs <ID> 'spec draft' "<dossier du chantier>/spec.md" "<chemin du plan de l'EPIC>"
```

Si le cadrage a créé un ADR proposé (dossier `adr/` du chantier) et son entrée de `decisions.md`, son numéro est déjà réservé au registre par `atelier adr new` ; son contenu et l'entrée sont commités (et poussés) avec la spec, dans le même commit `spec draft` :

```
atelier commit-docs <ID> 'spec draft' "<dossier du chantier>/spec.md" "<dossier du chantier>/adr" "<dossier du chantier>/decisions.md"
```

**En compagnon** (`mode` vaut `companion` dans `atelier status --json`) : ne pousse rien dans le projet. Le push du compagnon, fait par `atelier commit-docs`, sauvegarde les documents ; la branche du projet, créée ou gardée comme ci-dessus, reste locale. Si `atelier commit-docs` avertit que rien n'a été poussé (HEAD détaché, plusieurs remotes, push refusé ou expiré), dis-le à l'utilisateur : les documents ne sont sauvegardés qu'une fois le compagnon poussé. Sans remote dans le compagnon (`companion.remotes` de `atelier remote --json` est vide), `commit-docs` ne pousse rien et ne dit rien : préviens l'utilisateur que les documents ne sont sauvegardés que localement. Saute le push décrit ci-dessous et passe au retour sur la branche d'origine.

Puis pousse-le, sauf si l'utilisateur le refuse explicitement : ce push sauvegarde le brouillon (un conteneur cloud perd ce qui n'est pas poussé) et permet d'en faire une PR avant la réalisation.
- **Push restreint** : si les consignes de la session interdisent de pousser sans accord une autre branche que la sienne, et que la branche du chantier en est une, demande à l'utilisateur, avant de pousser, l'accord de la pousser, sauf s'il l'a déjà donné (demande, conversation ou `CLAUDE.md` du projet). La restriction se lit dans ces consignes : ni détection ni push d'essai. L'accord ou le refus vaut pour cette branche toute la session, retouches de la spec comprises : ne le redemande pas. En cas de refus, ne pousse pas et préviens que le brouillon, commité en local seulement, disparaît avec le conteneur.
- Lance `atelier remote --json` (sans `2>&1`) et lis `project.push` : si `args` est une liste, lance `git` avec ces arguments, tels quels (la CLI a choisi le remote et la forme du push, y compris pour une branche imposée par l'environnement qui suit une branche distante de nom différent ; elle ne pousse jamais le brouillon sur la branche par défaut).
- Si `args` est `null`, ne pousse pas ; selon `push.reason` : `no-remote` (rien à pousser, ne dis rien), `detached` (dis-le : HEAD détaché, rien n'est poussé), `remote-unchosen` ou `default-branch-unknown` (relaie `push.message`), `protected-branch` (le brouillon ne se pousse jamais sur une branche protégée, branche par défaut ou base déclarée : dis-le).
- Si le push échoue, dis-le : le brouillon n'est sauvegardé que localement.

**Retour sur la branche d'origine**, après le commit et la tentative de push, qui passe avant parce que `project.push` dépend de la branche courante. Selon le `mode` du §1 :
- `stay`, ou branche courante gardée au §3 (aucune branche créée) : ne change pas de branche et ne demande rien ;
- `return` ou `ask` avec une HEAD détachée au lancement : reste sur la branche créée sans poser de question, et explique pourquoi tu ne reviens pas : il n'y a pas de branche d'origine ;
- `ask` : demande s'il faut rester sur la branche créée ou revenir sur la branche d'origine, et applique la réponse ;
- `return` : reviens sans demander.

Pour revenir, que le push ait réussi, échoué, été refusé ou soit impossible : `git switch --no-guess '<branche d'origine>'` (une apostrophe du nom s'écrit `'\''`). `--no-guess` fait échouer la commande si la branche a disparu, au lieu de la recréer depuis le remote. En compagnon, seul le dépôt du projet change de branche. Ne reviens pas tant que la spec n'est pas commitée (`atelier commit-docs` en erreur). Si le `git switch` échoue (modifications locales en conflit, branche d'origine disparue), rapporte son message et reste sur la branche du chantier, sans `stash` ni `--force` : le chantier est ouvert.

**Après un retour**, termine par :
- la branche du chantier ;
- l'étape suivante : ouvrir un worktree sur cette branche, ou `git switch <branche>`, puis `/atelier:sign` une fois sur la branche ;
- l'avertissement : toute retouche de la spec se fait désormais sur la branche du chantier (son worktree), jamais depuis la branche d'origine.

Si une retouche de la spec est demandée ensuite dans la même session, ne la fais pas et ne recrée pas la spec sur la branche d'origine : rappelle-le et renvoie vers la branche du chantier.

**Sans retour**, indique ensuite : `/atelier:sign` quand la spec te convient.
