---
id: FEAT-167
type: FEAT
title: Vues enregistrées dans la vue d'ensemble
status: signed
branch: feat/FEAT-167-vues-enregistrees
created_at: 2027-01-02
signed_by: Opack
signed_at: 2027-01-02
rel_parent: EPIC-73
rel_depends_on: FEAT-165
spec_reviewed_at: 2027-01-02
---

# FEAT-167 Vues enregistrées dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Dans la page d'`atelier overview`, les filtres du tableau « Chantiers » repartent de zéro à chaque ouverture : seule la pastille « Ouverts » est choisie. Pour suivre régulièrement les mêmes chantiers (par exemple les FEAT en brouillon dont le numéro commence par 12), il faut refaire chaque fois les mêmes réglages. Les favoris ne répondent pas à ce besoin : ils retiennent des chantiers choisis un par un, pas une règle qui suit l'évolution du projet.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Au-dessus du tableau « Chantiers », une rangée « Vues » permet d'enregistrer les réglages en cours sous un nom, puis de les rappeler d'un clic.

- **Enregistrer** : un bouton « Enregistrer la vue » ouvre un champ de nom et son bouton de validation. Entrée valide, Échap abandonne. Le champ s'ouvre vide, même quand une vue est en cours (SD7). Un nom vide ou fait d'espaces ne s'enregistre pas et laisse le champ ouvert ; les espaces autour du nom sont retirés.
- **Rappeler** : chaque vue est un bouton à son nom, dans l'ordre de création. Un clic remplace tous les réglages du tableau par ceux de la vue : ce qu'elle ne contient pas est vidé, pas conservé. Le résultat ne dépend donc jamais de ce qui était réglé avant. Seule exception, la vue en cours : un clic la quitte, un second la rappelle, même si les réglages ont été retouchés (SD1).
- **Supprimer** : chaque vue a une croix, qui la supprime sans confirmation et sans toucher aux réglages du tableau.

**Contenu d'une vue** :
- les pastilles choisies, « Ouverts » et « Favoris » comprises ;
- tous les champs de recherche remplis (FEAT-165) ;
- le texte des champs des en-têtes ;
- le tri, colonne et sens, ou l'ordre par défaut.

Une vue retient des critères, pas une liste de chantiers : rappelée plus tard, elle montre les chantiers qui y répondent alors. « Favoris » y vaut pour les favoris du moment.

**Remplacer une vue** : enregistrer sous un nom déjà pris remplace la vue, qui garde sa place. Le bouton de validation dit alors « Remplacer » au lieu d'« Enregistrer ». Deux noms sont les mêmes s'ils s'écrivent à l'identique.

**Vue en cours.** Une vue rappelée ou enregistrée devient la vue en cours : son bouton est marqué, et elle le reste quand les réglages sont ensuite retouchés. Il n'y en a plus :
- quand on clique de nouveau sur son bouton : le tableau revient à ses réglages d'ouverture sans vue (« Ouverts », ordre d'ouverture) ;
- avec « Effacer les filtres », dont l'effet sur les réglages ne change pas ;
- quand elle est supprimée : les réglages restent.

**À l'ouverture**, la page rappelle la vue qui était en cours la fois précédente, telle qu'elle est enregistrée : les retouches faites depuis sont perdues. Sans vue en cours, elle s'ouvre comme aujourd'hui. Le tri d'une vue rappelée à l'ouverture passe avant le tri à l'ouverture de FEAT-161. Un lien vers une ligne que la vue masque remet les filtres à zéro, comme aujourd'hui, sans changer la vue en cours. Entre deux onglets de la même page, le dernier choix l'emporte.

**Deux onglets de la même page** (SD6) : un onglet ne montre les vues enregistrées ou supprimées dans l'autre qu'une fois rechargé, et rappelle une vue telle qu'il la montre. La liste est relue à l'ouverture du champ de nom, pour que « Remplacer » soit juste.

