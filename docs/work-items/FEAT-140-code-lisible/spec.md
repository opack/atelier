---
id: FEAT-140
type: FEAT
title: Code lisible : fichiers de référence et relecture de la clarté
status: draft
tdd: no
supervision: full         # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/elegant-johnson-tyfkq3
created_at: 2026-12-23
signed_by:
signed_at:
rel_depends_on: FEAT-133
---

# FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Le code qu'atelier fait écrire marche, mais se lit mal : l'agent ajoute un paramètre, un cas ou un commentaire là où un développeur aurait repris la structure. Exemple dans ce dépôt, `lib/cli/next-step.mjs` : `activeState` rend neuf valeurs et demande six lignes de commentaire, surtout pour expliquer un de ses paramètres.

FEAT-133 ajoute la passe qui réduit et clarifie le code de chaque tranche. Il lui manque de quoi juger ce qui est clair :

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
- Emplacement proposé : `.claude/references/`, à la racine d'atelier (projet ou compagnon) (§4, question 1).
- Un `README.md` y donne, pour chaque fichier, une ligne : ce qu'il faut y imiter.
- L'utilisateur choisit les fichiers. Un agent ne les modifie, n'en ajoute et n'en retire que si l'utilisateur le demande.
- Une référence montre un style (découpage, noms, commentaires), jamais une règle métier ni une API à reprendre.
- Sans ce dossier, les règles ci-dessous s'appliquent seules, sans avertissement.

**Règles de lisibilité.** Elles valent sans fichier de référence ; une convention du projet ou une référence l'emporte en cas de désaccord.

- La fonction principale se lit comme un sommaire ; les détails sont dans des fonctions nommées, en dessous.
- Un nom dit ce que la chose est dans le domaine, pas sa forme (`data`, `facts`, `known`).
- Un commentaire dit pourquoi. S'il doit expliquer comment, le découpage est à revoir.
- Pas de paramètre, d'option ni de valeur rendue qui ne sert qu'à contourner un mauvais découpage.
- Pas de protection contre un cas qui ne peut pas arriver.

**Écriture.** `implementer` lit les références et suit ces règles quand il écrit et pendant la passe de refactorisation de FEAT-133. Quand il corrige un point de relecture, il relit et clarifie sa correction avant de la rendre, dans le même lancement : aucune passe de plus, la règle d'EPIC-131 ne change pas. Ce qui se clarifie sans test reste défini par l'ADR 0066.

**Relecture.** `reviewer` juge la clarté du code de chaque tranche, avec ou sans TDD.

- Pour chaque fonction ajoutée ou modifiée, il doit pouvoir dire en une phrase ce qu'elle fait, à partir du code seul. S'il hésite ou se trompe, c'est un point.
- Le point nomme la règle ou la référence en cause et propose la réécriture. Une préférence sans règle ne se signale pas.
- Il n'est jamais bloquant. C'est une correction directe si une seule réécriture raisonnable s'impose, une décision sinon, sans scénario d'échec à démontrer. Les règles actuelles sur le hors périmètre, les interfaces publiques, les tests figés et la relance l'emportent.

**Site.** Les pages qui décrivent l'implémentation, la revue et la configuration d'un projet sont mises à jour.

**Hors périmètre** :
- réécrire le code existant d'atelier ;
- un linter, un seuil de complexité ou un contrôle automatique de la clarté ;
- un nouveau sous-agent, une nouvelle commande ou une nouvelle option ;
- la création des références par `/atelier:init` ;
- la lisibilité des documents, des skills et des agents (EPIC-131).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Textes : `agents/implementer.md`, `agents/reviewer.md`, `skills/build/SKILL.md` si la mission transmise doit citer les références. FEAT-133 modifie les mêmes : l'implémentation commence après sa fusion.
- `.claude/**` est un chemin libre par défaut (`freePaths`) : aucune retouche de la CLI n'est nécessaire, mais la garde n'empêche pas un agent d'y écrire. Seules la consigne et la revue du diff protègent les références.
- Les copies ne doivent être ni testées, ni compilées, ni analysées par les outils du projet : à vérifier au plan pour ce dépôt.
- ADR 0061 : la lisibilité reste une limite à la réduction, jamais une exigence qui justifie une abstraction.
- ADR 0066 : un point de lisibilité d'un relecteur se traite comme tout point de revue, sans preuve.
- EPIC-131 : son lot 3 plafonne les mots des skills et des agents ; noter au bilan les mots ajoutés.
- La règle « une référence est une copie, pas un fichier vivant » s'impose aux chantiers suivants : ADR à proposer au plan.
- Le plugin actif sur ce dépôt est celui de `main` (ADR 0008), d'où l'essai de l'AC-7.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

