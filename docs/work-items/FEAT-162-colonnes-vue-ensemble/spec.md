---
id: FEAT-162
type: FEAT
title: Colonnes affichées ou masquées dans la vue d'ensemble
status: draft
branch: feat/FEAT-162-colonnes-vue-ensemble
created_at: 2027-01-01
signed_by:
signed_at:
rel_parent: EPIC-73
---

# FEAT-162 Colonnes affichées ou masquées dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Les tableaux de la page d'`atelier overview` sont larges : 11 colonnes pour « Chantiers », 6 pour « Suites ouvertes », et d'autres arrivent (« Ordre », FEAT-161 ; l'onglet « ADR », FEAT-92). Toutes sont toujours montrées, alors que chacun n'en lit qu'une partie : les colonnes inutiles prennent la place du titre, des causes ou du texte des suites.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Menu « Colonnes ».** Au-dessus des tableaux « Chantiers » et « Suites ouvertes », un bouton « Colonnes » ouvre la liste des colonnes du tableau, dans leur ordre, une case à cocher par colonne. Décocher masque aussitôt la colonne, en-tête et cellules ; cocher la remontre à sa place.
- Toutes les colonnes peuvent être masquées, identifiant et titre compris, sauf la dernière encore montrée : sa case est inactive tant qu'elle est seule.
- Le bouton dit combien de colonnes sont masquées (« Colonnes (3 masquées) »), pour qu'une colonne absente ne passe pas pour une donnée manquante.
- « Tout afficher », dans le menu, remontre toutes les colonnes ; inactif quand aucune n'est masquée.
- Le menu reste ouvert d'une case à l'autre. Échap le ferme et rend le focus au bouton ; un clic à l'extérieur le ferme.

**Préférence conservée.** Le choix est gardé par le navigateur (`localStorage`), tableau par tableau, sous une clé propre à l'emplacement de la page, comme les favoris : il survit à la réécriture de la page et ne vaut que pour ce projet. Seules les colonnes masquées sont retenues : une colonne ajoutée par une version suivante d'atelier est donc montrée.

**Tri et filtre.** Masquer une colonne efface son tri et vide le champ de filtre de son en-tête ; la remontrer ne les rétablit pas. Aucune ligne n'est ainsi triée ou filtrée par un en-tête qui ne se voit plus, y compris à l'ouverture : si la colonne « Ordre » (FEAT-161) est masquée, le tableau s'ouvre dans l'ordre par défaut, même quand des chantiers ont un ordre. Le reste ne change pas :
- les pastilles (état, type, favoris) et la recherche, au-dessus du tableau, agissent même si la colonne correspondante est masquée ; la recherche continue de lire les colonnes masquées ;
- la couleur des lignes, la popup et les liens vers une ligne fonctionnent comme avant ;
- « Effacer les filtres » et « Effacer les tris » ne remontrent aucune colonne.

**Onglet « ADR » (FEAT-92).** S'il est fusionné avant la clôture de ce chantier, son tableau reçoit le même menu. Sinon, rien n'est fait ici pour lui, mais le menu se déduit des colonnes déclarées par un tableau, sans liste propre à chacun : l'ajouter à l'onglet ne demande que de l'activer.

Sans JavaScript, le menu n'est pas montré et les tableaux s'affichent comme aujourd'hui.

