---
id: EPIC-85
type: EPIC
title: App de gestion atelier
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-85-app-gestion-atelier
integration_branch:  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-07
signed_by:
signed_at:
rel_depends_on: EPIC-73
---

# EPIC-85 App de gestion atelier

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-85` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
L'utilisateur d'atelier lance, hors de toute session Claude, une app web locale sur son dépôt. Elle lui montre en continu l'état de chaque chantier (statut, étape, tranche, branche, prochaine étape) et le détail d'un chantier (spec, plan, décisions, revue, bilan, relations), lus sur la branche de chaque chantier. Quand une session signe, commite ou change de branche, l'app le reflète sans qu'il ait à la recharger.

Surtout, il y prend les décisions qui lui reviennent : signer une spec (sous la spec et la critique du `spec-critic`), trancher le TDD, abandonner un chantier. Chaque décision passe par la CLI atelier et est versionnée comme aujourd'hui. Pour le travail lui-même, l'app ne lance rien en arrière-plan : elle donne la commande à lancer, et sait la confier à Orca.

Le partage des rôles : **Claude produit, l'utilisateur décide dans l'app, Orca exécute.**

- **Orca** lance et suit des agents (worktree, terminal, diffs, PR) ; il ne connaît ni la spec, ni la tranche, ni l'étape.
- **EPIC-73** (`atelier overview`) calcule l'état de tout le dépôt : un modèle JSON versionné (contrat pour l'app) et une page HTML figée, publiable, qui donne une photo du dépôt sans lancer l'app.
- **`/atelier:status`** donne cette photo pour un seul chantier, dans une session.
- **L'app** apporte ce qu'aucun des trois n'a : une vue vivante et des actions sur les chantiers.

On reconnaît que c'est fini quand l'utilisateur suit les chantiers en cours de ce dépôt et signe une spec depuis l'app, sans ouvrir de session, et que le pied `status_footer` a disparu.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
- L'état d'un chantier se lit aujourd'hui dans une session (`/atelier:status`, `/atelier:list`, le bandeau) ou dans une photo figée (EPIC-73). Rien ne le montre en continu pendant que plusieurs sessions avancent en parallèle dans leurs worktrees.
- Le pied `status_footer` (FEAT-65), qui devait donner cet état en fin de réponse, est un échec structurel : le modèle imite le pied qu'il voit dans l'historique et le duplique (constaté vers le 10e tour). Il est désactivé chez l'utilisateur ; il faut un affichage hors du chat.
- Les décisions humaines (signature, TDD, verdict, abandon) se prennent par un « oui » tapé dans le chat. Un clic dans une interface qui montre ce qui est signé est une preuve plus nette qu'une décision est humaine (voir TEC-51/F6 : `signed_by` en session cloud).
- Plusieurs chantiers plutôt qu'un : le contrat de données (CLI), la vue vivante, les décisions et le relais vers Orca sont des livrables séparables, chacun utile seul, et trop gros ensemble pour une revue utile.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->
<!-- Brouillon : à préciser au cadrage. -->
- AC-1 : Étant donné le dépôt atelier, quand l'utilisateur lance l'app depuis ce dépôt, hors de toute session Claude, alors elle s'ouvre dans le navigateur et liste les chantiers de toutes les branches locales et distantes, dédoublonnés, chacun avec son statut, son étape, sa tranche et sa branche, tels que les donne la CLI.
- AC-2 : Étant donné l'app ouverte, quand une session commite sur la branche d'un chantier ou change de branche dans un worktree, alors l'app le reflète sans action de l'utilisateur (délai à fixer au cadrage).
- AC-3 : Étant donné un chantier, quand l'utilisateur l'ouvre dans l'app, alors elle montre sa spec, son plan avec les tranches, ses décisions, sa revue, son bilan, ses relations et sa prochaine étape avec la commande à lancer, lus sur la branche du chantier.
- AC-4 : Étant donné une spec en brouillon complète, quand l'utilisateur la signe dans l'app, alors le résultat (en-tête, commit) est identique à celui de `/atelier:sign`, et l'app n'a appliqué aucune règle d'atelier elle-même : la CLI accepte ou refuse.
- AC-5 : Étant donné une version du plugin différente de celle que l'app attend, quand l'app démarre, alors elle signale l'écart.
- AC-6 : Étant donné la v1 livrée, quand on cherche le pied `status_footer` dans le plugin (mod, CLI, manifeste, tests, doc), alors il n'existe plus.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
- **Forme** : app web locale autonome, lancée sans Claude depuis le dépôt (`npm run app`, nom à fixer). Pas de terminal intégré, pas de lancement d'agent en arrière-plan.
- **Pile** : Vue 3, Vite, vue-router et Nuxt UI, sans Nuxt. Serveur en `node:http`, sans aucune dépendance à l'exécution ; dépendances de build seulement, comme `site/` (à écrire dans `CLAUDE.md`). Écartés : Nuxt (rendu serveur inutile en local), Electron ou Tauri (installeurs, signature de code), Claude intégré par le SDK (ce serait refaire Claude Code).
- **Une seule logique** : l'app ne réimplémente aucune règle de la méthode et n'importe pas `lib/`. Elle consomme la CLI du plugin du dépôt (`plugins/atelier/bin/atelier`) en JSON : `atelier overview --json` d'EPIC-73 (modèle versionné par `schemaVersion`), `list --json`, `status --json`, `follow-ups --json`. Ce qui manque au contrat s'ajoute à la CLI, testé, dans un enfant dédié : au moins le détail d'un chantier sur une autre branche (par exemple `atelier show <ID> --json`) et la désignation d'un chantier sans dépendre du dossier courant.
- **Lecture branche par branche** : un chantier en cours n'existe que sur sa branche ; les branches locales et distantes sont lues et dédoublonnées, la branche du chantier l'emporte sur la branche par défaut. Le rafraîchissement des branches distantes (`git fetch`) se fait à la demande, ou à intervalle réglable.
- **Écriture** : une décision s'écrit sur la branche du chantier, par la CLI. Si la branche est extraite dans un worktree, l'app y lance la CLI (dossier courant : ce worktree) : un commit fait sur la branche hors de ce worktree laisserait son index et ses fichiers en retard, et le worktree verrait la décision comme annulée. Si aucun worktree n'extrait la branche : à trancher (worktree temporaire, commit sans copie de travail, ou worktree créé comme le fera FEAT-84).
- **Vue vivante** (à creuser) : réagir à des événements plutôt qu'interroger. Pistes : les actions faites dans l'app elles-mêmes ; la surveillance des journaux de refs de git (`.git/logs/`, que chaque commit, changement de branche ou fusion complète, dans tous les worktrees) et des dossiers de chantiers ; un hook atelier qui prévient l'app quand une session commite. Une interrogation régulière n'est retenue que si rien d'autre ne suffit, avec un intervalle réglable.
- **Décisions de la v1** : signer, trancher le TDD, abandonner. Le verdict de revue et la validation de tranche viennent ensuite si l'usage les demande.
- **Relais vers Orca** : « copier la commande » est le mode de base, toujours présent. Quand Orca est là, un bouton confie l'étape à Orca par sa CLI documentée (`orca worktree create --agent claude --prompt "<commande>"`, ou `orca agent launch` dans un worktree existant), toujours dans une session visible.
- **Version** : l'app signale un écart avec la version du plugin (AC-5).
- **Un seul dépôt en v1** : celui où l'app est lancée (ADR 0011). Plusieurs dépôts, l'explorateur de dossiers, les projets récents, le mode compagnon (EPIC-14) et la distribution par npm viennent quand un usage réel les demande.
- **Démarche** : cadrer le périmètre, travailler le design avec Claude Design, puis développer selon atelier.
- **Découpage pressenti** (à confirmer au plan) : un TEC contrat de données (ce qui manque à la CLI) ; un FEAT vue vivante (liste, détail, rafraîchissement) ; un FEAT décisions (signer, TDD, abandon, règle d'écriture) ; un FEAT relais vers Orca et retrait du pied `status_footer`.
- **Liens** : EPIC-73 fournit le modèle JSON ; le backlog des suites, la recherche dans les décisions et les incohérences de son périmètre s'afficheront dans l'app après la v1, sans rien recalculer. FEAT-84 (`/atelier:new` crée le worktree) peut servir la règle d'écriture.
- **Branche d'intégration** : à trancher au cadrage (recommandation : non, chaque lot est utile seul).

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- Terminal intégré et suivi en direct d'une session : rôle d'Orca.
- Édition des specs dans l'app : rôle de Claude et de l'éditeur.
- Accès mobile.
- Panneau Orca : écarté tant qu'Orca ne documente pas l'écriture de plugins (pas de rétro-ingénierie).
- En v1 : plusieurs dépôts, mode compagnon, distribution par npm, backlog, recherche et incohérences (EPIC-73 d'abord).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
