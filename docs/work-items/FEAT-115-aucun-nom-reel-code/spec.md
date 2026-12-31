---
id: FEAT-115
type: FEAT
title: Aucun nom de personne réelle dans le code
status: signed
branch: feat/FEAT-115-aucun-nom-reel-code
created_at: 2026-12-10
signed_by: Opack
signed_at: 2026-12-10
---

# FEAT-115 Aucun nom de personne réelle dans le code

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
L'agent connaît le nom de l'utilisateur (conversation, signatures, traces de validation) et celui d'autres personnes citées dans les documents. Il le recopie volontiers là où il n'a rien à faire : un exemple dans une skill, une valeur de test, un commentaire. Le cas est arrivé sur ce dépôt : un exemple de `skills/list/SKILL.md` (« les FIX de <prénom de l'utilisateur> ») et un nom de signataire dans `test/adr-companion.test.mjs` (« <prénom> Client »). Rien ne l'empêche aujourd'hui : la règle n'existait que dans la mémoire d'une session, et le relecteur ne contrôle que les secrets et les données personnelles « dans le code ou les logs », sans savoir quels noms sont réels.

Sans règle de méthode, chaque projet qui suit atelier court le même risque : le nom d'une personne réelle publié dans le code, les tests, les métadonnées ou la documentation du projet, souvent sans son accord, et difficile à retirer une fois poussé. C'est le cas probable, pas un cas d'école : l'agent a ce nom sous les yeux à chaque séance.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Règle de la méthode : l'agent n'écrit jamais le nom d'une personne réelle (l'utilisateur, une personne citée dans la conversation, les documents ou l'historique git) dans le code, les tests, les commentaires, les métadonnées (par exemple `plugin.json`, `package.json`), la documentation du projet (site, README, ADR) ni les documents de chantier. Il écrit « l'utilisateur », « le signataire », ou un nom fictif pour une donnée de test, y compris pour simuler un signataire, un `user.name` ou une trace de validation.

Trois exceptions :
- les **traces de validation** des documents de chantier (`signed_by` d'une spec, « acceptée par X », « validée par Y », « exception acceptée (X, raison) ») : elles disent qui a décidé, c'est leur rôle ;
- un **login de dépôt** employé comme identifiant technique : préfixe de branche, propriétaire d'une marketplace, champ `author` d'un paquet, chemin `<login>/<dépôt>` d'une URL. Un login employé pour désigner une personne (signataire simulé, `user.name` d'un test, trace simulée) compte comme un nom ;
- un nom que l'utilisateur **demande explicitement** d'écrire à un endroit précis (licence, crédits, champ `author` de son propre paquet) : l'agent l'écrit à cet endroit seulement, et la session consigne la demande dans `decisions.md` (nom et endroit). Sans cette entrée, la revue le traite comme un manquement.

Qui la porte :
- **Écrire** : l'agent `implementer` et la skill `/atelier:write-tests` énoncent la règle et ses exceptions.
- **Contrôler** : le `reviewer` la vérifie sur le diff à chaque revue (tranche, chantier, ensemble d'un EPIC), le `test-reviewer` sur les tests qu'il relit. Un nom réel hors exception est un point bloquant. Le relecteur cite l'emplacement (`fichier:ligne`), jamais le nom, pour ne pas le recopier dans `review.md`.
- **Savoir quels noms sont réels** : une commande de la CLI rend les noms connus du projet, que `/atelier:review` et `/atelier:write-tests` passent au relecteur, qui ne voit pas la conversation. Si elle échoue, la skill poursuit sans la liste et le signale.
  - Sources : les auteurs et committers des commits de l'historique de `HEAD`, `git config user.name`, et le champ `signed_by` des specs. En compagnon, les commits du dépôt du code et ceux du compagnon, et les specs du compagnon. La prose des traces n'est pas lue : un nom de trace a toujours une source, et c'est elle qu'on lit (le réglage du nom de celui qui décide, prévu par FIX-104, s'ajoutera aux sources dans ce chantier-là).
  - Écartés : les noms terminés par `[bot]`, `GitHub` (committer des fusions faites sur GitHub), `Claude` (l'agent), et la valeur de repli d'un nom inconnu (`inconnu`). L'exclusion porte sur le nom entier, exact : « Claude Dupont » reste.
  - Sortie : une ligne par nom, sans doublon (comparaison après retrait des espaces aux bords ; deux casses donnent deux entrées), dans l'ordre de `localeCompare`. Pas de limite de nombre.
- **Site** : la règle, ses exceptions et son contrôle par la revue sont décrits pour le lecteur (vouvoyé).
- **Ce dépôt** : chaque nom de personne réelle hors exception est remplacé, y compris le login du propriétaire employé comme signataire, `user.name` ou trace dans les tests et le site.

Hors périmètre :
- un contrôle bloquant automatique (hook, `close-check`) : la règle se tient par l'agent qui écrit et le relecteur qui juge, la CLI ne fait que donner les noms ;
- réécrire l'auteur et le committer des commits git : ils servent seulement de source de noms ;
- nettoyer les documents des chantiers clos ;
- la lecture des traces de validation en prose.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Agents : `plugins/atelier/agents/implementer.md`, `reviewer.md`, `test-reviewer.md`.
- Skills : `write-tests/SKILL.md` (règle à l'écriture des tests, noms passés au relecteur de tests), `review/SKILL.md` (noms passés au reviewer), `list/SKILL.md` (exemple à neutraliser).
- CLI : une commande des noms (domaine à fixer au plan, logique pure dans `lib/<domaine>.mjs`, lectures de git et du disque dans `lib/cli/<domaine>.mjs`) ; `gitUserName` existe déjà dans `lib/cli/common.mjs` ; la clé `signed_by` et `inconnu` viennent de `VOCABULARY` (ADR 0009), les noms de fichiers de `FIXED_NAMES` (ADR 0015). ADR 0026 : la liste conditionne un point de revue, la CLI la calcule, la skill la transmet.
- Occurrences à remplacer sur ce dépôt (tests de chantiers clos, rouverts par `/atelier:write-tests`) : `test/adr-companion.test.mjs`, `test/helpers-adr.mjs`, `test/adr-accept.test.mjs`, `test/review-points-numbering.test.mjs`, `test/review-points-checks.test.mjs`, `test/review-points-validation.test.mjs`, `test/follow-ups-checks.test.mjs` ; `skills/list/SKILL.md` ; `site/fondations/chantier.md` (exemple `signed_by:`). Les préfixes de branche `<login>/…` des tests de branches restent (identifiant technique).
- Site : `site/agent/revue.md` (liste de contrôle), `site/cycle/implementation.md` ou `site/agent/collaborer.md` (règle à l'écriture), `site/reference/commandes.md` si la commande est publique.
- Un ADR de portée projet consigne la règle (ADR 0014) : ADR 0042, proposé.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune : les choix du cadrage sont dans `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné un dépôt dont les commits ont des auteurs et des committers, un `user.name` configuré et des specs dont `signed_by` est rempli, quand on lance la commande des noms, alors elle rend chaque nom de ces trois sources une seule fois, une ligne par nom, dans l'ordre de `localeCompare`, deux casses d'un même nom donnant deux lignes.
- [ ] AC-2 : Étant donné un dépôt sans commit, sans `user.name` et sans chantier, quand on lance la commande des noms, alors elle rend une liste vide, sans erreur.
- [ ] AC-3 : Étant donné un projet en mode compagnon, quand on lance la commande des noms, alors elle rend les auteurs et committers du dépôt du code et du compagnon, et les signataires des specs du compagnon.
- [ ] AC-4 : Étant donné une spec en brouillon (`signed_by` vide), un `signed_by` qui vaut la valeur de repli d'un nom inconnu, et des traces de validation en prose (« acceptée par X »), quand on lance la commande des noms, alors aucun nom vide, ni la valeur de repli, ni un nom tiré de la prose n'apparaît.
- [ ] AC-5 : Étant donné l'agent `implementer` et la skill `/atelier:write-tests`, quand on les lit, alors ils interdisent d'écrire le nom d'une personne réelle là où le §2 l'interdit, prescrivent « l'utilisateur » ou un nom fictif (y compris pour un signataire simulé), et énoncent les trois exceptions, dont la consignation d'une demande explicite dans `decisions.md`. Vérifié par revue.
- [ ] AC-6 : Étant donné l'agent `reviewer`, quand on le lit, alors il vérifie à chaque revue que le diff n'introduit aucun des noms reçus, ni le nom d'une autre personne réelle identifiable, hors exceptions (une demande explicite se reconnaît à son entrée de `decisions.md`), classe un manquement en bloquant et le cite par son emplacement, sans recopier le nom ; `/atelier:review` lui transmet la sortie de la commande des noms et poursuit sans elle si elle échoue, en le signalant. Vérifié par revue.
- [ ] AC-7 : Étant donné l'agent `test-reviewer`, quand on le lit, alors il signale un nom de personne réelle dans les tests relus, par son emplacement, sans recopier le nom ; `/atelier:write-tests` lui transmet la sortie de la commande des noms, et poursuit sans elle si elle échoue, en le signalant. Vérifié par revue.
- [ ] AC-8 : Étant donné le site, quand on le lit, alors la règle, ses exceptions et son contrôle par la revue y sont décrits en vouvoyant le lecteur, la liste de contrôle de la revue (`site/agent/revue.md`) porte la ligne correspondante, et l'exemple `signed_by:` porte un nom fictif. Vérifié par revue.
- [ ] AC-9 : Étant donné ce dépôt à la fin du chantier, quand on cherche les noms rendus par la commande des noms, et le prénom de l'utilisateur, dans l'arbre hors des documents des chantiers clos, alors seules restent des occurrences couvertes par les exceptions : traces de validation, login comme identifiant technique ; les fichiers listés au §3 n'en contiennent plus, ni le dossier de FEAT-115 hors de ses traces. Vérifié par revue (recherche sur l'arbre).
- [ ] AC-10 : Étant donné la règle, quand le chantier est clos, alors l'ADR 0042, accepté, la consigne avec ses trois exceptions.
- [ ] AC-11 : Étant donné des commits dont l'auteur ou le committer est `dependabot[bot]`, `GitHub`, `Claude` ou `Claude Dupont`, quand on lance la commande des noms, alors `dependabot[bot]`, `GitHub` et `Claude` ne sont pas rendus, et `Claude Dupont` l'est.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, lecture locale de documents déjà présents dans le dépôt.
- Performance : un `git log` par dépôt lu et une lecture des specs par appel ; quelques centaines de noms possibles sur un dépôt d'équipe, acceptés sans limite.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : c'est l'objet du chantier ; la commande relit des noms déjà présents dans git et les specs, sans les écrire nulle part ; les relecteurs ne les recopient pas.
- Compatibilité : Node ≥ 22, sans dépendance (ADR 0026) ; mode projet et compagnon.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Noms fictifs uniquement (« Alice Martin », « Bob », « Claude Dupont »), jamais celui d'une personne réelle : le chantier s'applique sa propre règle.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-31 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : supervision `full`, TDD oui.
