---
id: FEAT-146
type: FEAT
title: État « Livré » d'un chantier en mode compagnon
status: done
branch: feat/FEAT-146-etat-livre-compagnon
created_at: 2026-12-25
signed_by: Opack
signed_at: 2026-12-27
rel_parent: EPIC-14
rel_depends_on: FEAT-143
spec_reviewed_at: 2026-12-27
adrs_reviewed: 0068, 0078, 0079
slice_tdd: 
tests_reviewed_at: 2026-12-31
tests_commit: 9861631
slice: work-item
overfit_checked_at: 
slice_base: bb196b238ca09adf6776f66bb1b3ef2a907fbd3b
last_slice: 6
reviewed_commit: 5583a244901e328dbb53bc2cbfa371ff64764f45
done_at: 2026-12-31
---

# FEAT-146 État « Livré » d'un chantier en mode compagnon

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Dans un projet suivi par un compagnon, `done` veut dire « clos par atelier » (ADR 0017). Rien ne dit ensuite si le client a fusionné le code : un chantier refusé, oublié ou en attente de relecture se lit comme un chantier livré.

FEAT-143 donne un état à chaque chantier dans la page de `/atelier:overview`, dont « Clos » et « Livré ». Dans un projet, « Livré » se déduit de la branche de référence. En compagnon, faute de source, son AC-2 garde « Clos » pour toujours.

Une source existe pourtant, quel que soit l'hébergeur : le dépôt du client, où git peut dire si le code revu est déjà dans la branche de référence.

Sans ce chantier, il faut ouvrir chaque PR chez le client pour savoir ce qui reste à faire fusionner.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Tout ce qui suit ne vaut qu'en compagnon. En projet, rien n'est ajouté à la spec, et « Livré » se déduit toujours de la branche de référence.

**Un champ dans l'en-tête de la spec**, dans le compagnon, écrit par la seule CLI : `delivered_at`, la date à laquelle la livraison a été enregistrée. Le statut reste `done`, et le champ n'est pas exigé pour clore.

**Mêmes gestes qu'en projet.** Clore, créer la PR, la faire fusionner : le chantier passe à « Livré » sans autre geste, chez tout hébergeur, sans outil ni réglage de plus que git. `/atelier:delivered` est le secours, quand git ne prouve pas la livraison.

**`/atelier:delivered <ID>…`** déclare un ou plusieurs chantiers livrés : `delivered_at` prend la date du jour, sans chercher de preuve. L'écriture est commitée et poussée dans le compagnon.

**Preuve par git.** Le code d'un chantier est livré si fusionner son commit revu (`reviewed_commit`) dans la branche de référence du projet n'y changerait rien. La fusion est simulée : ni branche, ni index, ni fichier du client n'est touché. La règle :
- compare le contenu, pas l'historique : elle vaut après une fusion simple, un squash ou un rebase, quels que soient le nom de la branche et le message ;
- s'applique aussi aux états passés de la branche de référence, postérieurs au départ du chantier : un code livré puis retouché ou annulé par le client reste livré ;
- exige tout le code revu : une fusion partielle, ou faite avant la fin du chantier, ne le livre pas (SB1).

La branche de référence est la branche par défaut du projet, sur le remote que désigne l'ADR 0028. Un code fusionné dans une autre branche n'est livré qu'une fois arrivé dans celle-ci, comme en projet (remplace SD8).

**Détection.** `atelier overview` cherche cette preuve, après sa récupération du remote, pour les seuls chantiers clos sans `delivered_at` qui ont du code à livrer. Un commit revu absent du clone (clone neuf, branche supprimée) est demandé au remote par son hash.

| Réponse de git | État affiché | Signalement |
|---|---|---|
| fusionner n'ajouterait rien | Livré | la skill propose d'enregistrer la livraison |
| fusionner changerait quelque chose, ou serait en conflit | Clos | « livraison non prouvée » dans la page et par la skill |
| pas de réponse (commit revu introuvable, branche de référence inconnue, historique incomplet, délai dépassé) | Clos | « livraison non vérifiable » dans la page et par la skill, et la cause en une ligne |

« Non prouvée » ne veut pas dire « pas livré » : un code modifié entre la revue et la fusion n'est pas reconnu. Mesure du 2026-12-28 sur ce dépôt, tout en squash : 88 chantiers livrés sur 97 reconnus, aucun faux « Livré » sur 96 jugés juste avant leur fusion. Une même cause pour plusieurs chantiers se dit une fois (SD7).

