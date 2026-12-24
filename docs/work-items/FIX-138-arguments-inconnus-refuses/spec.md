---
id: FIX-138
type: FIX
title: Refuser les arguments inconnus des commandes de la CLI
status: draft
tdd: yes
supervision: full
branch: fix/FIX-138-arguments-inconnus-refuses
created_at: 2026-12-23
source: TEC-64/F7, FEAT-119/F1
signed_by:
signed_at:
rel_origin: TEC-64/F7, FEAT-119/F1
rel_depends_on: FEAT-114
spec_reviewed_at: 2026-12-24
---

# FIX-138 Refuser les arguments inconnus des commandes de la CLI

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : beaucoup de commandes de la CLI ignorent les arguments qu'elles ne lisent pas et s'exécutent quand même. `atelier set-reviewed --help`, lancé pour lire une aide, a enregistré la revue de la tranche 8 de FEAT-119.
- Attendu : toute commande refuse un argument ou une option qu'elle ne connaît pas, avec le code 1 et son usage, sans rien écrire ni accéder au réseau.
- Impact : une faute de frappe ou un `--help` signe une spec, abandonne un chantier, fige ou rouvre des tests, débraye la garde ou consomme un numéro du registre. Un argument de trop trompe aussi sans option : `atelier sign FIX-12` signe le chantier actif, qui n'est pas forcément FIX-12.
- Source : TEC-64/F7 et FEAT-119/F1. Recensement fait sur la version 0.43.0, complété sur la 0.45.0 après la livraison de FEAT-114 et de FIX-104.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local : oui, le 2026-12-23 (0.43.0) et le 2026-12-24 (0.45.0, commandes ajoutées par `main` : `bump-version`, `check-merge`, `set-user`), dans un dépôt jetable sans remote : chaque commande de la table de `lib/cli.mjs` lancée avec `--parasite` en plus d'un appel valide, puis lecture de son code. « Mesuré » : l'effet a été constaté ; « lu » : il est déduit du code.

**A. Commandes qui écrivent et acceptent l'argument inconnu**

| Commande | Ce qui se passe avec un argument inconnu | Preuve |
|---|---|---|
| `sign` | signe la spec | mesuré |
| `set-status <statut>` | change le statut (`abandoned` compris) | mesuré |
| `set-tdd <yes\|no>` | change le TDD ; l'option est prise pour la raison | mesuré |
| `freeze-tests` | fige les tests | mesuré |
| `reopen-tests` | rouvre les tests ; `--help` seul est pris pour la raison | mesuré |
| `set-reviewed` | enregistre la revue | lu ; constaté sur FEAT-119 |
| `bypass on` | débraye la garde ; `--help` seul est pris pour la raison | mesuré |
| `bypass off` | lève le débrayage | mesuré |
| `use <ID>` | change le chantier actif et l'en-tête de la spec | mesuré (code 0) |
| `check-plan [chemin]` | un deuxième argument est ignoré ; `slice_tdd` peut être écrit | lu |
| `reserve <TYPE>` | `--help` est pris pour le titre ; avec un remote, un numéro est consommé et poussé | mesuré sans remote ; lu pour le push |
| `adr new <slug>` | `--help` est pris pour le titre : l'ADR est créé et son numéro réservé | mesuré |
| `commit-docs <ID>` | l'option est prise pour la description : le commit est fait | mesuré |
| `bump-version <niveau>` | un deuxième argument est ignoré : la version est montée et commitée | mesuré |
| `companion setup` | configure la copie | lu |
| `companion register <chemin>` | un deuxième argument est ignoré | lu |
| `companion prepare`, `create`, `clone` | l'option est prise pour l'emplacement ou l'adresse | mesuré pour `prepare` (règle ajoutée à `.git/info/exclude`) ; lu pour les autres |

**B. Commandes qui ne changent aucun document et acceptent l'argument inconnu**

`adr list`, `next-id`, `new-tests`, `check-commits`, `status`, `check-spec`, `check-process`, `template`, `close-check`, `tests-changed`, `review-measures`, `check-merge --base <ref>`, `checks`, `remote`, `repo-state`, `follow-ups`, `title` (l'option est prise pour le format), `conventions commit` (l'option est prise pour la description), `list` (seulement une option à un tiret, prise pour un mot recherché).

