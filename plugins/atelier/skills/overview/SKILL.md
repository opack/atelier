---
description: Écrit la page de la vue d'ensemble des chantiers (tableau des chantiers et leur état, suites ouvertes des bilans, incohérences, historique des 30 derniers jours, relations) et l'ouvre dans le navigateur, ou donne son chemin.
---

# Vue d'ensemble des chantiers

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Lance `atelier overview --open` et rends à l'utilisateur le chemin de la page qu'elle affiche.

La commande récupère d'abord le remote elle-même, sans élaguer : ne lance aucun `git fetch` avant elle. Si la récupération n'aboutit pas, la page est écrite quand même et dit, au-dessus de chaque onglet, qu'elle est peut-être incomplète ; la cause est sur la sortie d'erreur.

La page a un bandeau, visible en haut de la fenêtre, de cinq onglets : « Chantiers » (ouvert à l'ouverture), « Suites ouvertes », « Incohérences », « Relations » et « À propos » (date de génération, mode et branche de référence). Une seule section est montrée à la fois, sans titre, l'onglet choisi le disant, et l'adresse retient l'onglet ouvert.

La section « Chantiers » porte un seul tableau, une ligne par chantier avec son état (compteurs, tri, filtres et recherche ; les clos, livrés et abandonnés sont masqués à l'ouverture, sauf ceux en attente de livraison), et au-dessus les travaux en cours et les avertissements du calcul des prêts. Dans les trois tableaux, les colonnes d'identifiants se trient par numéro (« N° ») ou par ID (type, puis numéro) ; le tri par EPIC range les lots en ordre croissant dans chaque EPIC. Les identifiants de chantiers et de suites cités dans la page mènent à leur ligne, même masquée, hors graphe des relations et noms de branches. Au survol ou au focus d'un de ces identifiants, ou de la colonne Identifiant, une popup donne son titre, son EPIC et son lot, son état, ses causes et ses relations dans les deux sens (pour une suite, ceux de son chantier d'origine) ; Échap la ferme.

La section « Suites ouvertes » porte un tableau (tri, filtres par chantier d'origine, EPIC et état, recherche) des suites non fermées des bilans des chantiers clos, jugées dans la branche de référence (pas dans l'arbre courant, contrairement à `/atelier:follow-ups`). La ligne prend la couleur de son état (aucune pour une suite ouverte), la partie chantier de la référence mène à la ligne de ce chantier, et la colonne « Créée le » donne la date de clôture du chantier d'origine. Le champ « Chantier d'origine » ouvre, par sa flèche ou en écrivant, la liste des chantiers d'origine avec leur titre ; une saisie en forme d'identifiant ne montre que les suites de ce chantier, toute autre saisie suit les mots de l'identifiant et du titre. Sans branche de référence, elle est marquée « non disponible ». Le modèle (`atelier overview --json`) les porte dans sa section `followUps`.

La section « Relations » porte un tableau (chantier, relation, chantier lié ; tri, filtre par relation, recherche, champ « Chantier » qui vaut pour les deux côtés, avec la même liste), puis le graphe.

La section « Incohérences » montre les doublons, chantiers à l’arrêt, débrayages des worktrees et écarts entre plan d’EPIC et enfants (les mêmes que `/atelier:list` avec `atelier list --problems`). Le modèle les porte dans sa section `problems`. L’âge des chantiers à l’arrêt se juge à l’affichage, par le JavaScript de la page, à l’heure où elle est ouverte ; sans JavaScript, elle montre la date du dernier commit des chantiers signés et le seuil. Les chantiers signés sont dans un tableau (chantier, dernier commit, à l'arrêt).

L'historique des 30 derniers jours se lit dans la colonne « Historique » du tableau des chantiers : un bouton, daté de la dernière action, ouvre un panneau avec les décisions humaines (signature, verdict, fusion, ou clôture en compagnon), les débrayages et les autres commits du chantier. La période couverte, et ce que l'historique peut omettre, se lisent au-dessus du tableau ; les débrayages et les commits sans chantier, à la fin d'« Incohérences », dans un tableau (date, type, commit, description, auteur ; tri par date, filtre par type, recherche) dont les types sont « Réservation de chantier », « Réservation d'ADR », « Fusion », « Débrayage » et « Hors chantier ». La réservation d'un chantier connu est dans l'historique de ce chantier. Celui des chantiers masqués se lit avec « Montrer les clos ». Le panneau se ferme par son bouton, Échap, un clic en dehors, un lien suivi ou un changement d'onglet. Sans JavaScript, les sections sont à la suite, chacune sous son titre, et la colonne n'est pas montrée. Le modèle le porte dans sa section `history`.

- Si la commande dit qu'elle n'a pas ouvert la page (pas d'affichage, par exemple en session cloud ; commande d'ouverture absente ou en échec), relaie la raison et le chemin : le chemin est la réponse utile.
- Relaie tels quels les avertissements de la sortie d'erreur (récupération du remote impossible, qui rend la page peut-être incomplète, configuration invalide de `atelier list --ready`, branche de référence introuvable, `commitFormat` refusé, avec lequel l’historique ne rattache par son sujet qu’un commit du projet qui annonce `[<ID>]`…). Ceux de la section « Incohérences » (`staleDays` invalide, plans d’EPIC non vérifiés faute de branche de référence) n’y sont pas : la page les montre.
- En cas d'erreur (code 1), relaie le message tel quel.

N'ajoute rien d'autre.
