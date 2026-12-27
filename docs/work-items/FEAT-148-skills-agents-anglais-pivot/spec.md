---
id: FEAT-148
type: FEAT
title: Skills et agents en anglais pivot
status: draft
tdd: no
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-148-skills-agents-anglais-pivot
created_at: 2026-12-27
signed_by:
signed_at:
rel_parent: EPIC-14
rel_depends_on: REF-141, FEAT-63
rel_origin: FEAT-62/F1
---

# FEAT-148 Skills et agents en anglais pivot

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Lot 6 d'EPIC-14. Les 21 skills et les 8 agents sont écrits en français. Depuis FEAT-62, un chantier peut être en anglais, mais l'agent suit alors des consignes françaises et doit convertir titres et mots-clés par une table de correspondance ; plusieurs agents ont l'ordre de répondre en français, quel que soit l'utilisateur. Sans ce chantier, un utilisateur anglophone n'a ni les commandes ni les échanges dans sa langue, et l'AC-7 d'EPIC-14 n'est pas tenu pour les échanges.

Suite reprise (FEAT-62/F1) : `planner`, `spec-critic` et `test-reviewer` ne citent pas la consigne de langue parmi leurs entrées ; `build` donne en français le modèle de trace d'une preuve retirée.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Une langue pivot : l'anglais.** Le texte des skills et des agents est en anglais : corps, `description`, `argument-hint`, et fichiers de cas que REF-141 aura créés. Le menu des commandes s'affiche donc en anglais pour tout le monde : Claude Code n'y montre qu'un texte fixe. Les noms des commandes et des agents ne changent pas.

**Ce que l'agent produit ne suit pas le pivot :**
- *Documents, commits, PR* : langue du chantier (ADR 0056), avec les titres et mots-clés de cette langue.
- *Échanges* (questions, présentation des revues, comptes rendus) : langue de l'utilisateur, celle que FEAT-63 règle ; par défaut, celle du projet. Les phrases types d'une skill sont en anglais et se disent dans la langue de l'utilisateur.
- *Sous-agents* : ils reçoivent les deux langues. Un texte destiné à un document est rendu dans la langue du chantier ; le reste, dans celle de l'utilisateur.

**Consigne de langue inversée.** Les skills citent désormais les termes anglais : un chantier français reçoit la correspondance anglais → français, un chantier anglais une simple annonce. La consigne donne aussi la langue des échanges. Elle garde ses points de lecture (démarrage de session, `atelier use`, `atelier status --json`).

**Arguments libres** : une demande en langage naturel ou un choix (`/atelier:adr` : accepter, rejeter) se comprend en français comme en anglais.

**Aucune règle ne change.** Une incohérence trouvée en traduisant est consignée dans `decisions.md` et devient une suite, sauf décision de l'utilisateur.

