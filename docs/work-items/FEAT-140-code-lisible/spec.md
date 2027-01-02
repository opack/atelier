---
id: FEAT-140
type: FEAT
title: Code lisible : fichiers de référence et relecture de la clarté
status: done
branch: feat/FEAT-140-code-lisible
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-24
rel_depends_on: FEAT-133
spec_reviewed_at: 2026-12-24
slice_tdd: 
adrs_reviewed: 0069
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 46c44b7efcd6bf508eb95777974a1a6c8a310626
last_slice: 4
reviewed_commit: 07b340cd7c1b9cc15c04ccc83171122ee99ff53a
done_at: 2026-12-27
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

**Fichiers de référence.** Un projet peut fournir deux ou trois fichiers à imiter, dans `docs/code-references/`, à la racine d'atelier (celle du projet, ou du compagnon).

- Ce sont des **copies**, versionnées à part du code : la référence ne suit pas la dérive du code dont elle est tirée. L'utilisateur peut les retoucher pour les rendre exemplaires.
- Le dossier est fixe, sans réglage, et son nom ne dépend d'aucun agent (EPIC-135) (SD1).
- **Les agents le lisent, l'utilisateur seul l'écrit.** La garde refuse à un agent d'y créer ou d'y modifier un fichier, même en débrayage. Comme ailleurs, elle couvre les outils d'édition, pas le shell (ADR 0004) : `reviewer` signale toute modification du dossier dans le diff, que l'utilisateur confirme (SD14).
- L'utilisateur commite lui-même ses copies, et les pousse en compagnon : `atelier commit-docs` ne prend pas ce dossier (SD15).
- Un `README.md` y donne, pour chaque fichier, une ligne : ce qu'il faut y imiter. Sans lui, l'agent lit les fichiers et signale son absence (SD13).
- Une référence montre un style (découpage, noms, commentaires), jamais une règle métier ni une API à reprendre.
- Un dossier absent ou vide n'est pas une erreur : les règles ci-dessous s'appliquent seules, sans avertissement.
- Pour ce dépôt, choix de l'utilisateur : des copies de `lib/identifiers.mjs` (logique pure) et de `lib/cli/list-open.mjs` (entrées et sorties) de `plugins/atelier/`, qu'il pose lui-même.

**Règles de lisibilité.** Elles valent sans fichier de référence. En cas de désaccord, une convention écrite du projet l'emporte, puis une référence, puis ces règles (SD7). Elles valent pour tout langage, sauf là où sa syntaxe ou son guide de style officiel dit le contraire (les noms courts en Go, par exemple) ; une règle mécanique ou propre à un langage, comme les accolades, relève du linter du projet, pas de ces règles.

1. La fonction principale se lit comme un sommaire ; les détails sont dans des fonctions nommées, au-dessus ou en dessous selon l'usage du projet.
2. Un nom dit ce que la chose est dans le domaine, pas sa forme (`data`, `info`, `result`) ; ni une lettre seule, ni une phrase.
3. Un commentaire dit pourquoi, ou le contrat que la signature ne montre pas (cas `null`, erreur, exemple). S'il doit expliquer comment, le découpage est à revoir (SD7).
4. Pas de paramètre, d'option ni de valeur rendue qui ne sert qu'à contourner un mauvais découpage.
5. Pas de protection contre un cas qui ne peut pas arriver.
6. Une valeur calculée qui ressert, ou une chaîne de calculs à manipuler ensuite, reçoit un nom ; pas une valeur évidente sur place.
7. Une ligne vide sépare les groupes de lignes qui produisent ensemble un résultat, jamais chaque instruction.

Ces règles guident ce qui s'écrit. Retirer ou fusionner ce qui existe déjà (cas, protection, paramètre, valeur rendue) suit l'ADR 0066 : une preuve nommée, sinon le code reste et se signale (SB1). Exception du même ADR : jusqu'à la fin de la passe, un ajout de la tranche en cours qu'aucune exigence ne sert se retire sans preuve (SD17).

**Transmission.** `atelier status --json` donne le chemin du dossier, ou `null`. `/atelier:write-tests`, `/atelier:build` et `/atelier:review` le passent à `test-writer`, `test-reviewer`, `implementer` et `reviewer`, qui ne le devinent jamais. `overfit-checker` ne le reçoit pas (SD9).

**Écriture.** `implementer` lit les références et suit ces règles quand il écrit et pendant la passe de refactorisation de FEAT-133. Pour un point de relecture, il écrit sa correction selon ces règles et la relit avant de la rendre ; la passe étant finie, il ne la réécrit que si un test l'exerce, sinon il signale ce qui reste peu clair (ADR 0066) (SB2). `test-writer` suit les mêmes règles pour le code des tests, avant leur gel : un test figé peu lisible le reste.