**Critère absent de la page** : une pastille, un champ ou un tri que la page n'a plus (le dernier SPIKE retiré, une colonne supprimée par une version d'atelier) est ignoré, les autres critères s'appliquent et un message au-dessus du tableau nomme ce qui manque. La vue enregistrée n'est pas modifiée : le critère s'applique de nouveau si la page le retrouve. Une pastille présente mais à zéro, ou un champ qui cite un chantier inconnu, n'est pas un critère absent : le tableau est simplement vide.

**Conservation** : comme les favoris, dans le navigateur, sur ce poste, pour la page de cet emplacement : chaque worktree a ses propres vues (SD10). Rien n'est écrit dans le dépôt ni partagé.

**Colonnes masquées** (FEAT-162) : une vue ne retient pas les colonnes affichées, qui sont une préférence d'affichage du tableau. Si une vue filtre ou trie par une colonne masquée, la rappeler, à l'ouverture comprise, remontre cette colonne durablement, comme si elle était recochée dans le menu (SD5) : aucune ligne n'est filtrée ou triée par un en-tête invisible.

« Effacer les filtres » et « Effacer les tris » ne suppriment aucune vue. Sans JavaScript, la rangée n'est pas montrée.

**Hors périmètre** :
- combiner plusieurs jeux de critères par « ou » (« les FEAT en brouillon et les EPIC bloqués »), écarté au cadrage de FEAT-165 ;
- les vues dans les autres tableaux ;
- désigner une vue par défaut, renommer ou réordonner les vues ;
- signaler que les réglages ont été retouchés depuis le rappel de la vue, ou les retenir ;
- partager, exporter ou versionner des vues, les passer par l'adresse de la page ;
- retenir les colonnes affichées (FEAT-162) ou les lignes cochées (FEAT-166).

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- **Stockage** : reprendre le mécanisme de `startFavorites` (`lib/overview-favorites-script.mjs`) : `localStorage`, clé propre à l'emplacement de la page (`location.pathname`) et distincte de celle des favoris, relecture de la liste avant chaque écriture pour ne pas perdre ce qu'un autre onglet a enregistré, repli en mémoire si le navigateur refuse le stockage.
- **Vue en cours** : conservée avec les vues, selon le même mécanisme.
- **Libellés** : chaque critère est conservé avec son libellé, pour que le message puisse nommer une colonne ou une pastille que la page n'a plus (SD3).
- **État du tableau** : les critères et le tri vivent dans `startTable` (`lib/overview-table-script.mjs`), qui ne permet aujourd'hui de les lire ou de les remplacer que de l'intérieur. C'est le point de conception principal.
- **JavaScript** : module de `lib/` sans import, embarqué fonction par fonction (ADR 0034). Textes dans `lib/overview-page-texts.mjs`. Le modèle JSON ne change pas (ADR 0024).
- **« Le numéro commence par 12 »** s'obtient déjà en tapant `12` dans le champ « Chantier » ; ce champ lit aussi le titre, et `FEAT-12` y désigne ce seul chantier (`matchesIdentifier`).
- **FEAT-165, en `rel_depends_on`** : il fait passer la recherche d'un texte à plusieurs. Le faire d'abord évite d'enregistrer un format à changer aussitôt, donc des vues à refaire.
- **FEAT-162, sans dépendance** : les deux chantiers se font dans n'importe quel ordre ; seul AC-12 les relie, et FEAT-162 porte le critère miroir s'il passe en second (SD4).
- **FEAT-161 et FEAT-164**, en brouillon, ajoutent une colonne triable et un champ d'en-tête : une vue les retient sans liste de colonnes propre aux vues. AC-22 règle le tri à l'ouverture de FEAT-161, qui porte le critère miroir s'il passe en second (SD4).
- Documentation : `site/reference/commandes.md`, `limites.md` (à côté des favoris), `mises-a-jour.md`, et la skill `overview`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune : les quatre points du cadrage sont tranchés dans `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné une page avec des chantiers et aucune vue, quand elle s'ouvre, alors la rangée « Vues » ne montre que le bouton « Enregistrer la vue », et le tableau s'ouvre comme avant ce chantier.
- [ ] AC-2 : Étant donné les pastilles « Brouillon » et « FEAT » choisies et `12` dans le champ « Chantier », quand la vue est enregistrée sous « FEAT 12x », que les filtres changent, puis que la vue est rappelée, alors les mêmes pastilles sont choisies, le champ contient `12` et seuls les FEAT en brouillon qui y répondent sont montrés.
- [ ] AC-3 : Étant donné une vue enregistrée avec deux champs de recherche remplis, le champ « EPIC » rempli, la pastille « Favoris » et un tri décroissant, quand elle est rappelée, alors les deux champs de recherche, le champ, la pastille, la colonne et le sens du tri sont rétablis ; une vue enregistrée dans l'ordre par défaut rétablit cet ordre.
- [ ] AC-4 : Étant donné des pastilles, des recherches, des champs d'en-tête et un tri en cours, quand une vue qui ne contient que « Ouverts » est rappelée, alors seule « Ouverts » est choisie, il ne reste qu'un champ de recherche, vide, les champs des en-têtes sont vides et l'ordre par défaut est rétabli.
- [ ] AC-5 : Étant donné une vue « Brouillons » enregistrée, quand un chantier passe en brouillon et un autre est signé, puis que la page est réécrite au même emplacement et la vue rappelée, alors elle montre le premier et pas le second.
- [ ] AC-6 : Étant donné le champ de nom, qui s'ouvre vide même quand une vue est en cours, quand il est vide ou ne contient que des espaces, alors valider n'enregistre rien, le champ reste ouvert et garde le focus ; Entrée enregistre un nom valide, débarrassé des espaces qui l'entourent ; Échap ferme le champ sans rien enregistrer.
- [ ] AC-7 : Étant donné trois vues, quand on enregistre sous le nom de la deuxième, alors le bouton de validation dit « Remplacer », la vue prend les nouveaux réglages et garde sa place, et il y a toujours trois vues. Le bouton dit aussi « Remplacer » pour un nom enregistré dans un autre onglet de la même page avant l'ouverture du champ.
- [ ] AC-8 : Étant donné deux vues, quand la croix de l'une est activée, alors elle disparaît, y compris après rechargement ; l'autre, les réglages du tableau et les lignes montrées ne changent pas.
- [ ] AC-9 : Étant donné des vues enregistrées, quand la page est rechargée ou réécrite au même emplacement, alors elles sont toujours là, dans le même ordre ; la page d'un autre projet, ouverte dans le même navigateur, ne les a pas ; les favoris sont inchangés.
- [ ] AC-10 : Étant donné un navigateur qui refuse le stockage, quand une vue est enregistrée, alors elle peut être rappelée et supprimée jusqu'à la fermeture de la page, sans erreur. Une valeur conservée illisible vaut aucune vue, et une vue illisible est ignorée sans perdre les autres. Deux onglets de la même page qui enregistrent chacun une vue ne s'effacent pas la leur.
- [ ] AC-11 : Étant donné une vue qui contient la pastille « SPIKE » et « Brouillon », quand elle est rappelée dans une page sans aucun SPIKE, alors « Brouillon » s'applique et un message nomme le critère absent ; il en va de même d'un champ ou d'un tri dont la colonne n'existe plus. Le message disparaît dès qu'une vue est rappelée, enregistrée, quittée ou supprimée, et avec « Effacer les filtres » (SD2) ; il ne reste que si la vue rappelée a elle aussi un critère absent. Rappelée dans une page qui a de nouveau un SPIKE, la vue applique tous ses critères, sans message.
- [ ] AC-12 : Étant donné FEAT-162 présent dans la branche à l'acceptation du plan et la colonne « EPIC » masquée, quand une vue qui filtre ou trie par « EPIC » est rappelée, alors la colonne est remontrée, le reste après rechargement, et le critère s'applique ; une vue sans critère sur cette colonne la laisse masquée. Sinon ce critère est sans objet, ce que dit le bilan : FEAT-162 porte le même (SD4).
- [ ] AC-13 : Étant donné un nom de vue qui contient `<img src=x onerror=alert(1)>`, quand la vue est enregistrée puis la page rechargée, alors le nom est montré tel quel, comme du texte.
- [ ] AC-14 : Étant donné le clavier seul, quand on parcourt la rangée, alors on peut enregistrer, rappeler et supprimer une vue ; chaque croix a un nom accessible qui cite sa vue ; le champ de nom reçoit le focus à l'ouverture, qui revient au bouton « Enregistrer la vue » à sa fermeture et après une suppression ; le message d'un critère absent est annoncé.
- [ ] AC-15 : Étant donné la page sans JavaScript ou sans aucun chantier, quand elle s'affiche, alors la rangée « Vues » n'est pas montrée.
- [ ] AC-16 : Étant donné la page ouverte dans un navigateur à 1280 px, quand une dizaine de vues sont enregistrées, alors la rangée passe à la ligne sans élargir la page (vérifié dans un navigateur à la revue).
- [ ] AC-17 : Étant donné le site et la skill `overview`, quand le chantier est clos, alors ils décrivent l'enregistrement, le rappel, le remplacement et la suppression d'une vue, et la limite de conservation à côté de celle des favoris (vérifié à la revue).
- [ ] AC-18 : Étant donné une vue rappelée ou qui vient d'être enregistrée, quand la page est rechargée ou réécrite au même emplacement, alors cette vue est rappelée et marquée, même si des filtres avaient été retouchés depuis, et ces retouches ne sont pas rétablies ; sans vue en cours, la page s'ouvre sur « Ouverts », sans vue marquée. L'adresse d'une ligne suit AC-21.
- [ ] AC-19 : Étant donné une vue en cours, retouchée ou non, quand son bouton est activé de nouveau, alors aucune vue n'est marquée et le tableau a ses réglages d'ouverture sans vue, et l'activer encore la rappelle ; quand « Effacer les filtres » est activé ou que la vue est supprimée, alors aucune vue n'est marquée non plus ; dans les trois cas, la page rechargée ne rappelle aucune vue.
- [ ] AC-20 : Étant donné deux vues, quand l'une puis l'autre est rappelée, alors seule la seconde est marquée, à l'écran comme pour un lecteur d'écran ; retoucher un filtre la laisse marquée.
- [ ] AC-21 : Étant donné une vue en cours, quand la page est ouverte par un lien vers une ligne que la vue masque, ou rechargée à l'adresse de cette ligne (SD8), alors la ligne est montrée et la vue reste celle de l'ouverture suivante ; quand un critère de la vue en cours manque à l'ouverture, alors le message d'AC-11 est montré.
- [ ] AC-22 : Étant donné FEAT-161 présent dans la branche à l'acceptation du plan et des chantiers qui ont un ordre, quand la page s'ouvre sur une vue en cours, alors le tableau a le tri de la vue, pas celui de la colonne « Ordre » ; sans vue en cours, ou quand on quitte la vue, il est trié par « Ordre ». Sinon ce critère est sans objet, ce que dit le bilan : FEAT-161 porte le même.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale, sans serveur. Les noms de vues et les valeurs relues du stockage ne sont jamais insérés comme du HTML (AC-13) et sont comparés aux contrôles de la page.
- Performance : rappeler une vue n'est pas plus lent qu'un clic de tri sur le tableau de ce dépôt (vérifié dans un navigateur à la revue).
- Accessibilité : boutons et champ natifs, tout au clavier, noms accessibles et focus d'AC-14.
- Données personnelles : aucune donnée envoyée ; les noms et les critères saisis restent dans le navigateur.
- Compatibilité : navigateurs déjà pris en charge par la page ; favoris déjà enregistrés intacts ; modèle JSON inchangé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
