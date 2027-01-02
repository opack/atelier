---
id: FIX-104
type: FIX
title: Signataire juste en session cloud
status: done
branch: fix/FIX-104-signataire-session-cloud
created_at: 2026-12-08
source: TEC-51/F6, TEC-95/F11
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-61
rel_origin: TEC-51/F6, TEC-95/F11, FEAT-79/F3, FEAT-107/F5, FIX-118/F1
spec_reviewed_at: 2026-12-23
slice_tdd: 
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 6e697037cb4718feca8eb724af560a38dfa315cc
adrs_reviewed: 0065
last_slice: 4
reviewed_commit: 397e8ddb623af292442e6f3b15a85b92ec9d763f
done_at: 2026-12-23
---

# FIX-104 Signataire juste en session cloud

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : en session cloud, `atelier sign` écrit dans `signed_by`, et `atelier adr accept` ou `reject` dans la trace de `decisions.md`, le nom de l'agent (« Claude »), corrigé ensuite à la main. Le « Validé par » du bilan, lui, est rempli par l'agent sans source. Le nom retenu est « Opack » ; les bilans clos jusqu'au 2026-12-16 portent aussi « Didier » (44) ou « Didier (Opack) » (6), laissés tels quels.
- Attendu : ces trois traces portent le nom de la personne qui a décidé, le même partout, sans édition à la main (ADR 0003 et 0013, AC-5 d'EPIC-61).
- Impact : la preuve qu'une décision humaine a été prise est fausse dans chaque spec signée et chaque ADR accepté en cloud, sauf correction à la main. Sur `main`, 1 spec et 11 traces d'ADR disent encore « Claude ».
- Source : suites TEC-51/F6, TEC-95/F11, FEAT-79/F3, FEAT-107/F5 et FIX-118/F1, toutes sur ce défaut (SD2) ; revu dans FEAT-119 (RD13).

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit le 2026-12-23 dans une session Claude Code cloud (`CLAUDE_CODE_REMOTE=true`), sur le code de `main` (0.41.0) :
1. `git config --show-origin user.name` rend `file:/root/.gitconfig  Claude`.
2. `gitUserName('.')` (`lib/cli/common.mjs`), que `sign` et `adr accept` appellent, rend `Claude`.

Reproductible partout, donc par un test, avec un dépôt dont `user.name` vaut `Claude`. Autre défaut de la même fonction : sans `user.name`, elle rend « inconnu », et la spec est signée par « inconnu ».

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance : forte. `gitUserName` lit `git config user.name`, qui dit qui écrit les commits, pas qui prend la décision. En local les deux se confondent ; en cloud, le conteneur configure git au nom de l'agent. Les deux seuls appels sont `commandSign` (`lib/cli/spec.mjs`) et `writeTrace` (`lib/cli/adr.mjs`).

Pour « Validé par », la cause est différente : `/atelier:close` demande d'écrire « son nom » sans dire d'où il vient.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
On corrige la cause : le nom de l'humain qui décide ne vient plus de git. Décisions prises avec l'utilisateur le 2026-12-23 (`decisions.md`, ADR 0065 proposé).

**Source.** Le nom est la valeur d'`ATELIER_USER`, lue par la CLI dans cet ordre, en local comme en cloud :
1. `env.ATELIER_USER` des réglages de l'utilisateur : `~/.claude/settings.json`, ou `settings.json` sous `CLAUDE_CONFIG_DIR` si elle est définie ;
2. la variable d'environnement `ATELIER_USER` du processus, qui sert surtout en cloud.

La CLI relit le fichier parce qu'une commande ne peut pas changer l'environnement de la session déjà ouverte : un nom réglé pendant la session vaut ainsi tout de suite, et l'emporte sur l'ancien. Aucun repli sur `git config user.name` ni sur « inconnu ». Une valeur vide ou faite d'espaces compte comme absente ; les espaces autour du nom sont retirés. Un fichier de réglages absent ou illisible compte comme un fichier sans nom : la lecture passe à la variable, et `atelier status` n'échoue jamais pour cette raison (SD3).

**Refus.** Sans nom, `atelier sign`, `atelier adr accept` (avec `--check` aussi), `atelier adr reject`, `atelier close-check` et `atelier set-status done` (SB2) sortent en erreur sans rien écrire. Le message dit de lancer `/atelier:set-user`, puis de relancer la commande.

**Réglage : `atelier set-user <nom>`.** La commande écrit `env.ATELIER_USER` dans les réglages de l'utilisateur (fichier créé s'il manque) sans toucher aux autres réglages. Elle refuse un nom vide, plus d'un argument (un nom en plusieurs mots se met entre guillemets : jamais de nom tronqué, SD4), et un fichier de réglages qui n'est pas un JSON valide, qu'elle nomme sans l'écraser. En session cloud (`CLAUDE_CODE_REMOTE` vaut `true`), elle affiche aussi la ligne `ATELIER_USER=<nom>` à ajouter aux variables de l'environnement cloud, sans quoi le nom est perdu avec le conteneur. Jamais d'écriture dans le `.claude/settings.json` du projet, qui est partagé.

