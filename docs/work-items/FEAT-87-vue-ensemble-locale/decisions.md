# Décisions : FEAT-87 Vue d'ensemble locale et son contrat JSON

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-08 : le modèle de la vue d'ensemble est un contrat de données en codes, versionné par `schemaVersion`
- Contexte : relecture de la spec (SD1, SD2) ; les lots suivants de l'EPIC-73 et FEAT-62 (renommage de `chantier-review`) toucheront au modèle.
- Écarté : laisser la règle au seul cadre de l'EPIC, parce qu'une règle qui s'impose aux autres chantiers vit dans un ADR (ADR 0014).
- Écarté : suspendre l'incrément de `schemaVersion` tant qu'aucun lecteur extérieur n'existe (ADR 0011), parce qu'il aurait fallu amender la spec signée de l'EPIC-73 pour épargner un entier (SD12, choix de Didier).
- Conséquence : le renommage d'un code par FEAT-62 (`chantier-review`) incrémente `schemaVersion`.
- Portée : projet, ADR 0024

## 2026-12-08 : sans branche de référence, la section `ready` reste affichée en partiel, `unavailable` reste vide
- Contexte : la spec de FEAT-86 annonçait que le lot 2 reporterait l'avertissement `no-reference-branch` dans `unavailable` (SD3).
- Écarté : déclarer `ready` « non disponible », parce que FEAT-86 juge quand même les chantiers dont la base est une branche d'intégration : la section n'est pas vide, elle est partielle ; la masquer cacherait ces chantiers.
- Conséquence : la page affiche l'avertissement en tête de la section ; `unavailable` attend les lots suivants (refs supprimables dans un compagnon). Le plan de l'EPIC-73, qui cite `no-reference-branch` parmi les raisons d'indisponibilité, reste tel quel (un plan d'EPIC ne se réécrit pas) : cette entrée en tient lieu.

## 2026-12-08 : la page voit tous les chantiers, clos repliés, sans filtre dans ce lot
- Contexte : Didier craint qu'afficher tous les chantiers, clos compris, devienne vite ingérable et lent.
- Écarté : un filtre dans la page, parce qu'il demande du JavaScript, prévu à partir du lot 4 ; exclure les clos, parce que la vision de l'EPIC montre aussi les chantiers terminés.
- Conséquence : clos (statut de la version montrée par `atelier list`, ADR 0025, RB1) dans un bloc replié, relations entre deux clos retirées du graphe et de la liste de la page ; le filtre est à reprendre au lot 4 ou au lot 7. Le coût ne change pas : l'index lit déjà tous les chantiers.

## 2026-12-08 : textes des causes et avertissements de `ready` recopiés dans `TEXTS` de la page
- Contexte : conception (planner) ; FEAT-86 a déjà des phrases pour sa sortie texte.
- Écarté : réutiliser les phrases de FEAT-86, parce que la spec veut un seul `TEXTS` pour la page, à traduire d'un bloc.
- Conséquence : un test exige un texte de `TEXTS` pour chaque code d'étape, de cause et d'avertissement.

## 2026-12-08 : quatre tranches, le graphe reste dans ce lot
- Contexte : le plan de l'EPIC-73 sort le graphe dans un lot à part au-delà de quatre tranches.
- Écarté : scinder la tranche 1 (modèle pur, puis commande), parce qu'elle passerait le lot à cinq tranches et imposerait un amendement et un lot de plus pour le graphe.
- Conséquence : tranche 1 à six AC, cas d'un même modèle.

## 2026-12-09 : tranche 1, points de surapprentissage
- Contexte : contrôle de surapprentissage de la tranche 1 (OD1 à OD5).
- Écarté : rouvrir les tests figés pour OD4 (repli du parent sur une autre version, dédoublonnage d'`origin` non couverts), parce qu'ajouter ces tests dans une tranche suivante suffit, sans réouverture.
- Conséquence : OD1, OD2, OD3, OD5 corrigés ; OD4 reporté aux tests de la tranche 3 (relations dans la page). `warnDuplicates` partagé depuis `lib/cli/relations.mjs`.

## 2026-12-09 : `closed` suit la version montrée par `atelier list` (RB1)
- Contexte : l'ADR 0025, fusionné avec FEAT-86, remplace l'ADR 0001 sur lequel s'appuyait SB1 ; la vue d'ensemble juge l'avancement propre d'un chantier par la version que montre `atelier list`.
- Écarté : garder l'arbre courant (contredit l'ADR 0025, et la page changerait avec la branche où l'on est) ; juger dans la branche de base (réservé par l'ADR 0025 à la livraison des autres chantiers, ici on décrit chaque chantier).
- Conséquence : un `done` sur sa seule branche non fusionnée est clos et replié ; spec amendée (AC-2, AC-5, AC-6), test de l'AC-2 rouvert. Choix de Didier.