**Relecture du code.** `reviewer` juge la clarté du code de chaque tranche, avec ou sans TDD.

- Pour chaque fonction ajoutée ou modifiée, il doit pouvoir dire en une phrase ce qu'elle fait, à partir du code seul. S'il hésite, il cherche pourquoi : une règle ou une référence l'explique, c'est un point ; sinon, une information (SD6).
- Le point nomme la règle ou la référence en cause et propose la réécriture. Il ne porte que sur ce que le diff ajoute ou dégrade ; un défaut antérieur est une information (SD5).
- Il n'est jamais bloquant. C'est une correction directe si une seule réécriture raisonnable s'impose, une décision sinon, sans scénario d'échec à démontrer.
- Un point qui demande de retirer ou de fusionner un cas, une protection, un paramètre ou une valeur rendue suit l'ADR 0066 : preuve nommée, sinon information (SB1).
- Les règles actuelles sur le hors périmètre, les interfaces publiques, les tests figés et la relance l'emportent. La clarté des copies de référence n'est pas jugée (SD4).

**Relecture des tests.** `test-reviewer` signale, avant le gel, un test dont la lecture ne dit pas ce qu'il vérifie : correction directe pour un test nouveau, reformulé sans changer ses assertions ; décision pour un test déjà figé ou un fichier à relire en entier (ADR 0036) (SD8, SD19).

**Site.** Les pages qui décrivent l'implémentation, la revue et la configuration d'un projet sont mises à jour, ainsi que `reference/limites.md` (écriture par le shell).

