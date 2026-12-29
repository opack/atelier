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
La page reçoit un onglet « ADR », entre « Suites ouvertes » et « Incohérences ». Il se comporte comme l'onglet « Chantiers » de FEAT-151 : tableau, tri, filtres, recherche, lien vers une ligne. Les points marqués (Qn) sont des propositions à confirmer, voir §4.

**États.** Une ligne par numéro d'ADR. L'état se lit dans la branche de référence si l'ADR y est ; sinon c'est le plus avancé que donnent les branches connues et l'arbre courant (ordre : proposé, rejeté, accepté, remplacé).

| État | Condition | À l'ouverture |
|---|---|---|
| Proposé | dans `adr/` d'un chantier | montré, en tête |
| Accepté, pas fusionné (Q2) | dans le dossier des ADR d'une branche, absent de la branche de référence | montré |
| Réservé (Q3) | numéro au registre, aucun fichier dans les branches connues ni dans l'arbre courant | montré |
| En vigueur | à la racine du dossier des ADR de la branche de référence | montré |
| Remplacé | dans `superseded/` | masqué |
| Rejeté | dans `adr/rejected/` d'un chantier | masqué |

- Un bouton montre les remplacés et les rejetés, comme « Montrer les clos ». Un ADR proposé dont le chantier est abandonné est masqué avec eux : il n'attend plus de décision.
- Ordre par défaut : celui du tableau ci-dessus, puis par numéro croissant.

**Décisions en attente.** L'onglet porte le nombre d'ADR proposés, « ADR (9) », lisible depuis les autres onglets ; sans ADR proposé, « ADR » seul. Leurs lignes se distinguent par la couleur et la pastille de leur état.

**Colonnes.**

| Colonne | Contenu |
|---|---|
| Numéro | `0083` ; lien vers le fichier s'il existe dans l'arbre courant, sinon texte seul |
| Titre | celui du fichier ; celui de la réservation pour un numéro réservé |
| État | pastille |
| Date | date d'acceptation ; à défaut celle de la réservation, dite comme telle et lue au registre ; vide si aucune n'est connue |
| Chantiers d'origine | ceux de l'en-tête, avec lien vers leur ligne et popup |
| Branche | pour un ADR proposé, ou accepté et pas fusionné |
| Remplacement | « remplace 0041 », « remplacé par 0077 », avec lien vers la ligne. Un remplaçant pas encore en vigueur est cité avec son état : la ligne de 0041 montre « 0077 (accepté, pas fusionné), 0083 (proposé) » |

- Numéro, Titre, État et Date se trient ; l'état se filtre ; le champ de chantier de FEAT-151 filtre par chantier d'origine.

**Recherche.** Un champ cherche dans le numéro, le titre et le texte entier des ADR, hors commentaires du modèle de document : l'ADR est retenu si un de ses mots commence par chacun des mots tapés, sans casse ni accents, sans réseau (règle de FEAT-143). Pour un numéro réservé, seuls le numéro et le titre comptent.

**Liens.** Toute mention « ADR NNNN » que la page montre mène à la ligne de cet ADR. Une réservation listée sous « Sans chantier » (onglet « Incohérences ») y mène donc aussi.

**Compagnon.** Les ADR et le registre se lisent dans le compagnon. L'onglet y est complet.

**Non disponible.** Sans branche de référence, l'onglet en donne la raison. Si le registre ne se lit pas, l'onglet reste montré, sans numéro réservé ni date de réservation, et le dit.

Hors périmètre :
- la recherche dans les `decisions.md` (Q1), à porter par un autre chantier ;
- accepter ou rejeter un ADR depuis la page (rôle de `/atelier:adr`), et lire son texte dans la page ;
- une popup sur les ADR ;
- `atelier adr list`, inchangé.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **Dépendance : FEAT-151** refond la page (onglets, tableaux, champ de chantier) et n'est pas fusionné. Le code ne commence qu'après sa fusion, puis celle de `main` dans cette branche, qui date du 2026-12-07.
- **EPIC-73 est à amender avant la signature.** Son AC-11 ne lit que la branche de référence, et son hors périmètre exclut les décisions des branches non fusionnées : l'onglet montre les ADR proposés de toutes les branches. Selon Q1, l'AC-11 se partage aussi entre deux lots.
- **Appels git** : `otherBranchesPaths` (`lib/cli/adr-inventory.mjs`) lit déjà les dossiers d'ADR de toutes les branches en un nombre constant d'appels. S'y ajoutent une lecture groupée des textes et un `git log` de la branche du registre.
- **Modèle** : nouvelle section `adrs`, en codes, déclarée dans `types/overview.d.ts`. `schemaVersion` ne change pas : une section s'ajoute sans rupture (ADR 0024).
- **Poids, mesuré le 2026-12-29** : la page de FEAT-151 pèse 812 Ko. Les mots distincts des 64 ADR en ajoutent environ 110, ceux des 1 668 décisions environ 790.
- **FEAT-152** (signé) change la branche de référence quand un projet déclare sa base : reprendre sa règle s'il est fusionné avant.
- Documentation : `site/reference/commandes.md`, `limites.md`, skill `overview`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
La description applique la réponse proposée à chacune.