À trancher par l'utilisateur avant la signature :

1. **Emplacement des références.** L'utilisateur propose un sous-dossier versionné de `.atelier/`. Ce dossier est l'état local d'atelier : ignoré par git, refusé en écriture par la garde, exclu du calcul de l'état du code. L'y mettre demande une exception dans la garde et dans le `.gitignore` de chaque projet, donc du code et des tests. Proposition : `.claude/references/`, déjà versionné et libre, sans code.
2. **Fichiers de référence de ce dépôt.** Lesquels copier, et faut-il les retoucher d'abord ?
3. **Code des tests.** `test-writer` et `test-reviewer` suivent-ils les mêmes règles ? Proposition : oui, en une ligne chacun, parce qu'un test figé peu lisible le reste.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un projet qui a un dossier de références, quand `implementer` écrit le code d'une tranche, mène la passe de refactorisation ou corrige un point, alors ses instructions lui font lire ces fichiers et leur `README.md`, en imiter le style et ne pas les modifier (vérifié par revue).
- [ ] AC-2 : Étant donné un projet sans dossier de références, quand une tranche est menée, alors les règles de lisibilité du §2 s'appliquent seules, sans erreur ni avertissement (vérifié par revue).
- [ ] AC-3 : Étant donné les instructions d'`implementer` et de `reviewer`, quand on les lit, alors les cinq règles du §2 y figurent, formulées pour chaque rôle (vérifié par revue).
- [ ] AC-4 : Étant donné une tranche avec ou sans TDD, quand `reviewer` la relit, alors il juge la clarté de chaque fonction ajoutée ou modifiée ; chaque point nomme la règle ou la référence en cause et la réécriture proposée, et se classe en correction directe ou en décision, jamais en bloquant (vérifié par revue et par l'essai de l'AC-7).
- [ ] AC-5 : Étant donné la correction d'un point de relecture, quand `implementer` la rend, alors il l'a relue et clarifiée dans le même lancement, sans passe supplémentaire (vérifié par revue).
- [ ] AC-6 : Étant donné ce dépôt, quand le chantier se clôt, alors il contient les fichiers de référence choisis et validés par l'utilisateur, avec leur `README.md`, et `npm test` ne les exécute pas (vérifié par revue et par la CI).
- [ ] AC-7 : Étant donné une même petite tranche sans TDD, menée une fois avec le plugin de `main` (FEAT-133 compris) et une fois avec celui de la branche, quand l'utilisateur compare les deux codes sans savoir lequel vient d'où, alors il préfère celui de la branche ; sinon, le chantier est revu avec lui avant toute fusion (vérifié par cet essai, consigné au bilan avec son coût en temps et en jetons).
- [ ] AC-8 : Étant donné le site, quand on lit les pages sur l'implémentation, la revue et la configuration d'un projet, alors elles décrivent les références, les règles et le classement des points de clarté, et `npm run build` passe dans `site/` (vérifié par revue et par la CI du site).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : aucun droit nouveau ; une référence ne contient ni secret ni donnée réelle.
- Performance : deux ou trois fichiers de plus à lire par lancement d'`implementer` et de `reviewer`, aucun lancement supplémentaire ; coût constaté à l'essai.
- Accessibilité : N/A pour atelier (textes d'agents et pages du site au format existant).
- Données personnelles : N/A, aucune donnée lue ou écrite.
- Compatibilité : aucun format lu par la CLI ne change (ADR 0037) ; un projet sans références garde le même déroulé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Une petite tranche d'essai avec de la logique non triviale et peu de tests, à écrire au plan pour l'AC-7.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
