---
id: FEAT-110
type: FEAT
title: Sortir le bandeau d'état du plugin principal
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full   # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-110-sortir-bandeau-plugin
created_at: 2026-12-10
signed_by:
signed_at:
---

# FEAT-110 Sortir le bandeau d'état du plugin principal

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Constat du 2026-12-10 : dans un fil de Projet claude.ai (session cloud), la plateforme coupe **tout** le plugin atelier, skills comprises (« plugin entry is off here », hooks « of a kind it cannot run »). La cause est le mod du bandeau d'état (FEAT-44) : la clé `"modules": ["./band.mjs"]` de `plugins/atelier/hooks/hooks.json`. Une branche d'essai sans cette clé charge les skills dans un fil neuf.

En attendant, le script de l'environnement cloud retire la clé du cache après l'installation (`sed -i '/"modules"/d' …/hooks/hooks.json`). C'est un bricolage hors du dépôt : il casse à la moindre reformulation de `hooks.json`, et tout utilisateur d'atelier qui travaille dans des fils de Projet devrait le recopier.

Un second essai, le même jour et sans la clé, montre que les skills et la CLI se chargent dans les fils de Projet, mais qu'**aucun hook ne s'y exécute** : la garde d'écriture ne refuse rien sans chantier actif, le contrôle de fin de tour ne tourne pas, le message de démarrage n'apparaît pas. Ce chantier rend donc les skills et la CLI aux fils de Projet, pas la garde ni le contrôle de fin de tour.

Si on ne fait rien, le plugin publié reste inutilisable dans les fils de Projet, à moins de recopier le bricolage.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

La marketplace `atelier` publie deux plugins :