## 2026-12-09 : clos « en attente de livraison » (`awaitingDelivery`)
- Contexte : après RB1, un `done` sur sa seule branche est clos ; Didier veut aussi voir qu'il n'est pas encore livré.
- Écarté : lire seulement la colonne Emplacement (à interpréter à la main) ; reporter au lot 4 (chaque chantier passe par cet état entre sa clôture et sa fusion, ce n'est pas un cas rare).
- Conséquence : une clé booléenne calculée sur la projection de l'index sur la branche de référence (déjà faite par FEAT-86, sans appel git de plus) ; reste en `schemaVersion: 1`, rien n'étant livré. Choix de Didier.

## 2026-12-09 : règle du parent partagée dans `relations.mjs` (RD1)
- Contexte : la règle « parents de la version montrée, sinon premier parent connu » était recopiée dans `ready.mjs` (deux fois) et `overview.mjs`.
- Écarté : la ranger dans `ready.mjs`, alors qu'elle s'appuie sur `knownLinks` de `relations.mjs` et que `overview.mjs` n'a pas à dépendre du rapport des prêts.
- Conséquence : `parentsOf(index, id, own)` dans `lib/relations.mjs`, trois appelants ; la projection sur la branche de référence pour `awaitingDelivery` est calculée une fois par modèle.

## 2026-12-09 : tranche 2, choix de rendu de la page
- Contexte : implémentation de la tranche 2 (page sans graphe) ; choix validés par Didier à la relecture des tests.
- `TEXTS.steps`, `TEXTS.causes` et `TEXTS.warnings` indexés par code (codes lus dans `types/overview.d.ts` par le test) ; statut, raison d'une entrée `unavailable` et valeur chaîne d'un avertissement affichés tels qu'écrits (une valeur d'un autre type en JSON) ; colonne « Statut de la spec » (« Statut » seul est un terme de `VOCABULARY`, refusé par `architecture-vocabulary.test.mjs`).
- Causes d'un bloqué en liste dans la ligne du chantier, pour garder une ligne par chantier.
- Écarté : lever une erreur sur un code sans texte ; la page affiche le code, le test impose l'exhaustivité de `TEXTS`.
- Conséquence : les phrases d'action de base indisponible reprennent celles de FEAT-86 (tutoiement, commande git exacte), recopiées sans import.

## 2026-12-09 : tranche 2, points de surapprentissage
- Contexte : contrôle de surapprentissage de la tranche 2 (OD6 à OD9), traitements choisis par Didier.
- OD6 (« Aucun chantier non commencé » sans branche de référence), OD7 (« non disponible » à la place de sa section, titre de section compris ; clé inconnue listée en fin de page), OD8 (raisons de repli et de base indisponible dans `TEXTS`) : corrigés.
- Écarté : rouvrir les tests figés. Les tests d'OD6, OD7 et OD9 (« limite atteinte », assertions sur la ligne des travaux en cours) s'ajoutent en tranche 3, avec RD3 et RD5.

## 2026-12-09 : tranche 3, choix du graphe des relations
- Contexte : implémentation de la tranche 3 (relations dans la page, `graphLayout` dans `lib/overview-graph.mjs`).
- Rang calculé sur `parent` et `depends-on` seulement, comme le demande la spec. Écarté : faire monter aussi `origin` et `replaces` (non demandé, et crée des cycles artificiels).
- Nœud « connu » s'il est dans `model.workItems`, pas d'après `targetKnown` : le graphe ne dépend que de la liste des chantiers.
- `textOf` (RD7) : un code n'est cherché dans `TEXTS` que parmi ses clés propres (`Object.hasOwn`) ; un code `hasOwnProperty` ou `__proto__` s'affiche tel qu'écrit.

