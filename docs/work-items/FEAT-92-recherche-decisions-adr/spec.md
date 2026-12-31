---
id: FEAT-92
type: FEAT
title: Onglet ADR dans la vue d'ensemble
status: signed
branch: feat/FEAT-92-recherche-decisions-adr
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-31
rel_parent: EPIC-73
rel_depends_on: FEAT-87, FEAT-151
spec_reviewed_at: 2026-12-31
---

# FEAT-92 Onglet ADR dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 7 d'EPIC-73, AC-11. La page d'`atelier overview` montre où en sont les chantiers ; rien ne montre où en sont les ADR.

- **Des décisions attendent sans que rien ne les rassemble.** Un ADR proposé vit dans le dossier de son chantier, sur sa branche : 9 sur 3 branches le 2026-12-29, encore 2 le 2026-12-31 (FEAT-110, FEAT-115).
- **`atelier adr list` ne montre que les ADR en vigueur de l'arbre courant.** Le 2026-12-31, seize autres ADR sont acceptés sur la branche de leur chantier, pas encore fusionnés : ni proposés, ni en vigueur.
- **Deux chantiers peuvent remplacer le même ADR sans le savoir.** L'ADR 0041 est remplacé par 0077 (en vigueur, FEAT-151) et par 0083 (accepté, pas encore livré, FEAT-152).
- **Retrouver une règle demande de connaître son numéro** ou de fouiller les fichiers.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
L'onglet répond, d'un coup d'œil, à quatre questions :
- quels ADR sont en vigueur ;
- lesquels ont été remplacés, et par quoi ;
- lesquels sont acceptés dans un chantier et s'appliqueront à sa livraison ;
- lesquels sont proposés dans un chantier et attendent une décision.

La page reçoit un onglet « ADR », entre « Suites ouvertes » et « Incohérences ». **Il calque l'onglet « Chantiers » livré par FEAT-151** : pastilles de filtre avec leur nombre, champs dans les en-têtes, recherche, « Effacer les filtres » et « Effacer les tris », tri des colonnes, lignes colorées, popup des identifiants, ligne atteinte par un lien. Ce que cette spec ne dit pas suit cet onglet ; elle ne décrit que ce qui est propre aux ADR.

**États.** Une ligne par numéro d'ADR. L'état se lit dans la branche de référence si l'ADR y est ; sinon c'est le plus avancé que donnent les branches connues et l'arbre courant (ordre : proposé, rejeté, accepté, remplacé).

| État | Condition | Sous « Actuels » |
|---|---|---|
| Proposé | dans `adr/` d'un chantier | oui, en tête |
| Accepté (en attente de livraison) | dans le dossier des ADR d'une branche, absent de la branche de référence | oui |
| Réservé | numéro au registre, aucun fichier dans les branches connues ni dans l'arbre courant | oui |
| En vigueur | à la racine du dossier des ADR de la branche de référence | oui |
| Remplacé | dans `superseded/` | non |
| Rejeté | dans `adr/rejected/` d'un chantier | non |
| Abandonné | proposé, ou accepté en attente de livraison, dont le chantier porteur est abandonné dans sa version montrée : il n'attend plus rien (SD1) | non |

- **Chantier porteur** (SB1) : pour un ADR proposé ou rejeté, le chantier de son dossier ; pour un ADR accepté en attente de livraison, le chantier d'origine dont le `branch:` nomme une branche qui porte le fichier (le plus petit numéro s'ils sont plusieurs).
- **Version lue** (SB1) : celle de la branche de référence si l'ADR y est ; sinon celle de la branche du porteur, choisie comme la version montrée d'un chantier (arbre courant, sinon la ref la plus récente) ; sans porteur, celle de la ref la plus récente qui a le fichier.
- **Numéro en double** (SD4) : deux fichiers différents de chantiers porteurs différents sous le même numéro gardent une seule ligne, celle de l'état le plus avancé, qui dit « numéro en double » avec les deux chemins.
- Une pastille par état, et une pastille « Actuels », choisie à l'ouverture, qui réunit les quatre premiers dans son cadre. Elle suit en tout la règle d'« Ouverts » : ce qui la libère, ce qui s'additionne avec elle, et la pastille que choisit un lien vers une ligne masquée.
- Ordre par défaut : celui du tableau ci-dessus, puis par numéro croissant.

