---
id: FEAT-146
type: FEAT
title: État « Livré » d'un chantier en mode compagnon
status: draft
tdd: yes
supervision: full       # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-146-etat-livre-compagnon
created_at: 2026-12-25
signed_by:
signed_at:
rel_parent: EPIC-14
rel_depends_on: FEAT-143
spec_reviewed_at: 2026-12-27
---

# FEAT-146 État « Livré » d'un chantier en mode compagnon

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Dans un projet suivi par un compagnon, `done` veut dire « clos par atelier » (ADR 0017). Rien ne dit ensuite si le client a fusionné le code : un chantier refusé, oublié ou en attente de relecture se lit comme un chantier livré.

FEAT-143 donne un état à chaque chantier dans la page de `/atelier:overview`, dont « Clos » et « Livré ». Dans un projet, « Livré » se déduit de la branche de référence. En compagnon, faute de source, son AC-2 garde « Clos » pour toujours.

Le lien de la PR du client ne va aujourd'hui que dans le bilan, en texte libre, et seulement si la PR existe à la clôture ou naît dans la même session. Créée plus tard, elle n'est notée nulle part.

Sans ce chantier, il faut ouvrir chaque PR chez le client pour savoir ce qui reste à faire fusionner.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Tout ce qui suit ne vaut qu'en compagnon. En projet, rien n'est ajouté à la spec, et « Livré » se déduit toujours de la branche de référence.

**Deux champs dans l'en-tête de la spec**, dans le compagnon, écrits par la seule CLI :
- `pr_url` : l'adresse complète de la PR du client, quel que soit son hébergeur ;
- `delivered_at` : la date de livraison.

Le statut reste `done`. Aucun des deux champs n'est exigé pour clore.

**Mêmes gestes qu'en projet.** Clore, créer la PR, la faire fusionner : le chantier passe à « Livré » sans autre geste. Atelier retrouve la PR par la branche du chantier. `pr_url` et `/atelier:delivered` sont des secours : branche partagée, client hors GitHub, `gh` indisponible.

**La PR vient après la clôture.** La spec vit dans le compagnon : y écrire `pr_url` après coup ne crée aucun commit chez le client et ne relance pas sa CI. Le lien s'enregistre à la fin de `/atelier:close`, si la PR est créée ou son lien donné dans la même session, ou plus tard par `/atelier:delivered <ID> <url>`. Un nouveau lien remplace l'ancien. `pr_url` remplace la ligne `PR du client : <lien>` du bilan, qui n'est plus écrite : le lien n'a qu'un seul endroit.

**`/atelier:delivered`** :
- `/atelier:delivered <ID>…` déclare un ou plusieurs chantiers livrés : `delivered_at` prend la date du jour, ou celle de la première fusion quand une de ses PR est lue comme fusionnée ;
- `/atelier:delivered <ID> <url>` enregistre le lien, sans déclarer le chantier livré.

Chaque écriture est commitée et poussée dans le compagnon.

**PR d'un chantier.** Ce sont, réunies :
- celle de `pr_url`, s'il est renseigné ;
- celles du dépôt du projet sur GitHub parties de la branche du chantier (`branch:`), si **aucun autre chantier du compagnon ne déclare cette branche**. Une PR fusionnée avant la création du chantier (`created_at`) est ignorée : elle vient d'un usage antérieur de la branche.

**Détection.** `atelier overview` lit ces PR avec `gh`, pour les seuls chantiers clos sans `delivered_at` qui ont du code à livrer. La première ligne vraie donne l'état :

| PR du chantier | État affiché | Signalement |
|---|---|---|
| au moins une fusionnée | Livré | la skill propose d'enregistrer la livraison |
| au moins une illisible (`gh` absent ou non connecté, accès refusé, réseau, délai dépassé, hébergeur autre que GitHub) | Clos | « état de la PR inconnu » dans la page, et la cause en une ligne |
| au moins une ouverte | Clos | « PR ouverte » dans la page |
| toutes fermées sans fusion | Clos | « PR fermée sans fusion » dans la page et par la skill |
| aucune | Clos | « pas de PR trouvée » dans la page et par la skill |

**PR complémentaire.** Un chantier est « Livré » dès sa première PR fusionnée, et une PR ouverte ou fermée ensuite ne le ramène pas à « Clos », comme dans un projet où `done` est déjà dans la branche de référence. Une complémentaire oubliée ne se voit donc pas dans la page. Un complément suivi passe par un nouveau chantier (`rel_origin`).

**Branche partagée.** Quand un autre chantier déclare la même branche (`dev`) et que `pr_url` manque, la page et la skill signalent le lien manquant ; si une PR est partie de cette branche, la skill suggère la plus récente (titre, état, lien) et n'enregistre `pr_url` que sur un oui. Une PR suggérée ne rend jamais le chantier « Livré », même fusionnée : elle peut être celle de l'autre chantier.

