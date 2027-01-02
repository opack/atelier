---
id: FIX-121
type: FIX
title: Titre de session appliqué en session cloud
status: done
branch: claude/kind-clarke-mukbzb
created_at: 2026-12-15
source: https://github.com/anthropics/claude-code/issues/104473
rel_origin: FEAT-107
signed_by: Opack
signed_at: 2026-12-15
spec_reviewed_at: 2026-12-15
tests_reviewed_at: 2026-12-15
tests_commit: 27c3a1f
slice: 1
overfit_checked_at: 2026-12-15
reviewed_commit: dcb7b03522daffa5c73f89236e90601fbacfa894
done_at: 2026-12-16
---

# FIX-121 Titre de session appliqué en session cloud

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : dans une session cloud (lancée depuis Claude Code Desktop, conteneur Anthropic), le titre calculé par le hook `hook-title` (FEAT-107) n'apparaît jamais dans la liste des sessions de Desktop, du web ou du mobile. Le hook s'exécute et rend `sessionTitle`, Claude Code l'applique en local, mais le titre de la session côté serveur, celui qu'affichent les apps, reste le titre généré.
- Attendu : le titre d'atelier s'affiche comme hors cloud, et suit le chantier ; un titre donné par `/rename` reste protégé (SD1 : un renommage fait dans l'interface de l'app ne l'est que s'il parvient au hook, à observer par AC-7).
- Impact : tout usage d'atelier en session cloud, le mode de travail principal sur ce dépôt ; FEAT-107 n'y a jamais fonctionné.
- Source : bug de Claude Code, anthropics/claude-code#104473 (le `sessionTitle` d'un hook ignoré en Remote Control), commenté le 2026-12-15 avec la reproduction en session cloud. Claude Code 2.1.348.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->

Reproduit le 2026-12-15 dans une session cloud (Claude Code 2.1.348, `CLAUDE_CODE_ENTRYPOINT=remote_desktop`, `CLAUDE_CODE_REMOTE=true`, plugin 0.36.0) :
1. `atelier use EPIC-14` (sans commit) : `atelier title` rend `EPIC-14 bilan · Travailler avec atelier sur n'importe quel dépôt`.
2. Un prompt : le hook écrit ce titre dans `.atelier/session-titles.json`, et le transcript local reçoit `{"type":"custom-title","customTitle":"EPIC-14 bilan · …"}`. Le titre de la session côté serveur (outil `get_session`) reste le titre généré.
3. `/rename test` : le transcript reçoit la même sorte d'entrée (`"customTitle":"test"`), et le titre côté serveur devient `test` aussitôt.

Même constat dans une seconde session cloud qui menait FEAT-119 (hook exécuté, 134 ms, titre inchangé). Non reproductible hors cloud : le titre du hook s'y affiche (sondes de FEAT-107). La correction se prouve par un essai réel en session cloud (AC-7).

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->

Claude Code ne pousse le titre vers la session côté serveur que sur le chemin de la commande `/rename`, pas quand un hook le pose, alors que les deux écrivent la même entrée `custom-title` en local (preuve : étapes 2 et 3 de la reproduction). Confiance forte sur le constat, moyenne sur le point exact du code de Claude Code, qu'on ne voit pas. Le défaut n'est pas dans atelier : `titleHookAnswer` (`lib/title.mjs`) rend le bon `sessionTitle`.

Un hook ne peut ni lancer `/rename`, ni appeler l'API des sessions (il n'a pas le jeton de la session : à confirmer au plan par la liste des variables du conteneur, noté dans `decisions.md`). L'agent, lui, dispose en session cloud d'outils qui lisent et changent le titre de la session côté serveur (`get_session`, `set_session_title`).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->

Contournement du symptôme, la cause étant dans Claude Code : en session cloud, le hook demande aussi à l'agent de reporter le titre côté serveur.

- **Détection** : `CLAUDE_CODE_REMOTE` vaut exactement `true` et `CLAUDE_CODE_ENTRYPOINT` ne vaut pas `remote_projects` (un fil de Projet garde son comportement de FEAT-107). Sans cette variable, le hook garde le comportement de FEAT-107, rien ne casse. Statut de la variable (SD5) : la documentation « Claude Code on the web » la citerait pour les hooks en environnement distant ; à vérifier au plan, source notée dans `decisions.md`. Documentée, elle se nomme sur le site ; sinon elle ne s'y nomme pas.
- **Quand** : exactement quand le hook rend un `sessionTitle` (règles de FEAT-107 inchangées : première prise en main, puis titre courant vide ou égal au dernier titre écrit par atelier, et titre attendu qui change). Le titre courant que reçoit le hook (`session_title`) est le titre local, que `/rename` met à jour : un titre donné par `/rename` reste donc protégé par le hook lui-même, sans dépendre du jugement de l'agent.
- **Quoi** : le hook rend, dans la même sortie, `sessionTitle` (gardé : il redeviendra suffisant le jour où Claude Code poussera ce titre) et un `additionalContext`, phrase fixe qui présente le titre comme une donnée, entre guillemets, et demande un seul appel d'outil, sans bruit dans la réponse (SD7) : « Titre de cette session selon atelier : « <titre> ». Applique-le avec l'outil qui renomme la session, s'il y en a un, sans le mentionner dans ta réponse. » Ce doublon de canaux revient sur la décision « un seul canal par session » de FEAT-107 : la raison est dans `decisions.md` (SD6).
- **Après la correction de Claude Code** : le titre côté serveur vaut déjà le titre attendu, l'agent n'a rien à faire ; le contournement devient inerte mais reste là (une ligne de contexte par changement de titre). Son retrait est délibéré : une suite du bilan, à traiter quand anthropics/claude-code#104473 sera corrigé pour les sessions cloud.

