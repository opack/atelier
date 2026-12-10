---
id: FEAT-115
type: FEAT
title: Aucun nom de personne réelle dans le code
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-115-aucun-nom-reel-code
created_at: 2026-12-10
signed_by:
signed_at:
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
Règle de la méthode : l'agent n'écrit jamais le nom d'une personne réelle (l'utilisateur, une personne citée dans la conversation ou les documents) dans le code, les tests, les commentaires, les métadonnées (par exemple `plugin.json`, `package.json`) ni la documentation du projet (site, README, ADR). Il écrit « l'utilisateur », « le signataire », ou un nom fictif pour une donnée de test.

Deux exceptions :
- les **traces de validation** dans les documents de chantier (`spec.md`, `decisions.md`, `review.md`, `report.md` : `signed_by`, « acceptée par X », « validée par Y ») : elles disent qui a décidé, c'est leur rôle ;
- un **login de dépôt** employé comme identifiant technique (préfixe de branche dans une donnée de test, champ `author` ou propriétaire d'une marketplace, chemin `<login>/<dépôt>` d'une URL).

Qui la porte :
- **Écrire** : l'agent `implementer` et la skill `/atelier:write-tests` énoncent la règle et ses exceptions.
- **Contrôler** : le `reviewer` la vérifie sur le diff à chaque revue (tranche, chantier, ensemble d'un EPIC) et le `test-reviewer` sur les tests qu'il relit ; un nom réel hors exception est un point bloquant.
- **Savoir quels noms sont réels** : une commande de la CLI rend les noms des personnes connues du projet : auteurs et committers des commits git, signataires des specs, noms des traces de validation des documents de chantier. Elle écarte les comptes qui ne sont pas des personnes : les noms terminés par `[bot]`, le committer des fusions faites sur GitHub (`GitHub`) et l'agent (`Claude`). `/atelier:review` et `/atelier:write-tests` passent cette liste au relecteur, qui ne voit pas la conversation.
- **Site** : la règle et ses exceptions sont décrites pour le lecteur (vouvoyé), avec le contrôle de la revue.
- **Ce dépôt** : les deux occurrences du contexte sont remplacées.

Hors périmètre :
- un contrôle bloquant automatique (hook, `close-check`) : la règle se tient par l'agent qui écrit et le relecteur qui juge, la CLI ne fait que donner les noms ;
- réécrire l'auteur et le committer des commits git (métadonnées de git, pas du contenu du projet) : ils servent seulement de source de noms ;
- les documents de chantier des chantiers clos, et les traces de validation en général ;
- les noms de tiers légitimement cités par le contenu du projet à la demande explicite de l'utilisateur (voir §4).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- Agents : `plugins/atelier/agents/implementer.md`, `reviewer.md` (point 2 « Sécurité » ou point dédié), `test-reviewer.md`.
- Skills : `write-tests/SKILL.md` (règle à l'écriture des tests, noms passés au relecteur de tests), `review/SKILL.md` (noms passés au reviewer, §2), `list/SKILL.md` (exemple à neutraliser).
- CLI : une lecture des noms (domaine à fixer au plan, logique pure dans `lib/<domaine>.mjs`, lecture du disque dans `lib/cli/<domaine>.mjs`) ; les marqueurs des traces (« acceptée par », « validée par », `signed_by`) viennent de `VOCABULARY` (ADR 0009), les noms de fichiers de `FIXED_NAMES` (ADR 0015).
- ADR 0026 : la liste des noms conditionne un point de revue : la CLI la calcule, la skill la transmet.
- Test à corriger : `plugins/atelier/test/adr-companion.test.mjs` (signataire d'un test d'acceptation d'ADR), d'un chantier clos.
- Site : `site/agent/revue.md` (liste de contrôle), `site/cycle/implementation.md` ou `site/agent/collaborer.md` (règle à l'écriture), `site/reference/commandes.md` si la commande est publique.
- Un ADR de portée projet consigne la règle (elle s'impose aux chantiers suivants, ADR 0014).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Nom écrit à la demande explicite de l'utilisateur (licence, crédits, champ `author` de son propre paquet) : troisième exception, ou la règle reste absolue ? Proposition : exception, l'agent n'écrit le nom que si l'utilisateur le demande pour cet endroit précis, et la revue le traite en exception acceptée.
- Nom réel dans le diff : bloquant (proposé) ou à discuter ?

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un dépôt dont les commits ont des auteurs et des committers, et des chantiers dont les specs portent `signed_by` et dont `decisions.md`, `review.md` et `report.md` portent des traces de validation (« acceptée par X », « validée par Y »), quand on lance la commande des noms, alors elle rend chaque nom de ces trois sources une seule fois (dédoublonné, casse d'origine), trié, sans les mots qui suivent le nom dans la phrase.
- [ ] AC-11 : Étant donné des commits dont l'auteur ou le committer est `dependabot[bot]`, `GitHub` ou `Claude`, et une trace « acceptée par Claude », quand on lance la commande des noms, alors aucun de ces noms n'est rendu, et les autres noms de ces commits le sont.
- [ ] AC-2 : Étant donné un projet sans chantier, ou des chantiers sans signataire ni trace, quand on lance la commande des noms, alors elle rend une liste vide, sans erreur.
- [ ] AC-3 : Étant donné un projet en mode compagnon, quand on lance la commande des noms, alors elle lit les documents de chantier du compagnon.
- [ ] AC-4 : Étant donné une spec en brouillon (`signed_by` vide) ou une trace sans nom (« acceptée par » en fin de ligne), quand on lance la commande des noms, alors aucun nom vide ni aucun mot parasite n'apparaît.
- [ ] AC-5 : Étant donné l'agent `implementer` et la skill `/atelier:write-tests`, quand on les lit, alors ils interdisent d'écrire le nom d'une personne réelle dans le code, les tests, les commentaires, les métadonnées et la documentation du projet, prescrivent « l'utilisateur » ou un nom fictif, et énoncent les exceptions du §2. Vérifié par revue.
- [ ] AC-6 : Étant donné l'agent `reviewer`, quand on le lit, alors il vérifie à chaque revue que le diff n'introduit aucun des noms reçus (ni le nom d'une autre personne réelle identifiable) hors exceptions, et classe un manquement en bloquant ; `/atelier:review` lui transmet la sortie de la commande des noms. Vérifié par revue.
- [ ] AC-7 : Étant donné l'agent `test-reviewer`, quand on le lit, alors il signale un nom de personne réelle dans les tests relus ; `/atelier:write-tests` lui transmet la sortie de la commande des noms. Vérifié par revue.
- [ ] AC-8 : Étant donné le site, quand on le lit, alors la règle, ses exceptions et son contrôle par la revue y sont décrits, en vouvoyant le lecteur, et la liste de contrôle de la revue (`site/agent/revue.md`) porte la ligne correspondante. Vérifié par revue.
- [ ] AC-9 : Étant donné ce dépôt à la fin du chantier, quand on cherche les noms rendus par la commande des noms hors de `docs/work-items/`, alors seules restent des occurrences couvertes par les exceptions (login de dépôt) : `skills/list/SKILL.md` et `test/adr-companion.test.mjs` n'en contiennent plus. Vérifié par revue (recherche sur l'arbre).
- [ ] AC-10 : Étant donné la règle, quand le chantier est clos, alors un ADR accepté la consigne, avec ses exceptions.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, lecture locale de documents déjà présents dans le dépôt.
- Performance : une lecture des documents de chantier et un seul `git log` par appel ; une centaine de chantiers.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : c'est l'objet du chantier ; la commande ne fait que relire des noms déjà écrits dans les traces, sans les écrire ailleurs.
- Compatibilité : Node ≥ 22, sans dépendance (ADR 0026) ; mode projet et compagnon.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Noms fictifs uniquement (« Alice Martin », « Bob »), jamais celui d'une personne réelle : le chantier s'applique sa propre règle.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