**L'affichage n'écrit rien.** Une PR fusionnée donne « Livré » sans rien demander, et sans toucher à la spec. Après la page, la skill propose en une ligne d'enregistrer les livraisons ainsi vues, toutes ensemble ; elle n'écrit que sur un oui. Sans cet enregistrement, « Livré » dépend du réseau. Une fois `delivered_at` écrit, les PR ne sont plus lues et l'état « Livré » s'affiche sans réseau.

**État dans la page.** En compagnon, un chantier `done` est « Livré » s'il porte `delivered_at`, si une de ses PR est lue comme fusionnée, ou s'il n'a rien à livrer chez le client (SPIKE, EPIC sans branche d'intégration). Sinon il est « Clos » et attend sa livraison : la page le montre par défaut, comme un chantier clos pas encore livré dans un projet. Cela remplace, pour le compagnon seulement, l'AC-2 de FEAT-143.

**Dépendances.** Une dépendance se lève toujours à `done`, comme aujourd'hui (ADR 0017), livrée ou non.

Hors périmètre :
- la lecture d'une PR ou d'une MR ailleurs que sur GitHub : il reste la déclaration à la main ;
- la preuve de livraison d'une branche pour `/atelier:branches` (TEC-64/F4). Ce chantier l'aide sans la traiter : `delivered_at` ne prouve pas ce que porte une branche (ADR 0029), mais la PR retrouvée permettra de comparer sa pointe au dernier commit fusionné. TEC-64/F4 reste ouverte ;
- une commande pour annuler une livraison déclarée à tort ;
- la reprise des liens déjà écrits dans des bilans : ils se redonnent par `/atelier:delivered <ID> <url>` ;
- toute écriture chez le client, commentaire de PR compris (ADR 0021).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **En-tête** : `pr_url` et `delivered_at` rejoignent `COMMAND_SPEC_FIELDS` (`lib/write-guard.mjs`, ADR 0003).
- **CLI** (ADR 0026) : une commande qui écrit `pr_url` et une qui écrit `delivered_at`, noms à fixer au plan. Elles visent un chantier par son identifiant, puisqu'un chantier clos n'est jamais actif ; `updateSpec` n'écrit aujourd'hui que le chantier actif. Les skills commitent ensuite par `atelier commit-docs`, qui pousse le compagnon.
- **Lecture des PR** : dans `lib/cli/`, lancée par `atelier overview` avant le calcul du modèle. `gh pr view <url>` pour `pr_url`, `gh pr list --head <branche> --state all` dans le dépôt du projet pour la branche, en JSON, sans shell, sans invite, en parallèle, avec un délai global. `gh` est un outil facultatif, pas une dépendance.
- **Modèle** (`lib/overview.mjs`, `types/overview.d.ts`, ADR 0024) : une clé par chantier porte la livraison (source, date, état de la PR en code, lien). `awaitingDelivery`, toujours faux en compagnon aujourd'hui, y prend un sens : `schemaVersion` augmente.
- **ADR 0041** : l'ADR juge la livraison des *autres* chantiers (dépendances) dans la branche du compagnon ; cette règle ne change pas.
- **FEAT-143** : ses tests d'AC-2 changent pour le compagnon ; sa partie « branche de référence introuvable » reste. FEAT-143 prévoit `schemaVersion` 2, déjà pris sur `main` : le numéro se fixe à la réalisation.
- **Skills** : `delivered` (nouvelle), `overview`, `close` (§2 et §3 ; la preuve ponctuelle retirée cite `pr_url` en compagnon). Commentaire de `templates/report.md` et sa version anglaise.
- **Site** : `projet/compagnon.md`, `reference/commandes.md`, `reference/limites.md`, `reference/mises-a-jour.md`, champs de l'en-tête.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné, en compagnon, un chantier `done` avec `delivered_at`, un autre sans `delivered_at` ni `pr_url`, un SPIKE et un EPIC sans branche d'intégration `done`, quand `atelier overview --json` est lancée, alors leurs `state` sont, dans cet ordre, `delivered`, `done`, `delivered`, `delivered`, et seul le deuxième attend sa livraison.
- [ ] AC-2 : Étant donné des chantiers `done` dont la PR de `pr_url` est lue fusionnée, ouverte et fermée sans fusion, sans autre PR, quand le modèle est calculé, alors leurs `state` sont `delivered`, `done` et `done`, l'état de la PR est dans le modèle, et aucun fichier du compagnon ni du projet suivi par git n'est modifié.
- [ ] AC-3 : Étant donné `gh` absent, en échec, ou qui ne répond pas, ou un `pr_url` hors GitHub, quand `atelier overview` est lancée, alors la page est écrite, la commande sort en 0, le chantier reste `done` avec un état de PR inconnu, et la cause est donnée en une ligne sur la sortie d'erreur ; un `gh` qui ne répond pas est arrêté au délai fixé.
- [ ] AC-4 : Étant donné des chantiers ouverts, abandonnés, déjà enregistrés comme livrés, un SPIKE clos et un chantier clos pas livré, quand `atelier overview` est lancée, alors `gh` n'est appelé que pour ce dernier ; en projet, il n'est jamais appelé.
- [ ] AC-5 : Étant donné un chantier `done` en compagnon, quand la commande de livraison est lancée avec son identifiant, alors `delivered_at` porte la date du jour, ou celle de la première fusion si une de ses PR est lue fusionnée, et `status` reste `done` ; avec plusieurs identifiants, tous sont écrits, ou aucun si l'un est refusé.
- [ ] AC-6 : Étant donné un chantier pas `done`, déjà livré ou inconnu, ou un projet sans compagnon, quand la commande de livraison est lancée, alors elle refuse, dit pourquoi et n'écrit rien.
- [ ] AC-7 : Étant donné un chantier signé ou `done` en compagnon, quand un lien `https://` est enregistré, alors `pr_url` le porte et remplace un lien précédent, sans écrire `delivered_at` ; une valeur qui n'est pas une URL `https://` (un numéro de PR, par exemple) est refusée, comme tout enregistrement en projet.
- [ ] AC-8 : Étant donné une spec, quand un outil d'édition modifie `pr_url` ou `delivered_at`, alors la garde le refuse.
- [ ] AC-9 : Étant donné un modèle de compagnon, quand la page est générée, alors chaque chantier « Clos » montre l'état de ses PR (ouverte, fermée sans fusion, inconnu, pas de PR trouvée, lien manquant), avec un lien vers la PR quand elle est connue, et il est montré par défaut ; un chantier « Livré » est masqué par défaut.
- [ ] AC-10 : Étant donné un chantier dont une dépendance est `done` mais pas livrée en compagnon, quand `atelier list --ready` et la clôture jugent cette dépendance, alors elle est levée.
- [ ] AC-11 : Étant donné une PR fusionnée et une autre fermée sans fusion, quand `/atelier:overview` est lancée, alors la skill donne la page, signale la seconde, propose en une ligne d'enregistrer la livraison de la première et n'écrit rien sans un oui (vérifié par un essai à la revue).
- [ ] AC-12 : Étant donné un chantier clos dont la PR est créée dans une session ultérieure, quand `/atelier:delivered <ID> <url>` est lancée, alors le lien est commité et poussé dans le compagnon, et le dépôt du client n'a ni commit ni fichier suivi de plus (vérifié par un essai à la revue).
- [ ] AC-13 : Étant donné trois chantiers clos sans `pr_url`, seuls sur leur branche, qui a donné, dans l'ordre, une PR fusionnée, aucune PR, et une PR fusionnée avant la création du chantier, quand le modèle est calculé, alors leurs `state` sont `delivered`, `done` et `done`.
- [ ] AC-14 : Étant donné deux chantiers clos sans `pr_url` qui déclarent la même branche, d'où est partie une PR fusionnée, quand le modèle est calculé, alors les deux sont `done` avec un lien manquant et cette PR pour suggestion ; `/atelier:overview` la montre et n'enregistre `pr_url` que si l'utilisateur la valide (skill vérifiée par un essai à la revue).
- [ ] AC-15 : Étant donné un chantier clos dont une PR est fusionnée et une autre, plus récente, ouverte ou fermée sans fusion, quand le modèle est calculé, alors il est `delivered` ; avec une PR fermée sans fusion puis une autre ouverte, il est `done` avec « PR ouverte ».

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : lien passé à `gh` en argument, sans shell, après contrôle de sa forme ; échappé dans la page. Les droits sont ceux du compte `gh` de l'utilisateur, en lecture seule
- Performance : au plus deux appels réseau par chantier clos pas encore enregistré comme livré, en parallèle ; délai global de 10 s au plus ajouté à l'ouverture de la page
- Accessibilité : état de la PR toujours écrit, jamais porté par la seule couleur
- Données personnelles : aucune : seuls l'adresse, le titre, l'état et les dates de la PR sont lus
- Compatibilité : `gh` facultatif ; `schemaVersion` augmentée ; version mineure au moins, annoncée dans `site/reference/mises-a-jour.md`

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Un faux `gh` placé dans le `PATH` des tests (fusionnée, ouverte, fermée, erreur, sans réponse, recherche par branche) ; projet et compagnon de test existants.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
