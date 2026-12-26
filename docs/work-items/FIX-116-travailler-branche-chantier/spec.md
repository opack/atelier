---
id: FIX-116
type: FIX
title: /atelier:new crée toujours la branche du chantier, sauf demande explicite de rester
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: fix/FIX-116-travailler-branche-chantier
created_at: 2026-12-11
source:
rel_depends_on: FEAT-69
signed_by:
signed_at:
---

# FIX-116 /atelier:new crée toujours la branche du chantier, sauf demande explicite de rester

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : hors de la branche par défaut, `/atelier:new` demande s'il faut rester sur la branche courante ou créer une branche. En session cloud, la branche courante est toujours une branche imposée (`claude/…`) : la question revient à chaque ouverture, et l'agent est tenté de recommander de rester. Le chantier vit alors sur une branche qui ne porte ni son type ni son identifiant.
- Attendu : `/atelier:new` crée la branche du chantier selon la convention du projet et bascule dessus, sans poser la question. Il ne reste sur la branche courante que si l'utilisateur le demande.
- Impact : tout utilisateur d'atelier en session cloud, et quiconque ouvre un chantier depuis la branche d'un autre. Gêne à chaque ouverture, sans perte de données.
- Source : discussion du 2026-12-10 sur la bascule du mode Projets vers des conversations Claude Code ; recadrage demandé par l'utilisateur le 2026-12-26.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Par lecture de la skill, sans essai à ce stade :
1. Se placer sur une branche autre que la branche par défaut (par exemple `claude/essai`).
2. Lancer `/atelier:new feat Export CSV`.
3. La skill suit son §3, étape 3, cas « Ailleurs » : elle demande s'il faut rester sur la branche courante ou créer une branche.

L'essai manuel d'AC-1 prouvera la correction.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
La question est une consigne écrite de `plugins/atelier/skills/new/SKILL.md` (§3, étape 3) : « **Ailleurs** : propose de **rester sur la branche courante** […] ou de **créer une branche** ». Seule la branche par défaut y échappe. Confiance : forte.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
**Règle.** `/atelier:new` crée la branche du chantier et bascule dessus, quelle que soit la branche courante (branche par défaut, branche imposée, branche d'un autre chantier, HEAD détachée). Le point de départ reste `base.ref`, comme aujourd'hui.

**Exception.** L'utilisateur demande explicitement de rester, dans les arguments ou la conversation (« reste sur cette branche »). Une branche imposée par l'environnement n'est pas une telle demande. Sur la branche par défaut, l'exception ne joue pas : jamais de brouillon sur la branche par défaut.

**Sans convention de branche** (`branchFormat` à `null`) : la skill demande le nom de la branche à créer, et ne propose plus de rester.

**Annonce.** Avant de créer la branche, la skill dit en une phrase son nom et son point de départ, sans attendre de réponse.

**Push restreint par l'environnement** (session cloud qui interdit de pousser une autre branche que la sienne sans accord) : une fois la spec commitée, la skill demande l'accord de pousser la branche du chantier, sauf s'il est déjà donné. En cas de refus, le brouillon reste commité en local et la skill prévient qu'il disparaît avec le conteneur.

**Pas de réglage** : ni option du plugin ni clé de `.claude/atelier.json`. Un seul comportement, et une demande explicite pour en sortir.

Fichiers touchés :
- `plugins/atelier/skills/new/SKILL.md` : §3 (étapes 3 et 6), §7 (push) ;
- `plugins/atelier/lib/cli/conventions.mjs` : le message d'erreur sans convention de branche conseille encore de rester sur la branche courante ;
- `site/cycle/intention.md` (étape 1) et `site/reference/configuration.md` (clé à `null`) : le comportement décrit ;
- `site/projet/installation.md` (session cloud) : l'accord de push à donner, et comment le donner d'avance dans la demande.

**Lien avec FEAT-69.** FEAT-69 décide, une fois la branche créée, s'il faut y rester ou revenir sur la branche d'origine (`switch_after_new`). Les deux règles se suivent sans se contredire, mais modifient la même skill : FEAT-69 se livre d'abord.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
AC-1 à AC-7 portent sur des consignes en prose : ils se vérifient par revue de la skill, et AC-1, AC-2 et AC-5 aussi par un essai manuel consigné dans `review.md` (`claude --plugin-dir ./plugins/atelier`, dans un dépôt jetable à remote local).

- [ ] AC-1 : Étant donné une branche courante autre que la branche par défaut (imposée `claude/…`, ou d'un autre chantier), quand on lance `/atelier:new` sans demander de rester, alors la branche nommée par `atelier conventions branch` est créée depuis `base.ref`, la copie de travail est dessus, `branch:` de la spec porte son nom, et aucune question sur la branche n'a été posée.
- [ ] AC-2 : Étant donné la même situation, quand l'utilisateur demande explicitement de rester sur la branche courante, alors aucune branche n'est créée et le chantier est rattaché à la branche courante.
- [ ] AC-3 : Étant donné la branche par défaut, quand l'utilisateur demande d'y rester, alors `/atelier:new` refuse d'y écrire le brouillon, dit pourquoi et crée la branche du chantier.
- [ ] AC-4 : Étant donné `branchFormat` à `null`, quand on lance `/atelier:new` sans demander de rester, alors il demande le nom de la branche à créer, sans proposer de rester.
- [ ] AC-5 : Étant donné une HEAD détachée, quand on lance `/atelier:new`, alors la branche du chantier est créée depuis `base.ref`, sans question.
- [ ] AC-6 : Étant donné un environnement qui interdit de pousser une autre branche que la sienne sans accord, quand la spec est commitée, alors `/atelier:new` demande l'accord avant de pousser, sauf s'il est déjà donné ; en cas de refus, il ne pousse pas et prévient que le brouillon n'existe que dans le conteneur.
- [ ] AC-7 : Étant donné la création d'une branche, quand `/atelier:new` va la créer, alors il annonce son nom et son point de départ sans attendre de réponse.
- [ ] AC-8 : Étant donné `branchFormat` à `null`, quand on lance `atelier conventions branch`, alors l'erreur demande un nom de branche à l'utilisateur et ne conseille plus de rester sur la branche courante. Vérifié par un test automatique.
- [ ] AC-9 : Étant donné le site, quand on lit les pages citées au §4, alors elles décrivent la création systématique, l'exception et l'accord de push en session cloud. Vérifié par revue et par `npm run build` dans `site/`.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
Hors périmètre :
- **Pistes du brouillon du 2026-12-11 livrées par FEAT-119** : `/atelier:use` bascule sur la branche officielle au lieu de réécrire `branch:`, `use --here` et `/atelier:move` couvrent les autres intentions, et un chantier mené hors de sa branche officielle est signalé comme un fork.
- **FIX-142/F1** (chercher les EPIC à branche d'intégration après avoir récupéré le remote) : même skill, autre défaut, qui garde sa propre suite.
- **Retour sur la branche d'origine** après l'ouverture : FEAT-69.

Contournement en attendant : écrire « sur une nouvelle branche » dans la demande passée à `/atelier:new`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
