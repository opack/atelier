---
id: FIX-104
type: FIX
title: Signataire juste en session cloud
status: draft
tdd: yes
supervision: full
branch: fix/FIX-104-signataire-session-cloud
created_at: 2026-12-08
source: TEC-51/F6, TEC-95/F11
signed_by:
signed_at:
rel_parent: EPIC-61
rel_origin: TEC-51/F6, TEC-95/F11
---

# FIX-104 Signataire juste en session cloud

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : en session cloud, `atelier sign` écrit dans `signed_by`, et `atelier adr accept` ou `reject` dans la trace de `decisions.md`, le nom de l'agent (« Claude »), corrigé ensuite à la main. Le « Validé par » du bilan, lui, est rempli par l'agent sans source : sur `main`, 44 bilans disent « Didier », 35 « Opack », 6 « Didier (Opack) ».
- Attendu : ces trois traces portent le nom de la personne qui a décidé, le même partout, sans édition à la main (ADR 0003 et 0013, AC-5 d'EPIC-61).
- Impact : la preuve qu'une décision humaine a été prise est fausse dans chaque spec signée et chaque ADR accepté en cloud, sauf correction à la main. Sur `main`, 1 spec et 11 traces d'ADR disent encore « Claude ».
- Source : suites TEC-51/F6 et TEC-95/F11 ; revu dans FIX-118/F1 et FEAT-119 (RD13).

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

**Source.** La variable d'environnement `ATELIER_USER`, et elle seule, en local comme en cloud. Aucun repli sur `git config user.name` ni sur « inconnu ». Une valeur vide ou faite d'espaces compte comme absente ; les espaces autour du nom sont retirés.

**Refus.** Sans ce nom, `atelier sign`, `atelier adr accept` (avec `--check` aussi) et `atelier adr reject` sortent en erreur sans rien écrire. Le message nomme `ATELIER_USER` et renvoie à `/atelier:init`.

**Lecture par les skills.** `atelier status --json` rend `userName` : le nom, ou `null`.
- `/atelier:sign` et `/atelier:close` le lisent dès leurs vérifications et s'arrêtent s'il vaut `null`, avant la relecture critique ou la rédaction du bilan. `/atelier:adr` est couvert par `--check`, qui précède déjà sa relecture.
- `/atelier:close` recopie `userName` dans « Validé par ».

**Réglage assisté par `/atelier:init`.** Quand `userName` vaut `null`, la skill demande le nom, dans les trois cas : nouvelle installation, projet déjà installé, variante compagnon.
- En local, elle propose `git config user.name` comme valeur, puis, après accord, ajoute `ATELIER_USER` à `env` de `~/.claude/settings.json` (sous `CLAUDE_CONFIG_DIR` si elle est définie), sans toucher aux autres réglages. Jamais dans le `.claude/settings.json` du projet, qui est partagé.
- En session cloud (`CLAUDE_CODE_REMOTE` vaut `true`), le dossier personnel ne persiste pas et `user.name` est celui de l'agent : elle ne propose pas ce nom, n'écrit rien, et donne la ligne à ajouter aux variables de l'environnement cloud.
- Dans les deux cas, elle dit de relancer la session.

`init` se lance une fois par projet, alors que le réglage est propre à chaque personne et à chaque poste : un collègue qui clone un projet déjà installé ne l'aura pas. C'est donc le refus des commandes, et non `init`, qui garantit qu'aucun nom faux n'est écrit.

**Données existantes.** Les traces déjà commitées ne sont pas réparées : l'historique reste tel quel.

**Rupture.** Un poste sans `ATELIER_USER` ne peut plus signer : annonce au bilan et sur le site, version mineure (ADR 0037).

Fichiers touchés : `lib/cli/common.mjs` (`gitUserName` remplacée), `lib/cli/spec.mjs`, `lib/cli/adr.mjs`, la commande `status`, `skills/init`, `skills/sign`, `skills/close`, tests, et sur le site `projet/installation.md`, `cycle/signature.md`, `reference/configuration.md`, `reference/commandes.md`, `reference/limites.md`.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné `ATELIER_USER=Ana` et un dépôt dont `user.name` vaut `Claude`, quand on lance `atelier sign` sur une spec prête à signer, alors `signed_by` vaut `Ana`.
- [ ] AC-2 : Étant donné la même situation, quand on lance `atelier adr accept` puis, sur un autre ADR, `atelier adr reject`, alors les deux traces de `decisions.md` portent `Ana`, en projet comme en compagnon.
- [ ] AC-3 : Étant donné `ATELIER_USER` absente, vide ou faite d'espaces, et un `user.name` renseigné, quand on lance `atelier sign`, `atelier adr accept`, `atelier adr accept --check` ou `atelier adr reject`, alors la commande sort avec un code non nul et un message qui cite `ATELIER_USER` et `/atelier:init`, et aucun fichier n'est modifié ni déplacé.
- [ ] AC-4 : Étant donné `ATELIER_USER=" Ana "`, quand on lance `atelier status --json`, alors `userName` vaut `Ana` ; sans la variable, il vaut `null` et la commande réussit.
- [ ] AC-5 : Étant donné `userName` à `null`, quand on lance `/atelier:sign` ou `/atelier:close`, alors la skill s'arrête avant la relecture critique ou la rédaction du bilan et dit comment régler le nom ; sinon, `/atelier:close` écrit `userName` dans « Validé par ». Vérifié en revue, puis par le bilan de FIX-104 lui-même.
- [ ] AC-6 : Étant donné `userName` à `null`, quand on lance `/atelier:init` en local, alors, après accord, `ATELIER_USER` est dans `env` des réglages de l'utilisateur, les autres réglages sont inchangés, et une nouvelle session rend ce nom dans `atelier status --json` ; cela vaut aussi pour un projet déjà installé et pour un compagnon. Vérifié par un essai local consigné dans `decisions.md`, et en revue pour les trois cas.
- [ ] AC-7 : Étant donné une session cloud sans `ATELIER_USER`, quand on lance `/atelier:init`, alors la skill n'écrit aucun réglage, ne propose pas `Claude`, et donne la ligne à ajouter à l'environnement cloud ; une session ouverte ensuite signe au nom de l'utilisateur. Vérifié par un essai en cloud consigné dans `decisions.md`.
- [ ] AC-8 : Étant donné le site, quand on lit les pages citées au §4, alors elles décrivent `ATELIER_USER`, le refus et la rupture, et aucune ne dit plus que le nom vient de `git config user.name`. Vérifié en revue.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
**Hors périmètre**
- Nommer le décideur de chaque amendement, validation de revue et entrée de `decisions.md` : aujourd'hui, seul `(Claude)` y distingue une décision de l'IA, et rien ne dit quel humain a pris les autres. Ce sera une FEAT à part, qui réutilisera `ATELIER_USER` : elle change des formats lus par le code (ADR 0037). Le marqueur `(Claude)` ne change pas ici.
- Prouver l'identité de celui qui décide : l'agent peut toujours poser la variable lui-même dans une commande. La trace atteste un engagement, pas une identité (ADR 0004 et 0013).
- L'auteur git des commits faits en cloud.

**Contournement d'ici la livraison** : corriger `signed_by` à la main après chaque signature en cloud.

**À faire à la livraison** : ajouter `ATELIER_USER` à l'environnement cloud et aux réglages de chaque poste avant la prochaine signature.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
