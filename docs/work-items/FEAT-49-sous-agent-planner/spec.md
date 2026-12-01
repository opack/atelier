---
id: FEAT-49
type: FEAT
title: Sous-agent planner et site recentré sur la méthode
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: feat/FEAT-49-sous-agent-planner
created_at: 2026-12-01
signed_by:
signed_at:
---

# FEAT-49 Sous-agent planner et site recentré sur la méthode

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

`/atelier:plan` est l'étape où une erreur coûte le plus cher (une mauvaise approche ou un mauvais découpage se paie sur toutes les tranches), et c'est la seule étape de conception qui tourne avec le modèle de la session, quel qu'il soit : sa commande n'a ni sous-agent ni `model` dans son en-tête. La seule parade est une suggestion du site (`opusplan` dans `site/agent/modes.md`), que rien n'applique. Les autres étapes coûteuses (relecture de spec, implémentation, surapprentissage, revue) ont chacune un sous-agent dont atelier règle le modèle et l'effort (FEAT-27).

Par ailleurs, le site mêle à la méthode des conseils généraux sur le travail avec un agent (choix des modes de permission, mode « tout automatique », worktrees, rédaction du `CLAUDE.md`, mémoire, adoption en équipe, cadre contractuel chez un client, indicateurs…). Ces pages ne décrivent ni une étape, ni une règle, ni un outil d'atelier : elles diluent la méthode et vieillissent avec Claude Code plutôt qu'avec atelier.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

### Sous-agent `planner`

