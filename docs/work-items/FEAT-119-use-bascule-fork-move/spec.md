---
id: FEAT-119
type: FEAT
title: /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle
status: done
branch: feat/FEAT-119-use-bascule-fork-move
created_at: 2026-12-13
signed_by: Opack
signed_at: 2026-12-13
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: f4f64034d034f599ccd89a7f17bb41b86f1d7cb6
adrs_reviewed: 0050
tests_reviewed_at: 
overfit_checked_at: 
last_slice: 9
reviewed_commit: f073499646640cc7c55c82e3e0c8cd5c514352eb
done_at: 2026-12-17
---

# FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Reprendre un chantier existant est le geste le plus courant, et il échoue presque à chaque fois : `/atelier:use <ID>` refuse dès que le chantier n'est pas dans l'arbre courant (« absent de l'arbre courant… change de branche si le chantier vit ailleurs »). L'utilisateur lance alors `/atelier:list` pour trouver la branche, bascule à la main, puis relance `/atelier:use`. C'est systématique en session cloud, où chaque session démarre sur une branche `claude/…` neuve. La CLI sait pourtant déjà lire les chantiers de toutes les branches (`readWorkItemIndex`).

Le modèle actuel confond aussi deux choses. `use` réécrit `branch:` à chaque rattachement : « je travaille sur X d'ici » devient sans le dire « la branche de X est désormais celle-ci » pour toute l'équipe. Trois intentions distinctes n'ont qu'une commande :
1. travailler sur X, sur sa branche déclarée, celle où l'équipe collabore ;
2. travailler sur X depuis la branche courante, dans son coin (un fork), sans rien changer pour les autres ;
3. changer la branche officielle de X, pour tout le monde.

Atelier a déjà les deux niveaux qu'il faut (ADR 0005) : le pointeur `.atelier/pointer.json`, local et non versionné (« ce que je mène ici »), et l'en-tête `branch:` de la spec, versionné (« la branche officielle de X »). Ce chantier les sépare.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Trois comportements, selon ce qu'ils changent :

| Commande | Pointeur | `branch:` | Git |
|---|---|---|---|
| `/atelier:use X` | écrit | lu ; écrit seulement s'il est vide | bascule sur la branche officielle si on n'y est pas |
| `/atelier:use X --here` | écrit | inchangé | fast-forward de la branche courante si elle ne contient pas la version officielle |
| `/atelier:move X [branche]` | écrit | réécrit, commité et poussé, avec une entrée dans `decisions.md` | bascule sur `branche` si elle est donnée (créée si besoin) |

### Définitions
- **Branche** : une ref locale `b` et la ref distante `r/b` forment une seule branche `b`. Le remote `r` est celui que désigne la règle du remote (ADR 0028).
- **Version de X sur `b`** : le dernier commit de `b` qui touche le dossier de X.
- **Version de la branche courante** : son `branch:` se lit sur le disque, et son commit est le dernier commit de HEAD qui touche le dossier de X, ou aucun si X n'a jamais été commité. À commit égal, la version de la branche courante l'emporte sur celle d'une autre branche (cas d'un `move` pas encore commité) ; une version sans commit ne contient aucune autre version.
- **Contenir une version** : une branche (ou HEAD) contient une version si le commit de cette version en est un ancêtre. Un commit sur `b` qui ne touche pas X ne change donc pas sa version.
- **Version auto-déclarée** : la version de X sur `b` dont le `branch:` vaut `b`.
- **Branche officielle** de X : la branche de l'unique version auto-déclarée ; s'il y en a plusieurs, celle dont la version contient les versions des autres. Sinon, elle est **ambiguë**. Sans version auto-déclarée, elle est **introuvable**.
- **Divergence** : les versions de X sur `b` et sur `r/b` ne se contiennent pas l'une l'autre. C'est une divergence git ordinaire, pas une ambiguïté.
- **Statut de X** : il se juge dans l'arbre courant quand X y est présent, comme aujourd'hui (ADR 0041). X absent de l'arbre courant, la bascule est rendue, avec un avertissement si X est clos dans la version officielle ; le refus vient au rattachement, jugé dans l'arbre de la branche officielle.
- **Ref de la branche officielle** dans une action git : la ref, locale `b` ou distante `r/b`, qui porte la version officielle.