Hors périmètre :
- réordonner ou redimensionner les colonnes ;
- les tableaux de « Relations » et « Incohérences » ;
- un réglage commun à tous les projets, ou un réglage par défaut dans `.claude/atelier.json`.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- ADR 0034 : le JavaScript va dans un module de `lib/` sans import, embarqué fonction par fonction.
- La colonne « Historique » est déjà écrite masquée et montrée par `startHistoryPanel` (`overview-history-script.mjs`) : les deux mécanismes ne doivent pas se contredire.
- Le tri et les champs des en-têtes appartiennent à `startTable` (`overview-table-script.mjs`), qui n'offre aujourd'hui que leur effacement global.
- Le navigateur peut restituer la valeur d'un champ au rechargement de la page : celui d'une colonne masquée doit être vidé à l'ouverture aussi.
- FEAT-92 et FEAT-161, signé et brouillon, touchent les mêmes fichiers.
- Documentation : `site/reference/limites.md`, `site/reference/mises-a-jour.md`, skill `overview` si elle décrit les tableaux.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné une page avec des chantiers et des suites, quand le menu « Colonnes » de chacun des deux tableaux est ouvert, alors il liste toutes les colonnes du tableau, dans leur ordre et sous leur titre, toutes cochées, et le bouton ne cite aucune colonne masquée.
- [ ] AC-2 : Étant donné un tableau, quand une colonne est décochée, alors son en-tête et toutes ses cellules sont masqués, les autres colonnes restent montrées, le bouton donne le nombre de colonnes masquées et l'autre tableau ne change pas ; la recocher la remontre à sa place. Cela vaut pour chaque colonne, « Historique » comprise.
- [ ] AC-3 : Étant donné une seule colonne encore montrée, quand le menu est ouvert, alors sa case est inactive ; elle redevient active dès qu'une autre colonne est cochée. « Tout afficher » coche toutes les colonnes et les remontre ; il est inactif quand aucune n'est masquée.
- [ ] AC-4 : Étant donné des colonnes masquées dans les deux tableaux, quand la page est rouverte ou réécrite au même emplacement, alors les mêmes colonnes sont masquées dans chacun ; une page à un autre emplacement les montre toutes.
- [ ] AC-5 : Étant donné une préférence qui cite une colonne inconnue, quand la page s'ouvre, alors cette colonne est ignorée et toute colonne absente de la préférence est montrée. Une préférence illisible, ou qui masquerait toutes les colonnes, les montre toutes.
- [ ] AC-6 : Étant donné un navigateur qui refuse le stockage, quand une colonne est masquée, alors elle l'est jusqu'à la fermeture de la page, sans erreur.
- [ ] AC-7 : Étant donné un tableau trié par une colonne et filtré par le champ de son en-tête, quand cette colonne est masquée, alors l'ordre par défaut revient, le champ est vide et les lignes qu'il écartait sont montrées ; la remontrer ne rétablit ni l'un ni l'autre. Masquer une autre colonne ne change ni le tri ni le filtre. À l'ouverture, le champ d'une colonne masquée est vide.
- [ ] AC-8 : Étant donné les colonnes « État », « Favoris » et « Titre » masquées, quand une pastille d'état ou « Favoris » est choisie, qu'un mot d'un titre est cherché ou qu'un lien mène à une ligne masquée, alors le résultat est le même que si elles étaient montrées. « Effacer les filtres » et « Effacer les tris » laissent ces colonnes masquées.
- [ ] AC-9 : Étant donné le clavier seul, quand le bouton « Colonnes » est activé, alors le menu s'ouvre, ses cases s'atteignent et se cochent, et Échap le ferme en rendant le focus au bouton, qui annonce s'il est ouvert ; un clic à l'extérieur ferme le menu.
- [ ] AC-10 : Étant donné la page sans JavaScript, quand elle s'affiche, alors le menu n'est pas montré et toutes les colonnes le sont, hors « Historique », comme aujourd'hui. Un tableau sans ligne n'a pas de menu.
- [ ] AC-11 : Étant donné la page ouverte dans un navigateur à 1280 px, quand le menu est ouvert puis que plusieurs colonnes sont masquées, alors le menu se lit en entier au-dessus du tableau et les colonnes restantes prennent la place libérée (vérifié dans un navigateur à la revue).
- [ ] AC-12 : Étant donné le site, quand le chantier est clos, alors il décrit le menu, et la limite de conservation du choix à côté de celle des favoris (vérifié à la revue).
- [ ] AC-13 : Étant donné FEAT-92 fusionné dans la branche par défaut avant la clôture de ce chantier, quand la page est générée, alors le tableau de l'onglet « ADR » a le même menu, avec les comportements des AC-1 à AC-10 ; sinon ce critère est sans objet, ce que dit le bilan (vérifié à la revue).
- [ ] AC-14 : Étant donné FEAT-161 fusionné, des ordres conservés et la colonne « Ordre » masquée, quand la page s'ouvre, alors le tableau est dans l'ordre par défaut ; la remontrer garde les ordres saisis et ne trie pas avant le rechargement. Sans FEAT-161 à la clôture, ce critère est sans objet, ce que dit le bilan.
- [ ] AC-15 : Étant donné FEAT-167 présent dans la branche à l'acceptation du plan et une colonne masquée, quand une vue enregistrée qui filtre ou trie par cette colonne est rappelée, à l'ouverture comprise, alors la colonne est remontrée, le reste après rechargement, et le critère s'applique ; une vue sans critère sur cette colonne la laisse masquée. Sinon ce critère est sans objet, ce que dit le bilan : FEAT-167 porte le même.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A : la page reste locale, sans serveur ; la préférence lue dans le stockage est comparée aux colonnes connues, jamais écrite dans la page.
- Performance : masquer une colonne reste immédiat sur le tableau de ce dépôt (environ 160 lignes et 11 colonnes), sans relire ni réordonner les lignes quand ni le tri ni le filtre ne changent.
- Accessibilité : bouton et cases natifs, utilisables au clavier, nommés en toutes lettres (« Favoris », pas son étoile) ; une colonne masquée l'est aussi pour un lecteur d'écran.
- Données personnelles : aucune : seuls des noms de colonnes sont conservés, dans le navigateur.
- Compatibilité : navigateurs déjà pris en charge par la page ; favoris déjà enregistrés intacts ; modèle JSON inchangé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
