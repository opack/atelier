---
id: FEAT-69
type: FEAT
title: Bascule réglable sur la branche créée par /atelier:new
status: draft
tdd: yes
branch: feat/FEAT-69-bascule-apres-new
created_at: 2026-12-03
signed_by:
signed_at:
---

# FEAT-69 Bascule réglable sur la branche créée par /atelier:new

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

`/atelier:new` crée la branche du chantier par `git switch --no-track -c` et laisse la copie de travail dessus. C'est le bon comportement quand on enchaîne dans la même copie de travail (on ouvre le chantier, puis on y travaille).

Ça gêne quand on travaille avec un worktree par chantier (par exemple avec Orca) : on ouvre le chantier depuis le worktree principal, puis on veut créer un worktree dédié sur sa branche. Or git refuse d'ouvrir une même branche dans deux worktrees : il faut d'abord ramener le worktree principal sur sa branche de départ, à la main. Sans rien faire, chaque ouverture de chantier coûte cette manipulation, et un oubli bloque la création du worktree.

Un TEC de documentation sur l'usage d'atelier avec Orca dépendra de ce chantier.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Réglage projet** `switchAfterNew` dans `.claude/atelier.json`, à côté de `branchFormat` et `commitFormat` :

| Valeur | Comportement de `/atelier:new` quand il a créé une branche |
|---|---|
| `"yes"` (défaut, clé absente) | reste sur la branche créée : comportement actuel |
| `"no"` | une fois la spec commitée et poussée, revient sur la branche de départ : la branche du chantier existe, l'état de la copie de travail n'a pas changé |
| `"ask"` | une fois la spec commitée et poussée, demande s'il faut rester sur la branche créée ou revenir sur la branche de départ |

**Paramètres** de `/atelier:new` : `--switch` (rester sur la branche créée) et `--no-switch` (revenir sur la branche de départ). Ils l'emportent sur le réglage pour cet appel ; en mode `ask`, ils évitent la question. Une demande équivalente en langage naturel (« sans basculer ») vaut le paramètre.

**HEAD détachée au départ** : il n'y a pas de branche où revenir. Quand un retour est possible (réglage `no` ou `ask` sans `--switch`, ou `--no-switch`), `/atelier:new` refuse avant de créer la branche, avec un message qui propose de passer sur une branche ou d'utiliser `--switch` : on n'est pas dans un état qui permet d'ouvrir le chantier comme demandé, donc on ne l'ouvre pas.

**Fin de `/atelier:new` après un retour** : le message donne la branche du chantier et l'étape suivante (ouvrir un worktree sur cette branche, ou `git switch <branche>`), puis `/atelier:sign` une fois sur la branche.

Le réglage ne joue que si `/atelier:new` a **créé** une branche : quand l'utilisateur choisit de rester sur la branche courante (branche imposée, autre branche), il n'y a pas de bascule, donc rien à défaire.

**Hors périmètre** :
- créer le worktree : `/atelier:new` ne crée ni ne gère de worktree, l'outil de l'utilisateur (Orca, `git worktree add`) s'en charge ;
- les autres skills qui changent de branche ;
- la documentation de l'usage avec Orca (TEC à part, qui dépend de celui-ci).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `DEFAULT_CONFIG` (`lib/common.mjs`) : nouvelle clé `switchAfterNew: 'yes'`.
- Lecture et validation de la valeur : logique pure dans le module de son domaine, exposée aux skills par `atelier status --json` (comme `conventions`), pour que le skill ne lise pas `.claude/atelier.json` lui-même.
- `skills/new/SKILL.md` : §3 (noter la branche de départ avant de créer) et §7 (après le push, rester, revenir ou demander selon le paramètre puis le réglage ; message de fin).
- Retour : `git switch <branche de départ>` après le commit de la spec, sur un arbre où seule la spec a été commitée. Des modifications non commitées présentes au départ (signalées au §1) suivent les deux bascules comme toute modification locale avec `git switch`.
- Le pointeur `.atelier/pointer.json` du worktree principal garde l'entrée de la branche du chantier : sans effet, il est indexé par branche. Dans un worktree ouvert sur cette branche, le chantier est trouvé par le champ `branch:` de la spec commitée, sans `/atelier:use`.
- Documentation : `site/reference/configuration.md` (table des clés), `site/reference/commandes.md` (ligne de `/atelier:new`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un `.claude/atelier.json` sans clé `switchAfterNew`, quand on lance `atelier status --json`, alors il donne `switchAfterNew: "yes"`.
- [ ] AC-2 : Étant donné `switchAfterNew` à `"yes"`, `"no"` ou `"ask"`, quand on lance `atelier status --json`, alors il donne cette valeur.
- [ ] AC-3 : Étant donné `switchAfterNew` à une autre valeur (`"oui"`, `true`, `null`, `""`), quand on lance `atelier status --json`, alors il donne un message qui nomme la clé, la valeur refusée et les trois valeurs possibles, et aucun hook n'est bloqué par cette valeur.
- [ ] AC-4 : Étant donné le réglage à `"no"` (ou `--no-switch`), quand `/atelier:new` a créé la branche du chantier depuis `main`, alors la spec est commitée et poussée sur la branche du chantier, puis la copie de travail est de nouveau sur `main`, sans la spec, et le message de fin donne la branche du chantier et l'étape suivante. Vérifié par revue du skill et un essai manuel consigné dans la revue.
- [ ] AC-5 : Étant donné le réglage à `"ask"` sans paramètre, quand `/atelier:new` a créé la branche, alors il demande s'il faut rester ou revenir, et applique la réponse ; avec `--switch` ou `--no-switch`, il ne demande rien. Vérifié par revue du skill.
- [ ] AC-6 : Étant donné le réglage à `"no"`, quand l'utilisateur choisit au §3 de rester sur la branche courante, alors `/atelier:new` ne change pas de branche et ne pose pas de question. Vérifié par revue du skill.
- [ ] AC-7 : Étant donné le réglage à `"yes"` sans paramètre, quand `/atelier:new` crée une branche, alors son comportement est celui d'avant ce chantier. Vérifié par revue du skill.
- [ ] AC-8 : Étant donné `switchAfterNew` refusé (AC-3), quand on lance `/atelier:new`, alors il s'arrête avant de créer la branche et rapporte le message. Vérifié par revue du skill.
- [ ] AC-9 : Étant donné une HEAD détachée et le réglage à `"no"` ou `"ask"` sans `--switch` (ou `--no-switch` quel que soit le réglage), quand on lance `/atelier:new`, alors il s'arrête avant de créer la branche, sans rien commiter, avec un message qui propose de passer sur une branche ou d'utiliser `--switch`. Avec `--switch`, ou le réglage à `"yes"` sans paramètre, il ouvre le chantier comme aujourd'hui. Vérifié par revue du skill.
- [ ] AC-10 : Étant donné la documentation du site, quand on lit `reference/configuration` et `reference/commandes`, alors la clé `switchAfterNew`, ses valeurs et les paramètres `--switch` / `--no-switch` y sont décrits. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, aucun accès nouveau ; le retour ne fait qu'un `git switch` local.
- Performance : N/A, une commande git de plus.
- Accessibilité : N/A, pas d'interface.
- Données personnelles : N/A, aucune.
- Compatibilité : clé absente = comportement actuel ; aucun projet existant ne change.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