- Un sous-agent `planner`, en lecture seule (Read, Grep, Glob), conçoit le chantier à partir de sa spec signée, de son journal de décisions et du code : approche (options et recommandation s'il y a un vrai choix), fichiers et couches touchés, tranches avec leurs AC et leur décision TDD proposée, risques et zones à relire ligne à ligne, manques de la spec. Pour un EPIC : le découpage en lots (type, ordre, dépendances, AC globaux couverts). Il ne voit pas la conversation, n'écrit rien et ne décide rien.
- `/atelier:plan` le lance, présente sa proposition, garde le dialogue avec l'utilisateur et écrit `plan.md` après validation, comme aujourd'hui. Quand une remarque de l'utilisateur remet en cause l'approche ou le découpage, la commande relance le planner avec la remarque et la proposition précédente ; une retouche de forme se fait sans relance.
- Modèle et effort du planner : même résolution que les autres sous-agents (argument de la commande > option `planner_model` / `planner_effort` > valeur recommandée), valeurs recommandées `opus` / `high`, annoncées avant le lancement (« planner : opus / high (recommandé) »). `/atelier:plan` accepte donc `[modèle] [effort]` en argument.
- `/atelier:plan` ne recommande plus le mode plan à la session : la conception est faite par le sous-agent, et la session doit pouvoir écrire `plan.md`.

### Site

- Le planner est documenté partout où les sous-agents le sont (modèles et effort, commandes, configuration, étape de conception). La suggestion `opusplan` disparaît.
- Le site ne garde que ce qui relève directement de la méthode atelier : ses principes, son cycle, ses documents, ses commandes, ses garde-fous et leurs limites, son installation. Traitement proposé, page par page (à valider avant signature, voir §4) :

| Page | Traitement |
|---|---|
| `agent/modes.md` | Retirer « Le tableau de choix », « La règle » et « Le mode « tout automatique » ». La page devient « Modèle et effort des sous-agents » (tableau des valeurs recommandées, résolution, annonce). |
| `agent/sessions.md` | Retirer « Les worktrees ». Garder « Une session = un chantier » (les documents portent la mémoire, rappel au démarrage). |
| `agent/responsabilites.md` | Retirer « Préserver vos compétences ». Garder les décisions humaines par étape, les zones critiques et « savoir expliquer chaque ligne ». |
| `agent/revue.md` | Inchangée (checklist appliquée par `reviewer`). |
| `projet/claude-md.md` | Supprimer la page. La section `Process (atelier)` ajoutée par `/atelier:init` reste décrite dans l'installation et les templates. |
| `projet/contexte.md` | Supprimer la page. Les ADR sont déjà décrits dans `fondations/trace.md`. |
| `projet/gouvernance.md` | Supprimer la page, et le principe 4 « Deux niveaux de gouvernance » (atelier ne l'outille pas). Les principes passent à huit. |
| `equipe/entreprise.md`, `equipe/mesure.md`, `equipe/equipe.md` | Supprimer la section Équipe. « À qui s'adresse atelier ? » (`guide/pourquoi.md`) dit déjà qu'il tient en petite équipe. Le principe 8 « Mesurer les contrôles, pas le volume » est retiré avec `mesure.md`. |
| Autres pages | Retirer les phrases et liens qui renvoient aux pages ou sections supprimées, sans autre réécriture. |

Hors périmètre : `README.md` (sa section méthode se traitera à part si besoin) ; la réécriture des pages conservées au-delà des renvois cassés ; le contenu des autres sous-agents ; la refonte du menu au-delà des entrées supprimées.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `plugins/atelier/lib/agent-settings.mjs` : `planner` dans `AGENT_DEFAULTS` (`opus` / `high`), sans reste d'argument.
- `plugins/atelier/.claude-plugin/plugin.json` : options `planner_model` et `planner_effort`, au format des autres (`recommandé (…)` en tête). Version mineure suivante au moment de la fusion (FEAT-47 vise aussi 0.16.0 : le second à fusionner prend la suivante).
- `plugins/atelier/agents/planner.md` : nouvel agent, en-tête `model: opus`, `effort: high`, `tools: Read, Grep, Glob`.
- `plugins/atelier/skills/plan/SKILL.md` : `argument-hint`, appel `atelier agent-settings planner …` comme dans `sign`, lancement du sous-agent, relance, retrait de la recommandation du mode plan.
- Site : `agent/modes.md`, `reference/commandes.md`, `reference/configuration.md`, `cycle/conception.md`, pages du ménage, `.vitepress/config.mjs` (menu), liens internes (le build VitePress échoue sur un lien mort).
- Tests figés touchés : `agent-settings.test.mjs` exige `opusplan` dans `modes.md` (FEAT-27 AC-14) et ne connaît que quatre sous-agents dans sa constante `DEFAULTS`. La ligne `opusplan` est à rouvrir par `/atelier:write-tests` ; le planner s'ajoute par des lignes nouvelles.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Q1 : le tableau du ménage (§2) est-il le bon ? En particulier, la suppression des principes 4 et 8 et de toute la section Équipe.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné aucune option ni argument, quand on résout les réglages de `planner`, alors on obtient `opus` / `high`, source « recommandé » ; avec un argument (`sonnet medium`) ou une option, la résolution suit le même ordre que pour les autres sous-agents, et un mot d'argument qui n'est ni un modèle ni un effort est signalé comme ignoré.
- [ ] AC-2 : Étant donné le manifeste du plugin, quand on le lit, alors il déclare `planner_model` et `planner_effort`, facultatives, `recommandé (opus)` et `recommandé (high)` par défaut et en tête de leur liste fermée.
- [ ] AC-3 : Étant donné `agents/planner.md`, quand on lit son en-tête, alors `name: planner`, `model: opus`, `effort: high`, et ses outils sont exactement Read, Grep, Glob.
- [ ] AC-4 : Étant donné `skills/plan/SKILL.md`, quand on le lit, alors son `argument-hint` mentionne le modèle et l'effort, il lance `atelier agent-settings planner` avec les options `planner_model` / `planner_effort` et `$ARGUMENTS`, il lance le sous-agent `atelier:planner`, et il ne recommande plus le mode plan.
- [ ] AC-5 : Étant donné le site, quand on lit `agent/modes.md`, `reference/commandes.md` et `reference/configuration.md`, alors `planner` figure dans le tableau des valeurs recommandées (`opus`, `high`), dans le tableau des sous-agents, ses deux options sont listées, la ligne `/atelier:plan` mentionne modèle et effort, et `opusplan` n'apparaît plus.
- [ ] AC-6 : Étant donné le tableau du ménage validé (§2), quand on parcourt le site, alors les pages supprimées n'existent plus, ne figurent plus au menu, et les sections retirées n'apparaissent plus dans les pages conservées. Vérifié en revue, contre le tableau.
- [ ] AC-7 : Étant donné le site après ménage, quand on lance `npm run build` dans `site/`, alors il réussit (aucun lien mort). Vérifié en revue, par la sortie de la commande.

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