**Décisions en attente.** Les ADR proposés ressortent par leur place en tête, leur couleur, et leur pastille, la première après « Actuels », avec leur nombre. L'onglet lui-même ne porte pas de nombre, aucun autre n'en ayant.

**Colonnes.**

| Colonne | Contenu |
|---|---|
| Numéro | `0083`, sans lien, avec sa popup, comme l'identifiant d'un chantier |
| Titre | celui du fichier ; celui de la réservation pour un numéro réservé ; le nom du fichier si son en-tête est illisible, les champs illisibles restant vides (SD5) |
| État | pastille |
| Date | date d'acceptation, pour un ADR en vigueur, remplacé ou accepté ; sinon, ou si elle manque, celle de la réservation, dite comme telle et lue au registre ; vide si aucune n'est connue (SD6) |
| Chantiers d'origine | ceux de l'en-tête, avec lien vers leur ligne et popup |
| Branche | pour un ADR proposé, ou accepté et en attente de livraison : celle du chantier porteur, à défaut la ref lue ; la provenance se lit au survol |
| Remplacement | « remplace 0041 », « remplacé par 0077 », avec lien vers la ligne. Un remplaçant pas encore en vigueur est cité avec son état, même si l'ADR est déjà remplacé : la ligne de 0041 montre « remplacé par 0077, 0083 (accepté, en attente de livraison) ». Un ADR rejeté ou abandonné n'est jamais cité comme remplaçant ; sa propre ligne garde son « remplace » (SD2) |
| Document | un lien « ADR » vers le fichier, selon la règle de la colonne « Documents » : seulement s'il existe dans l'arbre courant, ouvert dans un nouvel onglet |

- « Remplacement » et « Document » ne se trient pas (SD11).
- « Chantiers d'origine » se trie par numéro ou par ID et porte un champ de filtre dans son en-tête.
- Pas de favoris : ils restent propres aux chantiers.

**Recherche.** Le champ de recherche suit la règle des autres tableaux (débuts de mots, sans casse ni accents). Seule différence : il cherche aussi dans le texte entier de l'ADR, hors commentaires du modèle de document, et non dans les seules cellules affichées. Elle se croise avec les pastilles : sous « Actuels », un ADR remplacé qui correspond ne se voit que par le nombre de la pastille « Remplacé ».

