---
id: FEAT-153
type: FEAT
title: Titre court pour chaque suite de bilan
status: signed
branch: feat/FEAT-153-titre-court-suites
created_at: 2026-12-29
signed_by: Opack
signed_at: 2026-12-30
rel_depends_on: FEAT-151
rel_origin: FEAT-151
spec_reviewed_at: 2026-12-29
---

# FEAT-153 Titre court pour chaque suite de bilan

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Une suite se lit aujourd'hui en entier ou pas du tout. Le 2026-12-29, les 169 suites non fermées de ce dépôt font 176 caractères en médiane et 459 au plus ; deux seulement tiennent en 80 caractères. Ni `atelier follow-ups`, ni `/atelier:follow-ups`, ni la page de la vue d'ensemble ne se parcourent donc d'un coup d'œil, alors que ces suites sont le backlog du projet.

La CLI ne sait pas résumer : le titre doit être écrit dans le bilan, à la clôture.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Format.** Une suite s'écrit avec un titre en gras, puis « : » et sa description, facultative quand le titre suffit :

```
- F1 : **Allonger le délai de npm test sous Windows** : `atelier checks` et le hook de fin coupent la suite.
- F2 : **Essayer la page dans Firefox et Safari**
  - faite le AAAA-MM-JJ : par quoi.
```

- Le titre tient sur la première ligne de la puce, en une phrase courte qui se comprend seule, sans point final ni identifiant de point de revue. Il fait 80 caractères au plus, 60 visés ; la limite se compte sans les astérisques. Il ne contient pas `**` ; un « : » sans texte derrière est un défaut de séparation (SD2).
- La description est le reste de la ligne : une suite s'écrit sur une seule ligne, comme toutes celles de ce dépôt (SD1). Les sous-éléments autres qu'une fermeture se lisent dans le bilan, comme aujourd'hui.
- La forme est la même en français et en anglais : aucun terme de vocabulaire nouveau.

**À la clôture.** Claude écrit le titre avec la suite. `atelier close-check` et `atelier set-status done` refusent un bilan dont une suite, même déjà fermée, n'a pas de titre, a un titre vide ou trop long, ou un texte mal séparé du titre ; le message nomme la suite, le défaut et la forme attendue.

**Lecture des autres bilans.** L'ancien format n'est jamais lu comme un titre (ADR 0037) :
- une suite non fermée sans titre valide (absent, vide, trop long ou mal séparé) reste listée, « sans titre » : `title` vaut `null` et `description` porte tout son texte, tel qu'écrit (SD3). Elle ne fait échouer aucune commande ;
- `atelier follow-ups` avertit en nommant le bilan à corriger ; `atelier overview` n'ajoute ni avertissement ni incohérence, « Sans titre » à côté de la référence suffisant (SD4) ;
- une suite fermée n'est montrée nulle part : son titre n'est ni exigé ni signalé. Les suites déjà fermées de ce dépôt restent telles quelles ;
- `atelier close-follow-up` et `rel_origin: <ID>/Fn` fonctionnent avec ou sans titre.

**Où le titre se lit.**

| Sortie | Titre | Texte complet |
|---|---|---|
| `atelier follow-ups` | sur la ligne de la suite, avec son état et les chantiers qui la reprennent | sur la ligne suivante, en retrait |
| `atelier follow-ups --json`, `atelier overview --json` | `title` (`null` si absent) | `description` (`null` si absente) ; ces deux clés remplacent `text` |
| `/atelier:follow-ups` | liste par titres | sur demande, ou quand la demande ne vise qu'une suite ; le filtre par sujet lit toujours les deux |
| Page de la vue d'ensemble | colonne « Titre », triable, à la place du texte | popup du titre, au survol, au focus et au toucher ; la recherche porte sur les deux |

Dans la page, le titre et le texte de la popup sont en texte simple : les identifiants qu'ils citent ne sont plus des liens, pour ne pas imbriquer deux popups. Les liens vers le chantier d'origine et ceux qui reprennent la suite restent dans leurs colonnes (SD6).

Sans JavaScript, la page montre la description sous le titre.