**Hors périmètre**
- Les messages de la CLI, des hooks, du bandeau et de la vue d'ensemble, et le réglage de la langue de l'utilisateur (FEAT-63).
- Alléger ou réorganiser les skills (REF-141).
- Les textes de `plugin.json`, `marketplace.json` et `hooks.json` (descriptions, valeurs « recommandé (…) » des options).
- La traduction du site ; toute autre langue que `fr` et `en`.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `SKILLS_LANGUAGE` (`lib/language.mjs`) porte la langue des skills, mais les phrases autour de la correspondance et le sens « français → anglais » y sont écrits en dur.
- La correspondance pèse environ 560 mots (mesuré le 2026-12-27). Elle ira désormais aux chantiers français, le cas courant : au plan de dire si elle peut se réduire.
- Une skill qui reconnaît une sortie de la CLI à son texte français (« Avertissement : … » de `check-spec`, dans `/atelier:new`) cesse de marcher quand les messages suivent la langue de l'utilisateur : elle doit s'appuyer sur un code de sortie ou un champ JSON.
- Les renvois par numéro (« `/atelier:plan` §5 étape 4 ») sont aussi écrits dans `lib/adr.mjs` et dans les deux templates `decisions.md` : la numérotation des sections ne change pas.
- Des tests lisent le texte français des skills et des agents, dont `docs-language.test.mjs`, `docs-adr.test.mjs`, `docs.test.mjs`, `docs-contracts.test.mjs`, `agent-settings-docs.test.mjs` : seul le texte cherché change, jamais ce qui est vérifié.
- Le plafond de mots de REF-141 est à refixer après la traduction (décision d'EPIC-131).
- `CLAUDE.md` (« Textes destinés à l'utilisateur en français ») et `site/reference/configuration.md` (« Les skills d'atelier sont écrites en français ») deviennent faux.
- La règle s'impose aux chantiers suivants : ADR à proposer au plan (skills et agents en anglais, `description` comprise).
- Ordre : le plan d'EPIC-135 place FEAT-63 après son lot 4, sans en donner la raison. Ce chantier suppose FEAT-63 livré sans attendre ce lot.
- Les sessions sur ce dépôt suivent le plugin de `main` (ADR 0008) : la version traduite s'éprouve avec `claude --plugin-dir ./plugins/atelier`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Les skills citent-elles les termes anglais avec une correspondance dans la consigne, ou désignent-elles les sections autrement (numéro, clé), pour réduire ce que reçoit un chantier français ? À trancher au plan.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné les skills, leurs fichiers de cas et les agents livrés, quand `npm test` s'exécute, alors un test échoue, en nommant le fichier et la ligne, si l'un d'eux (en-tête compris) contient une lettre accentuée ou un guillemet français, sauf exception nommée dans le test avec sa raison. Le français sans accent est relevé par la revue.
- [ ] AC-2 : Étant donné un chantier français, quand on lit la consigne de langue (démarrage de session, `atelier use`, `atelier status --json`), alors chaque titre, colonne ou mot-clé anglais du vocabulaire que l'agent écrit y a son équivalent français ; pour un chantier anglais, seule l'annonce est donnée, sans correspondance.
- [ ] AC-3 : Étant donné une langue de l'utilisateur réglée, quand on lit la consigne, alors elle nomme la langue des échanges, distincte de celle des documents ; sans réglage, c'est celle du projet.
- [ ] AC-4 : Étant donné une skill qui lance un sous-agent, quand on lit les deux textes, alors la skill lui transmet la consigne de langue ou l'agent la lit lui-même par `atelier status --json`, et l'agent la cite parmi ses entrées ; aucun agent n'impose une langue de réponse (test de contrat pour `planner`, `spec-critic` et `test-reviewer`, revue pour les autres).
- [ ] AC-5 : Étant donné chaque skill, fichier de cas et agent, quand un sous-agent qui ne l'a pas traduit compare l'ancien et le nouveau texte dans les deux sens, alors aucune règle n'est perdue, ajoutée, durcie ni adoucie, ou chaque écart relevé est corrigé. L'ancien texte est celui du dernier `main` fusionné dans la branche. Vérifié en revue, tranche par tranche.
- [ ] AC-6 : Étant donné un dépôt d'essai en français et un utilisateur francophone, quand on y mène un chantier complet, de `/atelier:new` à `/atelier:close`, avec le plugin de la branche, alors documents, commits et échanges sont en français, sans titre ni mot-clé anglais que la CLI refuse. Vérifié par l'essai, consigné au bilan.
- [ ] AC-7 : Étant donné un dépôt d'essai en anglais et un utilisateur dont la langue est le français, quand on y mène un chantier complet, alors documents et commits sont en anglais, et les questions, la présentation des revues et les comptes rendus sont en français et citent les titres anglais tels qu'ils figurent dans les fichiers (EPIC-14, AC-7). Vérifié par l'essai, consigné au bilan.
- [ ] AC-8 : Étant donné une skill qui dépend d'une sortie de la CLI pour décider, quand la langue de l'utilisateur change, alors sa conduite ne change pas : elle lit un code de sortie ou un champ JSON, jamais le texte d'un message. Vérifié en revue.
- [ ] AC-9 : Étant donné une demande libre en français ou en anglais (« accepter » ou « accept » pour `/atelier:adr`, un filtre pour `/atelier:list`), quand on lance la commande, alors elle est comprise de la même façon. Vérifié par l'essai.
- [ ] AC-10 : Étant donné les tests existants, quand `npm test` s'exécute, alors ils passent sans assertion retirée ni affaiblie : seul le texte cherché passe du français à l'anglais.
- [ ] AC-11 : Étant donné un renvoi d'une skill, d'un agent, d'un template ou d'un message de la CLI à une section d'une skill, quand on le suit, alors il mène à la règle annoncée. Vérifié en revue.
- [ ] AC-12 : Étant donné le site, quand on lance `npm run build` dans `site/`, alors il réussit ; il dit que les skills sont en anglais et décrit la consigne de langue et la langue des échanges (contenu vérifié en revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les accords réservés à l'utilisateur (ADR 0013), le gel des tests et la neutralité chez le client (ADR 0021) sont relus en priorité à la comparaison (AC-5) ; les réglages `disable-model-invocation` et `tools` ne changent pas.
- Performance : aucun `git` ni `node` lancé en plus par les hooks ; la taille de la consigne donnée à un chantier français est mesurée et consignée au bilan.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : aucun format lu par atelier ne change ; le passage du menu des commandes à l'anglais est annoncé au bilan et sur le site.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