- **Q1. Où chercher dans les `decisions.md` ?** Proposé : un autre chantier. L'index doublerait presque le poids de la page, et une décision n'a ni numéro ni état : elle n'a pas sa place dans ce tableau.
- **Q2. Un ADR accepté sur une branche, pas encore fusionné ?** Proposé : un état à part. Il n'attend plus de décision, mais ne s'impose pas encore aux autres branches.
- **Q3. Un numéro réservé dont l'ADR n'est poussé nulle part ?** Proposé : une ligne « Réservé », avec le titre et la date du registre, hors du compte des ADR proposés. Elle signale un travail resté sur un poste ou perdu. Aucun cas au 2026-12-29.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné des ADR proposés sur plusieurs branches, dont aucun dans l'arbre courant, quand la page est générée, alors chacun a sa ligne en tête du tableau, avec son chantier et sa branche, et l'onglet porte leur nombre ; sans ADR proposé, l'onglet se nomme « ADR ».
- [ ] AC-2 : Étant donné un ADR dans chacun des six états, quand la page est générée, alors chaque ligne porte l'état du tableau « États » ; à l'ouverture, le remplacé, le rejeté et le proposé d'un chantier abandonné sont masqués, et le bouton les montre.
- [ ] AC-3 : Étant donné un ADR en vigueur dans la branche de référence et remplacé sur une autre branche, quand la page est générée, alors il n'a qu'une ligne, « En vigueur ». Absent de la branche de référence, proposé sur une branche et accepté sur une autre, il est « Accepté, pas fusionné ».
- [ ] AC-4 : Étant donné un ADR en vigueur que remplacent un ADR accepté et pas fusionné et un ADR proposé, quand la page est générée, alors sa colonne « Remplacement » cite les deux avec leur état, et chacun mène à sa ligne, qui dit « remplace » et mène à lui.
- [ ] AC-5 : Étant donné un numéro réservé sans fichier, quand la page est générée, alors sa ligne porte « Réservé », le titre et la date du registre, et il ne compte pas dans le nombre de l'onglet ; dès qu'un fichier de ce numéro existe dans une branche connue ou l'arbre courant, il prend l'état de ce fichier.
- [ ] AC-6 : Étant donné le tableau, quand l'utilisateur trie par numéro, titre, état ou date, ou filtre par état ou par chantier d'origine, alors les lignes suivent, les dates inconnues en dernier, et la saisie « TEC-1 » ne retient pas les ADR de TEC-101.
- [ ] AC-7 : Étant donné des ADR dont le texte contient « shell », « shells » ou « PowerShell », quand l'utilisateur cherche « shell », alors les deux premiers sont retenus, pas le troisième ; « decision » trouve « décision ». Vérifié aussi sur ce dépôt : la recherche de « shell » donne exactement les ADR qui ont un mot commençant par « shell ».
- [ ] AC-8 : Étant donné un ADR avec des chantiers d'origine, quand la page est générée, alors chacun mène à sa ligne et ouvre sa popup au survol et au focus ; un chantier inconnu est cité sans lien.
- [ ] AC-9 : Étant donné une réservation d'ADR sous « Sans chantier », quand son lien « ADR NNNN » est suivi, alors l'onglet « ADR » s'ouvre sur cette ligne, même si un filtre la masquait ; une mention sans ligne reste du texte.
- [ ] AC-10 : Étant donné un ADR présent dans l'arbre courant et un autre sur une autre branche, quand la page est générée, alors le numéro du premier mène à son fichier, y compris en compagnon, et celui du second n'est pas un lien.
- [ ] AC-11 : Étant donné un projet suivi par un compagnon, quand la page est générée, alors l'onglet montre les ADR et les réservations du compagnon, et rien n'est ajouté aux fichiers suivis du projet.
- [ ] AC-12 : Étant donné un projet sans aucun ADR, sans branche de référence, ou sans registre lisible, quand la page est générée, alors l'onglet dit respectivement qu'il n'y a aucun ADR, pourquoi il n'est pas disponible, ou que les réservations manquent, en montrant les autres ADR.
- [ ] AC-13 : Étant donné un dépôt à 2 branches et 1 ADR, puis à 20 branches et 30 ADR, quand `atelier overview --json` est lancée, alors la section `adrs` demande le même nombre d'appels git.
- [ ] AC-14 : Étant donné un titre, un texte d'ADR ou une réservation qui contient du HTML ou `</script>`, quand la page est générée, alors il s'affiche comme du texte.
- [ ] AC-15 : Étant donné la page sans JavaScript, quand elle est ouverte, alors le tableau des ADR est lisible à la suite des autres sections.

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
