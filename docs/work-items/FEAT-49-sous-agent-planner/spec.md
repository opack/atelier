---
id: FEAT-49
type: FEAT
title: Sous-agent planner et site recentré sur la méthode
status: done
branch: feat/FEAT-49-sous-agent-planner
created_at: 2026-12-01
signed_by: Opack
signed_at: 2026-12-01
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 253a72ad69ed9e71b2bdb6efdc1c8fe5235557d3
last_slice: 2
reviewed_commit: eccc8a07383584a3fc96b77f4e9a2524516f54b7
done_at: 2026-12-02
---

# FEAT-49 Sous-agent planner et site recentré sur la méthode

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

`/atelier:plan` est l'étape où une erreur coûte le plus cher (une mauvaise approche ou un mauvais découpage se paie sur toutes les tranches), et c'est la seule étape de conception qui tourne avec le modèle de la session, quel qu'il soit : sa commande n'a ni sous-agent ni `model` dans son en-tête. La seule parade est une suggestion du site (`opusplan` dans `site/agent/modes.md`), que rien n'applique. Les autres étapes coûteuses (relecture de spec, implémentation, surapprentissage, revue) ont chacune un sous-agent dont atelier règle le modèle et l'effort (FEAT-27).

Par ailleurs, le site mêle à la méthode des conseils généraux sur le travail avec un agent (choix des modes de permission, mode « tout automatique », gouvernance à deux niveaux, adoption en équipe, indicateurs…). Ces pages ne décrivent ni une étape, ni une règle, ni un outil d'atelier, ni ce qu'un projet doit contenir pour l'utiliser : elles diluent la méthode et vieillissent avec Claude Code plutôt qu'avec atelier.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

### Sous-agent `planner`

- Un sous-agent `planner`, en lecture seule (Read, Grep, Glob), conçoit le chantier à partir de sa spec signée, de son journal de décisions, du `plan.md` existant et de la tranche en cours s'il y en a (reconception en cours de chantier : les tranches déjà commencées gardent leur numéro, SD1), et du code : approche (options et recommandation s'il y a un vrai choix), fichiers et couches touchés, tranches avec leurs AC et leur décision TDD proposée, risques et zones à relire ligne à ligne, manques de la spec, périmètre de FEAT ou de REF qui a la taille d'un EPIC (SD1). Pour un EPIC : le découpage en lots (type, ordre, dépendances, AC globaux couverts). Il ne voit pas la conversation, n'écrit rien et ne décide rien.
- `/atelier:plan` le lance, présente sa proposition, garde le dialogue avec l'utilisateur et écrit `plan.md` après validation, comme aujourd'hui. Quand une remarque de l'utilisateur remet en cause l'approche ou le découpage, la commande relance le planner avec la remarque, la proposition précédente et les choix déjà tranchés avec l'utilisateur ; une retouche de forme se fait sans relance ; en cas de doute sur la nature d'une remarque, la commande demande à l'utilisateur s'il veut une relance (SD2).
- Modèle et effort du planner : même résolution que les autres sous-agents (argument de la commande > option `planner_model` / `planner_effort` > valeur recommandée), valeurs recommandées `opus` / `high`, annoncées avant le lancement (« planner : opus / high (recommandé) »). `/atelier:plan` accepte donc `[modèle] [effort]` en argument.
- `/atelier:plan` ne recommande plus le mode plan à la session : la conception est faite par le sous-agent, et la session doit pouvoir écrire `plan.md`.

### Site

- Le planner est documenté partout où les sous-agents le sont (modèles et effort, commandes, configuration, étape de conception). La suggestion `opusplan` disparaît.
- Le site ne garde que ce qui relève directement de la méthode atelier : ses principes, son cycle, ses documents, ses commandes, ses garde-fous et leurs limites, et ses deux prérequis (un projet prêt pour Claude, le plugin installé). Traitement validé par l'utilisateur le 2026-12-01, page par page :

