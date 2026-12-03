# atelier

Un plugin Claude Code pour développer avec l'IA comme un artisan : chaque modification est un **chantier** identifié, qui commence par une **spec signée**, avance par **tests d'abord** et petites tranches, passe une **revue indépendante** et se termine par un **bilan** versionné avec le code.

Inspiré des principes de gouvernance de [Solario](https://solario.io/fr), ramenés à l'échelle d'un développeur ou d'une petite équipe : des fichiers Markdown et git, pas une plateforme.

## Principes

1. **Aucun agent n'est fiable par défaut.** On contraint ce qu'il fait, on vérifie ce qu'il produit ; signer, accepter et fusionner restent des décisions humaines.
2. **Pas de code sans spec signée.** Un hook bloque toute modification hors de `docs/` tant que la spec du chantier n'est pas signée.
3. **La vitesse vient de specs courtes, pas du contournement.** Une petite tâche a une spec de trois lignes, jamais zéro.
4. **Questions uniquement sur les manques.** atelier ne fait jamais confirmer ce qui est déjà écrit.
5. **La trace est produite avec le logiciel.** Spec, plan, décisions et bilan vivent dans le dépôt.

## Installation

Une fois pour toutes sur ta machine (deux commandes, depuis n'importe quel dossier) :

```bash
claude plugin marketplace add opack/atelier
```

```bash
claude plugin install atelier@atelier
```

atelier est un plugin Claude Code : ses commandes `/atelier:*` se lancent **dans une session Claude Code ouverte sur le répertoire du projet**, pas dans un terminal.

Puis, dans chaque projet : `/atelier:init`. Il déclare aussi le plugin dans le `.claude/settings.json` du projet : toute personne qui ouvre le projet se voit proposer atelier automatiquement, sans commande.

Sessions Claude Code cloud : elles ignorent les plugins déclarés par le dépôt. Mets les deux commandes d'installation ci-dessus dans le script d'installation de l'environnement cloud.

Pour tester une branche du plugin avant sa fusion, ajoute la référence : `claude plugin marketplace add "opack/atelier#<branche>"`.

## Mise à jour

```bash
claude plugin marketplace update atelier && claude plugin update atelier@atelier
```

Puis redémarre Claude Code. Claude Code ne récupère une nouvelle version que si son numéro change : avant chaque fusion sur `main`, lance `npm run version:patch` (ou `version:minor`).

## Développer le plugin

```bash
claude --plugin-dir <chemin>/atelier/plugins/atelier
```

Puis `/reload-plugins` après chaque modification. Cette version remplace, pour la session, le plugin installé du même nom. Tests : `npm test`. Validation : `claude plugin validate .`.

## Types de chantier

| Type | Pour | Étapes |
|---|---|---|
| `FEAT` | Fonctionnalité à créer ou améliorer | spec → signature → plan → (tests si TDD) → build ⇄ revue → clôture |
| `FIX` | Correction d'un bug | spec → signature → (test de non-régression si TDD) → build ⇄ revue → clôture |
| `REF` | Restructuration, comportement inchangé | spec → signature → plan → (tests de caractérisation si TDD) → build ⇄ revue → clôture |
| `TEC` | Technique sans impact utilisateur direct (CI, outillage, dépendances, config, sécurité, migration…) | spec → signature → build ⇄ revue → clôture |
| `SPIKE` | Exploration bornée dans le temps, code jetable | spec → signature → exploration → clôture |
| `EPIC` | Ensemble de chantiers qui réalisent une même vision ; n'implémente rien | spec → signature → plan (découpage) → chantiers enfants → clôture |

Une spec signée qui s'avère fausse ou incomplète s'amende (`/atelier:amend`), ce qui peut ramener à l'écriture des tests ou à l'implémentation.

Relations entre chantiers, dans l'en-tête de la spec : `rel_parent` (l'EPIC d'appartenance), `rel_depends_on` (prérequis, vérifiés à la clôture), `rel_origin` (trace ; `<ID>/Fn` suit une suite d'un bilan) et `rel_replaces` (trace). Un chantier ne compte comme clos que si son statut clos est fusionné dans la branche courante.

Identifiants : `<TYPE>-<numéro>`, avec un compteur unique par projet (qui continue l'historique existant). Le chantier actif est celui que `/atelier:use` a rattaché à la branche : atelier ne lit ni le nom de la branche ni les commits pour le trouver. Branches et sujets de commit suivent les conventions que le projet déclare dans `.claude/atelier.json` (`branchFormat`, `commitFormat`, ou `null` pour aucune) ; sans déclaration, celles d'atelier : branche `<type>/<ID>-<slug>`, commits `<prefix>(<scope>): [<ID>] <description>`, PR `[<ID>] <titre>`. `atelier conventions` construit noms et sujets, `atelier check-commits` vérifie les commits du chantier avant la revue et la clôture.

## Commandes

À lancer dans une session Claude Code ouverte sur le répertoire du projet.

| Commande | Rôle |
|---|---|
| `/atelier:init` | Installe atelier dans le projet : `.claude/atelier.json` (contrôles types / lint / tests), dossiers, section Process du `CLAUDE.md`. |
| `/atelier:new [type] [description, lien Notion ou Sentry]` | Ouvre un chantier : identifiant, branche, dossier, spec construite en posant des questions sur les manques ; propose les suites ouvertes des bilans (`atelier follow-ups`). |
| `/atelier:sign` | Relecture critique par un agent séparé, puis signature sur ta confirmation explicite. |
| `/atelier:plan` | Conception : approche, fichiers, tranches → `plan.md`, décisions → `decisions.md`. |
| `/atelier:amend <ce qui change>` | Modifie une spec signée : entrée datée dans « Amendements », impact sur les critères, ton nouvel accord, commit. |
| `/atelier:write-tests [raison]` | TDD, étapes 1 à 3, pour la tranche en cours : tests écrits depuis ses critères d'acceptation, **aucune implémentation**, échec vérifié, relecture, commit puis gel des tests. Relançable pour rouvrir des tests figés (cas oublié, test faux, spec amendée). |
| `/atelier:build` | TDD, étapes 4 et 5, pour la tranche en cours : implémentation jusqu'à ce que tout passe **sans modifier les tests**, vérification anti-surapprentissage par un sous-agent indépendant, commit après validation. |
| `/atelier:status` | Où en est le chantier (tranche en cours comprise) et quelle est la prochaine étape. |
| `/atelier:review` | Revue indépendante de la tranche par un sous-agent, traitement de chaque point, autant de revues que nécessaire, puis ta validation, qui fait passer à la tranche suivante ; après la dernière, revue transversale du chantier et enregistrement du commit revu (`review.md`). |
| `/atelier:close` | Vérifie que toutes les tranches ont été revues et que le code clôturé est celui qui a été relu, puis `report.md` (dont « Dette assumée » et « Suites »), ton verdict, proposition de PR. |
| `/atelier:use <ID>` | Rattache un chantier de l'arbre courant à la branche courante (pointeur local et `branch:` dans la spec), commite la spec et la pousse (sauf sur la branche par défaut). |
| `/atelier:list [demande]` | Liste les chantiers (arbre courant et autres branches) avec statut et étape, filtrés selon ta demande (« les FIX en cours », « les enfants d'EPIC-17 »). |
| `/atelier:follow-ups [demande]` | Liste les suites ouvertes et en cours des bilans, filtrées selon ta demande (« les suites de FIX-22 », « celles en cours »), et propose `/atelier:new` avec `rel_origin: <ID>/Fn` pour en traiter une. |
| `/atelier:open <ID>` | Ouvre le dossier d'un chantier de l'arbre courant dans l'explorateur de fichiers et donne son chemin. |
| `/atelier:adr <NNNN>` | Accepte ou rejette un ADR proposé du chantier : relecture critique, puis ta confirmation explicite (réservée à toi). |
| `/atelier:off <raison>` | Débrayage d'urgence de production : autorise le code sans spec, tracé. |

## Le cycle TDD, quand il est pertinent

Pour chaque chantier, **tu décides** s'il suit le TDD : champ `tdd: yes | no` dans l'en-tête de la spec, **obligatoire avant signature**. `/atelier:new` te pose la question avec une recommandation (plutôt oui pour la logique métier, un bug reproductible ou un refactor sensible ; plutôt non pour de la configuration, une montée de version, du texte, de la mise en page ou une exploration). « Non » ne veut pas dire « aucun test » : seulement pas de phase imposée, et pas de test pour le principe.

Ce choix vaut **par défaut** pour tout le chantier, et chaque tranche du plan peut le redéfinir : `2. Export — AC couverts : AC-3 — TDD : oui`, `4. Site et version — AC couverts : aucun — TDD : non`. Une tranche de documentation n'a donc pas à inventer un critère pour passer le gel, et une tranche de logique pure peut suivre le TDD dans un chantier qui ne l'impose pas. `/atelier:plan` propose ce choix tranche par tranche et `atelier check-plan` vérifie le plan (TDD déclaré, critères couverts). atelier recopie le TDD de la tranche en cours dans la spec (`slice_tdd`), seulement par ses commandes : éditer le plan ne suffit pas à sortir des tests d'abord.

Quand c'est oui, atelier suit le workflow « write tests, commit; code, iterate, commit » recommandé par Anthropic ([Claude Code: Best practices for agentic coding](https://www.anthropic.com/engineering/claude-code-best-practices)) et le fait respecter par les hooks :

1. **Tests d'abord** (`/atelier:write-tests`) : seuls les fichiers de test sont modifiables. Toute écriture d'implémentation, même factice, est refusée.
2. Les tests sont lancés et doivent **échouer pour la bonne raison**.
3. Après relecture, les tests sont **commités** puis **figés** (`atelier freeze-tests` refuse s'ils ne sont pas commités).
4. **Implémentation** (`/atelier:build`) : les tests sont en lecture seule. L'agent itère jusqu'à ce que tout passe ; un sous-agent indépendant vérifie que l'implémentation ne surapprend pas les tests.
5. **Commit** de l'implémentation après validation.

Ce cycle tourne **par tranche** de `plan.md`, revue comprise : `[write-tests → build → review] × tranches → review (chantier) → close`, `write-tests` sauté pour une tranche « TDD : non ». Les tests d'une tranche ne couvrent que ses critères ; ceux des tranches précédentes restent figés (`atelier freeze-tests` accepte que leurs lignes soient seulement déplacées, mais refuse le gel si l'une de leurs lignes a été modifiée ou supprimée sans réouverture). Pendant une tranche « TDD : non », et pendant la revue du chantier qui la suit, aucun gel n'a lieu : seule la revue protège alors ces tests. La validation de la revue d'une tranche fait passer à la suivante ; après la dernière, une revue du chantier, transversale, précède la clôture. Un chantier sans plan ou à une seule tranche garde un seul cycle.

Un test oublié ou réellement faux se rouvre explicitement (`/atelier:write-tests <raison>`) ; la décision TDD peut changer en cours de chantier (`atelier set-tdd <yes|no> <raison>`, qui dans un chantier en tranches ne change que la tranche en cours). Les deux sont tracés dans la spec et commités aussitôt.

## Ce que font les hooks

- **Avant chaque écriture** (outils d'édition) : refuse les modifications de code sans chantier signé (branche sans chantier, spec en brouillon ou chantier clos) ; en TDD, toute implémentation pendant l'écriture des tests et toute modification des tests une fois figés. Refuse aussi, toujours : les fichiers sensibles (`.env`, clés), l'état d'atelier (`.atelier/`, et `.claude/atelier.json` une fois créé), la réécriture d'une spec signée, la modification des champs d'en-tête réservés à la commande (`status`, `signed_by`, `signed_at`, `done_at`, `tests_commit`, `reviewed_commit`, `branch`, `slice`, `slice_base`, `slice_tdd`, `last_slice`, et `tdd`, `id`, `type` après signature), toute modification d'une spec signée sans nouvelle entrée datée dans « Amendements », et les ADR figés (acceptés dans le dossier des ADR, `superseded/` compris, ou rejetés dans `adr/rejected/` d'un chantier). Ils ne changent que par `/atelier:adr`, même quand les hooks sont débrayés.
- **Avant de terminer** : pendant l'implémentation, refuse tout test modifié depuis son gel (même par une commande shell ou un commit) ; signale une fois du code modifié sans chantier signé (écriture par le shell) ; signale une fois un ADR figé modifié et pas encore commité, par le shell par exemple, quel que soit le chantier ou le débrayage ; si du code a changé hors des chemins libres, lance les contrôles de `.claude/atelier.json`, sauf sur un état déjà passé au vert, et l'agent continue tant qu'ils échouent. Si l'agent bute sans rien changer, il est autorisé à s'arrêter et l'échec t'est montré. Pendant l'écriture des tests, des tests rouges sont attendus : rien n'est lancé.
- **Au démarrage d'une session** : rappelle le chantier actif, son statut, sa tranche en cours, l'état de sa revue et la prochaine étape ; sans chantier actif, liste les chantiers ouverts sans `branch:` à rattacher par `/atelier:use <ID>`.
- **Bandeau d'état** (terminal et app desktop, pas les fils de Projet) : au-dessus de la zone de saisie, le chantier actif, sa tranche, sa phase, la branche et la prochaine étape, rafraîchis après chaque tour et chaque outil qui change l'état (voir [Hooks et configuration](https://opack.github.io/atelier/reference/configuration#bandeau-d-etat)).

Chaque point de relecture porte un identifiant stable (`RB1`/`RD1` en revue, `SB1`/`SD1` sur la spec, `OB1`/`OD1` pour le surapprentissage, `AB1`/`AD1` pour la relecture d'un ADR par `/atelier:adr`), numéroté sur tout le chantier par `atelier review-ids`. Chaque point arrive avec son bilan : coût de la correction, coût de la non-correction (échec silencieux ou bruyant dans l'usage réel du projet) et verdict, avec l'option la moins chère quand la correction est disproportionnée. Une relance après correction ne retient un point sur du code inchangé que s'il est bloquant ; le reste devient une idée, sans traitement exigé. `atelier set-reviewed` refuse d'enregistrer une revue tant qu'un point de `review.md` n'a pas de traitement consigné (corrigé, écarté, reporté…).

La clôture (`atelier close-check`, `atelier set-status done`) refuse si un point de revue est encore ouvert, si une tranche du plan n'a pas été revue, si la revue du chantier manque, si du code a été commité depuis la revue, si la spec a été amendée depuis, si le commit revu n'est plus un ancêtre de `HEAD`, si le bilan n'a pas de section « Suites » conforme, si un ADR du chantier reste proposé (ou mal nommé), si une entrée de portée projet de `decisions.md` ne cite pas un ADR accepté ou rejeté, ou si deux ADR portent le même numéro.

Les hooks ne font rien dans un projet sans `.claude/atelier.json`. Ce sont des garde-fous contre l'oubli, pas une barrière contre un agent qui chercherait à les contourner : une écriture par le shell n'est détectée qu'en fin de tour, et rien n'est annulé.

## Dossier de chantier

```text
docs/work-items/<ID>-<slug>/
  spec.md        intention signée (template selon le type)
  plan.md        conception, tranches
  decisions.md   journal tenu pendant le chantier
  review.md      revues (par tranche, puis du chantier) : points et leur traitement
  report.md      synthèse finale + verdict de revue : l'historique du chantier
  adr/           ADR proposés du chantier (`rejected/` pour les rejetés)
```

L'état du chantier vit dans l'en-tête de `spec.md` (`status: draft | signed | done | abandoned`). Supprimer le plugin ne fait rien perdre.

## Les ADR

Une décision de portée projet, qui s'impose aux chantiers suivants, devient un ADR proposé dans le dossier `adr/` du chantier, au moment où elle est prise. Tu l'acceptes ou le rejettes par `/atelier:adr <NNNN>` : accepté, il rejoint `docs/adr/` (les ADR remplacés vont dans `docs/adr/superseded/`). La relecture de la spec, le plan et la revue lisent les ADR en vigueur, et `close-check` bloque la clôture tant qu'un ADR reste proposé.

## Pas encore disponible

`/atelier:fix` (voie rapide depuis Sentry), `/atelier:discover`, index Notion des chantiers, socle commun partagé entre projets. Ils seront ajoutés quand l'usage les réclamera.

## Documentation

La méthode est présentée en détail sur le site : <https://opack.github.io/atelier/> (sources dans `site/`, `npm run dev` dans ce dossier pour le prévisualiser).
