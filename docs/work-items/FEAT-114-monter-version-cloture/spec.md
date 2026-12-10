---
id: FEAT-114
type: FEAT
title: Monter la version à la clôture
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-114-monter-version-cloture
created_at: 2026-12-10
signed_by:
signed_at:
---

# FEAT-114 Monter la version à la clôture

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Sur ce dépôt, chaque chantier monte la version du plugin avant sa fusion (`npm run version:patch` ou `version:minor`, CLAUDE.md), parce que Claude Code ne récupère une nouvelle version d'un plugin que si son numéro change. Atelier n'en sait rien : la règle vit dans CLAUDE.md et dans la mémoire de l'agent, et sa mise en œuvre bute sur trois écueils constatés :

- **La montée de version périme la revue.** `plugin.json` est du code : le monter après la revue du chantier rend la revue obsolète et `close-check` refuse. Contournement actuel : monter la version dans la dernière tranche (avant la revue), ou relancer une revue éclair (FEAT-21).
- **Les chantiers parallèles se disputent le numéro.** Une version choisie en tranche est souvent déjà prise quand la PR fusionne (FEAT-77 et FEAT-88 tous deux en 0.28.0, FEAT-98 et FEAT-77 en 0.27.0) : il faut la remonter, et la revue se périme de nouveau.
- **Une fusion avant `/atelier:close` impose une seconde PR.** Le bilan, le statut `done` et, avec ce chantier, la montée de version arrivent après la fusion : c'est déjà arrivé. Le processus le dit (« clôturer avant la fusion ») mais rien ne l'empêche.

Enfin, la montée de version par chantier n'est pas la norme de tous les projets : un projet versionne par release, un autre pas du tout. Atelier doit donc laisser le projet déclarer sa politique, et l'utilisateur la contredire pour un chantier, dans les deux sens.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Déclarer où vit la version et la politique du projet.** Une clé `version` de `.claude/atelier.json` :

```json
"version": {
  "onClose": "patch",
  "command": "node scripts/bump-version.mjs {level}",
  "files": ["plugins/atelier/.claude-plugin/plugin.json"]
}
```

- `onClose` : la politique, `patch`, `minor`, `major` ou `none` (pas de montée à la clôture).
- `command` : la commande du projet qui monte la version ; `{level}` y est remplacé par `patch`, `minor` ou `major`. Atelier ne sait pas lire ni calculer la version d'un projet quelconque (npm, Cargo, pyproject, fichier maison) : il délègue au projet.
- `files` : les fichiers que la commande a le droit de modifier (chemins relatifs à la racine du dépôt de code).
- Clé absente : atelier ne monte jamais de version et ne pose aucune question ; un niveau demandé à la clôture est refusé avec un message qui dit quoi déclarer.

**Choisir à la clôture.** `/atelier:close [patch|minor|major|none]` : l'argument remplace la politique pour ce chantier, dans les deux sens (monter alors que le projet dit `none`, ne rien monter ou monter d'un cran différent alors qu'il dit `patch`). Sans argument, la politique s'applique telle quelle, sans question.

**Monter après le verdict.** Une fois le verdict « accepté » donné, avant `close-check`, une commande de la CLI (`atelier bump-version <level>`) lance la commande du projet, vérifie le résultat et le commite seul ; elle rend la nouvelle version, que le bilan cite.

**Une montée de version ne périme pas la revue.** Un commit postérieur au commit revu ne compte pas comme du code s'il ne touche que les fichiers déclarés dans `files` et si chaque ligne qu'il change contient l'ancienne ou la nouvelle version. Une modification de ces fichiers qui va au-delà (autre champ de `plugin.json`) reste du code et périme la revue. La même règle couvre la remontée faite après une fusion de la branche par défaut qui a pris le numéro.

