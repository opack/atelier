---
id: FEAT-140
type: FEAT
title: Code lisible : fichiers de référence et relecture de la clarté
status: draft
tdd: no
supervision: full         # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-140-code-lisible
created_at: 2026-12-23
signed_by:
signed_at:
rel_depends_on: FEAT-133
spec_reviewed_at: 2026-12-24
---

# FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Le code qu'atelier fait écrire marche, mais se lit mal : l'agent ajoute un paramètre, un cas ou un commentaire là où un développeur aurait repris la structure. Exemple dans ce dépôt, `lib/cli/next-step.mjs` : `activeState` rend neuf valeurs et demande six lignes de commentaire, surtout pour expliquer un de ses paramètres.

FEAT-133 a ajouté la passe qui réduit et clarifie le code de chaque tranche. Il lui manque de quoi juger ce qui est clair :

- **Aucun modèle.** L'agent imite le code qui l'entoure. Si ce code se dégrade, il imite la dégradation.
- **Aucune règle concrète.** « La clarté l'emporte » ne dit pas ce qu'est un code clair.
- **Presque aucune relecture.** `reviewer` n'a qu'un mot, « lisibilité », parmi huit dimensions, et rien ne dit comment classer une remarque de clarté.
- **Rien pour les corrections.** Le code écrit pour corriger un point de relecture n'a pas de passe.

Sans ce chantier, l'utilisateur relit et maintient un code correct, mais fatigant à lire.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

L'objectif vaut pour tout le code produit, avec ou sans TDD.

**Fichiers de référence.** Un projet peut fournir deux ou trois fichiers à imiter.

- Ce sont des **copies**, versionnées à part du code : la référence ne suit pas la dérive du code dont elle est tirée. Elle peut être retouchée pour devenir exemplaire.
- Leur dossier est un réglage du projet, `referencesDir` dans `.claude/atelier.json`, `.claude/references` par défaut : un chemin relatif à la racine d'atelier (celle du projet, ou du compagnon).
- Une valeur absolue, qui sort de cette racine ou qui vise `.atelier/` (état local, ignoré par git) est refusée par un message qui nomme la clé.
- Le contenu du dossier n'est pas du code du projet, où qu'il soit : il s'écrit sans chantier signé et ne déclenche pas les contrôles de fin de tour.
- Un `README.md` y donne, pour chaque fichier, une ligne : ce qu'il faut y imiter.
- L'utilisateur choisit les fichiers. Un agent ne les modifie, n'en ajoute et n'en retire que si l'utilisateur le demande.
- Pour ce dépôt, choix de l'utilisateur : `lib/identifiers.mjs` (logique pure) et `lib/cli/list-open.mjs` (entrées et sorties), copiés depuis `plugins/atelier/`.
- Une référence montre un style (découpage, noms, commentaires), jamais une règle métier ni une API à reprendre.
- Sans clé déclarée et sans dossier, les règles ci-dessous s'appliquent seules, sans avertissement. Si la clé est déclarée et que le dossier manque, atelier le signale sans rien bloquer.

**Règles de lisibilité.** Elles valent sans fichier de référence ; une convention du projet ou une référence l'emporte en cas de désaccord.

- La fonction principale se lit comme un sommaire ; les détails sont dans des fonctions nommées, au-dessus ou en dessous selon l'usage du projet.
- Un nom dit ce que la chose est dans le domaine, pas sa forme (`data`, `facts`, `known`).
- Un commentaire dit pourquoi. S'il doit expliquer comment, le découpage est à revoir.
- Pas de paramètre, d'option ni de valeur rendue qui ne sert qu'à contourner un mauvais découpage.
- Pas de protection contre un cas qui ne peut pas arriver.

**Transmission.** La CLI donne le chemin du dossier (`atelier status --json`) ; `/atelier:write-tests`, `/atelier:build` et `/atelier:review` le passent à leurs sous-agents, qui ne le devinent jamais.

**Écriture.** `implementer` lit les références et suit ces règles quand il écrit et pendant la passe de refactorisation de FEAT-133. Quand il corrige un point de relecture, il relit et clarifie sa correction avant de la rendre, dans le même lancement : aucune passe de plus, la règle d'EPIC-131 ne change pas. Ce qui se clarifie sans test reste défini par l'ADR 0066. `test-writer` suit les mêmes règles pour le code des tests, avant leur gel : un test figé peu lisible le reste.

**Relecture.** `test-reviewer` signale, avant le gel, un test dont la lecture ne dit pas ce qu'il vérifie. `reviewer` juge la clarté du code de chaque tranche, avec ou sans TDD.

- Pour chaque fonction ajoutée ou modifiée, il doit pouvoir dire en une phrase ce qu'elle fait, à partir du code seul. S'il hésite ou se trompe, c'est un point.
- Le point nomme la règle ou la référence en cause et propose la réécriture. Une préférence sans règle ne se signale pas.
- Il n'est jamais bloquant. C'est une correction directe si une seule réécriture raisonnable s'impose, une décision sinon, sans scénario d'échec à démontrer. Les règles actuelles sur le hors périmètre, les interfaces publiques, les tests figés et la relance l'emportent.

**Site.** Les pages qui décrivent l'implémentation, la revue et la configuration d'un projet sont mises à jour.