## 2026-12-09 : tranche 3, points de surapprentissage
- Contexte : contrôle de surapprentissage de la tranche 3 (OD10 à OD13), traitements choisis par Didier (recommandations suivies).
- OD10 (couleur du nœud selon le statut, exigée par la spec) : corrigé, table statut → couleur, blanc pour un statut inconnu.
- OD11 (traits qui passent sous d'autres nœuds : sur ce dépôt, « FEAT-87 a pour parent EPIC-73 » passe sous FEAT-86) : phrase sous le SVG qui renvoie à la liste texte, qui fait foi, et `aria-describedby` du SVG vers la liste. Écarté : réduire les croisements (hors périmètre, § Hors périmètre de la spec) ; la mise en page devient une suite du bilan.
- OD12 (traits sans sens, ambigus pour `origin` et `replaces` sur un même rang) : corrigé, flèche `marker-end`, trait arrêté au bord du nœud cible.
- OD13 (aucun test ne compte les traits du SVG ni leurs styles) : reporté au lot 4, sans rouvrir les tests figés pour ça.

## 2026-12-09 : tranche 3, revue 1 (RD9)
- Contexte : la liste texte des relations, qui fait foi, ne signalait pas une cible introuvable (cas réel : `rel_parent` mal recopié dans un en-tête).
- Conséquence : « (introuvable) » après la cible dans la liste, même critère que le nœud du graphe. Choix de Didier.
- Écarté : rouvrir les tests figés pour ce seul point ; son test s'ajoute au lot 4, avec celui d'OD13.

## 2026-12-09 : tranche 4, tests et implémentation
- Tests rouverts une fois (choix de Didier) : `embeddedModel` rend le texte du JSON embarqué, deux tests le prenaient pour l'objet ; `JSON.parse` ajouté, regel b9c960c.
- OD13 et RD9 : tests ajoutés dans `overview-graph.test.mjs`, ils passent sur le code de la tranche 3 (garde-fous).
- `--open` : test avec un faux `xdg-open` qui reçoit le chemin de la page, au-delà de la lettre d'AC-10, pour qu'une commande qui n'ouvrirait jamais la page ne passe pas. `explorerFor` reste testé en pur par FEAT-35.
- Racine par défaut : `findProjectRoot()` comme le reste d'atelier (`CLAUDE_PROJECT_DIR`, sinon racine git du dossier courant). Écarté : `git rev-parse --show-toplevel` propre à cette commande, qui divergerait des autres commandes pour une session déplacée dans un worktree (cas de FEAT-44/F1).
- `parseOverviewArguments` pur dans `lib/overview.mjs` (`{ mode, path }` ou `{ error }`), `launch` exporté de `lib/cli/list-open.mjs` et réutilisé ; après un lancement réussi, « Page ouverte : <chemin> », comme `atelier open`.
- OD14 (contrôle de surapprentissage de la tranche 4 : commentaire d'en-tête de `lib/cli/overview.mjs` qui ne parlait que de `--json`) : corrigé (85ca2a3), accord de Didier. Aucun autre point.

## 2026-12-09 : relecture de l'ADR 0024
- AB1 : la conséquence négative énonce la règle générale (un code repris d'une autre commande, renommé, incrémente `schemaVersion`), sans viser `chantier-review`, que FEAT-62 renommera.
- AD1 : renvoi à l'ADR 0026 au lieu de 0002, remplacé.
- AD2 : l'interdiction des adresses mail et des chemins absolus est motivée dans le Contexte (modèle publié, calculé sur plusieurs machines). Écarté : sortir le versionnement dans un ADR séparé, les trois règles formant un seul contrat (choix de Didier).
- AD3 : les textes lus dans les documents ou dans git sont des données ; seul un texte produit par atelier pour l'affichage est interdit.
- AD4 : toute page, locale ou publiée, est une fonction du modèle et des options de rendu passées par la commande ; chemins du modèle relatifs à la racine du dépôt des documents.
- AD5 : ajouter un code n'incrémente pas, le retirer incrémente ; un lecteur tolère une clé ou un code inconnus.
- AD6 : un lecteur ne lit que la version courante (ADR 0011).
- AD7 : `atelier list` n'est plus présenté comme un lecteur du modèle.
- Relance de la relecture : AD8 (seules les adresses mail et les données propres à la machine sont exclues ; noms publiés annoncés, EPIC-73 AC-6), AD9 (options de rendu bornées aux choix de présentation ; toute donnée entre dans le modèle), AD10 (« tant que l'ADR 0011 s'applique »), AD11 (« raisons d'indisponibilité » codes, « raisons de débrayage » textes) : corrigés, accord de Didier.

## 2026-12-09 : ADR 0024 acceptée par Claude
