---
id: FEAT-92
type: FEAT
title: Onglet ADR et recherche dans la vue d'ensemble
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-92-recherche-decisions-adr
created_at: 2026-12-07
signed_by:
signed_at:
rel_parent: EPIC-73
rel_depends_on: FEAT-87, FEAT-151
---

# FEAT-92 Onglet ADR et recherche dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 7 d'EPIC-73, AC-11 (recherche dans les décisions et les ADR), élargi le 2026-12-29 à un onglet « ADR » dans la page d'`atelier overview`.

- **Des décisions attendent sans que rien ne les rassemble.** Un ADR proposé vit dans le dossier de son chantier, sur sa branche. Le 2026-12-29, il y en a 9 sur 3 branches : 7 pour FEAT-152, 1 pour FEAT-110, 1 pour FEAT-115.
- **`atelier adr list` ne montre que les ADR en vigueur de l'arbre courant.** Dix autres ADR (0062, 0071 à 0079) sont acceptés sur la branche de leur chantier, pas encore fusionnés : ni proposés, ni en vigueur.
- **Deux chantiers peuvent remplacer le même ADR sans le savoir.** L'ADR 0041 est remplacé par 0077 (accepté, FEAT-151) et par 0083 (proposé, FEAT-152).
- **Retrouver une règle demande de connaître son numéro** ou de fouiller les fichiers.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
La page reçoit un onglet « ADR », entre « Suites ouvertes » et « Incohérences ». **Il calque l'onglet « Chantiers » tel que FEAT-151 le livre** : compteurs par état, barre de filtres, nombre de lignes affichées, tri de chaque colonne, lignes et pastilles colorées, popup des identifiants, lignes masquées à l'ouverture, ligne atteinte par un lien. Ce que cette spec ne dit pas suit cet onglet ; elle ne décrit que ce qui est propre aux ADR. Les points marqués (Qn) sont des propositions à confirmer, voir §4.

**États.** Une ligne par numéro d'ADR. L'état se lit dans la branche de référence si l'ADR y est ; sinon c'est le plus avancé que donnent les branches connues et l'arbre courant (ordre : proposé, rejeté, accepté, remplacé).

| État | Condition | À l'ouverture |
|---|---|---|
| Proposé | dans `adr/` d'un chantier | montré, en tête |
| Accepté (en attente de livraison) (Q2) | dans le dossier des ADR d'une branche, absent de la branche de référence | montré |
| Réservé (Q3) | numéro au registre, aucun fichier dans les branches connues ni dans l'arbre courant | montré |
| En vigueur | à la racine du dossier des ADR de la branche de référence | montré |
| Remplacé | dans `superseded/` | masqué |
| Rejeté | dans `adr/rejected/` d'un chantier | masqué |

- Les lignes masquées suivent la règle des chantiers clos : un bouton « Montrer les remplacés et rejetés » les montre, comme le choix de leur état, une recherche ou un lien. Un ADR proposé dont le chantier est abandonné est masqué avec elles : il n'attend plus de décision.
- Ordre par défaut : celui du tableau ci-dessus, puis par numéro croissant.

**Décisions en attente.** Les ADR proposés ressortent par leur place en tête, leur couleur, et leur compteur, le premier de la rangée. L'onglet lui-même ne porte pas de nombre, aucun autre n'en ayant.

**Colonnes.**

| Colonne | Contenu |
|---|---|
| Numéro | `0083`, sans lien, avec sa popup, comme l'identifiant d'un chantier |
| Titre | celui du fichier ; celui de la réservation pour un numéro réservé |
| État | pastille |
| Date | date d'acceptation ; à défaut celle de la réservation, dite comme telle et lue au registre ; vide si aucune n'est connue |
| Chantiers d'origine | ceux de l'en-tête, avec lien vers leur ligne et popup |
| Branche | pour un ADR proposé, ou accepté et en attente de livraison |
| Remplacement | « remplace 0041 », « remplacé par 0077 », avec lien vers la ligne. Un remplaçant pas encore en vigueur est cité avec son état : la ligne de 0041 montre « 0077 (accepté, en attente de livraison), 0083 (proposé) » |
| Fichier | son chemin ; un lien si le fichier existe dans l'arbre courant, sinon du texte |

- Filtres : par état, et par chantier d'origine avec le champ de chantier des onglets « Suites ouvertes » et « Relations » (sa liste, sa règle de saisie).

