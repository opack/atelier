---
id: FEAT-119
type: FEAT
title: /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle
status: draft
tdd: yes
supervision: full  # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-119-use-bascule-fork-move
created_at: 2026-12-13
signed_by:
signed_at:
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
| `/atelier:use X --here` | écrit | inchangé | fast-forward de la branche courante si elle ne contient pas X |
| `/atelier:move X [branche]` | écrit | réécrit, commité et poussé, avec une entrée dans `decisions.md` | bascule sur `branche` si elle est donnée (créée si besoin) |

- **Branche officielle** de X : la valeur de `branch:` dans la version de X qui fait foi. Une version de X sur une branche `b` est **auto-déclarée** si son `branch:` vaut `b`. Fait foi la version auto-déclarée unique, ou, s'il y en a plusieurs, celle dont la branche contient toutes les autres. Sinon, la branche officielle est ambiguë.
- **`use X`** amène sur la branche officielle et rend X actif. La CLI calcule la branche et les arguments git, la skill lance git puis relance `atelier use` (ADR 0026). La bascule ne se fait que sur un arbre propre.
- **`use X --here`** est un fork : X devient actif sur la branche courante, pour cette copie de travail seulement. `branch:` ne change pas, donc pour les autres la branche officielle reste la même. Le pointeur n'étant pas versionné, le fork n'existe que sur ce poste ; dans un autre conteneur ou clone, il se refait par `use X --here`.
- **`move X [branche]`** est une décision d'équipe : la branche officielle de X change. `move` agit toujours depuis la branche courante ; une `branche` donnée dit seulement où aller d'abord, et une branche absente est créée depuis la branche officielle actuelle (c'est aussi le renommage de la branche d'un chantier). L'ancienne branche reste, avec son `branch:` périmé ; l'avertissement existant de `use` (`portait la branche …, qui existe encore`) se reporte sur `move` et oriente vers `/atelier:branches`.
- `status` dit quand on mène un fork : X actif par le pointeur alors que sa branche officielle est une autre.

Hors périmètre :
- réintégrer un fork dans la branche officielle (c'est une fusion git ordinaire, hors atelier) ;
- fusionner deux travaux : `use --here` et `move` ne font que des fast-forward ;
- `git fetch` automatique : la recherche porte sur les branches connues localement, locales et distantes ;
- les autres affichages de la branche d'un chantier (`list`, `overview`), qui gardent leur règle actuelle.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/pointer.mjs` : `decideUse` (aujourd'hui refus « absent de l'arbre courant ») devient le calcul de l'action : rattacher, basculer (avec les arguments git), fast-forward, ou refuser. Nouvelle décision pure pour `move`, et la règle de la branche officielle (versions auto-déclarées, ancêtres), pure, nourrie par la CLI.
- `lib/cli/pointer-use.mjs` : `commandUse` lit les versions de X sur toutes les branches (`readWorkItemIndex`, `lib/cli/relations.mjs`), les ancêtres (`git merge-base --is-ancestor`), les worktrees (`git worktree list --porcelain`, `parseWorktrees` de `lib/branches.mjs`) et l'arbre propre (`uncommittedFiles`). Nouvelle commande `atelier move` dans `lib/cli.mjs`, dans le même domaine (scission `pointer-move.mjs` si le module dépasse 400 lignes).
- Sortie `--json` de `use` et `move` : en plus de `{ id, branch, spec }`, une action git à lancer par la skill (`{ git: [...] }`, puis relancer la commande), comme `atelier remote --json` donne les arguments du push.
- Branche par défaut : règle du remote (ADR 0028, `lib/cli/remote.mjs`).
- Skills : `skills/use/SKILL.md` (bascule, `--here`), nouvelle `skills/move/SKILL.md` (raison demandée pour `decisions.md`, commit par `atelier commit-docs` de la spec et de `decisions.md`, push selon `atelier remote --json`). `skills/new/SKILL.md` continue d'appeler `atelier use` sur un chantier neuf (`branch:` vide, donc rempli).
- Site : `site/reference/commandes.md`, `site/fondations/chantier.md` et les autres pages qui citent `use`.
- ADR : la règle « `branch:` ne change que par `move` ; `use` bascule ou forke » complète l'ADR 0005, à proposer dans ce chantier.
- Session cloud : basculer sur la branche du chantier contredit la branche imposée de la session ; taper `/atelier:use X` vaut accord pour travailler et pousser sur la branche officielle de X. La skill le dit en basculant.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Avertir quand la branche locale vers laquelle `use` bascule est en retard sur sa branche distante ? Proposé : oui, un avertissement, sans fast-forward automatique (AC-6).
- `move` demande-t-il toujours une raison pour l'entrée de `decisions.md`, ou l'accepte-t-il vide ? Proposé : la skill la demande, la CLI accepte une raison vide.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
`use`
- [ ] AC-1 : Étant donné X non clos dont la branche officielle est la branche courante, quand on lance `atelier use X`, alors le pointeur désigne X pour cette branche et `branch:` n'est pas modifié (comportement actuel conservé).
- [ ] AC-2 : Étant donné X absent de l'arbre courant et dont la branche officielle `b` existe en local, quand on lance `atelier use X --json` sur un arbre propre, alors la commande ne modifie rien et rend l'action `git switch b` ; une fois sur `b`, `atelier use X` rattache X comme en AC-1.
- [ ] AC-3 : Étant donné X dont la branche officielle `b` n'existe que sur le remote `r`, quand on lance `atelier use X --json`, alors l'action rendue est `git switch -c b --track r/b`.
- [ ] AC-4 : Étant donné X présent dans l'arbre courant mais dont la branche officielle est une autre branche existante, quand on lance `atelier use X --json`, alors l'action rendue est la bascule sur la branche officielle (et non un rattachement ici), et `branch:` n'est pas modifié.
- [ ] AC-5 : Étant donné une bascule nécessaire et un arbre qui n'est pas propre (fichier modifié ou non suivi, hors fichiers ignorés), quand on lance `atelier use X`, alors la commande refuse en citant les fichiers, sans rien modifier.
- [ ] AC-6 : Étant donné une bascule vers une branche locale en retard sur sa branche distante, quand on lance `atelier use X --json`, alors l'action est rendue avec un avertissement qui nomme le retard.
- [ ] AC-7 : Étant donné une bascule vers une branche déjà extraite dans un autre worktree, quand on lance `atelier use X`, alors la commande refuse en donnant le chemin de ce worktree.
- [ ] AC-8 : Étant donné X dont la branche officielle est ambiguë (plusieurs versions auto-déclarées dont aucune ne contient les autres), quand on lance `atelier use X`, alors la commande refuse en listant les branches candidates et oriente vers `/atelier:move`.
- [ ] AC-9 : Étant donné X présent dans l'arbre courant dont la branche déclarée n'existe plus (ni en local ni sur un remote), quand on lance `atelier use X`, alors la commande refuse et propose `/atelier:use X --here` ou `/atelier:move X`.
- [ ] AC-10 : Étant donné X présent dans l'arbre courant avec `branch:` vide, quand on lance `atelier use X`, alors X est rattaché à la branche courante et `branch:` y est écrit (cas d'un chantier neuf ouvert par `/atelier:new`).
- [ ] AC-11 : Étant donné un identifiant introuvable dans l'arbre courant et dans toutes les branches connues, quand on lance `atelier use X`, alors la commande refuse en le disant et en suggérant un `git fetch`.