**Hors périmètre** :
- réécrire le code existant d'atelier ;
- un linter, un seuil de complexité ou un contrôle automatique de la clarté ;
- un nouveau sous-agent, une nouvelle commande ou un autre réglage que `referencesDir` ;
- la création des références par `/atelier:init` ;
- la lisibilité des documents, des skills et des agents (EPIC-131).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Textes : `implementer`, `reviewer`, `test-writer` et `test-reviewer` dans `agents/` ; `build`, `review` et `write-tests` dans `skills/`.
- CLI : valeur par défaut dans `DEFAULT_CONFIG` (`lib/common.mjs`), contrôle de la valeur, dossier ajouté aux chemins qui ne sont pas du code (`lib/common-code-paths.mjs`), chemin rendu par `atelier status --json`.
- Réglage du projet et non de l'utilisateur : il change ce que le dépôt reçoit (ADR 0032).
- La garde n'empêche pas un agent d'écrire dans le dossier. Seules la consigne et la revue du diff protègent les références.
- La partie CLI est de la logique vérifiable : le plan peut proposer de mener sa tranche en TDD, le reste du chantier sans.
- Les copies ne doivent être ni testées, ni compilées, ni analysées par les outils du projet : à vérifier au plan pour ce dépôt.
- ADR 0061 : la lisibilité reste une limite à la réduction, jamais une exigence qui justifie une abstraction.
- ADR 0066 : un point de lisibilité d'un relecteur se traite comme tout point de revue, sans preuve.
- EPIC-131 : son lot 3 plafonne les mots des skills et des agents ; noter au bilan les mots ajoutés.
- La règle « une référence est une copie, pas un fichier vivant » s'impose aux chantiers suivants : ADR à proposer au plan.
- Le plugin actif sur ce dépôt est celui de `main` (ADR 0008), d'où l'essai de l'AC-7.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune : l'emplacement, les fichiers de ce dépôt et le cas des tests sont tranchés (§2).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un projet qui a un dossier de références, quand `implementer` écrit le code d'une tranche, mène la passe de refactorisation ou corrige un point, alors ses instructions lui font lire ces fichiers et leur `README.md`, en imiter le style et ne pas les modifier (vérifié par revue).
- [ ] AC-2 : Étant donné un projet sans clé `referencesDir` ni dossier de références, quand une tranche est menée, alors les règles de lisibilité du §2 s'appliquent seules, sans erreur ni avertissement (vérifié par revue).
- [ ] AC-3 : Étant donné les instructions d'`implementer` et de `reviewer`, quand on les lit, alors les cinq règles du §2 y figurent, formulées pour chaque rôle ; celles de `test-writer` et de `test-reviewer` les appliquent au code des tests, avant leur gel (vérifié par revue).
- [ ] AC-4 : Étant donné une tranche avec ou sans TDD, quand `reviewer` la relit, alors il juge la clarté de chaque fonction ajoutée ou modifiée ; chaque point nomme la règle ou la référence en cause et la réécriture proposée, et se classe en correction directe ou en décision, jamais en bloquant (vérifié par revue et par l'essai de l'AC-7).
- [ ] AC-5 : Étant donné la correction d'un point de relecture, quand `implementer` la rend, alors il l'a relue et clarifiée dans le même lancement, sans passe supplémentaire (vérifié par revue).
- [ ] AC-6 : Étant donné ce dépôt, quand le chantier se clôt, alors son dossier de références contient les copies d'`identifiers.mjs` et de `list-open.mjs`, validées par l'utilisateur, avec leur `README.md`, et `npm test` ne les exécute pas (vérifié par revue et par la CI).
- [ ] AC-7 : Étant donné une même petite tranche sans TDD, menée une fois avec le plugin de `main` (FEAT-133 compris) et une fois avec celui de la branche, quand l'utilisateur compare les deux codes sans savoir lequel vient d'où, alors il préfère celui de la branche ; sinon, le chantier est revu avec lui avant toute fusion (vérifié par cet essai, consigné au bilan avec son coût en temps et en jetons).
- [ ] AC-8 : Étant donné le site, quand on lit les pages sur l'implémentation, la revue et la configuration d'un projet, alors elles décrivent les références, les règles et le classement des points de clarté, et `npm run build` passe dans `site/` (vérifié par revue et par la CI du site).
- [ ] AC-9 : Étant donné un projet ou un compagnon, quand `atelier status --json` est lancé, alors il rend le chemin absolu du dossier de références : celui de `referencesDir` si la clé est déclarée, `.claude/references` sinon, et `null` si le dossier n'existe pas (vérifié par test).
- [ ] AC-10 : Étant donné une clé `referencesDir` absolue, qui sort de la racine d'atelier ou qui vise `.atelier/`, quand atelier lit la configuration, alors il refuse la valeur par un message qui nomme la clé ; si la valeur est valide mais que le dossier manque, il le signale sans rien bloquer (vérifié par test).
- [ ] AC-11 : Étant donné un `referencesDir` hors des chemins libres du projet, quand un fichier de ce dossier est modifié sans chantier signé, alors la garde l'autorise et la fin de tour ne lance aucun contrôle pour lui (vérifié par test).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : aucun droit nouveau ; une référence ne contient ni secret ni donnée réelle.
- Performance : deux ou trois fichiers de plus à lire par lancement d'`implementer` et de `reviewer`, aucun lancement supplémentaire ; coût constaté à l'essai.
- Accessibilité : N/A pour atelier (textes d'agents et pages du site au format existant).
- Données personnelles : N/A, aucune donnée lue ou écrite.
- Compatibilité : la clé `referencesDir` est facultative, aucun format existant ne change (ADR 0037) ; un projet sans références garde le même déroulé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Une petite tranche d'essai avec de la logique non triviale et peu de tests, à écrire au plan pour l'AC-7.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
