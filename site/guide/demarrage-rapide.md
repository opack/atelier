# Démarrage rapide

En dix minutes : installer le plugin, préparer un projet, mener un premier chantier.

## Prérequis

- [Claude Code](https://code.claude.com) installé.
- [Node.js](https://nodejs.org) 22 ou plus récent : la commande `atelier` du plugin en a besoin.
- [git](https://git-scm.com) 2.39 ou plus récent (voir [La version de git](../reference/limites#la-version-de-git)).
- Un projet sous git, avec idéalement des commandes de types, lint et tests qui fonctionnent.

::: warning Des tests qui testent vraiment
Si la commande de tests du projet ne fait rien (`echo "No test" && exit 0`), les contrôles automatiques ne protègent rien. `/atelier:init` le signale : en faire le premier chantier.
:::

## 1. Installer le plugin

Une fois pour toutes sur la machine :

```bash
claude plugin marketplace add opack/atelier
```

```bash
claude plugin install atelier@atelier
```

## 2. Préparer le projet

atelier est un plugin Claude Code : ses commandes `/atelier:*` se lancent dans une session Claude Code ouverte sur le répertoire du projet, pas dans un terminal. Ouvrir Claude Code à la racine du projet, puis lancer :

```text
/atelier:init
```

atelier détecte les commandes de contrôle du projet, crée `docs/work-items/` et `docs/adr/`, ajoute une section « Process » au `CLAUDE.md` et déclare le plugin dans `.claude/settings.json` : les coéquipiers se le voient proposer automatiquement (sauf en session cloud, voir [Installation](../projet/installation#installation-dans-une-session-cloud)).

## 3. Régler son nom

Une fois par poste, avant la première signature :

```text
/atelier:set-user Prénom Nom
```

Sans nom réglé, la signature est refusée. En session cloud, le réglage durable passe par l’environnement : voir [Régler son nom](../projet/installation#regler-son-nom).

## 4. Ouvrir un chantier

```text
/atelier:new FEAT Afficher le total des enveloppes sur le tableau de bord
```

atelier choisit le prochain identifiant (`FEAT-27`), crée la branche `feat/FEAT-27-total-enveloppes` et le dossier du chantier, puis construit la spec avec l’utilisateur. Il ne pose des questions que sur ce qui manque.

Pour retrouver un chantier existant (celui de l’utilisateur, celui d’un coéquipier sur une autre branche), `/atelier:list` les liste avec leur statut et leur étape (et signale leurs incohérences sur demande) ; `/atelier:follow-ups` liste les suites laissées par les chantiers clos ; `/atelier:open <ID>` ouvre le dossier d’un chantier de l’arbre courant ; `/atelier:overview` ouvre une page qui montre tous les chantiers d’un coup d’œil, avec ce qui est prêt, ce qui est bloqué, les suites ouvertes des bilans, les incohérences (doublons, chantiers à l’arrêt, débrayages oubliés, plans d’EPIC), l’historique des 90 derniers jours par défaut et leurs relations ; `/atelier:branches` nettoie les branches locales des chantiers terminés, sur confirmation de l’utilisateur.

## 5. Signer

```text
/atelier:sign
```

Un agent critique relit la spec, l’utilisateur tranche ses remarques, puis signe. La signature ouvre la conception ; le code se débloque une fois le plan accepté.

## 6. Concevoir, tester, implémenter

```text
/atelier:plan
/atelier:write-tests
/atelier:build
```

- `plan` propose une approche et un découpage en tranches, et fixe le TDD et la [supervision](../fondations/supervision) de chacune.
- `write-tests` écrit les tests à partir des critères d’acceptation, vérifie qu’ils échouent, et les commite (si la tranche est en TDD).
- `build` implémente jusqu’à ce que tout passe, sans toucher aux tests, [refactorise](../cycle/implementation#la-passe-de-refactorisation), puis commite après accord de l’utilisateur.

`write-tests`, `build` et `review` se répètent pour chaque tranche du plan : `/atelier:status` indique la tranche en cours.

## 7. Faire relire

```text
/atelier:review
```

Un agent indépendant relit le chantier. L’utilisateur tranche chaque point (correction, test, amendement ou exception) ; les revues s’enchaînent dans la [limite de passages](../cycle/revue#relance). Pour un chantier découpé en tranches, cela se fait après chaque tranche, puis une dernière fois sur l’ensemble ; le commit relu est alors enregistré.

## 8. Clôturer

```text
/atelier:close
```

Bilan, verdict de l’utilisateur, vérification que le code n’a pas changé depuis la revue, puis proposition de PR.

## Étapes suivantes

- Pour savoir où en est le chantier et quoi faire : `/atelier:status`.
- Si la spec signée s’avère fausse ou incomplète : `/atelier:amend` (voir [Amender la spec](../cycle/amendement)).
- Pour comprendre chaque étape en détail : [Vue d’ensemble du cycle](./vue-ensemble).