**PR complémentaire.** Le code ajouté après la clôture n'entre pas dans la preuve : le chantier est « Livré » dès que son code revu l'est. Un complément suivi passe par un nouveau chantier (`rel_origin`).

**L'affichage n'écrit rien** dans les documents. Une livraison prouvée donne « Livré » sans rien demander, et sans toucher à la spec. Après la page, la skill propose en une ligne d'enregistrer les livraisons ainsi vues, toutes ensemble ; elle n'écrit que sur un oui. Une fois `delivered_at` écrit, la preuve n'est plus cherchée : « Livré » ne dépend plus du commit revu ni du réseau.

**Ce que dit la commande.** En compagnon, `atelier overview --open` et `--html` ajoutent au chemin de la page les livraisons à enregistrer et les chantiers dont la livraison n'est pas prouvée ou pas vérifiable. La skill relaie ces lignes, sans rejuger (SD2).

**État dans la page.** En compagnon, un chantier `done` est « Livré » s'il porte `delivered_at`, si git prouve sa livraison, ou s'il n'a rien à livrer chez le client (SPIKE, EPIC sans branche d'intégration). Sinon il est « Clos » et attend sa livraison : la page le montre par défaut, comme un chantier clos pas encore livré dans un projet. Cela remplace, pour le compagnon seulement, l'AC-2 de FEAT-143.

**Dépendances.** Une dépendance se lève toujours à `done`, comme aujourd'hui (ADR 0017), livrée ou non.