`close-check` et `checks` lancent les contrôles et enregistrent le vert dans `.atelier/`.

**C. Hooks** : `hook-guard`, `hook-gate`, `hook-checks`, `hook-session-start`, `hook-title` ignorent leurs arguments. `hooks/hooks.json` ne leur en passe aucun.

**D. Commandes qui refusent, mais pas comme attendu**

| Commande | Écart |
|---|---|
| `autopilot` | usage affiché, code 2 |
| `record-review` | code 2, et l'état du chantier est lu avant les arguments : sans chantier actif, le message parle du chantier |
| `set-user` | code 2 et non 1 ; deux des trois refus n'ont pas de ligne d'usage |
| `bump-version` (option à la place du niveau) | code 1 et valeurs admises, sans usage, après lecture du projet et du chantier actif |
| `conventions` | code 1 et usage, mais la configuration est lue avant les arguments |
| `adr accept`, `adr reject` | idem |
| `title` (deux arguments) | code 1, sans ligne d'usage |
| `close-follow-up` | code 1, sans ligne d'usage pour une option prise pour le genre |

**E. Commandes déjà conformes** : `move`, `branches`, `overview`, `path`, `open`, `base`, `epic-lot`, `review-ids`, `agent-settings`, et `list` pour les options à deux tirets.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte (mesuré et lu).
- `main` (`plugins/atelier/lib/cli.mjs`) passe les arguments à la commande sans aucun contrôle : chacune doit les refuser elle-même, et rien ne le vérifie.
- Quatre formes du défaut : la fonction ne déclare pas de paramètre (`commandSetReviewed()`, `lib/cli/review.mjs`) ; elle ne lit que le premier (`commandSetStatus([status])`, `lib/cli/close.mjs` ; `commandBumpVersion([argument])`, `lib/cli/version-bump.mjs`) ; elle cherche ses options par `includes` sans regarder le reste (`commandStatus`, `commandChecks`) ; elle prend tout le reste pour un texte libre (`commandBypass`, `commandReopenTests`).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Correction de la cause : le contrôle des arguments devient une obligation de chaque commande de la table, vérifiée par un test d'architecture. Une commande ajoutée plus tard sans ce contrôle fait échouer la suite.

**Règle**
1. Une commande refuse toute option qu'elle ne déclare pas et tout argument au-delà de ceux qu'elle attend. Le message nomme l'argument refusé et donne l'usage de la commande, sur la sortie d'erreur ; code 1.
2. Le refus précède toute lecture du projet, de l'entrée standard et du réseau, et toute écriture. Il est donc le même sans chantier actif ou hors d'un projet atelier.
3. Est une option tout argument qui commence par un tiret suivi d'un caractère autre qu'une espace (`--help`, `-h`). Cela vaut aussi à la place d'un texte libre (raison, titre, description, format, mot recherché) ou d'un chemin. Un tiret ailleurs dans le texte reste permis : `atelier bypass on 'panne --force'`.
4. Exception : la valeur d'une option déclarée suit la règle de cette option. `agent-settings --args '<arguments>'` relaie ce que l'utilisateur a tapé et accepte une valeur qui commence par un tiret.
5. Les hooks suivent la même règle. Le code 1 d'un hook ne bloque pas Claude Code, et `hooks/hooks.json` ne passe aucun argument.
6. `autopilot`, `record-review` et `set-user` rendent le code 1 pour une erreur d'usage (pour `set-user` : nom manquant, commençant par un tiret, ou plusieurs arguments). Leurs autres refus gardent le code 2, y compris l'empreinte illisible d'`autopilot --after` et les réglages illisibles de `set-user`.

**À ne pas casser** : `/atelier:write-tests` lance `atelier new-tests --json`, option aujourd'hui ignorée par la commande. Elle devient une option déclarée et facultative. Tous les appels écrits dans les skills, les agents, les hooks, le mod du bandeau et la CI (`atelier check-merge --base`) restent acceptés.

