---
id: FEAT-122
type: FEAT
title: Rendre le titre de session à atelier par /rename auto
status: done
branch: claude/rename-auto-179743349123584
created_at: 2026-12-16
signed_by: Opack
signed_at: 2026-12-16
rel_origin: FEAT-107
spec_reviewed_at: 2026-12-16
adrs_reviewed: 0051
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: dd65ceea0986011868e93fc8211dadff5f31e944
last_slice: 2
reviewed_commit: 9c98cb1dad695d63fb37ed841f1e227bd8737e27
done_at: 2026-12-17
---

# FEAT-122 Rendre le titre de session à atelier par /rename auto

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Depuis FEAT-107, un titre donné à la main après la première prise en main (`/rename`, ou un renommage dans l'app, protégé de même d'après FIX-121) n'est plus jamais remplacé : le hook `hook-title` se tait dès que le titre courant diffère du dernier titre qu'il a écrit (`shouldWriteTitle`, `lib/title.mjs`). Rien de praticable ne permet ensuite de rendre la main à atelier (un `/rename` vers le dernier titre écrit par atelier la rendrait, mais ce titre n'est visible que dans `.atelier/session-titles.json`) : le titre reste figé jusqu'à la fin de la session, même quand le chantier ou l'étape changent.

Le seul moyen actuel, supprimer `.atelier/session-titles.json`, touche toutes les sessions et ne se fait pas depuis la conversation. Un `/rename` vide est impossible : l'app ouvre une fenêtre de saisie qui refuse un champ vide (essai de l'utilisateur, 2026-12-16). En session cloud, `/rename` est par ailleurs le seul chemin qui atteint le titre affiché par les apps (FIX-121) : c'est donc le geste naturel pour reprendre la main.

Sans rien faire : un `/rename` ponctuel (le temps d'une démo, d'un partage) coûte le titre automatique pour toute la session.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

Le titre `auto` est un mot réservé : `/rename auto` (ou un renommage en `auto` dans l'app) rend le titre à atelier. Au prompt suivant, le hook traite la session comme à sa première prise en main : il écrit le titre attendu, puis le suit de nouveau (changement de chantier ou d'étape), jusqu'au prochain titre donné à la main, de nouveau protégé.

- Le mot se reconnaît sans tenir compte de la casse ni des espaces autour (`Auto`, ` AUTO `). Il est fixe, le même dans toutes les langues (ADR 0051 proposé, SD2).
- Un titre courant égal au dernier titre écrit par atelier reste jugé comme aujourd'hui, même s'il vaut `auto` (titre attendu lui-même `auto`) : le hook ne le réécrit pas en boucle (SD1).
- Sans titre attendu (aucun chantier actif), le hook ne rend rien, comme aujourd'hui ; la session garde le titre `auto` et atelier écrit le sien au premier prompt où un chantier est actif.
- En session cloud, le hook rend ses deux canaux (FIX-121) comme pour toute écriture.
- Une session ne peut plus s'appeler `auto` : accepté.

