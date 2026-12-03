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

Ça gêne quand on travaille avec un worktree par chantier (par exemple avec Orca) : on ouvre le chantier depuis le worktree principal, puis on veut créer un worktree dédié sur sa branche. Or git refuse d'ouvrir une même branche dans deux worktrees : il faut d'abord ramener le worktree principal sur sa branche d'origine, à la main. Sans rien faire, chaque ouverture de chantier coûte cette manipulation, et un oubli bloque la création du worktree.

Travailler avec un worktree par chantier est une habitude du développeur, pas une règle du projet : le réglage est donc une option utilisateur du plugin, pas une clé de `.claude/atelier.json` qui l'imposerait à toute l'équipe.

Un TEC de documentation sur l'usage d'atelier avec Orca dépendra de ce chantier.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Vocabulaire.** La **branche d'origine** est la branche de HEAD au lancement de `/atelier:new`, avant toute création. Elle peut différer du **point de départ** de la nouvelle branche (la branche par défaut à jour, ou la branche d'intégration d'un EPIC).

**Option utilisateur** `switch_after_new` du plugin (`userConfig`, réglée par `/plugin configure atelier`, valable pour tous les projets de l'utilisateur) :

| Valeur | Comportement de `/atelier:new` quand il a créé une branche |
|---|---|
| `rester` (défaut, option non réglée) | reste sur la branche créée : comportement actuel |
| `revenir` | une fois la spec commitée, revient sur la branche d'origine : HEAD et fichiers suivis retrouvent leur état d'origine, la branche du chantier existe |
| `demander` | une fois la spec commitée, demande s'il faut rester sur la branche créée ou revenir sur la branche d'origine |

**Paramètres** de `/atelier:new` : `--switch` (rester) et `--no-switch` (revenir). Ils l'emportent sur l'option pour cet appel ; en mode `demander`, ils évitent la question. Les deux ensemble sont refusés. Une demande équivalente en langage naturel (« sans basculer ») vaut le paramètre.

**Résolution** : une commande `atelier switch-after-new`, sur le modèle de `atelier agent-settings`, reçoit la valeur de l'option et les arguments de la commande, et rend en JSON le mode retenu (`stay`, `return` ou `ask`), sa source (`argument`, `utilisateur`, `défaut`), les autres arguments et des avertissements. Une valeur d'option inconnue est ignorée avec un avertissement (comme les options des sous-agents) ; `--switch` et `--no-switch` ensemble sont un refus (sortie en erreur, message). Le skill la lance au §1, avant toute question.

**Le retour ne dépend pas du push** : il a lieu dès que la spec est commitée, que le push ait réussi, échoué, été refusé ou soit impossible (pas de remote). Un échec de push reste signalé comme aujourd'hui.

**Retour impossible** : quand HEAD est détachée au lancement, il n'y a pas de branche d'origine. `/atelier:new` ouvre alors le chantier normalement et reste sur la branche créée, sans poser de question, en expliquant pourquoi il ne revient pas. Même chose si le `git switch` de retour échoue (modifications locales en conflit, branche d'origine disparue) : il rapporte l'erreur et reste sur la branche du chantier, sans `stash` ni `--force` ; le chantier est ouvert.

**Fin de `/atelier:new` après un retour** : le message donne la branche du chantier et l'étape suivante (ouvrir un worktree sur cette branche, ou `git switch <branche>`), puis `/atelier:sign` une fois sur la branche. Il précise que toute retouche de la spec se fait désormais sur la branche du chantier (son worktree), jamais depuis la branche d'origine. Dans la même session, une retouche demandée après le retour n'est pas faite sur la branche d'origine : le skill le rappelle et renvoie vers la branche du chantier.

L'option ne joue que si `/atelier:new` a **créé** une branche : quand l'utilisateur choisit de rester sur la branche courante (branche imposée, autre branche), il n'y a pas de bascule, donc rien à défaire, ni question.

**Hors périmètre** :
- créer le worktree : `/atelier:new` ne crée ni ne gère de worktree, l'outil de l'utilisateur (Orca, `git worktree add`) s'en charge ;
- les autres skills qui changent de branche ;
- un réglage au niveau du projet (`.claude/atelier.json`) ;
- la documentation de l'usage avec Orca (TEC à part, qui dépend de celui-ci).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `.claude-plugin/plugin.json` : option `switch_after_new` dans `userConfig` (titre, description, défaut `rester`, options `rester`, `revenir`, `demander`).
- Logique pure de résolution dans le module de son domaine (sur le modèle de `lib/agent-settings.mjs` : option non réglée = placeholder `${user_config.…}` littéral, vide ou absente), commande dans `lib/cli/`, entrée dans la table de `lib/cli.mjs`.
- `skills/new/SKILL.md` : `argument-hint` (`--switch` / `--no-switch`) ; §1 (lancer la résolution, noter la branche d'origine ou l'absence de branche, s'arrêter sur un refus) ; §7 (après le commit, rester, revenir ou demander ; message de fin ; retouches après retour). Les valeurs substituées passent entre guillemets simples, comme pour `agent-settings` : s'arrêter si l'une contient une apostrophe.
- Le pointeur `.atelier/pointer.json` du worktree d'origine garde l'entrée de la branche du chantier : sans effet, il est indexé par branche. Dans un worktree ouvert sur cette branche, le chantier est trouvé par le champ `branch:` de la spec commitée, sans `/atelier:use` (`resolveActiveWorkItem`, `lib/pointer.mjs`).
- Documentation : `site/reference/configuration.md` (options du plugin), `site/reference/commandes.md` (ligne de `/atelier:new`, nouvelle commande `atelier switch-after-new`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné l'option non réglée (placeholder `${user_config.switch_after_new}` littéral, vide ou absente) et aucun paramètre, quand on lance `atelier switch-after-new`, alors il rend `mode: "stay"`, source `défaut`, sans avertissement.
- [ ] AC-2 : Étant donné l'option à `rester`, `revenir` ou `demander` (casse et espaces autour ignorés) et aucun paramètre, quand on lance `atelier switch-after-new`, alors il rend respectivement `stay`, `return` ou `ask`, source `utilisateur`.
- [ ] AC-3 : Étant donné une valeur d'option inconnue (`oui`, `yes`), quand on lance `atelier switch-after-new`, alors il rend `stay`, source `défaut`, et un avertissement qui nomme l'option, la valeur ignorée et les trois valeurs possibles.
- [ ] AC-4 : Étant donné des arguments qui contiennent `--switch` ou `--no-switch`, quand on lance `atelier switch-after-new`, alors il rend `stay` ou `return`, source `argument`, quelle que soit l'option, et les autres arguments sans le paramètre.
- [ ] AC-5 : Étant donné des arguments qui contiennent `--switch` et `--no-switch`, quand on lance `atelier switch-after-new`, alors il sort en erreur avec un message qui nomme les deux paramètres.
- [ ] AC-6 : Étant donné le mode `return`, quand `/atelier:new` a créé la branche du chantier, alors la spec est commitée sur la branche du chantier (et poussée si possible), puis la copie de travail est de nouveau sur la branche d'origine, sans la spec, et le message de fin donne la branche du chantier, l'étape suivante et l'avertissement sur les retouches. Le retour a lieu même si le push échoue, est refusé ou impossible. Vérifié par revue du skill et un essai manuel consigné dans la revue.
- [ ] AC-7 : Étant donné le mode `ask`, quand `/atelier:new` a créé la branche et commité la spec, alors il demande s'il faut rester ou revenir, et applique la réponse ; en mode `stay` ou `return`, il ne demande rien. Vérifié par revue du skill.
- [ ] AC-8 : Étant donné le mode `stay`, quand `/atelier:new` crée une branche, alors son comportement est celui d'avant ce chantier. Vérifié par revue du skill.
- [ ] AC-9 : Étant donné le mode `return` ou `ask`, quand l'utilisateur choisit au §3 de rester sur la branche courante, alors `/atelier:new` ne change pas de branche et ne pose pas la question. Vérifié par revue du skill.
- [ ] AC-10 : Étant donné une HEAD détachée au lancement, ou un `git switch` de retour en échec, quand le mode est `return` ou `ask`, alors `/atelier:new` ouvre le chantier, reste sur la branche créée sans poser la question, n'utilise ni `stash` ni `--force`, et explique pourquoi il ne revient pas. Vérifié par revue du skill.
- [ ] AC-11 : Étant donné un retour effectué, quand l'utilisateur demande dans la même session une retouche de la spec, alors le skill ne la recrée pas sur la branche d'origine et renvoie vers la branche du chantier. Vérifié par revue du skill.
- [ ] AC-12 : Étant donné `atelier switch-after-new` en erreur (AC-5), ou une valeur substituée qui contient une apostrophe, quand on lance `/atelier:new`, alors il s'arrête au §1, avant toute question et toute création, et rapporte le message. Vérifié par revue du skill.
- [ ] AC-13 : Étant donné le plugin, quand on lit `plugin.json` et la documentation du site, alors l'option `switch_after_new` (valeurs, défaut) est déclarée et décrite dans `reference/configuration`, et les paramètres `--switch` / `--no-switch`, la bascule et la commande `atelier switch-after-new` dans `reference/commandes` et l'`argument-hint` du skill ; `claude plugin validate ./plugins/atelier` passe. Vérifié par revue et par la commande de validation.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les valeurs substituées passent entre guillemets simples, une apostrophe arrête le skill (AC-12) ; le retour ne fait qu'un `git switch` local, sans `stash` ni `--force`.
- Performance : N/A, une commande git et une commande atelier de plus.
- Accessibilité : N/A, pas d'interface.
- Données personnelles : N/A, aucune.
- Compatibilité : option non réglée = comportement actuel ; aucun utilisateur existant ne change.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
