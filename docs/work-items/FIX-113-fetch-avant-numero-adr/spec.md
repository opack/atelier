---
id: FIX-113
type: FIX
title: Récupérer le remote avant de numéroter un ADR
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: fix/FIX-113-fetch-avant-numero-adr
created_at: 2026-12-10
source:
signed_by:
signed_at:
rel_depends_on: TEC-96
---

# FIX-113 Récupérer le remote avant de numéroter un ADR

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : le 2026-12-10, FEAT-89 a pris le numéro d'ADR 0032 alors que FEAT-107 et TEC-83 avaient déjà poussé leurs ADR 0032 et 0033 sur leurs branches. FEAT-89 a dû renuméroter son ADR en 0034 (commit a3ccb4d : fichier, `decisions.md` et `plan.md` retouchés).
- Attendu : un ADR créé par une skill prend un numéro qu'aucune branche déjà poussée ne porte ; l'acceptation d'un ADR contrôle les conflits de numéro contre les branches poussées à jour.
- Impact : tout projet où plusieurs chantiers avancent en parallèle (ce dépôt en a couramment cinq à dix ouverts). Gravité moyenne : rien n'est perdu, mais la collision se découvre tard (à l'acceptation ou à la clôture) et coûte une renumérotation à la main, sans commande pour la faire (FEAT-53/F7).
- Source : commit a3ccb4d (FEAT-89) ; limite documentée dans `site/reference/limites.md` (« La numérotation ne voit que l'arbre courant et les branches déjà récupérées dans le dépôt local »).

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->

Un chantier A pousse un ADR proposé NNNN sur sa branche. Dans un autre clone (autre fil, autre session), sans `git fetch` depuis ce push, un chantier B lance `atelier adr new` (par `/atelier:plan`, `/atelier:review`, `/atelier:new` ou `/atelier:close` pour un SPIKE) : il obtient le même NNNN. Reproduit en local : oui, avec deux clones d'un même dépôt nu. La collision n'apparaît qu'à `atelier adr accept --check` ou à `atelier close-check`, et seulement si la branche de A a été récupérée entre-temps.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte.
- `atelier adr new` calcule le numéro sur l'arbre courant et sur toutes les branches locales et distantes connues (`nextAdrNumber` et `otherBranchesPaths`, `lib/cli/adr.mjs`) : une branche poussée mais pas encore récupérée lui est invisible.
- Aucune skill ne récupère le remote avant `atelier adr new` ni avant `atelier adr accept --check` (`skills/plan/SKILL.md` §3, `skills/review/SKILL.md`, `skills/new/SKILL.md` §4, `skills/close/SKILL.md`, `skills/adr/SKILL.md`). Seul `/atelier:new` fait un `git fetch`, et seulement avant `atelier next-id`, quand l'identifiant n'est pas fourni.
- L'identifiant d'un chantier, qui suit la même logique (branches connues), n'a plus connu de collision depuis que `/atelier:new` récupère le remote avant `next-id`.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Corriger la cause : récupérer le remote juste avant de numéroter un ADR et juste avant d'en contrôler le numéro, comme `/atelier:new` le fait avant `next-id`.

- Juste avant chaque `atelier adr new` et chaque `atelier adr accept NNNN --check` que fait lancer une skill, la skill récupère le remote du dépôt qui porte les ADR : `git fetch --quiet <remote>` avec `project.remote` d'`atelier remote --json` ; en compagnon, `git -C "<atelierRoot>" fetch --quiet <remote>` avec `companion.remote`, jamais le remote du projet. Le remote vient de la CLI, jamais d'une sortie de git (ADR 0026) ; le fetch, commande qui agit, reste dans la skill (ADR 0026, alternative rejetée « confier aussi à la CLI les commandes git qui agissent »).
- Remote `null` (aucun remote, ou plusieurs sans choix possible) : pas de fetch, comme dans `/atelier:new`. Fetch en échec : la skill le signale (le numéro peut entrer en collision avec un ADR non récupéré) et poursuit, sans bloquer.
- La recette s'écrit une fois, dans `/atelier:plan` §3, qui est déjà la référence de création d'un ADR (`/atelier:review` y renvoie) ; `/atelier:new` §4 et `/atelier:close` (SPIKE) y renvoient aussi ; `/atelier:adr` la porte avant `accept --check`.
- Site : `site/reference/limites.md` (section de la numérotation des ADR) dit que les skills récupèrent le remote avant de numéroter et avant d'accepter, et que la limite restante est la branche jamais poussée ; `site/projet/pret-pour-ia.md` (paragraphe du numéro) le mentionne.
- Version du plugin : `npm run version:patch`.
- Pas de données à réparer : les ADR déjà numérotés ne bougent pas.

Fichiers touchés : `plugins/atelier/skills/{plan,review,new,close,adr}/SKILL.md`, `site/reference/limites.md`, `site/projet/pret-pour-ia.md`, `plugins/atelier/.claude-plugin/plugin.json` (version).

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
Ces critères portent sur des consignes en prose et sur le site : ils se vérifient en revue, par une recherche dans les fichiers, pas par un test automatique.

- [ ] AC-1 : Étant donné les skills et agents du plugin, quand on cherche chaque consigne qui fait lancer `atelier adr new` (directement ou par renvoi à la recette de `/atelier:plan`), alors chacune fait d'abord récupérer le remote du dépôt qui porte les ADR, choisi par `atelier remote --json` (`project.remote`, `companion.remote` en compagnon avec `git -C "<atelierRoot>"`). Vérifié en revue par `grep -rn "adr new" plugins/atelier/skills plugins/atelier/agents`.
- [ ] AC-2 : Étant donné `/atelier:adr`, quand il lance `atelier adr accept NNNN --check`, alors la skill a récupéré juste avant le même remote, de la même façon. Vérifié en revue.
- [ ] AC-3 : Étant donné un remote `null` dans `atelier remote --json`, ou un fetch en échec, quand une skill s'apprête à numéroter ou à accepter un ADR, alors ses consignes disent de ne pas faire de fetch (remote `null`) ou de signaler l'échec et de poursuivre (fetch en échec), sans bloquer ni choisir un remote à la place de l'utilisateur. Vérifié en revue.
- [ ] AC-4 : Étant donné les consignes modifiées, quand on les relit, alors aucune ne nomme `origin` ni ne déduit le remote d'une sortie de git (ADR 0026). Vérifié en revue.
- [ ] AC-5 : Étant donné le site, quand on lit `site/reference/limites.md` et `site/projet/pret-pour-ia.md`, alors ils disent que les skills récupèrent le remote avant de numéroter et avant d'accepter un ADR, et que seule une branche jamais poussée reste invisible ; `npm run build` dans `site/` passe. Vérifié en revue et par le build.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Dépend de TEC-96, qui apporte `atelier remote --json` : construire après sa fusion.
- Hors périmètre : faire faire le fetch par `atelier adr new` lui-même (contraire à l'ADR 0026, qui laisse aux skills les commandes git qui agissent) ; la fenêtre entre la création d'un ADR et le push du commit qui le porte (deux chantiers qui numérotent au même moment sans avoir poussé) : non observée, le fetch couvre le cas réel ; la commande de renumérotation (FEAT-53/F7).
- Contournement d'ici là : lancer `git fetch` à la main avant `/atelier:plan`, `/atelier:review` ou `/atelier:adr`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