**Suites existantes.** Dans la dernière tranche, après récupération de la branche de base, toutes les suites non fermées des bilans présents reçoivent un titre, ajouté devant leur texte, qui ne change pas d'un caractère.
- Claude écrit les titres par lots, chacun d'après le texte de la suite et, s'il ne suffit pas, d'après le bilan.
- Un second agent, qui n'a pas les raisons du premier, juge chaque titre : fidèle au texte, compréhensible seul, distinct des autres. Claude corrige une fois ; seuls les désaccords restants vont à l'utilisateur, en une seule liste. Le diff montre tous les titres.
- Si la base apporte ensuite des suites sans titre, elles sont titrées de même avant la clôture, et AC-14 à AC-16 sont revérifiés sur elles, résultat noté dans `decisions.md` (SD7).

**Commit des bilans modifiés.** Ils sont un livrable de ce chantier : un commit par lot, au nom de FEAT-153, qui ne contient que des `report.md`, et non un commit par chantier d'origine, qui en ferait une soixantaine et remplirait l'historique de la page. `atelier commit-docs` refuse les documents d'un autre chantier et n'est pas assoupli pour un besoin unique : ces commits se font par `atelier conventions commit` et git, exception ponctuelle à la convention du dépôt, consignée dans `decisions.md`.