**Liens et popup.** Toute mention « ADR NNNN » de la page mène à la ligne de cet ADR et ouvre sa popup (numéro, titre, état, date, chantiers d'origine, remplacement), comme un identifiant de chantier. Une « Réservation d'ADR » du sous-onglet « Sans chantier » (« Incohérences ») y mène donc aussi.

**Compagnon.** Les ADR et le registre se lisent dans le compagnon. L'onglet y est complet.

**Non disponible.** Sans branche de référence, l'onglet en donne la raison. Pour le registre (SD3) :
- illisible, ou branche `atelier` qui n'a pas la forme d'un registre : l'onglet reste montré, sans numéro réservé ni date de réservation, et le dit ;
- clone superficiel : il dit que les réservations peuvent être incomplètes ;
- projet sans remote, donc sans registre : il n'en dit rien.

Hors périmètre :
- la recherche dans les `decisions.md`, abandonnée (EPIC-73, amendement du 2026-12-31) ;
- accepter ou rejeter un ADR depuis la page (rôle de `/atelier:adr`), et lire son texte dans la page ;
- `atelier adr list`, inchangé.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **FEAT-151 est livré** (0.57.0) et fusionné dans cette branche ; la spec est relue contre sa version livrée le 2026-12-31.
- **Appels git** : `otherBranchesPaths` (`lib/cli/adr-inventory.mjs`) parcourt déjà les dossiers d'ADR de toutes les branches en un nombre constant d'appels, mais ne rend que des chemins : il lui faut aussi la ref et l'identifiant du contenu. S'y ajoutent une lecture groupée des textes et un `git log` de la branche du registre.
- **Seul ajout au tableau partagé** : `startTable` ne cherche que dans les cellules affichées ; il lui faut un texte cherché sans être montré.
- **Popup et liens** (SD10) : `overview-popup-script.mjs`, `overview-page-popup.mjs` et `overview-page-links.mjs` ne connaissent que les chantiers, à étendre aux ADR.
- **Réservations** : forme du registre contrôlée comme le fait déjà la CLI (`readNumberRegistryTip`) ; reconnues par la règle de `registry.mjs`, comme FEAT-151 le fait pour `kind: adr-reservation`. L'historique de la page est borné (`historyDays`), le registre se lit en entier.
- **Modèle** : nouvelle section `adrs`, en codes, déclarée dans `types/overview.d.ts`. `schemaVersion` ne change pas : une section s'ajoute sans rupture (ADR 0024).
- **Index de recherche** (SD7) : le modèle porte les mots distincts de chaque ADR, hors commentaires, pas son texte ; la page les lit dans le modèle, sans les recopier dans les lignes. Environ 110 Ko, pour une page de 1,34 Mo (mesuré le 2026-12-31).
- **FEAT-152** (signé) change la branche de référence quand un projet déclare sa base : reprendre sa règle s'il est fusionné avant.
- Documentation : `site/reference/commandes.md`, `limites.md`, skill `overview`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné des ADR proposés sur plusieurs branches, dont aucun dans l'arbre courant, quand la page est générée, alors chacun a sa ligne en tête du tableau, avec son chantier et sa branche, et la pastille « Proposé » donne leur nombre ; la choisir libère « Actuels » et ne montre qu'eux.
- [ ] AC-2 : Étant donné un ADR dans chacun des sept états, quand la page s'ouvre, alors chaque ligne porte l'état du tableau « États », « Actuels » est choisie, et le remplacé, le rejeté et l'abandonné ne sont pas montrés ; choisir leur pastille les ajoute, et « Actuels » libérée sans autre choix les montre tous.
- [ ] AC-3 : Étant donné un ADR en vigueur dans la branche de référence et remplacé sur une autre branche, quand la page est générée, alors il n'a qu'une ligne, « En vigueur ». Absent de la branche de référence, proposé sur une branche et accepté sur une autre, il est « Accepté (en attente de livraison) ». Accepté sur la branche de son chantier et présent aussi sur une branche plus récente qui l'a fusionnée, il montre la branche de son chantier et le texte de cette branche ; si ce chantier est abandonné, il est « Abandonné », même si un autre chantier d'origine est livré.
- [ ] AC-4 : Étant donné un ADR en vigueur que remplacent un ADR accepté en attente de livraison et un ADR proposé, quand la page est générée, alors sa colonne « Remplacement » cite les deux avec leur état, et chacun mène à sa ligne, qui dit « remplace » et mène à lui ; un ADR déjà remplacé que vise encore un ADR proposé cite les deux ; un ADR rejeté qui le vise n'est pas cité.
- [ ] AC-5 : Étant donné un numéro réservé sans fichier, quand la page est générée, alors sa ligne porte « Réservé », le titre et la date du registre, et il ne compte pas parmi les proposés ; dès qu'un fichier de ce numéro existe dans une branche connue ou l'arbre courant, il prend l'état de ce fichier.
- [ ] AC-6 : Étant donné le tableau, quand l'utilisateur trie une colonne (hors « Remplacement » et « Document »), choisit des pastilles, remplit le champ de « Chantiers d'origine » ou efface les filtres ou les tris, alors les lignes et leur nombre suivent comme dans l'onglet « Chantiers », les cellules vides en dernier ; dans ce champ, « TEC-1 » ne retient pas les ADR de TEC-101.
- [ ] AC-7 : Étant donné des ADR dont le texte contient « shell », « shells » ou « PowerShell », quand l'utilisateur cherche « shell », « Actuels » libérée, alors les deux premiers sont retenus, pas le troisième ; « decision » trouve « décision ». Vérifié une fois sur ce dépôt, dans un navigateur, à la revue : la recherche de « shell » donne exactement les ADR que trouve une recherche dans les fichiers (SD8).
- [ ] AC-8 : Étant donné un ADR avec des chantiers d'origine, quand la page est générée, alors chacun mène à sa ligne et ouvre sa popup au survol et au focus ; un chantier inconnu est cité sans lien.
- [ ] AC-9 : Étant donné une « Réservation d'ADR » sous « Sans chantier », quand son lien « ADR NNNN » est suivi, alors l'onglet « ADR » s'ouvre sur cette ligne, même masquée, et choisit la pastille qui la montre ; au survol et au focus, une mention d'ADR ouvre sa popup ; une mention sans ligne reste du texte.
- [ ] AC-10 : Étant donné un ADR présent dans l'arbre courant et un autre sur une autre branche, quand la page est générée, alors le premier a un lien « ADR » vers son fichier, y compris en compagnon ou avec `--html` vers un autre dossier, et le second n'en a pas.
- [ ] AC-11 : Étant donné un projet suivi par un compagnon, quand la page est générée, alors l'onglet montre les ADR et les réservations du compagnon, et rien n'est ajouté aux fichiers suivis du projet.
- [ ] AC-12 : Étant donné un projet sans aucun ADR, sans branche de référence, ou sans registre lisible, quand la page est générée, alors l'onglet dit respectivement qu'il n'y a aucun ADR, pourquoi il n'est pas disponible, ou que les réservations manquent, en montrant les autres ADR ; dans un clone superficiel, qu'elles peuvent être incomplètes ; sans remote, rien.
- [ ] AC-13 : Étant donné un dépôt à 2 branches et 1 ADR, puis à 20 branches et 30 ADR, quand `atelier overview --json` est lancée, alors la section `adrs` demande le même nombre d'appels git.
- [ ] AC-14 : Étant donné un titre, un texte d'ADR ou une réservation qui contient du HTML ou `</script>`, quand la page est générée, alors il s'affiche comme du texte.
- [ ] AC-15 : Étant donné la page sans JavaScript, quand elle est ouverte, alors le tableau des ADR est lisible à la suite des autres sections, sous son titre, commandes de tri et de filtre inactives.
- [ ] AC-16 : Étant donné deux ADR différents du même numéro, proposés par deux chantiers, quand la page est générée, alors leur ligne dit « numéro en double » et donne les deux chemins.
- [ ] AC-17 : Étant donné un ADR rédigé en anglais et un fichier d'ADR à l'en-tête illisible, quand la page est générée, alors le premier montre titre, date, chantiers d'origine et remplacement, et le second a sa ligne, titrée par son nom de fichier.
- [ ] AC-18 : Étant donné un ADR rejeté qui porte une date dans son fichier, quand la page est générée, alors sa colonne « Date » montre celle de sa réservation, dite comme telle, ou rien.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; toute donnée passe par l'échappement unique (AC-14)
- Performance : nombre d'appels git constant (AC-13) ; tri, filtre et recherche sans délai perceptible sur 150 ADR, vérifié dans un navigateur à la revue
- Accessibilité : mêmes règles que les tableaux de FEAT-151 (clavier, `aria-sort`, contraste AA) ; l'état n'est jamais porté par la seule couleur
- Données personnelles : l'auteur d'une réservation, que le registre porte, n'entre pas dans la section `adrs` (SD9) ; l'historique le porte déjà pour les commits de la période
- Compatibilité : navigateurs à jour, sans dépendance ni réseau ; `schemaVersion` inchangé

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire pour la page ; dépôts git de test pour les états, le registre et le nombre d'appels. Essai dans un navigateur sur ce dépôt.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-31 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : supervision `minimal`, TDD oui.