### Comportements
- **`use X`** amène sur la branche officielle et rend X actif. La CLI calcule les actions git, la skill les lance puis relance la commande (ADR 0026). Une bascule ne se fait que sur un arbre propre.
- **`use X --here`** est un fork : X devient actif sur la branche courante, pour cette copie de travail seulement. `branch:` ne change pas, donc pour les autres la branche officielle reste la même. Le pointeur n'étant pas versionné, le fork n'existe que sur ce poste ; ailleurs, il se refait par `use X --here`.
- **`move X [branche]`** est une décision d'équipe : la branche officielle de X change. `move` agit toujours depuis la branche courante ; une `branche` donnée dit seulement où aller d'abord (une fois sur elle, `move X <branche>` équivaut à `move X`), et une branche absente est créée depuis la branche officielle actuelle (c'est aussi le renommage de la branche d'un chantier). `move` exige que HEAD contienne la version officielle, pour ne jamais créer lui-même une ambiguïté ; quand la branche officielle est introuvable, `move` est permis depuis toute branche où X existe (sans version auto-déclarée, il ne peut pas en créer une seconde) et avertit en listant les autres branches qui portent X. C'est le remède d'un chantier dont la branche a disparu. L'ancienne branche reste, avec son `branch:` périmé ; la version de la nouvelle contient la sienne, donc la nouvelle fait foi. `move` avertit que l'ancienne existe encore et oriente vers `/atelier:branches`, sauf si l'ancienne est la branche par défaut.
- Une branche officielle ambiguë ne se règle pas par atelier : on fusionne une candidate dans l'autre (git), ou on supprime la branche périmée (`/atelier:branches`).
- `status` dit quand on mène un fork, sans lire d'autre branche que la courante (ADR 0041) : X est actif par le pointeur et le `branch:` de l'arbre courant n'est pas la branche courante ; ni un EPIC sans branche d'intégration ni un chantier clos ne sont jamais affichés comme un fork.
- Les garde-fous actuels de `use` en quittant un autre chantier actif de la branche (modifications de code non commitées : refus ; tests figés sans revue : avertissement) sont conservés pour le rattachement, pour `--here` et pour `move`, qui rattache X à la branche courante.
- **EPIC sans branche d'intégration** : comportement actuel, sans bascule ni fork. Il est rattaché à la branche courante et `branch:` n'est écrit que s'il est vide. Un tel EPIC n'est jamais mené sur une branche à lui. Absent de l'arbre courant, il est refusé comme aujourd'hui.

### Contrat de la sortie
- Quand une action git est nécessaire, `atelier use` et `atelier move` n'écrivent rien et sortent avec le code 0. Avec `--json`, ils rendent `{ id, actions }`, où `actions` est la liste ordonnée des arguments de git (`[["switch", "b"]]`). Sans `--json`, ils affichent les commandes git à lancer.
- Sinon, la sortie `--json` reste celle d'aujourd'hui (`{ id, branch, spec }`), plus `decisions` pour `move`.
- Les refus sortent avec un code non nul et ne modifient rien. Les avertissements vont sur la sortie d'erreur (`atelier : …`), comme aujourd'hui.
- La skill lance les actions dans l'ordre, puis relance la commande une seule fois ; si la relance rend encore des actions, elle le rapporte comme une erreur, sans boucler.