**Skill `/atelier:set-user [nom]`.** Réservée à l'utilisateur (`disable-model-invocation: true`), comme `/atelier:sign` : l'agent ne choisit pas au nom de qui il signe. Avec un nom, elle lance la commande, le nom entre apostrophes (une apostrophe s'y écrit `'\''`), et relaie sa sortie. Sans nom, elle montre le nom actuel et demande le nouveau, sans rien proposer tiré de git (SD5).

**Autres skills.** Aucune ne demande ni n'enregistre le nom elle-même. `atelier status --json` rend `userName` : le nom, ou `null`.
- `/atelier:sign` et `/atelier:close` le lisent dès leurs vérifications ; s'il vaut `null`, elles renvoient à `/atelier:set-user` et s'arrêtent, avant la relecture critique ou la rédaction du bilan. La CLI refuse de toute façon : cet arrêt évite seulement du travail inutile.
- `/atelier:adr` est couverte par `--check`, qui précède déjà sa relecture ; le rejet, par le refus de la commande. Sur un refus dû au nom, elle renvoie à `/atelier:set-user` au lieu de faire corriger l'ADR (SD6).
- `/atelier:close` recopie `userName` dans « Validé par ».
- `/atelier:init` signale `/atelier:set-user` en une phrase, sans autre logique.

**Données existantes.** Les traces déjà commitées ne sont pas réparées : l'historique reste tel quel.

**Rupture.** Sans nom réglé, on ne peut plus signer : annonce au bilan et sur le site, version mineure (ADR 0037).

Fichiers touchés : `lib/cli/common.mjs` (`gitUserName` remplacée), `lib/cli/spec.mjs`, `lib/cli/adr.mjs`, `lib/cli/close.mjs`, la commande `status`, la nouvelle commande et `lib/cli.mjs`, `skills/set-user` (nouvelle), `skills/sign`, `skills/adr`, `skills/close`, `skills/init`, tests (isolés des réglages et de l'environnement de la machine), et sur le site `projet/installation.md`, `guide/demarrage-rapide.md`, `cycle/signature.md`, `cycle/cloture.md` (SD7), `reference/configuration.md`, `reference/commandes.md`, `reference/limites.md`.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné le nom `Ana` réglé et un dépôt dont `user.name` vaut `Claude`, quand on lance `atelier sign` sur une spec prête à signer, alors `signed_by` vaut `Ana`.
- [ ] AC-2 : Étant donné la même situation, quand on lance `atelier adr accept` puis, sur un autre ADR, `atelier adr reject`, alors les deux traces de `decisions.md` portent `Ana`, en projet comme en compagnon.
- [ ] AC-3 : Étant donné aucun nom réglé (absent, vide ou fait d'espaces, dans le fichier comme dans la variable) et un `user.name` renseigné, quand on lance `atelier sign`, `atelier adr accept`, `atelier adr accept --check`, `atelier adr reject`, `atelier close-check` ou `atelier set-status done`, alors la commande sort avec un code non nul et un message qui cite `/atelier:set-user`, et aucun fichier n'est modifié ni déplacé.
- [ ] AC-4 : Étant donné `env.ATELIER_USER` à `Ana` dans les réglages de l'utilisateur et la variable `ATELIER_USER` à `Bob`, quand on lance `atelier status --json`, alors `userName` vaut `Ana` ; avec la seule variable à `" Bob "`, il vaut `Bob` ; sans aucun des deux, il vaut `null` et la commande réussit ; avec un fichier de réglages au JSON invalide, elle réussit aussi et rend la variable, ou `null`.
- [ ] AC-5 : Étant donné des réglages de l'utilisateur qui contiennent d'autres clés, dont d'autres variables dans `env`, quand on lance `atelier set-user Ana`, alors seule `env.ATELIER_USER` change, et `atelier status --json`, lancé ensuite dans le même environnement, rend `Ana` ; sans fichier de réglages, il est créé. `CLAUDE_CONFIG_DIR` est respectée.
- [ ] AC-6 : Étant donné un nom vide, plus d'un argument, ou un fichier de réglages qui n'est pas un JSON valide, quand on lance `atelier set-user`, alors la commande sort en erreur et le fichier est inchangé.
- [ ] AC-7 : Étant donné `CLAUDE_CODE_REMOTE=true`, quand on lance `atelier set-user Ana`, alors la sortie donne la ligne `ATELIER_USER=Ana` à ajouter à l'environnement cloud ; hors cloud, elle ne la donne pas.
- [ ] AC-8 : Étant donné aucun nom réglé, quand on lance `/atelier:sign` ou `/atelier:close`, alors la skill renvoie à `/atelier:set-user` et s'arrête avant la relecture critique ou la rédaction du bilan ; avec un nom, `/atelier:close` l'écrit dans « Validé par » ; et sur un refus dû au nom, `/atelier:adr` renvoie à `/atelier:set-user` sans toucher à l'ADR. Vérifié en revue, puis par le bilan de FIX-104, clos avec le plugin de la branche (§6).
- [ ] AC-9 : Étant donné une session cloud sans nom réglé, quand l'utilisateur lance `/atelier:set-user` puis relance la commande refusée, alors elle aboutit à son nom sans relancer la session. Vérifié par un essai en cloud avec le plugin de la branche, consigné dans `decisions.md` ; que la skill est réservée à l'utilisateur et ne propose aucun nom tiré de git se vérifie en revue.
- [ ] AC-10 : Étant donné le site, quand on lit les pages citées au §4, alors elles décrivent `/atelier:set-user`, `atelier set-user`, l'ordre de lecture, le refus et la rupture, et aucune ne dit plus que le nom vient de `git config user.name`. Vérifié en revue.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
**Hors périmètre**
- Nommer le décideur de chaque amendement, validation de revue et entrée de `decisions.md` : aujourd'hui, seul `(Claude)` y distingue une décision de l'IA, et rien ne dit quel humain a pris les autres. Ce sera une FEAT à part, qui réutilisera ce nom : elle change des formats lus par le code (ADR 0037). Le marqueur `(Claude)` ne change pas ici.
- Prouver l'identité de celui qui décide : l'agent peut toujours lancer `atelier set-user` ou poser la variable lui-même. La trace atteste un engagement, pas une identité (ADR 0004 et 0013).
- L'auteur git des commits faits en cloud.

**Essai et clôture avec le plugin de la branche** (SD1) : les sessions du dépôt tournent sur le plugin de `main` (ADR 0008), qui n'a pas encore ce code. L'essai d'AC-9, l'acceptation de l'ADR 0065 et la clôture de FIX-104 se font dans une session cloud dont le script d'installation prend le plugin de la branche (`site/projet/installation.md`), sans `ATELIER_USER` dans l'environnement au départ.

**Contournement d'ici la livraison** : corriger à la main, après chaque signature, acceptation ou rejet d'un ADR en cloud, `signed_by` ou la trace de `decisions.md`.

**À faire à la livraison** : `/atelier:set-user` une fois sur chaque poste, et `ATELIER_USER` dans l'environnement cloud.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-23 : tests rouverts (gel quitté : c416c47) : OD1, cas oublié : set-user doit refuser un nom qui commence par un tiret (une option comme --help), AC-6
- 2026-12-23 : tests regelés : 6dd5f68
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