- **`atelier`**, le plugin principal : skills, agents, hooks (garde, contrôle de fin de tour, démarrage de session), CLI, templates. Il ne contient plus aucun mod. Il se charge partout, fils de Projet compris, sans retouche du cache.
- **`atelier-band`**, le bandeau d'état : le mod qui dessine le bandeau au-dessus de la zone de saisie et, avec l'option `status_footer`, ajoute le pied de réponse. Il dépend du plugin `atelier` et lance sa CLI (`atelier status --band`), qui reste la seule source du contenu (ADR 0026). On l'installe là où l'on veut le bandeau ou le pied de réponse : terminal, app desktop en session locale, et tout client qui exécute les mods sans dessiner le bandeau. Pour l'environnement cloud qui alimente les fils de Projet, l'essai de l'AC-8 décide : si un fil de Projet ne coupe qu'`atelier-band`, le site le permet ; sinon, il dit de ne pas l'y installer, et le pied n'existe plus dans ces sessions (perte acceptée : les mods n'y tournent de toute façon pas).

Pour l'utilisateur :
- Une installation existante de `atelier` perd le bandeau à la mise à jour. Il le retrouve en installant `atelier-band`, comme l'explique la page d'installation. Les deux plugins s'installent, se mettent à jour et se désinstallent ensemble ; mettre à jour l'un sans l'autre peut faire disparaître le bandeau sans message (AC-6).
- `/atelier:init` ne déclare pas `atelier-band` dans le projet : le bandeau est un choix d'affichage personnel, qui s'installe au niveau de l'utilisateur. Ce dépôt, lui, le déclare dans `.claude/settings.json` à côté d'`atelier`, pour garder le bandeau dans ses sessions locales.
- L'option `status_footer` passe du plugin `atelier` au plugin `atelier-band` : elle se règle par `/plugin configure atelier-band`, sous la clé `atelier-band@atelier` de `pluginConfigs`. L'ancienne valeur, sous `atelier@atelier`, n'est pas reprise (ADR 0011) : le site le dit.
- Le bandeau et le pied s'affichent et se rafraîchissent comme aujourd'hui (FEAT-44, FEAT-77).

Hors périmètre :
- Faire tenir la garde d'écriture et le contrôle de fin de tour dans les fils de Projet, où aucun hook ne s'exécute (par exemple des contrôles portés par la CLI et appelés par les skills). Ce chantier documente seulement la limite (AC-10) ; le reste fera l'objet d'un chantier à part.
- Le script de l'environnement cloud, qui n'est pas dans le dépôt : après la fusion, l'utilisateur retire la ligne `sed` et n'installe que `atelier`.
- Tout repli pour une installation antérieure (reprise de l'option, détection d'un ancien `hooks.json`) : ADR 0011.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Nouveau plugin `plugins/atelier-band/` : `.claude-plugin/plugin.json` (`name: atelier-band`, `dependencies: ["atelier"]`, `types`, `userConfig.status_footer`), `hooks/hooks.json` (`modules` seul, aucun hook de commande), `hooks/band.mjs` (déplacé depuis `plugins/atelier/hooks/`), `types/index.d.ts` (déplacé, état sous la clé de plugin `atelier-band`).
- `plugins/atelier/` : `hooks/hooks.json` sans `modules` (et sa `description` sans le bandeau), `plugin.json` sans `types` ni `status_footer`. `lib/band.mjs` et `atelier status --band` restent : c'est la CLI qui calcule le bandeau.
- `.claude-plugin/marketplace.json` : seconde entrée `atelier-band`, `source: ./plugins/atelier-band`.
- **Trouver la CLI depuis l'autre plugin.** Aucune API de mod ne donne la racine d'un autre plugin : `$.plugin.root` est celle du plugin du mod. Règle retenue (AC-4 à AC-6) :
  - Si `$.plugin.root` a la forme `<racine des plugins>/cache/<marketplace>/atelier-band/<version>` (plugin copié dans le cache), le mod cherche l'entrée `atelier@<marketplace>` dans `<racine des plugins>/installed_plugins.json`, puis, faute d'entrée utilisable, le dossier `<racine des plugins>/cache/<marketplace>/atelier/<version>`.
  - Sinon (plugin chargé en place : `--plugin-dir`, marketplace locale), il prend le dossier voisin `<racine du bandeau>/../atelier`, sans consulter `installed_plugins.json` : sur ce dépôt, `atelier@atelier` y désigne la version de `main` (ADR 0008), et l'essai de la branche lancerait la CLI de `main`.
  - Racine des plugins : `CLAUDE_CODE_PLUGIN_CACHE_DIR`, sinon `<dossier personnel>/.claude/plugins`, le dossier personnel étant `HOME`, sinon `USERPROFILE` (Windows), lus par `$.env.get`. Pistes écartées : un lien symbolique vers `../atelier/bin` et `../atelier/lib` (Claude Code le déréférence à l'installation depuis une marketplace git, mais un clone sous Windows n'en crée pas de vrai par défaut) ; une copie commitée de `bin/` et `lib/` (diffs doublés, dérive). Cette recherche est la seule logique ajoutée au mod : elle ne lit aucun état d'atelier, et l'ADR 0038 l'admet.
- Versions : `atelier-band` porte la même version qu'`atelier`. `scripts/bump-version.mjs` (`npm run version:patch|minor`) monte les deux.
- Tests : ils restent dans `plugins/atelier/test/` (`npm test` inchangé). `helpers-mod.mjs`, `band-mod.test.mjs` et `band-mod-footer.test.mjs` visent `plugins/atelier-band/`. `affected-tests.test.mjs` cite les nouveaux chemins `plugins/atelier-band/…`, qui déclenchent la suite complète (chemin non reconnu par `scripts/affected-tests.mjs`). `docs-contracts.test.mjs` et `agent-settings-docs.test.mjs` lisent aussi les options du manifeste d'`atelier-band`, pour que `status_footer` reste vérifiée dans `reference/configuration.md`.
- Le commentaire de `lib/band.mjs` qui situe le mod et cite l'ADR 0002 est mis à jour.
- `CLAUDE.md` (Structure, et l'essai de la branche avec les deux `--plugin-dir`), `.claude/settings.json` (`atelier-band@atelier` activé), `README.md`, et le site : `projet/installation.md`, `reference/configuration.md` (Bandeau d'état, Statut en fin de réponse), `reference/limites.md` (version de Claude Code, fils de Projet, pied de réponse).
- ADR 0026 cite `hooks/band.mjs` comme le mod sans logique : l'ADR 0038 précise où il vit désormais et ce qu'il peut faire en plus (trouver la CLI).
- Numéro d'ADR : 0038 (0032 à 0037 sont pris sur d'autres branches).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Nom du second plugin : `atelier-band` (identifiant en anglais, comme le code ; `displayName` « atelier · bandeau d'état ») ou `atelier-bandeau` ? Proposition : `atelier-band`.
- Avec les deux plugins installés, un fil de Projet coupe-t-il seulement `atelier-band`, ou encore tout `atelier` ? La documentation ne le dit pas. L'essai de l'AC-8 tranche ; s'il coupe `atelier`, le site dit de ne pas installer `atelier-band` dans l'environnement cloud (c'est de toute façon la recommandation).
- `$.fs.read` peut-il lire `installed_plugins.json`, hors du projet, sans demande de permission ? À vérifier à l'essai de l'AC-9 ; sinon, le dossier `<cache>/<marketplace>/atelier/<version>` de l'AC-4 suffit (disposition documentée par Claude Code), et la lecture de `installed_plugins.json` est retirée par amendement.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné le plugin `plugins/atelier`, quand on lit ses fichiers, alors `hooks/hooks.json` n'a pas de clé `modules`, `plugin.json` n'a ni `types` ni option `status_footer`, et le plugin ne contient ni `hooks/band.mjs` ni `types/index.d.ts`.
- [ ] AC-2 : Étant donné la marketplace, quand on lit `.claude-plugin/marketplace.json`, alors elle liste `atelier` et `atelier-band` (`source: ./plugins/atelier-band`). Le manifeste d'`atelier-band` déclare `dependencies: ["atelier"]`, `types: ./types/index.d.ts` et l'option `status_footer` (booléen, `false` par défaut). Son `hooks/hooks.json` déclare `"modules": ["./band.mjs"]` et n'a pas de clé `hooks`.
- [ ] AC-3 : Étant donné les deux manifestes, quand on lance `npm run version:patch` (ou `version:minor`), alors les deux versions montent ensemble ; et à tout moment, un test vérifie que la version d'`atelier-band` est égale à celle d'`atelier`.
- [ ] AC-4 : Étant donné `atelier-band` copié dans le cache (`$.plugin.root` = `<racine des plugins>/cache/<marketplace>/atelier-band/<version>`, la racine des plugins étant `CLAUDE_CODE_PLUGIN_CACHE_DIR`, sinon `.claude/plugins` sous `HOME`, sinon sous `USERPROFILE`), quand le mod rafraîchit le bandeau, alors il lance `node <racine d'atelier>/bin/atelier status --band` depuis la racine du projet, avec `CLAUDE_PROJECT_DIR` (comme aujourd'hui, FEAT-44). La racine d'atelier est l'`installPath` d'une entrée `atelier@<marketplace>` de `<racine des plugins>/installed_plugins.json` : parmi celles de la même version que le bandeau (sinon toutes), celle dont `projectPath` est la racine de la session, sinon celle du scope `user`, sinon la première. Faute d'entrée (fichier absent ou illisible, aucune entrée, `installPath` vide), c'est `<racine des plugins>/cache/<marketplace>/atelier/<version>`.
- [ ] AC-5 : Étant donné `atelier-band` chargé en place (`$.plugin.root` hors de la forme de l'AC-4 : `--plugin-dir`, marketplace locale), même quand `installed_plugins.json` a une entrée `atelier@atelier`, quand le mod rafraîchit le bandeau, alors il lance la CLI du dossier voisin `<racine du bandeau>/../atelier`.
- [ ] AC-6 : Étant donné que la CLI retenue n'existe pas ou échoue (dossier absent, version désaccordée, sortie illisible), quand le mod rafraîchit le bandeau, alors il n'affiche aucune erreur et garde le dernier état valide, ou rien s'il n'y en a pas ; la session continue normalement.
- [ ] AC-7 : Étant donné le mod déplacé, quand on lance les tests du mod, alors tous les comportements de FEAT-44 et FEAT-77 restent vérifiés (événements de rafraîchissement, jeton de lancement, dessin, pied de réponse avec `status_footer`, aucun pied pour un sous-agent). L'état est rangé sous la clé de plugin `atelier-band`. Le contrôle des chaînes de la source du mod (aucun texte affiché hors le séparateur) vaut toujours, et seuls les chemins et noms de fichiers nécessaires à la recherche de la CLI s'ajoutent aux chaînes admises.
- [ ] AC-8 : Étant donné un environnement cloud qui installe le plugin `atelier` de cette branche, sans retouche du cache, quand on ouvre un fil de Projet neuf, alors `/atelier:status` s'y charge et répond. Vérifié hors test, par un essai consigné dans `decisions.md` (date, version de Claude Code), qui note aussi ce que devient `atelier` quand `atelier-band` est installé en plus. Le script de l'environnement est modifié pour l'essai seulement puis rétabli sur `main` (ADR 0008), et `decisions.md` consigne ce rétablissement.
- [ ] AC-9 : Étant donné les deux plugins installés depuis la marketplace de cette branche dans l'app desktop en session locale (Windows), quand on ouvre une session dans un dépôt avec un chantier actif, alors le bandeau s'affiche et se rafraîchit après un appel d'outil ; et avec `status_footer` activé sur `atelier-band`, la réponse finale porte le pied. Vérifié hors test, par un essai consigné dans `decisions.md` (date, version de Claude Code).
- [ ] AC-10 : Étant donné le site, quand on lit `projet/installation.md`, `reference/configuration.md` et `reference/limites.md`, alors ils disent : les deux plugins et quand installer `atelier-band` (terminal, app desktop en session locale, environnement cloud selon le résultat de l'AC-8) ; qu'ils s'installent, se mettent à jour et se désinstallent ensemble, et qu'un bandeau absent vient souvent d'un plugin mis à jour sans l'autre ; que le bandeau et le pied viennent d'`atelier-band`, la section « Statut en fin de réponse » et son extrait `pluginConfigs` étant réécrits pour l'option `status_footer` sous `atelier-band@atelier` (`/plugin configure atelier-band`) ; et que, dans un fil de Projet, les skills et la CLI marchent mais qu'aucun hook ne s'exécute (ni garde d'écriture, ni contrôle de fin de tour, ni message de démarrage), ni bandeau, ni pied. Ils vouvoient le lecteur, et ni eux ni `README.md` ni `CLAUDE.md` ne décrivent plus le mod comme une partie du plugin `atelier`. Vérifié par revue.
- [ ] AC-11 : Étant donné la branche du chantier, quand on lance `claude plugin validate .`, `claude plugin validate ./plugins/atelier` et `claude plugin validate ./plugins/atelier-band`, alors les trois passent. Vérifié hors test, sortie consignée dans `decisions.md`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le mod ne lit qu'un fichier de Claude Code (`installed_plugins.json`) et ne lance que `node` sur le `bin/atelier` d'un plugin installé ou voisin. `CLAUDE_CODE_PLUGIN_CACHE_DIR` peut venir des réglages d'un projet de confiance : c'est le même niveau de confiance que les hooks d'un tel projet.
- Performance : une lecture de fichier en plus à chaque rafraîchissement, négligeable devant le lancement de `node`. Le plugin principal ne lance plus rien de plus qu'aujourd'hui.
- Accessibilité : inchangée, le rendu du bandeau ne change pas.
- Données personnelles : N/A, aucune donnée nouvelle n'est lue ni écrite.
- Compatibilité : Windows, macOS, Linux ; versions de Claude Code des mods inchangées (`reference/limites.md`) ; aucune reprise de l'ancienne option (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

- Le faux moteur de `test/helpers-mod.mjs`, étendu à `$.env.get` et `$.fs.read` (avec un `installed_plugins.json` fourni par le test : une entrée, plusieurs scopes et versions, `projectPath`, aucune entrée, fichier absent ou illisible ; `HOME` seul, `USERPROFILE` seul ; plugin chargé en place avec une entrée `atelier@atelier` présente).
- Essais réels : la marketplace de la branche (`claude plugin marketplace add "opack/atelier#feat/FEAT-110-sortir-bandeau-plugin"`).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