Hors périmètre :
- Les fils de Projet de claude.ai : atelier n'y pose jamais de titre (`additionalContext` seul) et ne protège rien ; rien ne change.
- Un mot réglable ou traduit : le mot est fixe, `auto`, le même dans toutes les langues.
- Une commande d'atelier pour rendre la main (`atelier title --resume` ou autre) : écartée, le hook seul connaît la session.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `plugins/atelier/lib/title.mjs` : `shouldWriteTitle` reconnaît le titre courant `auto` seulement après le test « titre encore celui d'atelier » (SD1) ; le mot réservé est une constante de ce module.
- Tests : `plugins/atelier/test/title.test.mjs` est à 391 lignes, à scinder au prochain ajout (FEAT-107/F3, faute d'accord à corriger dans le nom d'un test de `isOff` à cette occasion) ; un test de bout en bout du hook (`title-hook.test.mjs` ou `title-hook-cloud.test.mjs`).
- Site : `site/reference/configuration.md` (section « Titre de session ») et `site/reference/limites.md` (« Le titre de session ») : le mot réservé, et la version de Claude Code avec laquelle le geste est éprouvé.
- ADR 0031 (format du titre, contrat stable) : non touché, le format ne change pas. ADR 0051 (proposé) : le mot `auto` est un contrat stable. ADR 0033 : le hook se teste de bout en bout. ADR 0008 : le plugin actif est celui de `main`, l'essai d'AC-8 lance le hook de la branche à la main.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné une session hors Projet où atelier a déjà écrit un titre, puis un titre donné à la main, quand le titre courant devient `auto` et que le hook s'exécute avec un titre attendu, alors il rend `sessionTitle` égal au titre attendu et retient ce titre comme le dernier écrit.
- [ ] AC-2 : Étant donné le titre courant `Auto`, ` AUTO ` ou `auto` suivi d'espaces, quand le hook s'exécute, alors il se comporte comme pour `auto` ; étant donné un titre qui contient `auto` sans s'y réduire (`auto-export`, `mode auto`), alors il reste protégé ; étant donné un dernier titre écrit `auto` (titre attendu `auto`), le titre courant `auto` et un titre attendu inchangé, alors il ne rend rien (SD1).
- [ ] AC-3 : Étant donné une session rendue à atelier par `auto` puis renommée à la main, quand le hook s'exécute, alors il ne rend rien : le nouveau titre est protégé comme tout titre donné à la main.
- [ ] AC-4 : Étant donné le titre courant `auto` et aucun titre attendu (aucun chantier actif), quand le hook s'exécute, alors il ne rend rien et ne change pas le dernier titre retenu ; quand un chantier devient actif, alors le hook écrit son titre au prompt suivant.
- [ ] AC-5 : Étant donné une session cloud (`CLAUDE_CODE_REMOTE=true`) au titre courant `auto`, quand le hook s'exécute avec un titre attendu, alors il rend `sessionTitle` et l'`additionalContext` du cloud avec ce titre.
- [ ] AC-6 : Étant donné une session de Projet (`CLAUDE_CODE_ENTRYPOINT=remote_projects`) au titre courant `auto`, quand le hook s'exécute, alors il ne rend rien si le titre attendu est déjà le dernier injecté, et sinon la phrase de Projet en `additionalContext` ; jamais de `sessionTitle` (SD4).
- [ ] AC-7 : Étant donné le site, alors la section « Titre de session » de la page de configuration et la page des limites décrivent, en vouvoyant le lecteur, `/rename auto` (casse et espaces ignorés, titre repris au prompt suivant, session qui ne peut plus s'appeler `auto`) et donnent la version de Claude Code avec laquelle le geste est éprouvé (AC-8, SD3). Vérifié par relecture à la revue.
- [ ] AC-8 : Étant donné une session cloud, avant la fusion, quand on fait `/rename auto` puis qu'on lance à la main le hook de la branche avec le titre courant reçu, alors ce titre vaut `auto` (casse et forme conservées) et le hook rend le titre attendu ; l'agent l'applique et le titre d'atelier apparaît dans l'app. Vérifié par un essai réel noté dans `decisions.md` avec la version de Claude Code (SD3).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, le titre courant vient de Claude Code et n'est comparé qu'à une constante.
- Performance : N/A, une comparaison de plus dans un hook déjà sous son budget (FEAT-107, 300 ms).
- Accessibilité : N/A, pas d'interface propre à atelier ; le geste est une commande texte.
- Données personnelles : N/A, aucune donnée nouvelle retenue.
- Compatibilité : comportement inchangé pour tout titre autre que `auto` ; `.atelier/session-titles.json` garde son format.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-16 : tests rouverts (gel quitté : 8f5688d) : RD1 de la revue 1 : retirer l import devenu inutile de title.test.mjs après la scission
- 2026-12-16 : tests regelés : 2594dc8
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