**Recherche.** Le champ de recherche suit la règle des autres tableaux (débuts de mots, sans casse ni accents). Seule différence : il cherche aussi dans le texte entier de l'ADR, hors commentaires du modèle de document, et non dans les seules cellules affichées.

**Liens et popup.** Toute mention « ADR NNNN » de la page mène à la ligne de cet ADR et ouvre sa popup (numéro, titre, état, date, chantiers d'origine, remplacement), comme un identifiant de chantier. Une « Réservation d'ADR » du tableau « Sans chantier » (onglet « Incohérences ») y mène donc aussi.

**Compagnon.** Les ADR et le registre se lisent dans le compagnon. L'onglet y est complet.

**Non disponible.** Sans branche de référence, l'onglet en donne la raison. Si le registre ne se lit pas, l'onglet reste montré, sans numéro réservé ni date de réservation, et le dit.

Hors périmètre :
- la recherche dans les `decisions.md` (Q1), à porter par un autre chantier ;
- accepter ou rejeter un ADR depuis la page (rôle de `/atelier:adr`), et lire son texte dans la page ;
- `atelier adr list`, inchangé.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **Dépendance : FEAT-151** refond la page (onglets, tableaux, champ de chantier) et n'est pas fusionné ; ses tests sont rouverts le 2026-12-29 pour une seconde série d'ajustements. Relire cette spec contre sa version livrée avant de signer. Le code ne commence qu'après sa fusion, puis celle de `main` dans cette branche, qui date du 2026-12-07.
- **EPIC-73 est à amender avant la signature.** Son AC-11 ne lit que la branche de référence, et son hors périmètre exclut les décisions des branches non fusionnées : l'onglet montre les ADR proposés de toutes les branches. Selon Q1, l'AC-11 se partage aussi entre deux lots.
- **Appels git** : `otherBranchesPaths` (`lib/cli/adr-inventory.mjs`) lit déjà les dossiers d'ADR de toutes les branches en un nombre constant d'appels. S'y ajoutent une lecture groupée des textes et un `git log` de la branche du registre.
- **Seul ajout au tableau partagé** : `startTable` ne cherche que dans les cellules affichées ; il lui faut un texte cherché sans être montré.
- **Réservations** : reconnues par la règle de `registry.mjs`, comme FEAT-151 le fait pour `kind: adr-reservation`. L'historique de la page s'arrête à 30 jours, le registre se lit en entier.
- **Modèle** : nouvelle section `adrs`, en codes, déclarée dans `types/overview.d.ts`. `schemaVersion` ne change pas : une section s'ajoute sans rupture (ADR 0024).
- **Poids, mesuré le 2026-12-29** : la page de FEAT-151 pèse 812 Ko. Les mots distincts des 64 ADR en ajoutent environ 110, ceux des 1 668 décisions environ 790.
- **FEAT-152** (signé) change la branche de référence quand un projet déclare sa base : reprendre sa règle s'il est fusionné avant.
- Documentation : `site/reference/commandes.md`, `limites.md`, skill `overview`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
La description applique la réponse proposée à chacune.

- **Q1. Où chercher dans les `decisions.md` ?** Proposé : un autre chantier. L'index doublerait presque le poids de la page, et une décision n'a ni numéro ni état : elle n'a pas sa place dans ce tableau.
- **Q2. Un ADR accepté sur une branche, pas encore fusionné ?** Proposé : un état à part. C'est le pendant de « Clos (en attente de livraison) » pour un chantier, lui aussi montré à l'ouverture.
- **Q3. Un numéro réservé dont l'ADR n'est poussé nulle part ?** Proposé : une ligne « Réservé », avec le titre et la date du registre, hors du compte des ADR proposés. Elle signale un travail resté sur un poste ou perdu. Aucun cas au 2026-12-29.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné des ADR proposés sur plusieurs branches, dont aucun dans l'arbre courant, quand la page est générée, alors chacun a sa ligne en tête du tableau, avec son chantier et sa branche, et le compteur « Proposé », le premier, donne leur nombre ; un clic sur lui ne montre qu'eux.
- [ ] AC-2 : Étant donné un ADR dans chacun des six états, quand la page est générée, alors chaque ligne porte l'état du tableau « États » ; à l'ouverture, le remplacé, le rejeté et le proposé d'un chantier abandonné sont masqués ; le bouton, le choix de leur état ou une recherche les montre.
- [ ] AC-3 : Étant donné un ADR en vigueur dans la branche de référence et remplacé sur une autre branche, quand la page est générée, alors il n'a qu'une ligne, « En vigueur ». Absent de la branche de référence, proposé sur une branche et accepté sur une autre, il est « Accepté (en attente de livraison) ».
- [ ] AC-4 : Étant donné un ADR en vigueur que remplacent un ADR accepté en attente de livraison et un ADR proposé, quand la page est générée, alors sa colonne « Remplacement » cite les deux avec leur état, et chacun mène à sa ligne, qui dit « remplace » et mène à lui.
- [ ] AC-5 : Étant donné un numéro réservé sans fichier, quand la page est générée, alors sa ligne porte « Réservé », le titre et la date du registre, et il ne compte pas parmi les proposés ; dès qu'un fichier de ce numéro existe dans une branche connue ou l'arbre courant, il prend l'état de ce fichier.
- [ ] AC-6 : Étant donné le tableau, quand l'utilisateur trie une colonne, filtre par état ou par chantier d'origine, ou réinitialise, alors les lignes et leur nombre suivent comme dans l'onglet « Chantiers », les cellules vides en dernier ; dans le champ de chantier, « TEC-1 » ne retient pas les ADR de TEC-101.
- [ ] AC-7 : Étant donné des ADR dont le texte contient « shell », « shells » ou « PowerShell », quand l'utilisateur cherche « shell », alors les deux premiers sont retenus, pas le troisième ; « decision » trouve « décision ». Vérifié aussi sur ce dépôt : la recherche de « shell » donne exactement les ADR qui ont un mot commençant par « shell ».
- [ ] AC-8 : Étant donné un ADR avec des chantiers d'origine, quand la page est générée, alors chacun mène à sa ligne et ouvre sa popup au survol et au focus ; un chantier inconnu est cité sans lien.
- [ ] AC-9 : Étant donné une « Réservation d'ADR » sous « Sans chantier », quand son lien « ADR NNNN » est suivi, alors l'onglet « ADR » s'ouvre sur cette ligne, même masquée ; au survol et au focus, une mention d'ADR ouvre sa popup ; une mention sans ligne reste du texte.
- [ ] AC-10 : Étant donné un ADR présent dans l'arbre courant et un autre sur une autre branche, quand la page est générée, alors le chemin du premier mène à son fichier, y compris en compagnon, et celui du second n'est pas un lien.
- [ ] AC-11 : Étant donné un projet suivi par un compagnon, quand la page est générée, alors l'onglet montre les ADR et les réservations du compagnon, et rien n'est ajouté aux fichiers suivis du projet.
- [ ] AC-12 : Étant donné un projet sans aucun ADR, sans branche de référence, ou sans registre lisible, quand la page est générée, alors l'onglet dit respectivement qu'il n'y a aucun ADR, pourquoi il n'est pas disponible, ou que les réservations manquent, en montrant les autres ADR.
- [ ] AC-13 : Étant donné un dépôt à 2 branches et 1 ADR, puis à 20 branches et 30 ADR, quand `atelier overview --json` est lancée, alors la section `adrs` demande le même nombre d'appels git.
- [ ] AC-14 : Étant donné un titre, un texte d'ADR ou une réservation qui contient du HTML ou `</script>`, quand la page est générée, alors il s'affiche comme du texte.
- [ ] AC-15 : Étant donné la page sans JavaScript, quand elle est ouverte, alors le tableau des ADR est lisible à la suite des autres sections, sous son titre, commandes de tri et de filtre inactives.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; toute donnée passe par l'échappement unique (AC-14)
- Performance : nombre d'appels git constant (AC-13) ; tri, filtre et recherche sans délai perceptible sur 150 ADR, vérifié dans un navigateur à la revue
- Accessibilité : mêmes règles que les tableaux de FEAT-151 (clavier, `aria-sort`, contraste AA) ; l'état n'est jamais porté par la seule couleur
- Données personnelles : l'auteur d'une réservation, que le registre porte, n'entre pas dans le modèle
- Compatibilité : navigateurs à jour, sans dépendance ni réseau ; `schemaVersion` inchangé

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire pour la page ; dépôts git de test pour les états, le registre et le nombre d'appels. Essai dans un navigateur sur ce dépôt.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