| Page | Traitement |
|---|---|
| `agent/modes.md` | Retirer « Le tableau de choix », « La règle » et « Le mode « tout automatique » ». La page devient « Les sous-agents » (rôle de chacun, valeurs recommandées, résolution, annonce). |
| `agent/sessions.md` | Inchangée, hors renvois : les worktrees y sont décrits dans le cadre d'atelier (1 worktree = 1 branche = 1 chantier = 1 session). |
| `agent/responsabilites.md` | Retirer « Préserver vos compétences ». Garder les décisions humaines par étape, les zones critiques et « savoir expliquer chaque ligne ». |
| `agent/revue.md` | Inchangée. |
| `projet/claude-md.md`, `projet/contexte.md` | Fusionner en une seule page, `projet/pret-pour-ia.md`, « Projet prêt pour l'IA », première de « Préparer le projet » (SD6) : comment un projet doit être constitué pour atelier (le `CLAUDE.md`, « où ranger quoi », les règles par dossier, la mémoire, les ADR). « Installer atelier » vient en second. |
| `projet/gouvernance.md` | Supprimer la page, et le principe 4 « Deux niveaux de gouvernance ». |
| `equipe/equipe.md`, `equipe/entreprise.md`, `equipe/mesure.md` | Supprimer la section « Au-delà du solo ». Une seule page, `agent/collaborer.md`, « Collaborer », dernière de « Travailler avec l'agent » (SD6), avec deux sections : « En équipe » (reprend « Partager des artefacts, pas des consignes orales », sans la ligne du socle commun) et « Chez un client ou en entreprise » (reprend la page du même nom). Le reste (`mesure.md`, « Un seul standard de revue », « Adopter progressivement », « Éviter la perte de compétence ») est retiré. |
| `fondations/principes.md` | Retirer les principes 4 et 8 (« Mesurer les contrôles, pas le volume ») et l'encadré « Ce qu'atelier ne reprend pas ». Les sept principes restants sont renumérotés et l'introduction dit « Sept principes ». |
| Autres pages | Retirer ou rediriger les phrases et liens qui renvoient aux pages ou sections supprimées, déplacées ou renommées (libellés compris, ex. « Modes de travail »), et retirer les définitions des concepts retirés (ex. « Socle commun » du glossaire), sans autre réécriture (SD8). |