**Hors périmètre** :
- réécrire le code existant d'atelier ;
- un linter, un seuil de complexité ou un contrôle automatique de la clarté ;
- un nouveau sous-agent, une nouvelle commande ou un réglage ;
- `planner` : à juger après l'essai (SD11) ;
- la création des références par `/atelier:init` ;
- la lisibilité des documents, des skills et des agents (EPIC-131).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Textes : `implementer`, `reviewer`, `test-writer` et `test-reviewer` dans `agents/` ; `build`, `review` et `write-tests` dans `skills/`.
- CLI : nom du dossier dans `FIXED_NAMES` (`lib/common.mjs`), refus dans `lib/write-guard.mjs` à côté de celui de `.claude/atelier.json`, projet et compagnon, chemin rendu par `atelier status --json`.
- Avec les chemins libres par défaut (`docs/**`), une retouche de l'utilisateur ne compte pas comme du code : ni contrôles relancés, ni revue périmée. Un projet qui a changé `freePaths` perd cet avantage : une retouche hors chantier y déclenche aussi le signalement de fin de tour.
- Une copie nommée comme un test (`*.test.*`) serait prise pour un test du projet : le site conseille de la nommer autrement (SD13).
- Les copies ne doivent être ni testées, ni compilées, ni analysées par les outils du projet : le site conseille d'exclure le dossier du typage, du lint et de la publication de la documentation. Rien à faire pour ce dépôt (SD16).
- La partie CLI est de la logique vérifiable : le plan peut proposer de mener sa tranche en TDD, le reste du chantier sans.
- ADR 0061 : la lisibilité reste une limite à la réduction, jamais une exigence qui justifie une abstraction.
- ADR 0066 : il ne dispense de preuve que les points de forme (nom, commentaire, forme), pas ceux qui retirent du code.
- EPIC-131 : son lot 3 plafonne les mots des skills et des agents ; noter au bilan les mots ajoutés.
- La règle « une référence est une copie, pas un fichier vivant » s'impose aux chantiers suivants : ADR à proposer au plan, qui juge aussi si la lecture seule en mérite un second (SD20).
- Le plugin actif sur ce dépôt est celui de `main` (ADR 0008), d'où l'essai de l'AC-7.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune : l'emplacement, les fichiers de ce dépôt et le cas des tests sont tranchés (§2).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un projet qui a un dossier de références, quand `implementer` écrit le code d'une tranche, mène la passe de refactorisation ou corrige un point, alors ses instructions lui font lire ces fichiers et leur `README.md`, et en imiter le style ; il en va de même pour `test-writer`, et `reviewer` et `test-reviewer` s'en servent pour juger (vérifié par revue).
- [ ] AC-2 : Étant donné un projet dont le dossier de références est absent ou vide, quand une tranche est menée, alors les règles de lisibilité du §2 s'appliquent seules, sans erreur ni avertissement (vérifié par revue).
- [ ] AC-3 : Étant donné les instructions d'`implementer` et de `reviewer`, quand on les lit, alors les sept règles du §2 y figurent, formulées pour chaque rôle ; celles de `test-writer` et de `test-reviewer` les appliquent au code des tests, avant leur gel (vérifié par revue).
- [ ] AC-4 : Étant donné une tranche avec ou sans TDD, quand `reviewer` la relit, alors il juge la clarté de chaque fonction ajoutée ou modifiée ; chaque point nomme la règle ou la référence en cause et la réécriture proposée, et se classe en correction directe ou en décision, jamais en bloquant ; un retrait sans preuve et un défaut antérieur au diff sont des informations (vérifié par revue et par l'essai de l'AC-7).
- [ ] AC-5 : Étant donné la correction d'un point de relecture, quand `implementer` la rend, alors il l'a écrite selon les règles du §2 et relue dans le même lancement, sans passe supplémentaire ; il ne l'a réécrite que si un test l'exerce, et signale sinon ce qui reste peu clair (vérifié par revue).
- [ ] AC-6 : Étant donné ce dépôt, quand le chantier se clôt, alors son dossier de références contient les copies d'`identifiers.mjs` et de `list-open.mjs` et leur `README.md`, posés et commités par l'utilisateur, et `npm test` ne les exécute pas (vérifié par revue et par la CI).
- [ ] AC-7 : Étant donné un projet d'essai avec des références et deux petites tranches sans TDD, menées une fois avec le plugin de `main` et une fois avec celui de la branche, quand les codes sont présentés à l'utilisateur sous A et B, avec un choix par tranche et un ordre tiré au sort à chaque fois, révélé après les choix, alors il préfère celui de la branche au moins une fois et jamais celui de `main` ; sinon, le chantier est revu avec lui avant toute fusion. Après le premier essai, partagé sur la tranche 2, celle-ci est refaite avec les deux plugins et son nouveau choix remplace le premier ; celui de la tranche 1 reste acquis. Une `/atelier:review` y est aussi lancée avec le plugin de la branche, sur un défaut de clarté placé exprès, qu'elle signale et classe selon l'AC-4 (vérifié par cet essai, consigné au bilan avec son coût en temps et en jetons) (SD10, SD18).
- [ ] AC-8 : Étant donné le site, quand on lit les pages sur l'implémentation, la revue et la configuration d'un projet, alors elles décrivent les références, les règles et le classement des points de clarté, et `npm run build` passe dans `site/` (vérifié par revue et par la CI du site).
- [ ] AC-9 : Étant donné un projet ou un compagnon, quand `atelier status --json` est lancé, alors il rend le chemin absolu de `docs/code-references`, et `null` si le dossier est absent ou vide (vérifié par test).
- [ ] AC-10 : Étant donné un projet ou un compagnon, quand un agent crée ou modifie un fichier de `docs/code-references/` par un outil d'édition, avec ou sans chantier signé, débrayage compris, alors la garde refuse et dit que l'utilisateur seul écrit ce dossier ; en compagnon, le même chemin dans le dépôt du client garde les règles ordinaires (vérifié par test).
- [ ] AC-11 : Étant donné `/atelier:write-tests`, `/atelier:build` et `/atelier:review`, quand on lit leurs textes, alors chacune passe à ses sous-agents concernés le chemin rendu par `atelier status --json`, ou leur dit qu'il n'y en a pas (vérifié par revue) (SD9).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : l'utilisateur seul écrit les références, ce que la garde contrôle ; une référence ne contient ni secret ni donnée réelle.
- Performance : deux ou trois fichiers de plus à lire par lancement des quatre sous-agents concernés, aucun lancement supplémentaire ; coût constaté à l'essai.
- Accessibilité : N/A pour atelier (textes d'agents et pages du site au format existant).
- Données personnelles : N/A, aucune donnée lue ou écrite.
- Compatibilité : aucun format existant ne change (ADR 0037) ; un projet sans références garde le même déroulé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Un projet d'essai avec des références, deux petites tranches à la logique non triviale et peu testée, et un défaut de clarté à faire trouver par la revue : à écrire au plan pour l'AC-7.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-27 : règles de lisibilité du §2 portées de cinq à sept (règle 2 complétée, règles 6 et 7 ajoutées, langages précisés), AC-3 et AC-7 adaptés, la tranche 2 de l'essai étant refaite ; parce que le premier essai est partagé sur cette tranche et que les critères donnés par l'utilisateur n'étaient pas écrits.
- 2027-01-01 : `tdd: no` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