- **Tests** (SD3) : les tests ne tiennent jamais `CLAUDE_CODE_REMOTE` de la machine qui les lance (une session cloud la pose) ; l'utilitaire de test du hook la retire, sauf valeur donnée par le test.

Fichiers touchés : `lib/title.mjs` (décision du hook, phrase fixe), `lib/cli/title-hook.mjs` (lecture de `CLAUDE_CODE_REMOTE`), tests du hook (`title.test.mjs` et `title-hook.test.mjs` dépasseront 400 lignes : scission à prévoir au plan), `site/reference/limites.md`, et `site/reference/configuration.md` pour son seul renvoi aux limites, qui cite aussi la session cloud (RD3). Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné `CLAUDE_CODE_REMOTE=true`, `CLAUDE_CODE_ENTRYPOINT=remote_desktop`, un chantier actif et une session où atelier n'a encore rien écrit, quand le hook s'exécute, alors il rend `hookSpecificOutput.sessionTitle` égal au titre attendu et `hookSpecificOutput.additionalContext` égal à la phrase fixe du §4 avec ce titre.
- [ ] AC-2 : Étant donné le même environnement et une session dont le titre courant est le dernier titre écrit par atelier, quand le hook s'exécute avec un titre attendu inchangé, alors il ne rend rien ; quand le titre attendu change, alors il rend de nouveau `sessionTitle` et `additionalContext` avec le nouveau titre.
- [ ] AC-3 : Étant donné le même environnement et une session où atelier a déjà écrit un titre et dont le titre courant en diffère (titre donné par `/rename`), quand le hook s'exécute, alors il ne rend ni `sessionTitle` ni `additionalContext`.
- [ ] AC-4 : Étant donné `CLAUDE_CODE_REMOTE` absent, vide ou d'une autre valeur que `true` (`1`, `TRUE`), quand le hook s'exécute, alors il suit le comportement de FEAT-107 hors Projet : `sessionTitle` seul, jamais d'`additionalContext`. Les tests de FEAT-107 passent, que la machine qui les lance pose `CLAUDE_CODE_REMOTE` ou non (SD3).
- [ ] AC-5 : Étant donné `CLAUDE_CODE_ENTRYPOINT=remote_projects`, avec ou sans `CLAUDE_CODE_REMOTE=true`, quand le hook s'exécute, alors il suit le comportement de FEAT-107 en session de Projet : la phrase de Projet en `additionalContext`, jamais de `sessionTitle`.
- [ ] AC-6 : Étant donné le site, alors la page des limites décrit, en vouvoyant le lecteur, le cas des sessions cloud : titre reporté par l'agent ; `/rename` protégé ; un renommage fait dans l'interface de l'app, selon l'observation d'AC-7 (protégé, ou remplacé au prochain changement de titre) ; un titre que l'agent n'applique pas, non redemandé avant le prochain changement (SD4) ; une session reprise dans un conteneur neuf, qui perd le dernier titre écrit, si bien qu'un `/rename` y est remplacé à la première prise en main (SD4, à confirmer par une sonde notée dans `decisions.md`) ; le repli sur le seul `sessionTitle` si le signal disparaît ; la variable nommée seulement si elle est documentée (SD5). La mention de la version éprouvée dit que l'essai de 2.1.347 était hors cloud, et donne la version éprouvée en cloud par AC-7. Vérifié par relecture à la revue et `npm run build` dans `site/`.
- [ ] AC-7 : Étant donné cette session cloud lancée depuis Desktop, avant la fusion, quand on lance à la main le hook de la branche puis qu'on applique son titre avec l'outil qui renomme la session, alors le titre d'atelier apparaît dans la liste des sessions de l'app et le titre local reste celui du hook ; quand on renomme la session dans l'app, alors ce titre parvient au hook (`session_title`) et le hook se tait (SD1) ; quand la session reprend, alors le dernier titre écrit est conservé (SD4). Vérifié par un essai réel noté dans `decisions.md` et le bilan, avec la version de Claude Code. L'enchaînement complet avec le plugin publié (premier prompt, changement d'étape sans `/rename`, `/rename` gardé, SD2) est une suite du bilan, faite après la fusion (ADR 0008).

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->

Hors périmètre :
- Remote Control lancé sur la machine de l'utilisateur (cas d'origine de #104473) : rien ne dit qu'il pose `CLAUDE_CODE_REMOTE`, ni que son agent ait un outil de renommage. À sonder sur un poste et à noter dans `decisions.md` ; un FIX distinct si besoin.
- Un titre renommé dans l'interface de l'app, sans `/rename` : s'il ne parvient pas au hook (observation d'AC-7), il n'est pas protégé ; limite documentée (AC-6). Écarté (SD1) : faire comparer par l'agent le titre côté serveur au dernier titre d'atelier, qui protégerait ce cas mais ne rattraperait jamais un titre manqué une fois ; à rouvrir si l'observation montre que ce renommage est courant et non protégé.
- La correction elle-même, dans Claude Code (#104473).
- Le message de format invalide qui renvoie à `/plugin configure atelier`, absent des sessions cloud (FEAT-107/F2).

Contournement temporaire : son retrait se trace par une suite du bilan liée à #104473.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-16 : AC-7 scindé : l'essai fait avant la fusion (canal de l'agent vers le serveur, renommage dans l'app, reprise de session) reste dans le chantier, noté dans `decisions.md` ; l'enchaînement complet avec le plugin publié (premier prompt, changement d'étape, `/rename` gardé) devient une suite du bilan, faisable seulement après la fusion, le plugin actif sur ce dépôt étant celui de `main` (ADR 0008) ; RB1 de la revue 1. `site/reference/configuration.md` entre dans le périmètre : son renvoi aux limites cite aussi la session cloud ; RD3 de la revue 1.
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