Hors périmètre : `README.md` (sa section méthode se traitera à part si besoin) ; la réécriture des pages conservées au-delà des renvois cassés ; le contenu des autres sous-agents ; la refonte du menu au-delà des entrées supprimées, renommées, fusionnées ou déplacées par le tableau (SD5).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `plugins/atelier/lib/agent-settings.mjs` : `planner` dans `AGENT_DEFAULTS` (`opus` / `high`), sans reste d'argument.
- `plugins/atelier/.claude-plugin/plugin.json` : options `planner_model` et `planner_effort`, au format des autres (`recommandé (…)` en tête). Version mineure suivante au moment de la fusion (FEAT-47 vise aussi 0.16.0 : le second à fusionner prend la suivante).
- `plugins/atelier/agents/planner.md` : nouvel agent, en-tête `model: opus`, `effort: high`, `tools: Read, Grep, Glob`.
- `plugins/atelier/skills/plan/SKILL.md` : `argument-hint`, appel `atelier agent-settings planner …` comme dans `sign`, lancement du sous-agent, relance, retrait de la recommandation du mode plan.
- Site : `agent/modes.md` (le fichier garde son nom, lu par des tests figés ; seul son titre change), `reference/commandes.md`, `reference/configuration.md`, `cycle/conception.md`, pages du ménage, `.vitepress/config.mjs` (menu), liens internes (le build VitePress échoue sur un lien mort).
- Tests figés touchés : `agent-settings.test.mjs` exige `opusplan` dans `modes.md` (FEAT-27 AC-14) et ne connaît que quatre sous-agents dans sa constante `DEFAULTS`. La ligne `opusplan` se modifie pendant l'écriture des tests de la tranche qui touche `modes.md` (réouverture par `/atelier:write-tests` si ce n'est pas la tranche 1). Le planner s'ajoute par des lignes nouvelles, dans des tests étiquetés `[FEAT-49 AC-x]` (SD7).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné aucune option ni argument, quand on résout les réglages de `planner`, alors on obtient `opus` / `high`, source « recommandé » ; avec un argument (`sonnet medium`) ou une option, la résolution suit le même ordre que pour les autres sous-agents, et un mot d'argument qui n'est ni un modèle ni un effort est signalé comme ignoré.
- [ ] AC-2 : Étant donné le manifeste du plugin, quand on le lit, alors il déclare `planner_model` et `planner_effort`, facultatives, `recommandé (opus)` et `recommandé (high)` par défaut et en tête de leur liste fermée.
- [ ] AC-3 : Étant donné `agents/planner.md`, quand on lit son en-tête, alors `name: planner`, `model: opus`, `effort: high`, et ses outils sont exactement Read, Grep, Glob.
- [ ] AC-4 : Étant donné `skills/plan/SKILL.md`, quand on le lit, alors son `argument-hint` mentionne le modèle et l'effort, il lance `atelier agent-settings planner` avec les options `planner_model` / `planner_effort` et `$ARGUMENTS`, avec les mêmes consignes que `sign` (garde contre les apostrophes, échec de la commande, annonce du modèle et de l'effort et de leur source, passage de `model` et `effort` au sous-agent, arrêt si le modèle n'est pas disponible pour l'organisation) (SD3), il lance le sous-agent `atelier:planner` en lui passant le `plan.md` existant et la tranche en cours s'il y en a (SD1), il décrit la relance (remarque, proposition précédente, choix tranchés) (SD2), et il ne recommande plus le mode plan.
- [ ] AC-5 : Étant donné le site, quand on lit `agent/modes.md`, `reference/commandes.md`, `reference/configuration.md` et `cycle/conception.md`, alors `planner` figure dans le tableau des valeurs recommandées (`opus`, `high`), dans le tableau des sous-agents, ses deux options sont listées, la ligne `/atelier:plan` mentionne modèle et effort, `opusplan` n'apparaît plus, et `cycle/conception.md` cite `planner` sans plus recommander le mode plan (SD4).
- [ ] AC-6 : Étant donné le tableau du ménage (§2), quand on parcourt le site, alors les pages supprimées n'existent plus et ne figurent plus au menu, les pages fusionnées ou déplacées sont à leur nouvelle place dans l'ordre prévu, et les sections retirées n'apparaissent plus. Vérifié en revue, contre le tableau.
- [ ] AC-7 : Étant donné le site après ménage, quand on lance `npm run build` dans `site/`, alors il réussit (aucun lien mort). Vérifié en revue, par la sortie de la commande.
- [ ] AC-8 : Étant donné la PR du chantier, quand elle est prête à fusionner, alors la `version` de `plugin.json` est la version mineure suivant celle de la branche par défaut à ce moment. Vérifié en revue (SD9).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le planner est en lecture seule (aucun outil d'écriture ni shell) ; les valeurs d'argument et d'option passent par la même commande `agent-settings` que les autres sous-agents, avec la même garde contre les apostrophes.
- Performance : un appel de sous-agent Opus de plus par conception, relancé seulement sur une remise en cause de l'approche ou du découpage ; réglable par argument ou option.
- Accessibilité : N/A, aucune interface nouvelle (texte de commande et pages Markdown).
- Données personnelles : N/A, aucune donnée nouvelle lue ou écrite.
- Compatibilité : une option `planner_*` absente chez un utilisateur suit la valeur recommandée ; un lien externe vers une page supprimée du site renverra une 404 (accepté : pas de redirection).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
