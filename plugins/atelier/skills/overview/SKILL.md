---
description: Écrit la page de la vue d'ensemble des chantiers (tableau des chantiers et leur état, suites ouvertes des bilans, incohérences, historique des 30 derniers jours, relations) et l'ouvre dans le navigateur, ou donne son chemin.
---

# Vue d'ensemble des chantiers

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Lance `atelier overview --open` et rends à l'utilisateur le chemin de la page qu'elle affiche.

La commande récupère d'abord le remote elle-même, sans élaguer : ne lance aucun `git fetch` avant elle. Si la récupération n'aboutit pas, la page est écrite quand même et son en-tête dit qu'elle est peut-être incomplète ; la cause est sur la sortie d'erreur.

La page montre, en tête, la section « Chantiers » : un seul tableau, une ligne par chantier avec son état (compteurs, tri, filtres et recherche ; les clos, livrés et abandonnés sont masqués à l'ouverture, sauf ceux en attente de livraison), et au-dessus les travaux en cours et les avertissements du calcul des prêts. Les identifiants de chantiers et de suites cités dans la page mènent à leur ligne, même masquée, hors graphe des relations et noms de branches. Au survol ou au focus d'un de ces identifiants, ou de la colonne Identifiant, une popup donne son titre, son EPIC et son lot, son état, ses causes et ses relations dans les deux sens (pour une suite, ceux de son chantier d'origine) ; Échap la ferme.

La page montre ensuite, entre « Chantiers » et « Relations », la section « Suites ouvertes » : un tableau (tri, filtres par chantier d'origine, EPIC et état, recherche) des suites ouvertes et en cours des bilans des chantiers clos, jugées dans la branche de référence (pas dans l'arbre courant, contrairement à `/atelier:follow-ups`). Sans branche de référence, elle est marquée « non disponible ». Le modèle (`atelier overview --json`) les porte dans sa section `followUps`.

La page montre aussi, avant « Relations », la section « Incohérences » : doublons, chantiers à l’arrêt, débrayages des worktrees et écarts entre plan d’EPIC et enfants (les mêmes que `/atelier:list` avec `atelier list --problems`). Le modèle les porte dans sa section `problems`. L’âge des chantiers à l’arrêt se juge à l’affichage, par le JavaScript de la page, à l’heure où elle est ouverte ; sans JavaScript, elle montre la date du dernier commit des chantiers signés et le seuil.

La page montre encore, entre « Incohérences » et « Relations », la section « Historique » : par chantier, les décisions humaines (signature, verdict, fusion, ou clôture en compagnon), les débrayages et les autres commits des 30 derniers jours. Le modèle les porte dans sa section `history`.

- Si la commande dit qu'elle n'a pas ouvert la page (pas d'affichage, par exemple en session cloud ; commande d'ouverture absente ou en échec), relaie la raison et le chemin : le chemin est la réponse utile.
- Relaie tels quels les avertissements de la sortie d'erreur (récupération du remote impossible, qui rend la page peut-être incomplète, configuration invalide de `atelier list --ready`, branche de référence introuvable, `commitFormat` refusé, qui prive l’historique du rattachement des commits du projet par leur sujet…). Ceux de la section « Incohérences » (`staleDays` invalide, plans d’EPIC non vérifiés faute de branche de référence) n’y sont pas : la page les montre.
- En cas d'erreur (code 1), relaie le message tel quel.

En compagnon, la commande affiche après le chemin une ligne par cas de livraison. Relaie ces lignes sans rejuger ni vérifier :

- « Livraison à enregistrer pour … » : git prouve la livraison de ces chantiers. Propose en une ligne de les enregistrer tous ensemble ; n'écris que sur un oui explicite, en suivant les étapes 3 à 5 de `/atelier:delivered` (`${CLAUDE_PLUGIN_ROOT}/skills/delivered/SKILL.md`).
- « Livraison non prouvée pour … » : ne veut pas dire « pas livré » ; ne propose pas de les enregistrer.
- « Livraison non vérifiable pour … » : la sortie d'erreur redit ces chantiers avec la cause. Ne nomme chacun qu'une fois, par la ligne de la sortie d'erreur.

N'ajoute rien d'autre que ce qui précède.