### En compagnon (ADR 0016)
- La branche officielle est le `branch:` de l'unique version de X : celle de l'arbre courant du compagnon (une seule branche) ; aucun calcul d'auto-déclaration ni de contenance entre versions. Elle est introuvable si ce `branch:` nomme une branche absente du projet (ni locale ni distante) ; `move X` est alors permis depuis la branche courante du projet, et `move X t` seulement si `t` existe dans le projet (bascule), refusé si `t` est absente : il n'y a pas de branche officielle d'où la créer.
- L'existence des branches, la bascule et la création de branche se font dans le dépôt du projet ; la branche à créer part de la branche officielle du projet.
- `--here` ne fait aucun fast-forward : les documents ne sont pas dans le code.
- Si `b` et `r/b` ont divergé dans le projet, `use` et `--here` refusent comme `move` (ADR 0050), en proposant de fusionner `r/b` dans `b`.
- Un X absent du compagnon est refusé par `use` et `move` en le disant (vérifier l'identifiant, ou mettre à jour le compagnon), sans renvoyer à un `git fetch` du projet.
- `move` exige que HEAD du projet contienne la pointe de la branche officielle `b` quand elle existe (la plus avancée de `b` et `r/b` ; refus si elles ont divergé), pour que la nouvelle branche porte le code de l'ancienne ; sinon il rend le fast-forward du projet sur `b` si HEAD en est ancêtre, et refuse autrement.
- `move` écrit `branch:` et `decisions.md` dans le compagnon (`atelier commit-docs` les commite et pousse le compagnon) ; la branche du projet se pousse selon `atelier remote --json`. Quand l'ancienne branche existe encore dans le projet, l'avertissement et l'entrée de `decisions.md` le disent (« existe encore dans le projet »), sans `branch:` périmé ni renvoi à `/atelier:branches` (la branche du projet ne porte pas de spec, et `/atelier:branches` est indisponible en compagnon).

Hors périmètre :
- réintégrer un fork dans la branche officielle, ou lever une ambiguïté ou une divergence (fusions git ordinaires, hors atelier) ;
- fusionner deux travaux : `use --here` et `move` ne font que des fast-forward ;
- `git fetch` automatique : la recherche porte sur les branches connues localement, locales et distantes ;
- les autres affichages de la branche d'un chantier (`list`, `overview`), qui gardent leur règle actuelle.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/pointer.mjs` : `decideUse` (aujourd'hui refus « absent de l'arbre courant ») devient le calcul de l'action : rattacher, actions git, ou refuser. Nouvelle décision pure pour `move`, et la règle de la branche officielle (versions auto-déclarées, contenance, divergence), pure, nourrie par la CLI.
- `lib/cli/pointer-use.mjs` : lit les versions de X sur toutes les branches (`readWorkItemIndex`, `lib/cli/relations.mjs`, à compléter par le commit de version : dernier commit qui touche le dossier, calculé seulement pour les versions auto-déclarées), la contenance (`git merge-base --independent` en un appel, `--is-ancestor`), les worktrees (`git worktree list --porcelain`, `parseWorktrees` de `lib/branches.mjs`) et l'arbre propre (`uncommittedFiles`). Nouvelle commande `atelier move` dans `lib/cli.mjs`, dans le même domaine (scission `pointer-move.mjs` au-delà de 400 lignes).
- `status` et le bandeau : le fork se lit dans le pointeur et l'arbre courant seulement, sans `readWorkItemIndex`.
- Entrée de `decisions.md` écrite par `move` : titres et mots-clés depuis `VOCABULARY` ; pas de marqueur `(Claude)`, la commande étant lancée par l'utilisateur.
- Branche par défaut et remote : règle du remote (ADR 0028, `lib/cli/remote.mjs`).
- Skills : `skills/use/SKILL.md` (actions, `--here`), nouvelle `skills/move/SKILL.md` (raison demandée pour `decisions.md`, commit par `atelier commit-docs` de la spec et de `decisions.md`, push selon `atelier remote --json`). `skills/new/SKILL.md` continue d'appeler `atelier use` sur un chantier neuf (`branch:` vide, donc rempli). `skills/plan/SKILL.md` écrit la branche d'intégration d'un EPIC par `atelier move` (seule commande qui change un `branch:` rempli) ; `skills/close/SKILL.md` s'arrête si `atelier use` rend une bascule (chantier mené en fork).
- Site : `site/reference/commandes.md`, `site/fondations/chantier.md` et les autres pages qui citent `use`.
- ADR : la règle « `branch:` ne change que par `move` ; `use` bascule ou forke » complète l'ADR 0005, proposée dans ce chantier (ADR 0050).
- Session cloud : basculer sur la branche du chantier quitte la branche imposée de la session. Le push vers une autre branche y fonctionne (vérifié le 2026-12-13 : la branche de ce chantier a été poussée depuis une session cloud) ; la restriction de l'environnement est une règle de consentement, et taper `/atelier:use X` vaut accord pour travailler et pousser sur la branche officielle de X. La skill le dit en basculant.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Branche locale en retard sur sa branche distante, lors d'une bascule : un avertissement, sans fast-forward automatique (AC-6). Tranché, voir `decisions.md`.
- Raison du `move` pour `decisions.md` : la skill la demande, la CLI accepte une raison vide (AC-20). Tranché, voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
`use`
- [ ] AC-1 : Étant donné X non clos dont la branche officielle est la branche courante, quand on lance `atelier use X`, alors le pointeur désigne X pour cette branche, `branch:` n'est pas modifié, et les garde-fous en quittant un autre chantier actif (refus sur du code non commité, avertissement sur des tests figés sans revue) s'appliquent comme aujourd'hui.
- [ ] AC-2 : Étant donné X absent de l'arbre courant et dont la branche officielle `b` existe en local, quand on lance `atelier use X --json` sur un arbre propre, alors rien n'est écrit, le code de sortie est 0 et la sortie est `{ id, actions: [["switch", "b"]] }` ; une fois sur `b`, `atelier use X` rattache X comme en AC-1.
- [ ] AC-3 : Étant donné X dont la branche officielle `b` n'existe que sur le remote `r` désigné par la règle du remote, quand on lance `atelier use X --json`, alors l'action rendue est `["switch", "-c", "b", "--track", "r/b"]` ; si la règle du remote ne désigne aucun remote, ou si `b` n'existe que sur un remote qu'elle ne désigne pas, la commande refuse.
- [ ] AC-4 : Étant donné X présent dans l'arbre courant mais dont la branche officielle est une autre branche existante, quand on lance `atelier use X --json`, alors l'action rendue est la bascule sur la branche officielle, et `branch:` n'est pas modifié.
- [ ] AC-5 : Étant donné une bascule nécessaire et un arbre qui n'est pas propre (fichier modifié ou non suivi, hors fichiers ignorés), quand on lance `atelier use X`, alors la commande refuse en citant les fichiers.
- [ ] AC-6 : Étant donné une bascule vers une branche locale `b` en retard sur `r/b`, quand on lance `atelier use X --json`, alors l'action est rendue avec un avertissement qui nomme le retard, sans action de fast-forward.
- [ ] AC-7 : Étant donné les versions de X sur `b` et sur `r/b` qui divergent, quand on lance `atelier use X`, alors la commande refuse en nommant la divergence et en proposant de fusionner `r/b` dans `b`.
- [ ] AC-8 : Étant donné une bascule vers une branche déjà extraite dans un autre worktree, quand on lance `atelier use X`, alors la commande refuse en donnant le chemin de ce worktree.
- [ ] AC-9 : Étant donné X dont la branche officielle est ambiguë, quand on lance `atelier use X`, alors la commande refuse en listant les branches candidates et en proposant de fusionner l'une dans l'autre ou de supprimer la branche périmée (`/atelier:branches`), sans orienter vers `/atelier:move`.
- [ ] AC-10 : Étant donné X dont la branche officielle est introuvable (branche déclarée supprimée, ou X seulement sur des branches qui ne se déclarent pas), quand on lance `atelier use X`, alors la commande refuse en listant les branches où X existe et propose `move X` depuis l'une d'elles.
- [ ] AC-11 : Étant donné X présent dans l'arbre courant avec `branch:` vide et une branche officielle introuvable, quand on lance `atelier use X`, alors X est rattaché à la branche courante et `branch:` y est écrit (chantier neuf ouvert par `/atelier:new`).
- [ ] AC-12 : Étant donné un identifiant introuvable dans l'arbre courant et dans toutes les branches connues, quand on lance `atelier use X`, alors la commande refuse en le disant et en suggérant un `git fetch`.
- [ ] AC-13 : Étant donné X absent de l'arbre courant et clos dans sa version officielle, quand on lance `atelier use X --json`, alors la bascule est rendue avec un avertissement qui dit que X y est clos ; une fois sur la branche, `atelier use X` refuse comme aujourd'hui (statut jugé dans l'arbre courant, ADR 0041).
- [ ] AC-14 : Étant donné une bascule nécessaire, quand on lance `atelier use X` sans `--json`, alors la commande affiche les commandes git à lancer, n'écrit rien et sort avec le code 0.
- [ ] AC-15 : Étant donné un EPIC sans branche d'intégration, quand on lance `atelier use <EPIC>` depuis une branche qui n'est pas son `branch:`, alors il est rattaché à la branche courante sans action git, et `branch:` n'est écrit que s'il était vide ; absent de l'arbre courant, il est refusé comme aujourd'hui.
- [ ] AC-31 : Étant donné X présent dans l'arbre courant dont le `branch:` sur le disque vaut la branche courante sans être commité (spec jamais commitée, ou `move` pas encore commité), quand on lance `atelier use X`, alors X est rattaché à la branche courante sans action git ni refus.
- [ ] AC-32 : Étant donné la branche officielle égale à la branche courante `b` mais la version officielle portée seulement par `r/b` (`b` en retard), quand on lance `atelier use X`, alors la commande refuse en proposant de fusionner `r/b` dans `b`.

`use --here`
- [ ] AC-16 : Étant donné X présent dans l'arbre courant et HEAD qui contient sa version officielle, quand on lance `atelier use X --here` sur une branche qui n'est pas sa branche officielle, alors le pointeur désigne X pour la branche courante, la spec n'est pas modifiée, et les garde-fous d'AC-1 s'appliquent ; sur la branche officielle elle-même, `use X --here` équivaut à `use X`.
- [ ] AC-17 : Étant donné HEAD qui ne contient pas la version officielle de X, quand on lance `atelier use X --here --json`, alors l'action rendue est `["merge", "--ff-only", "<ref de la branche officielle>"]` si HEAD en est ancêtre, et la commande refuse sinon.
- [ ] AC-18 : Étant donné la branche courante égale à la branche par défaut (règle du remote) sans être la branche officielle de X, ou X clos dans l'arbre courant, ou une branche officielle ambiguë ou introuvable, ou une divergence entre `b` et `r/b` (comme en AC-7), quand on lance `atelier use X --here`, alors la commande refuse. Un EPIC sans branche d'intégration fait exception : `use EPIC --here` équivaut à `use EPIC` (AC-15), sur la branche par défaut aussi. Sur sa branche officielle, même la branche par défaut, `use X --here` équivaut à `use X` (AC-16).
- [ ] AC-19 : Étant donné X actif par le pointeur et un `branch:` de l'arbre courant différent de la branche courante, quand on lance `atelier status` (texte, `--json` et `--band`), alors la sortie dit qu'on mène un fork de X et nomme la branche de `branch:`, sans lire d'autre branche que la courante ; pour un EPIC sans branche d'intégration ou un chantier clos, rien n'est affiché.

`move`
- [ ] AC-20 : Étant donné X non clos présent dans l'arbre courant, HEAD qui contient sa version officielle et une branche courante qui n'est ni la branche par défaut ni la branche officielle, quand on lance `atelier move X`, alors `branch:` vaut la branche courante, une entrée datée est ajoutée à `decisions.md` (créé depuis le modèle s'il manque ; termes de `VOCABULARY` ; ancienne et nouvelle branche ; raison donnée par `--reason`, vide acceptée, refusée sans valeur, si elle commence par `--` ou contient un saut de ligne ; sans marqueur `(Claude)`), le pointeur désigne X, la sortie `--json` donne la spec et `decisions.md` à commiter ensemble, et un avertissement dit que l'ancienne branche existe encore (sans orienter vers `/atelier:branches` si c'est la branche par défaut). Les garde-fous de `use` envers un autre chantier actif de la branche s'appliquent (code non commité : refus ; tests figés sans revue : avertissement).
- [ ] AC-21 : Étant donné une branche cible `t` qui n'existe ni en local ni sur un remote, quand on lance `atelier move X t --json` sur un arbre propre, alors l'action rendue est `["switch", "--no-track", "-c", "t", "<ref de la branche officielle>"]` (la ref distante si la locale est en retard) ; une fois sur `t`, `atelier move X t` comme `atelier move X` s'applique comme en AC-20.
- [ ] AC-22 : Étant donné une branche cible `t` existante (ou la branche courante sans cible) qui ne contient pas la version officielle de X, quand on lance `atelier move X [t] --json`, alors les actions rendues sont la bascule sur `t` s'il y a lieu, puis `["merge", "--ff-only", "<ref de la branche officielle>"]` si `t` en est ancêtre ; sinon la commande refuse. Une cible `t` présente seulement sur un remote que la règle ne désigne pas (ou sans remote désigné) est refusée comme en AC-3, en citant la ref écartée.
- [ ] AC-23 : Étant donné une cible (donnée ou courante) égale à la branche par défaut ou à la branche officielle (« déjà la branche officielle »), ou X clos dans l'arbre courant, ou une branche officielle ambiguë, ou une divergence entre `b` et `r/b` (comme en AC-7), ou une cible donnée avec un arbre qui n'est pas propre, ou une cible donnée extraite dans un autre worktree (comme en AC-8), ou X un EPIC sans branche d'intégration (refus qui renvoie à `/atelier:use`), quand on lance `atelier move X [t]`, alors la commande refuse.
- [ ] AC-24 : Étant donné X déplacé de `a` vers `b` par `move`, puis un commit sur `a` qui ne touche pas X, quand on cherche la branche officielle de X depuis une troisième branche, alors c'est `b`.
- [ ] AC-25 : Étant donné X dont la branche officielle est introuvable et une branche courante (autre que la branche par défaut) où X existe, quand on lance `atelier move X`, alors le déplacement s'applique comme en AC-20 sans exigence de contenance, avec un avertissement qui liste les autres branches portant X ; `atelier use X` rend ensuite X actif sur cette branche. Avec une cible `t`, `atelier move X t` rend seulement la bascule sur `t` si `t` porte X, et refuse si `t` est absente ou ne porte pas X. Sur ce chemin, l'avertissement « l'ancienne branche existe encore » n'est donné que si la branche déclarée porte X ; une cible, ou X, présents seulement sur des refs écartées par la règle du remote sont refusés comme en AC-3, en citant ces refs et `git branch --track`. Sur ce chemin, chaque autre branche dont une ref gardée porte une version close de X donne un avertissement qui le dit et la nomme ; le déplacement s'applique toujours.

En compagnon
- [ ] AC-26 : Étant donné un projet en compagnon et X dont le `branch:` (compagnon) vaut `b`, quand on lance `atelier use X --json` depuis une autre branche du projet, alors l'action rendue est la bascule sur `b` dans le dépôt du projet (règles d'AC-2, AC-3, AC-5, AC-7, AC-8) ; si `b` n'existe ni en local ni sur le remote du projet, la commande refuse et propose `move X`.
- [ ] AC-27 : Étant donné un projet en compagnon, quand on lance `atelier use X --here` sur une branche du projet autre que `b` et que la branche par défaut, alors le pointeur désigne X pour cette branche, la spec n'est pas modifiée et aucune action git n'est rendue.
- [ ] AC-28 : Étant donné un projet en compagnon, quand on lance `atelier move X t` avec `t` absent du projet, alors l'action rendue crée `t` dans le projet depuis `b` ; une fois sur `t`, `atelier move X` écrit `branch: t` et l'entrée de `decisions.md` dans le compagnon. Depuis une branche existante du projet qui ne contient pas la pointe de `b`, `move` rend le fast-forward du projet sur `b` si elle en est ancêtre, et refuse sinon ; la pointe de `b` est la plus avancée de `b` et `r/b`, et la commande refuse si elles ont divergé. Branche officielle introuvable : `move X t` avec `t` absente du projet est refusé. Quand l'ancienne branche existe encore dans le projet, l'avertissement et l'entrée de `decisions.md` le disent sans parler de `branch:` périmé ni de `/atelier:branches`.

Skills et site
- [ ] AC-29 : Étant donné les skills `use` et `move`, quand on les relit, alors elles lancent les actions rendues par la CLI dans l'ordre, telles quelles, relancent la commande une seule fois et rapportent comme une erreur des actions rendues à la relance ; elles ne calculent aucune branche elles-mêmes (ADR 0026) ; `move` demande la raison, commite la spec et `decisions.md` par `atelier commit-docs`, puis pousse selon `atelier remote --json` ; `use` dit en session cloud qu'il quitte la branche imposée. La skill `plan` écrit la branche d'intégration d'un EPIC par `atelier move`, et la skill `close` s'arrête, sans lancer d'action, si `atelier use` rend une bascule. Vérifié à la revue.
- [ ] AC-30 : Étant donné le site, quand on le relit, alors `site/reference/commandes.md` décrit `use`, `use --here` et `move`, et les autres pages qui citent `use` en sont cohérentes. Vérifié à la revue et par `npm run build` dans `site/`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : aucune commande git destructive ; la CLI ne propose que `switch` et `merge --ff-only`, sur un arbre propre. Aucune écriture si un refus ou une action est rendu.
- Performance : `use` et `move` lisent une fois les versions de toutes les branches (`readWorkItemIndex`, déjà utilisé par `list`), calculent le commit de version seulement pour les versions auto-déclarées (en pratique 1 à 4 refs), et un seul `git merge-base --independent` tranche leur contenance. `status` et le bandeau ne lisent aucune autre branche.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : Node ≥ 22, sans dépendance ; Linux et Windows (CI). Pas de compatibilité avec l'ancien comportement de `use` qui réécrivait `branch:` (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts jetables (helpers de `test/`, `helpers-companion.mjs` pour le compagnon) avec un remote local : X sur une branche locale, sur une branche seulement distante, sur deux branches auto-déclarées (l'une contenant l'autre, puis divergentes), `b` et `r/b` divergentes, une branche extraite dans un second worktree, une branche locale en retard sur la distante, une ancienne branche qui reçoit un commit d'un autre chantier après un `move`, un EPIC sans branche d'intégration.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-13 : version non commitée de la branche courante (définition, AC-31), AC-11 limité à une branche officielle introuvable, `--here` sur la branche officielle et sur une divergence (AC-16, AC-18), branche officielle portée seulement par `r/b` (AC-32), `move` vers une cible extraite ailleurs (AC-23), pointe de `b` et `move X t` sur introuvable en compagnon (§2, AC-28) ; manques relevés par la conception (plan), qui laissaient ces cas indéfinis, dont un `/atelier:new` relancé que AC-10 aurait refusé.
- 2026-12-14 : tests rouverts (gel quitté : f018f64) (Claude) : revue 1 tranche 1 : RB1 (remote suivi par la branche, ADR 0028) et RD1 (chantier seulement sur origin/<branche courante>) : tests ajoutés
- 2026-12-14 : tests regelés : 5d1821b
- 2026-12-14 : tests rouverts (gel quitté : 5d1821b) (Claude) : OD3 (vérification de surapprentissage des corrections de la revue 1) : tests unitaires de groupVersions et officialRuleApplies
- 2026-12-14 : tests regelés : 8b95826
- 2026-12-14 : tests rouverts (gel quitté : efde62a) : AC-5 : le test plante (ENOENT) en écrivant docs/work-items/brouillon.md sur une branche issue de main, où ce dossier n'existe pas ; ajouter mkdirSync avant l'écriture, sans toucher aux assertions
- 2026-12-14 : tests regelés : 8d2bb22
- 2026-12-14 : tests rouverts (gel quitté : 8d2bb22) : OD4 : le refus « introuvable » doit citer les refs distantes écartées par la règle du remote (ADR 0028) quand X n'existe que sur elles ; test ajouté (AC-3, AC-10)
- 2026-12-14 : tests regelés : ed692e3
- 2026-12-14 : tests rouverts (gel quitté : ed692e3) (Claude) : RD7 et RD8 (revue 1 tranche 2) : tests ajoutés, refus « absent » quand le dossier de X est supprimé sans commit sur sa branche officielle à jour, et remède `git branch --track` dans le refus des refs écartées
- 2026-12-14 : tests regelés : 4495078
- 2026-12-14 : tests rouverts (gel quitté : 4495078) : OD6 et OD8 (correction de RD8, revue 1 tranche 2) : commande --set-upstream-to quand la branche locale existe déjà (décision de l’utilisateur) ; test unitaire de splitRemoteRef
- 2026-12-14 : tests regelés : 864c35e
- 2026-12-14 : tests rouverts (gel quitté : f196e4f) : OD9 OD10 OD11 (overfit-checker tranche 3) : version inchangée par un commit de code sur la branche officielle et --here sans --json (AC-16, AC-17) ; use EPIC --here équivaut à use EPIC (AC-15, AC-16) ; avertissement clos avec l'avance rapide de --here (AC-13, AC-17)
- 2026-12-15 : AC-18, l'EPIC sans branche d'intégration est exclu du refus sur la branche par défaut : `use EPIC --here` y équivaut à `use EPIC` (§2, « sans bascule ni fork ») ; OD10 (vérification de surapprentissage, tranche 3), décision de l'utilisateur.
- 2026-12-15 : tests regelés : 79943df
- 2026-12-15 : AC-18, le refus sur la branche par défaut ne vaut que si elle n'est pas la branche officielle de X : sur sa branche officielle, même la branche par défaut, `use X --here` équivaut à `use X` (AC-16) ; RD10 (revue 1, tranche 3), AC-16 et AC-18 se contredisaient, décision de l'utilisateur.
- 2026-12-15 : tests rouverts (gel quitté : 79943df) : RD10 et RD5 (revue 1, tranche 3) : test d'AC-18 amendé (use X --here sur la branche par défaut qui est la branche officielle de X rattache) ; copies locales des utilitaires de test des tranches 1 et 2 remplacées par test/helpers.mjs, sans retirer d'assertion ; décision de l'utilisateur
- 2026-12-15 : tests regelés : d646c5c
- 2026-12-15 : tests rouverts (gel quitté : d646c5c) : OD12 (vérification de surapprentissage de RD10, tranche 3) : divergence de main et origin/main quand main est la branche officielle et par défaut : use X --here refuse comme use X (fusionner origin/main dans main) ; décision de l'utilisateur
- 2026-12-15 : tests regelés : 77970d5
- 2026-12-15 : ADR proposé du chantier renuméroté de 0048 en 0050 (§ ADR), parce que 0048 est porté sur main par l'ADR « Compléter 0043 — mode direct » et que 0049 est réservé par TEC-71 ; aucun critère ne change.
- 2026-12-15 : tests rouverts (gel quitté : 7183254) : OD13 (vérification de surapprentissage, tranche 4) : un chantier clos désigné par le pointeur n'est jamais affiché comme un fork (AC-19) ; décision de l'utilisateur
- 2026-12-15 : tests regelés : 44762e0
- 2026-12-15 : AC-19 et §2, un chantier clos (`done`, `abandoned`) désigné par le pointeur n'est jamais affiché comme un fork, comme un EPIC sans branche d'intégration ; OD13 (vérification de surapprentissage, tranche 4), décision de l'utilisateur, couverte par les tests regelés en 44762e0.
- 2026-12-15 : tests rouverts (gel quitté : 7ad8b5a) : OD15 à OD20 (vérification de surapprentissage, tranche 5) : tests ajoutés pour move (clos avant introuvable, garde-fous du rattachement, avertissement clos absent de l'arbre, cible sur un remote non désigné, avertissement sans /atelier:branches pour la branche par défaut, raison contrôlée) ; décision de l'utilisateur
- 2026-12-15 : tests regelés : a92e80a
- 2026-12-15 : §2, AC-20 et AC-22, règles de `move` : `move` est un rattachement et garde les garde-fous de `use` (OD16) ; pas d'orientation vers `/atelier:branches` quand l'ancienne branche officielle est la branche par défaut (OD19) ; `--reason` refusé sans valeur, si sa valeur commence par `--` ou contient un saut de ligne, `--reason ''` restant accepté (OD20) ; cible présente seulement sur un remote que la règle ne désigne pas refusée comme en AC-3 (OD18) ; vérification de surapprentissage, tranche 5, décision de l'utilisateur, couverte par les tests regelés en a92e80a.
- 2026-12-15 : AC-23, `move` refuse un EPIC sans branche d'intégration (il n'a pas de branche officielle, ADR 0050) et renvoie à `/atelier:use` ; RB2 (revue 1, tranche 5), décision de l'utilisateur.
- 2026-12-15 : tests rouverts (gel quitté : a92e80a) : RB2 et RD15 (revue 1, tranche 5) : move refuse un EPIC sans branche d'intégration (AC-23 amendé) ; le refus « déjà la branche officielle » invite à commiter la spec et decisions.md ; décision de l'utilisateur
- 2026-12-15 : tests regelés : 221d395
- 2026-12-15 : tests rouverts (gel quitté : 221d395) (Claude) : OD21 (vérification de surapprentissage après RB2) : refus de move pour un EPIC sans branche d'intégration présent seulement sur une autre branche (AC-23), test ajouté
- 2026-12-15 : tests regelés : fa3034f
- 2026-12-16 : tests rouverts (gel quitté : e8cbd1a) : OD22, OD23, OD25 (vérification de surapprentissage, tranche 6) : ancienne branche existante sans X, branch: vide, cible en worktree, liste des branches dans les refus de cible, refs distantes écartées ; décision de l'utilisateur pour OD25
- 2026-12-16 : tests regelés : c1433e1
- 2026-12-16 : AC-25, chemin introuvable : « existe encore » seulement si la branche déclarée porte X (OD22) ; cible ou X présents seulement sur des refs écartées refusés comme en AC-3 avec les refs et `git branch --track` (OD25) ; vérification de surapprentissage, tranche 6, décision de l'utilisateur, couverte par les tests regelés en c1433e1.
- 2026-12-16 : tests rouverts (gel quitté : c1433e1) : RD19 : avertir que X est clos sur une autre branche (chemin introuvable de move)
- 2026-12-16 : tests regelés : 16357b6
- 2026-12-16 : tests rouverts (gel quitté : 16357b6) (Claude) : OD27 : version close portée par la seule ref distante d’une branche (closedHolders)
- 2026-12-16 : tests regelés : 26cbfc7
- 2026-12-16 : AC-25, chemin introuvable : avertissement pour chaque autre branche dont une ref gardée (locale ou distante du remote désigné) porte une version close de X, le déplacement s'appliquant toujours ; RD19 (revue 1, tranche 6, décision de l'utilisateur) et OD27, couverts par les tests regelés en 26cbfc7.
- 2026-12-16 : tests rouverts (gel quitté : 07bbac7) : OD28 : en compagnon, move refusé quand la branche déclarée n’existe que sur un remote écarté ; OD29 : refus de divergence propre au compagnon
- 2026-12-16 : tests regelés : a6f8479
- 2026-12-16 : tests rouverts (gel quitté : a6f8479) : RB3 : use et --here refusés sur divergence de b et r/b en compagnon ; RD20 : refus d’identifiant inconnu propre au compagnon ; RD21 : textes de move en compagnon
- 2026-12-16 : tests regelés : 58dd917
- 2026-12-16 : §2 « En compagnon », AC-26, AC-28 : divergence de `b` et `r/b` refusée par `use` et `--here` (AC-26 renvoie à AC-7), refus propre d'un X absent du compagnon, textes de `move` sans `branch:` périmé ni `/atelier:branches` ; RB3 et RD21 (revue 1, tranche 7, décisions de l'utilisateur) et RD20, couverts par les tests regelés en 58dd917.
- 2026-12-17 : §3 et AC-29 : la skill `plan` passe par `move` pour la branche d'intégration d'un EPIC (`use` ne réécrit plus un `branch:` rempli), la skill `close` s'arrête sur une bascule rendue par `use` ; RB4 et RD22 (revue 1, tranche 8, décisions de l'utilisateur).
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