**Fichiers touchés** : `lib/cli.mjs` et les modules de `lib/cli/` des groupes A à D, un test d'architecture, les tests des commandes dont le code change, `site/reference/commandes.md` (la règle, énoncée une fois), `CLAUDE.md` (une ligne de convention). La forme du contrôle, déclaration commune lue par `main` ou contrôle dans chaque commande, se décide au plan.

Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné la table des commandes de `lib/cli.mjs` et, pour chaque commande et chaque sous-commande, un appel valide, quand on y ajoute l'option `--parasite`, alors la commande sort avec le code 1, et la sortie d'erreur nomme `--parasite` et contient l'usage de la commande. Une commande de la table sans appel valide déclaré dans le test le fait échouer.
- [ ] AC-2 : Étant donné les mêmes appels lancés dans un projet avec un remote, quand ils sont refusés, alors ni les fichiers du projet (`.atelier/` et la configuration git compris), ni les réglages de l'utilisateur, ni les refs locales et distantes n'ont changé, et aucun `fetch`, `push` ni `ls-remote` n'a été lancé.
- [ ] AC-3 : Étant donné un dossier hors de tout projet atelier, quand on lance un appel d'AC-1, alors le refus est le même : code 1, argument nommé, usage.
- [ ] AC-4 : Étant donné une commande dont le nombre d'arguments est limité, quand on ajoute à un appel complet un argument de trop sans tiret (`atelier sign FIX-12`, `atelier set-status abandoned FIX-12`, `atelier use FIX-12 FIX-13`, `atelier bump-version patch FIX-12`, `atelier set-user Prénom Nom`), alors elle le refuse comme en AC-1, sans rien écrire.
- [ ] AC-5 : Étant donné une commande qui prend un texte libre (`bypass on`, `reopen-tests`, `set-tdd`, `reserve`, `adr new`, `commit-docs`, `conventions commit`, `title`, `list`), quand `--help` ou `-h` occupe la place de ce texte, alors elle le refuse comme en AC-1 : aucun débrayage, aucun numéro consommé, aucun commit.
- [ ] AC-6 : Étant donné ces mêmes commandes, quand le texte contient un tiret sans commencer par une option (`'panne --force'`, `'cas a - b'`), alors elles l'acceptent comme avant.
- [ ] AC-7 : Étant donné `atelier agent-settings reviewer --args '--parasite'`, quand on le lance, alors la valeur est traitée comme avant et n'est pas refusée comme option inconnue de la commande.
- [ ] AC-8 : Étant donné les appels de la CLI faits par `hooks/hooks.json`, par `hooks/band.mjs` et par `.github/workflows/tests.yml`, et `atelier new-tests --json`, quand on les lance, alors aucun n'est refusé pour ses arguments.
- [ ] AC-9 : Étant donné une erreur d'usage d'`autopilot`, de `record-review` ou de `set-user`, quand on les lance, alors elles sortent avec le code 1 ; une empreinte illisible, un enregistrement refusé pour l'état du chantier et des réglages de l'utilisateur illisibles gardent le code 2.
- [ ] AC-10 (hors test, en revue) : Étant donné les appels à `atelier` écrits dans les skills, les agents et les templates, quand la revue les compare aux arguments déclarés, alors aucun n'est refusé.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Hors périmètre : une option `--help`, la suggestion de l'option la plus proche, le refus d'une option répétée là où elle ne l'est pas déjà.
- Hors périmètre : FEAT-53/F10 (avertissement d'`agent-settings spec-critic` sur l'argument de `/atelier:adr`), qui porte sur le contenu de `--args` et non sur les arguments de la commande.
- Ordre : ce chantier a attendu la livraison de FEAT-114 (`rel_depends_on`), qui ajoute `bump-version`. `main` est fusionnée ici le 2026-12-24 (0.45.0).
- Piège du test : avant la correction, plusieurs commandes sortent déjà avec le code 1 pour une autre raison (aucun chantier actif, argument requis manquant). Le code seul ne prouve rien, d'où l'appel valide et l'argument nommé exigés par AC-1.
- Aucun format lu par atelier ne change : pas d'entrée dans la page « Mises à jour ».

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