Hors périmètre :
- la lecture des PR du client, quel que soit l'hébergeur : une PR ouverte ou fermée sans fusion n'est pas distinguée, le chantier est seulement « non prouvé » ;
- le lien de la PR : il reste dans le bilan, comme aujourd'hui ;
- la preuve de livraison d'une branche pour `/atelier:branches` (TEC-64/F4). Ce chantier l'aide sans la traiter : `delivered_at` ne prouve pas ce que porte une branche (ADR 0029), mais la même règle pourra s'appliquer à sa pointe. TEC-64/F4 reste ouverte ;
- une commande pour annuler une livraison déclarée à tort ;
- toute écriture chez le client, commentaire de PR compris (ADR 0021).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **En-tête** : `delivered_at` rejoint `COMMAND_SPEC_FIELDS` (`lib/write-guard.mjs`, ADR 0003).
- **CLI** (ADR 0026) : `atelier record-delivery <ID>…` écrit `delivered_at` ; elle vise un chantier par son identifiant, puisqu'un chantier clos n'est jamais actif. La skill commite ensuite par `atelier commit-docs`, qui pousse le compagnon. `atelier record-pr` et `pr_url`, codés dans la tranche 1 et jamais publiés, sont retirés avec leurs tests.
- **Preuve par git** : dans `lib/cli/`, lancée par `atelier overview` avant le calcul du modèle ; la règle, pure, dans `lib/delivery.mjs`. Simulations groupées par `git merge-tree --stdin`, qui demande git 2.39 : la version requise par atelier (2.36 aujourd'hui) monte, sans repli. Elle n'ajoute que des objets git sans référence. États passés : les commits de la branche de référence qui touchent les fichiers du chantier.
- **Commit revu absent** : `git fetch` par son hash, sans créer de référence. Essai du 2026-12-28 sur un clone neuf de ce dépôt : 99 commits revus sur 100 absents (squash, branches supprimées), tous rendus par GitHub en 2,4 s. Non essayé chez un autre hébergeur : un refus donne « non vérifiable ». Un seul hash inconnu fait échouer une demande groupée : les autres commits ne doivent pas en pâtir.
- **ADR 0068** (accepté) : il fait de la PR une source de livraison. Un nouvel ADR le remplace.
- **Modèle** (`lib/overview.mjs`, `types/overview.d.ts`, ADR 0024) : une clé par chantier porte la livraison (source, date, résultat de la preuve en code, cause). `awaitingDelivery`, toujours faux en compagnon aujourd'hui, y prend un sens : `schemaVersion` augmente.
- **ADR 0041** : l'ADR juge la livraison des *autres* chantiers (dépendances) dans la branche du compagnon ; cette règle ne change pas.
- **FEAT-143** : ses tests d'AC-2 changent pour le compagnon ; sa partie « branche de référence introuvable » reste. FEAT-143 porte `schemaVersion` à 3 : ce chantier passe au suivant (SD12).
- **Skills** : `delivered` (nouvelle), `overview` (son « N'ajoute rien d'autre » change). `close` et le template du bilan ne changent pas.
- **Site** : `projet/compagnon.md`, `reference/commandes.md`, `reference/limites.md`, `reference/mises-a-jour.md` (dont : enregistrer en une fois les anciens chantiers livrés, SD10, et la version de git), champs de l'en-tête, version de git requise. Limites à écrire : fork, branche cible autre que celle par défaut, code modifié entre la revue et la fusion, clone superficiel, hébergeur qui refuse un commit par son hash.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné, en compagnon, un chantier `done` avec `delivered_at`, un autre sans `delivered_at` et dont le code n'est pas dans la branche de référence, un SPIKE et un EPIC sans branche d'intégration `done`, quand `atelier overview --json` est lancée, alors leurs `state` sont, dans cet ordre, `delivered`, `done`, `delivered`, `delivered`, et seul le deuxième attend sa livraison.
- [ ] AC-2 : Étant donné des chantiers `done` dont le code revu est entré dans la branche de référence par un commit de fusion, par un squash et par un rebase, et un autre dont il n'y est pas, quand `atelier overview --json` est lancée, alors leurs `state` sont `delivered` pour les trois premiers et `done` pour le dernier, le résultat de la preuve est dans le modèle, et aucun fichier suivi, index ni branche locale du compagnon ou du projet n'est modifié.
- [ ] AC-3 : Étant donné un commit revu introuvable même sur le remote, une branche de référence inconnue, un historique incomplet ou un délai dépassé, quand `atelier overview` est lancée, alors la page est écrite, la commande sort en 0, le chantier reste `done` avec une livraison non vérifiable, et la cause est donnée sur la sortie d'erreur, une seule fois quand elle vaut pour plusieurs chantiers.
- [ ] AC-4 : Étant donné des chantiers ouverts, abandonnés, déjà enregistrés comme livrés, un SPIKE clos et un chantier clos pas livré, quand `atelier overview` est lancée, alors la preuve n'est cherchée que pour ce dernier ; en projet, elle ne l'est jamais.
- [ ] AC-5 : Étant donné un chantier `done` en compagnon, y compris affiché « Livré » par la seule preuve de git, quand la commande de livraison est lancée avec son identifiant, alors `delivered_at` porte la date du jour et `status` reste `done`, que la livraison soit prouvée ou non ; avec plusieurs identifiants, tous sont écrits, ou aucun si l'un est refusé.
- [ ] AC-6 : Étant donné un chantier pas `done`, inconnu, qui porte déjà `delivered_at` ou qui n'a rien à livrer (SPIKE, EPIC sans branche d'intégration), ou un projet sans compagnon, quand la commande de livraison est lancée, alors elle refuse, dit pourquoi et n'écrit rien.
- [ ] AC-8 : Étant donné une spec, quand un outil d'édition modifie `delivered_at`, alors la garde le refuse.
- [ ] AC-9 : Étant donné un modèle de compagnon, quand la page est générée, alors chaque chantier « Clos » dit si sa livraison est non prouvée ou non vérifiable, avec la cause dans ce dernier cas, et il est montré par défaut ; un chantier « Livré » est masqué par défaut.
- [ ] AC-10 : Étant donné un chantier dont une dépendance est `done` mais pas livrée en compagnon, quand `atelier list --ready` et la clôture jugent cette dépendance, alors elle est levée.
- [ ] AC-11 : Étant donné une livraison prouvée et une autre non prouvée, quand `/atelier:overview` est lancée, alors la skill donne la page, signale la seconde, propose en une ligne d'enregistrer la livraison de la première et n'écrit rien sans un oui (vérifié par un essai à la revue).
- [ ] AC-13 : Étant donné un chantier dont seule une partie du code revu a été fusionnée, et deux chantiers menés l'un après l'autre sur la même branche, fusionnée après le premier et avant le second, quand le modèle est calculé, alors leurs `state` sont, dans cet ordre, `done`, `delivered`, `done`.
- [ ] AC-14 : Étant donné, en compagnon, une livraison prouvée pas enregistrée, une non prouvée et une non vérifiable, quand `atelier overview --html` est lancée, alors sa sortie donne le chemin de la page puis nomme chaque chantier avec son cas ; sans rien à signaler, ou en projet, elle ne donne que le chemin.
- [ ] AC-15 : Étant donné un chantier clos dont le code a été fusionné en squash puis retouché, sur les mêmes lignes, ou annulé dans la branche de référence, quand le modèle est calculé, alors il est `delivered` ; un chantier pas encore fusionné, qui refait à l'identique un code annulé avant son départ, est `done`.
- [ ] AC-17 : Étant donné un clone sans le commit revu d'un chantier livré, que le remote a encore, quand `atelier overview` est lancée, alors le commit est récupéré et le chantier est `delivered`, même si le commit d'un autre chantier est introuvable ; aucune référence git n'est créée pour lui.
- [ ] AC-18 : Étant donné un chantier clos dont la livraison n'est pas prouvée, quand `/atelier:delivered <ID>` est lancée, alors `delivered_at` est commité et poussé dans le compagnon, et le dépôt du client n'a ni commit ni fichier suivi de plus (vérifié par un essai à la revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : `reviewed_commit` passé à git en argument, sans shell, après contrôle de sa forme (hash complet). Les droits sont ceux de l'accès git de l'utilisateur, en lecture seule
- Performance : réseau seulement pour les commits revus absents ; délai global de 10 s au plus ajouté à l'ouverture de la page, le reste des chantiers étant alors « non vérifiable »
- Accessibilité : résultat de la preuve toujours écrit, jamais porté par la seule couleur
- Données personnelles : aucune
- Compatibilité : git 2.39 requis ; `schemaVersion` augmentée ; version mineure au moins, annoncée dans `site/reference/mises-a-jour.md`

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Dépôts git temporaires avec un remote local, fusionnés par commit de fusion, squash et rebase. Projet et compagnon de test existants. Les essais de la revue (AC-11, AC-18) se font sous Windows, où le compagnon sert réellement.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-28 : la livraison se prouve par git seul (fusionner le commit revu dans la branche de référence n'y ajouterait rien) au lieu de se lire dans la PR avec `gh` ; `pr_url` et sa commande sont retirés, la déclaration à la main reste ; git 2.38 devient requis ; AC-7, AC-12 et AC-16 supprimés, AC-17 et AC-18 ajoutés, AC-1 à AC-5, AC-8, AC-9, AC-11 et AC-13 à AC-15 modifiés. Pourquoi : `gh` ne lit que GitHub, demande un outil connecté et ne répond pas dans une session cloud ; git vaut pour tout hébergeur, sans réglage.
- 2026-12-28 : git 2.39 requis au lieu de 2.38, et seuls comptent les états de la branche de référence postérieurs au départ du chantier (AC-15 complété). Pourquoi : `git merge-tree --stdin` (git 2.39) simule toutes les fusions en un appel, ce que demande la règle de coût de l'ADR 0041 ; un chantier qui refait un code annulé passerait sinon pour livré avant sa fusion.
- 2026-12-28 : tests rouverts (gel quitté : 1c454a98bafde6c58b48251dc179e420db17b86a) : spec amendée le 2026-12-28 (AC-7 supprimé) : retrait de pr_url et record-pr, livraison portée dans le modèle (schemaVersion 4)
- 2026-12-28 : tests regelés : 80f3fbf
- 2026-12-28 : tests rouverts (gel quitté : 80f3fbf) (Claude) : OD1 (AC-1) : ajouter un test qui fixe l’attente de livraison en compagnon quand la branche de référence est inconnue
- 2026-12-28 : tests regelés : 88c29bc
- 2026-12-30 : tests rouverts (gel quitté : bff4ffe) : OD2 (AC-2) : état présent de la branche de référence toujours essayé ; OD4 (AC-3) : un état sans histoire commune n’arrête pas les autres chantiers ; tests à ajouter
- 2026-12-30 : tests regelés : 33b9058
- 2026-12-30 : tests rouverts (gel quitté : e8fd6a2) (Claude) : RD2 : une récupération coupée ne doit pas laisser de commit incomplet (AC-3, AC-17), test à ajouter ; RD3 : imports inutiles de delivery-proof.test.mjs à retirer
- 2026-12-30 : tests regelés : d66fce6
- 2026-12-31 : tests rouverts (gel quitté : bb196b238ca09adf6776f66bb1b3ef2a907fbd3b) : fusion de FEAT-151 (accord de l’utilisateur) : AC-9, le bouton « Montrer les clos » n’existe plus, le test libère la pastille « Ouverts » ; AC-1, schemaVersion 5 au lieu de 4, déjà publié avec un autre contenu
- 2026-12-31 : tests regelés : c6fd6de
- 2026-12-31 : tests rouverts (gel quitté : c6fd6de) : F2 (accord de l’utilisateur) : les causes de blocage disent « close » au lieu de « livrée », « Livré » voulant dire fusionné chez le client
- 2026-12-31 : tests regelés : 095002f
- 2026-12-31 : tests rouverts (gel quitté : 095002f) : RD11 (accord de l’utilisateur) : « enfants tous abandonnés : à abandonner » au lieu de « enfants clos, aucun livré : à abandonner »
- 2026-12-31 : tests regelés : 9861631
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