**Empêcher la fusion avant la clôture.** Une commande de la CLI, à lancer par la CI du projet sur chaque PR (`atelier check-merge`, nom à confirmer), échoue quand la branche porte du code d'un chantier qui n'est ni `done` ni `abandoned`. Une PR sans code (spec, plan d'un EPIC, ADR) passe : l'usage de fusionner tôt la spec et le plan d'un EPIC reste possible. Sur ce dépôt, elle s'ajoute au workflow `tests`, dont le job est obligatoire pour fusionner sur `main`. Pour un autre projet, le site explique comment l'ajouter à sa CI.

**Bonne pratique « un chantier = une PR ».** Le site la présente comme une bonne pratique de la méthode, proposée et non imposée : atelier ne refuse pas une seconde PR (cas imaginable, par exemple une correction tardive). Il explique la cause connue des secondes PR, une fusion avant `/atelier:close`, et pourquoi la clôture précède la fusion : le bilan, le statut `done` et la montée de version font partie de la PR du chantier.

**Ce dépôt** déclare `version` avec `onClose: patch` et la commande `node scripts/bump-version.mjs {level}` (qui gère déjà `major`) ; CLAUDE.md remplace sa ligne « Version » par un renvoi à `/atelier:close`.

**Hors périmètre** :
- Calculer la version à la place du projet, ou lire un format de version.
- Tags git, changelog, publication d'une release.
- Le mode compagnon pour `check-merge` : la CI du client ne voit pas les chantiers et rien d'atelier ne s'écrit chez le client (ADR 0016, 0021). La montée de version, elle, vaut aussi en compagnon (la commande tourne dans le dépôt de code).
- La montée de version d'un EPIC à la clôture (voir question 3).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Configuration : lecture et validation de la clé `version` (module de configuration existant) ; valeurs refusées signalées comme les autres erreurs de configuration.
- Revue périmée : `lib/review.mjs` (`reviewProblems`) et `lib/cli/review.mjs` / `lib/cli/slices.mjs` (`codeFilesSince`) : écarter les commits de montée de version neutres. La règle de neutralité est une fonction pure sur le diff (`lib/<domaine>.mjs`), les lectures git dans `lib/cli/`. Même règle pour `close-check` et pour la garde des tests figés si elle compte ces fichiers.
- Nouvelle commande `bump-version` : lance `command`, contrôle que seuls les fichiers de `files` ont changé et que le changement est neutre, sinon restaure et échoue ; commite avec `atelier conventions commit` (prefix et scope à fixer : `chore(release)` ?).
- Nouvelle commande `check-merge` (nom à confirmer) : réutilise le jugement « code depuis la base » de `close-check` ; ADR 0026 : c'est la CLI qui calcule la base et les fichiers, pas la CI.
- Skill `close` : argument, étape de montée après le verdict, phrase « le ménage ponctuel (… montée de version) se fait avant la clôture » à revoir.
- `.github/workflows/tests.yml`, `.claude/atelier.json`, `CLAUDE.md`, `scripts/bump-version.mjs` (inchangé a priori).
- Site : `reference/configuration.md` (clé `version`), page de la clôture, ajout de `check-merge` à la CI d'un projet.
- ADR 0007 (une revue se prouve par l'historique) : la neutralité d'une montée de version en est une exception à écrire ; probablement un ADR proposé (« une montée de version déclarée ne périme pas la revue »).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

1. Ordre dans `/atelier:close` : monter **après** le verdict (proposé : la version n'est montée que pour un chantier accepté, le bilan la cite) ou **avant** le bilan ?
2. Garde contre la fusion avant clôture : une commande pour la CI (proposé, seule vraie barrière, GitHub bloque la fusion) ou seulement un avertissement dans `/atelier:status` et le bandeau quand la branche est déjà fusionnée ?
3. EPIC : un EPIC à branche d'intégration fusionne du code ; monte-t-il la version à sa clôture (et ses enfants jamais) ? Proposé : hors périmètre ici, ses enfants suivent la règle commune.
4. Sujet du commit de montée : `chore(release): [<ID>] <version>` ?

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné une clé `version` dont `onClose` n'est ni `patch`, ni `minor`, ni `major`, ni `none`, ou sans `command` ou `files`, quand une commande lit la configuration, alors l'erreur est signalée comme les autres erreurs de configuration, avec la clé fautive.
- [ ] AC-2 : Étant donné une clé `version` déclarée, quand on lance `atelier bump-version <level>` avec `patch`, `minor` ou `major`, alors la commande du projet tourne avec `{level}` remplacé, un seul commit est créé, qui ne contient que les fichiers de `files`, et la nouvelle version est rendue.
- [ ] AC-3 : Étant donné une commande du projet qui modifie un fichier hors de `files`, ou une ligne de ces fichiers qui ne contient ni l'ancienne ni la nouvelle version, quand on lance `atelier bump-version`, alors rien n'est commité, l'arbre est remis dans son état d'avant et la commande sort en erreur en nommant le fichier ou la ligne.
- [ ] AC-4 : Étant donné une commande du projet qui échoue, ou qui ne change rien, quand on lance `atelier bump-version`, alors rien n'est commité et la commande sort en erreur avec la sortie de la commande du projet.
- [ ] AC-5 : Étant donné aucune clé `version`, quand on lance `atelier bump-version <level>`, alors la commande refuse et dit quelle clé déclarer ; avec `none`, elle ne fait rien et le dit.
- [ ] AC-6 : Étant donné une revue à jour, quand un commit fait par `atelier bump-version` (ou un commit équivalent : seuls les fichiers déclarés, chaque ligne changée contient l'ancienne ou la nouvelle version) suit le commit revu, alors `reviewState` reste `current` et `close-check` ne refuse pas pour ce commit.
- [ ] AC-7 : Étant donné une revue à jour, quand un commit postérieur change un fichier déclaré au-delà de la version (autre ligne de `plugin.json`), alors la revue est périmée, comme pour tout code.
- [ ] AC-8 : Étant donné une politique `onClose` et `/atelier:close` lancé sans argument, quand le verdict est « accepté », alors la skill monte la version du niveau de la politique (rien pour `none`) avant `close-check`, et le bilan cite la nouvelle version. Vérifié par revue de la skill.
- [ ] AC-9 : Étant donné `/atelier:close <level>` (`patch`, `minor`, `major` ou `none`), quand le verdict est « accepté », alors le niveau donné remplace la politique dans les deux sens, y compris `none` contre une politique de montée et un niveau contre `onClose: none`. Vérifié par revue de la skill ; le calcul du niveau retenu (argument, sinon politique) est une fonction de la CLI testée.
- [ ] AC-10 : Étant donné une PR dont la branche porte du code d'un chantier ni `done` ni `abandoned`, quand la CI lance `atelier check-merge`, alors elle sort en erreur en nommant le chantier ; une PR dont le chantier est `done`, ou qui ne porte que des documents de chantier et des ADR, passe.
- [ ] AC-11 : Étant donné ce dépôt, quand on ouvre une PR vers `main`, alors le workflow de CI lance `atelier check-merge`, dans le job obligatoire. Vérifié par la CI de la PR de ce chantier (qui passe une fois le chantier clos).
- [ ] AC-12 : Étant donné ce dépôt, quand on lit `.claude/atelier.json` et CLAUDE.md, alors la clé `version` est déclarée (`onClose: patch`, la commande de `scripts/bump-version.mjs`, le fichier `plugin.json`) et CLAUDE.md ne demande plus `npm run version:*` à la main. Vérifié par revue.
- [ ] AC-13 : Étant donné le site, quand on lit la référence de la configuration, la page de la clôture et celle de la mise en place d'un projet, alors la clé `version`, l'argument de `/atelier:close`, l'ajout de `check-merge` à la CI et la bonne pratique « un chantier = une PR » (proposée, non imposée, avec la raison de clôturer avant de fusionner) y sont décrits, au vouvoiement. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : `command` est une commande du projet, déclarée dans un fichier versionné du projet, comme les contrôles de `checks` : même niveau de confiance, rien de plus.
- Performance : `bump-version` et `check-merge` lancent quelques commandes git ; rien de mesurable à la clôture ni en CI.
- Accessibilité : N/A, aucune interface graphique.
- Données personnelles : N/A, aucune donnée personnelle lue ni écrite.
- Compatibilité : Node ≥ 22, sans dépendance ; Linux et Windows (la commande du projet est lancée par le shell, comme `checks`).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables des tests avec un `package.json` ou un `plugin.json` et un script de montée minimal ; cas réels à rejouer : `plugin.json` monté après la revue (FEAT-21), deux chantiers à la même version (FEAT-77 / FEAT-88).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