`use --here`
- [ ] AC-12 : Étant donné X présent dans l'arbre courant, quand on lance `atelier use X --here` sur une branche qui n'est pas sa branche officielle, alors le pointeur désigne X pour la branche courante et la spec n'est pas modifiée.
- [ ] AC-13 : Étant donné X absent de l'arbre courant et HEAD ancêtre de la branche officielle de X, quand on lance `atelier use X --here --json`, alors l'action rendue est le fast-forward de la branche courante sur la branche officielle (`git merge --ff-only <branche officielle>`) ; si HEAD n'en est pas ancêtre, la commande refuse sans rien modifier.
- [ ] AC-14 : Étant donné la branche courante égale à la branche par défaut (règle du remote, ADR 0028), quand on lance `atelier use X --here`, alors la commande refuse.
- [ ] AC-15 : Étant donné X actif par le pointeur sur une branche qui n'est pas sa branche officielle, quand on lance `atelier status` (texte et `--json`), alors la sortie dit qu'on mène un fork de X et nomme sa branche officielle.

`move`
- [ ] AC-16 : Étant donné X non clos présent dans l'arbre courant, quand on lance `atelier move X` sur une branche autre que la branche par défaut, alors `branch:` vaut la branche courante, une entrée datée est ajoutée à `decisions.md` (créé depuis le modèle s'il manque) avec l'ancienne et la nouvelle branche et la raison donnée, le pointeur désigne X, et la sortie `--json` donne la spec et `decisions.md` à commiter ensemble.
- [ ] AC-17 : Étant donné une branche cible `t` qui n'existe ni en local ni sur un remote, quand on lance `atelier move X t --json`, alors l'action rendue est `git switch --no-track -c t <branche officielle de X>` ; une fois sur `t`, `atelier move X` s'applique comme en AC-16.
- [ ] AC-18 : Étant donné une branche cible `t` existante qui ne contient pas X, quand on lance `atelier move X t --json`, alors l'action rendue est la bascule sur `t` suivie du fast-forward sur la branche officielle si `t` en est ancêtre ; sinon la commande refuse sans rien modifier.
- [ ] AC-19 : Étant donné la branche cible (donnée ou courante) égale à la branche par défaut, ou X clos, quand on lance `atelier move X`, alors la commande refuse sans rien modifier.
- [ ] AC-20 : Étant donné X déplacé de `a` vers `b` par `move` (`b` contient `a`), quand on cherche la branche officielle de X depuis une troisième branche, alors c'est `b` (la version de `b` contient celle de `a`), et `move` a averti que `a` existe encore.

Skills et site
- [ ] AC-21 : Étant donné les skills `use` et `move`, quand on les relit, alors elles lancent les actions git rendues par la CLI telles quelles puis relancent la commande, ne calculent aucune branche elles-mêmes (ADR 0026), et `move` commite la spec et `decisions.md` par `atelier commit-docs` puis pousse selon `atelier remote --json`. Vérifié à la revue.
- [ ] AC-22 : Étant donné le site, quand on le relit, alors `site/reference/commandes.md` décrit `use`, `use --here` et `move`, et les autres pages qui citent `use` en sont cohérentes. Vérifié à la revue et par `npm run build` dans `site/`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : aucune commande git destructive ; la CLI ne propose que `switch` et `merge --ff-only`, sur un arbre propre. Aucune écriture si un refus est rendu.
- Performance : une seule lecture des versions de toutes les branches (`readWorkItemIndex`, déjà utilisé par `list`) ; pas de `git` par branche au-delà des tests d'ancêtre entre versions auto-déclarées.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : Node ≥ 22, sans dépendance ; Linux et Windows (CI). Pas de compatibilité avec l'ancien comportement de `use` qui réécrivait `branch:` (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts jetables (helpers de `test/`) avec un remote local : X sur une branche locale, sur une branche seulement distante, sur deux branches auto-déclarées (l'une contenant l'autre, puis divergentes), une branche extraite dans un second worktree, une branche locale en retard sur la distante.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