Hors périmètre :
- une commande de titrage ou de migration (ADR 0037) : un autre projet, compagnon compris, se corrige à la main ou par Claude, en suivant l'annonce ;
- renommer le titre d'une suite par une commande ;
- titrer les suites déjà fermées ;
- le titre d'une suite citée dans le tableau des relations ou la popup d'un chantier.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- Rupture de format (ADR 0037) : version mineure au moins, annonce au bilan et dans `site/reference/mises-a-jour.md`, avec la correction à faire à la main.
- Rupture du modèle (ADR 0024) : `text` disparaît, `schemaVersion` monte de 1 (de 4 à 5 après FEAT-151), `types/overview.d.ts` suit.
- Aucune des 267 suites de ce dépôt ne commence par du gras le 2026-12-29 : la forme distingue l'ancien format sans ambiguïté.
- Une seule lecture : `readFollowUpsSection` (`lib/follow-ups.mjs`) rend titre et description ; `closeFollowUp` relit le bilan par elle et doit garder ses garanties.
- `atelier check-merge` : des bilans de chantiers `done` ne gênent pas la fusion, et FEAT-153 encore `signed` la refuse. Rien à changer. `check-commits` accepte des commits au nom de FEAT-153.
- Les `report.md` d'autres chantiers comptent comme fichiers livrés par la tranche qui les titre.
- Les sessions de ce dépôt utilisent le plugin de `main` (ADR 0008) : la clôture de ce chantier, dont le bilan porte le nouveau format, se vérifie avec la CLI de la branche.
- FEAT-151 refond le tableau des suites et sa popup : le plan et le code attendent sa fusion. FEAT-117 et FEAT-92 touchent aussi la page : conflits de fusion possibles.
- À mettre à jour : templates de bilan français et anglais, skills `close` et `follow-ups` (et toute autre qui décrit la forme d'une suite), `site/cycle/cloture.md`, `site/reference/commandes.md`, `site/reference/nomenclature.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un bilan dont les suites ont un titre en gras, avec ou sans description, quand il est lu, alors chaque suite rend son titre sans astérisques et sa description entière ; sans description, celle-ci est `null`.
- [ ] AC-2 : Étant donné un bilan dont une suite n'a pas de titre, a un titre vide, un titre de 81 caractères, un texte qui suit le titre sans « : » ou un « : » sans texte derrière, quand `atelier close-check` est lancée, alors elle refuse en nommant la suite, le défaut et la forme attendue ; un titre de 80 caractères passe.
- [ ] AC-3 : Étant donné un bilan anglais, quand il est lu ou contrôlé, alors les règles d'AC-1 et d'AC-2 s'appliquent à l'identique.
- [ ] AC-4 : Étant donné une suite ouverte titrée et décrite, quand `atelier follow-ups` est lancée, alors une première ligne donne référence, titre, état et date, et la suivante la description en retrait ; sans description, il n'y a pas de seconde ligne. La première ligne d'une suite reprise par un chantier nomme ce chantier, comme avant.
- [ ] AC-5 : Étant donné la même suite, quand `atelier follow-ups --json` et `atelier overview --json` sont lancées, alors elles rendent `title` et `description`, sans `text`, et le `schemaVersion` d'`atelier overview --json` est supérieur de 1 à celui de FEAT-151.
- [ ] AC-6 : Étant donné, dans un bilan clos, une suite non fermée à l'ancien format et une au titre de 81 caractères, quand `atelier follow-ups` est lancée, alors chacune est listée « sans titre » avec son texte tel qu'écrit (en JSON, `title` à `null` et le texte dans `description`), un avertissement sur la sortie d'erreur nomme le bilan et la suite, et la commande sort en 0. Les mêmes suites, fermées, ne sont ni listées ni signalées.
- [ ] AC-7 : Étant donné une suite avec titre et une sans, quand `atelier close-follow-up` ferme l'une ou l'autre, alors seule la ligne de fermeture est ajoutée au bilan.
- [ ] AC-8 : Étant donné des suites titrées, quand la page est générée, alors le tableau a une colonne « Titre » triable, sans la description dans la cellule visible ; une suite sans titre y porte « Sans titre » et se trie en dernier.
- [ ] AC-9 : Étant donné le titre d'une suite dans la page, quand il est survolé, reçoit le focus ou est touché, alors une popup montre la description entière ; Échap la ferme. Pour une suite sans description, le titre n'ouvre rien ; « Sans titre » ouvre la même popup, avec le texte de la suite (SD5). Un identifiant cité dans un titre n'y est pas un lien.
- [ ] AC-10 : Étant donné un mot présent seulement dans la description d'une suite, quand il est saisi dans la recherche du tableau, alors la ligne de cette suite est montrée.
- [ ] AC-11 : Étant donné la page sans JavaScript, quand elle est ouverte, alors la description de chaque suite se lit sous son titre.
- [ ] AC-12 : Étant donné un titre ou une description qui contient du HTML, quand la page le montre, alors il s'affiche comme du texte.
- [ ] AC-13 : Étant donné les templates de bilan français et anglais, quand leurs exemples de suites sont lus par la CLI, alors ils respectent le format.
- [ ] AC-14 : Étant donné ce dépôt à la fin de la dernière tranche, base récupérée, quand `atelier follow-ups` de la branche est lancée, alors aucune suite n'est « sans titre » (vérifié par la commande à la revue du chantier).
- [ ] AC-15 : Étant donné chaque commit de titrage, quand on retire des lignes modifiées le titre ajouté et son séparateur, alors chaque bilan est identique, octet pour octet, à sa version dans le commit parent (vérifié par un script jetable à la revue, résultat noté dans `decisions.md`).
- [ ] AC-16 : Étant donné les titres écrits, quand le second agent les a jugés et que Claude les a corrigés, alors chaque désaccord restant a été tranché par l'utilisateur (vérifié à la revue, d'après `decisions.md`).
- [ ] AC-17 : Étant donné `/atelier:close` et `/atelier:follow-ups`, quand leurs skills sont relues, alors la première dit d'écrire un titre par suite et la seconde liste par titres et donne le texte complet sur demande ; le site décrit le format et annonce la rupture (vérifié à la revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; titre et description passent par l'échappement unique (AC-12)
- Performance : N/A, même volume de texte, déjà lu et porté par la page
- Accessibilité : titre atteignable au clavier, popup reliée au titre pour un lecteur d'écran, « Sans titre » écrit en toutes lettres
- Données personnelles : N/A, aucune donnée de plus que les bilans actuels
- Compatibilité : rupture annoncée, sans migration ni double lecture (ADR 0037) ; Node ≥ 22, sans dépendance

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Bilans fournis en mémoire (français et anglais, ancien format) ; dépôts git de test pour les commandes ; les bilans de ce dépôt pour AC-14 et AC-15.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
- 2026-12-31 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : supervision `minimal`, TDD oui.
