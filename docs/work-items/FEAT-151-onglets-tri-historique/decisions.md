# Décisions : FEAT-151 Onglets, tri et historique par chantier dans la vue d'ensemble

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ».
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture. L'ADR porte le détail : l'entrée y renvoie en une ligne, sans recopier options ni conséquences.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants ; sans « Écarté » ni « Conséquence », que porte l'ADR)
-->

## 2026-12-28 (Claude) : la reprise d'une suite se juge dans la version montrée, y compris pour la fermer à la main
- Contexte : AC-15 et SB1 (abandon du chantier qui reprend une suite) contredisent l'ADR 0041, qui juge dans l'arbre courant ce qui agit depuis la branche.
- Portée : projet, ADR 0077
- Relecture de l'ADR, corrections acceptées par l'utilisateur : AB1 (l'état d'une suite est celui de la vue d'ensemble, pas de la seule version montrée), AD1 (dire que la fermeture à la main change), AD2 (le titre cite les liens), AD4 (dépôt sans remote, selon l'ADR 0028), AD6 (limite d'une branche en retard, dite sans code).

## 2026-12-28 (Claude) : l'onglet ouvert se déduit de l'adresse, par des liens vers les sections
- Contexte : AC-3, AC-4 et AC-22 demandent l'ouverture par une ligne, le rechargement et une page lisible sans JavaScript.
- Écarté : des boutons et `replaceState`, parce qu'il faudrait deux HTML et un état à synchroniser.
- Conséquence : chaque onglet ouvert ajoute une entrée à l'historique du navigateur ; changer d'onglet ramène le haut de la section sous le bandeau.

## 2026-12-28 (Claude) : le panneau « Historique » est un élément unique, avec ses blocs écrits d'avance
- Contexte : panneau non modal, où Échap ferme d'abord la popup (SD5, vie du panneau).
- Écarté : `popover`, qui se ferme au clic extérieur et gère Échap sans tenir compte de la popup ; `<dialog>.show()`, qui ne gère pas Échap.
- Conséquence : aucun contenu n'est créé en JavaScript, l'échappement reste celui de la génération.

## 2026-12-28 (Claude) : une saisie de la forme d'un identifiant se compare exactement
- Contexte : AC-20, « TEC-1 » ne montre pas les suites de TEC-101.
- Écarté : la règle de mots quand cet identifiant n'a pas de suite, parce que TEC-101 remonterait.
- Conséquence : « TEC-1 » ne montre rien si TEC-1 n'a pas de suite ouverte.

## 2026-12-28 (Claude) : `atelier follow-ups` échoue dans un dépôt sans aucun commit
- Contexte : `readyOfIndex`, dont elle a maintenant besoin, y sort en code 1.
- Écarté : un repli sans états, parce qu'un tel dépôt n'a aucun chantier clos, donc aucune suite.
- Conséquence : le message d'erreur actuel de `readyOfIndex` suffit.

## 2026-12-28 (Claude) : trois tranches au lieu de sept
- Contexte : l'utilisateur trouve sept tranches trop nombreuses pour un chantier surtout fait de HTML ; aucune n'est commencée.
- Écarté : sept tranches, parce que six ne touchent que la page et multiplient les cycles de tests et de revue ; une ou deux, parce que la règle d'état change aussi la CLI et se relit mieux seule.
- Conséquence : les tranches 2 et 3 sont plus longues à relire ; approche, critères et TDD ne changent pas.

## 2026-12-28 : ADR 0077 acceptée par Opack

## 2026-12-28 (Claude) : forme de l'état des suites dans les fonctions et les textes de la CLI
- Contexte : les tests de la tranche 1 ont besoin d'une forme fixée avant le code.
- Retenu :
  - `followUpCiters(index, states)` ajoute à chaque citeur son `state`, lu dans les `states` de `readyOfIndex` (id → `{ state, causes }`) ; un citeur sans état (supprimé du disque, sans version montrée) ne reprend rien ;
  - `followUpState(followUp, citing)` rend `{ state, by }`, `by` valant `[{ id, state, branches }]` ; `closed` reste donné par la ligne de fermeture ou par `status` `done` dans l'arbre jugé ;
  - sortie texte : `FIX-22/F3 : texte [brouillon, bilan clos le 2026-11-20] : reprise par FEAT-50 (brouillon), sur feat/FEAT-50-x`, avec « ici » pour l'arbre courant, et « ouverte » sans chantier ;
  - refus de fermeture : « FIX-22/F3 est reprise par FEAT-9 (brouillon), sur feat/FEAT-9-x », puis l'issue : abandonner ou retirer `rel_origin`, sauf pour « clos » ou « livré », où la suite se ferme à la fusion ou à la mise à jour de la branche.
- Écarté : laisser les tests choisir la forme, parce que chaque fichier de test pourrait en choisir une autre.
- Conséquence : les mots des états sont ceux de la page, en minuscules.

## 2026-12-28 (Claude) : les tests existants que la spec contredit sont adaptés en tranche 1 (U1)
- Contexte : `in-progress` change de sens, `by` gagne `state` et `schemaVersion` passe à 4 ; les tests des chantiers FEAT-45, FEAT-67, FEAT-87, FEAT-88, FEAT-89, FEAT-143 et FIX-142 affirment l'ancienne forme.
- Autorisé : changer la seule valeur contredite par AC-13 à AC-17 (état, `by`, `schemaVersion`, texte français de l'état, états fournis aux modèles, choix du filtre), sans retirer un cas ni affaiblir une assertion.
- Écarté : les retirer et tout réécrire, parce que leurs autres cas restent vrais.
- Conséquence : la liste des assertions changées est inscrite ici après la relecture.

## 2026-12-28 (Claude) : D1, le test du contrat des suites reçoit l'état de son citeur
- Contexte : `overview-contract.test.mjs`, « chaque clé d'une suite et de ses citeurs est déclarée dans son type », construit un modèle sans `states` ; un citeur sans état ne reprend plus rien.
- Écarté : attendre `open`, parce que `by` serait vide et ses clés ne seraient plus vérifiées.
- Conséquence : seul le modèle change ; le test vérifie aussi que `state` est déclaré dans `types/overview.d.ts`.

## 2026-12-28 (Claude) : U2, plusieurs chantiers se séparent par un point-virgule
- Contexte : la forme retenue contient déjà une virgule (« FEAT-52 (en cours), ici »).
- Retenu : « reprise par FEAT-52 (en cours), ici ; FEAT-60 (brouillon), sur feat/FEAT-60-x », dans la liste comme dans le refus.
- Écarté : la virgule, parce qu'elle se confond avec celle qui précède la branche.
- Conséquence : le test du refus vérifie le séparateur exact.

## 2026-12-28 (Claude) : TD1, pas de lieu pour un chantier clos ou livré sans autre branche
- Contexte : relecture des tests ; quand l'état est « clos » ou « livré » et `branches` vide, le chantier est clos ailleurs, sinon la suite serait fermée ; « ici » serait faux.
- Retenu : « reprise par FEAT-61 (livré) », sans lieu, dans la liste comme dans le refus.
- Écarté : garder « ici », parce que rien dans la liste ne corrige cette lecture.
- Conséquence : « ici » ne sert que pour les états qui précèdent la clôture ; deux attentes de tests nouveaux changent.

## 2026-12-28 (Claude) : assertions existantes changées en tranche 1 (liste d'U1)
- Contexte : U1 demande la liste ; aucun cas n'est retiré, aucune assertion n'est affaiblie (relu par `test-reviewer`).
- `schemaVersion` 3 → 4 : `history-command`, `overview-command`, `overview-contract`, `overview-fetch`, `overview-follow-ups`, `overview-follow-ups-command`, `problems-command`, et le modèle de `helpers-overview-page.mjs`.
- `follow-ups` : `by` gagne `state` ; un chantier `done` sur une autre branche donne `done` au lieu de `in-progress`.
- `follow-ups-command` : REF-29/F1 et FIX-22/F3 passent de `in-progress` à `ready`, « en cours » à « prêt ».
- `follow-ups-close` : « FEAT-52 (ici) » devient « FEAT-52 (en cours), ici », séparateur « ; ».
- `overview-follow-ups` et `overview-follow-ups-command` : états et `by` de FEAT-88 AC-2, AC-4 et AC-7 (`done` ou `ready` au lieu de `in-progress`).
- `overview-page-follow-ups` et `overview-page-follow-ups-table` : « ouverte » et « en cours » prennent la majuscule des libellés de la page.
- Écarté : des tests neufs à côté des anciens, parce que les anciens échoueraient toujours.

## 2026-12-28 (Claude) : choix d'implémentation de la tranche 1
- Contexte : décisions rendues par `implementer`, acceptées.
- Fermeture mal formée : « sans effet sur la suite » ; écarté : « la suite reste <état> », incorrect avec « brouillon » ou « prêt ».
- Mots d'état de la CLI : les libellés de `TEXTS` (page) en minuscules ; écarté : un second dictionnaire, qui divergerait.
- Skills `overview` et `close`, `site/reference/glossaire.md` et le présent renvoi à l'ADR 0077 dans la skill `plan` et `lib/` : hors de la liste du plan, mis à jour parce que « en cours » et l'ADR 0041 y devenaient faux.
- Conséquence : l'annonce dit 0.56, donc la clôture doit monter une version mineure (`/atelier:close minor`).

## 2026-12-28 (Claude) : OD1 écarté, « ici » à côté d'un état lu sur une autre branche
- Contexte : un chantier signé dans l'arbre courant et commencé sur sa branche s'affiche « (en cours), ici » : l'état est juste, le lieu trompe.
- Écarté : citer la branche de la version montrée, parce que cela change `branches` dans les deux JSON et des tests figés pour un cas rare, sans perte ni fermeture à tort.
- Conséquence : limite connue ; `/atelier:list` donne la bonne branche.

## 2026-12-28 (Claude) : version de l'annonce et récupération de `main`
- Contexte : RD1, `main` est passé en 0.56.0 (FEAT-150) après la création de la branche ; la rupture sortira donc en 0.57, et non en 0.56 comme écrit plus haut.
- Écarté : fusionner `main` maintenant, qui mêlerait ses changements aux revues des tranches ; il ne touche aucun fichier de la vue d'ensemble.
- Conséquence : fusionner `main` avant la revue du chantier, vérifier le numéro à la clôture (`/atelier:close minor`). RD1 et RD2 (documentation) n'ont pas été relus par une seconde revue.

## 2026-12-28 (Claude) : forme des tableaux de la tranche 2
- Contexte : les tests ont besoin d'une forme fixée avant le code.
- Retenu :
  - en-tête à plusieurs clés : le titre en texte, puis un bouton par clé, « N° », « ID » et « Clos le » ; le bouton actif porte `aria-pressed="true"`, le `th` garde `aria-sort` ; les autres en-têtes ne changent pas ;
  - tri décroissant de Suite : tout l'ordre s'inverse (F10 avant F2) ; égalité dans Chantier d'origine ou EPIC, à lot égal : l'ordre par défaut ;
  - état d'une suite : la pastille de l'état, puis le chantier s'il est seul ; à plusieurs, la pastille de l'état, puis une liste, chaque chantier avec la sienne ;
  - origine : l'identifiant, puis « clos le 2026-11-23 », ou « date inconnue » ;
  - champ « Chantier d'origine » : `<input list>` et `<datalist>`, une option par origine présente (valeur : l'identifiant ; texte : le titre), par numéro.
- Écarté : une liste seule à plusieurs chantiers, parce que l'état du tri et du filtre ne se lirait pas.

## 2026-12-28 (Claude) : les tests existants que la tranche 2 contredit sont rouverts (U3)
- Contexte : tri à un bouton par en-tête, colonne « Close le », chantiers cités avec leur branche, liste déroulante des origines et libellés en minuscules sont affirmés par des tests de FEAT-88, FEAT-89, FEAT-143 et de la tranche 1.
- Autorisé : changer la seule valeur ou le seul geste contredit par AC-10 à AC-12 et AC-17 à AC-20, adapter les utilitaires, déplacer à l'identique pour scinder, sans retirer un cas encore vrai ni affaiblir une assertion.
- Écarté : garder les anciens boutons ou colonnes pour laisser ces tests verts, parce que la spec les remplace.
- Conséquence : la liste des assertions changées est inscrite ici après la relecture.

## 2026-12-28 (Claude) : D1, D2 et la fonction du champ d'origine (tests de la tranche 2)
- D1 : U3 s'étend à `overview-escape.test.mjs`, qui attend la branche du chantier citeur dans le texte visible ; elle en sort (AC-17), son échappement dans le modèle embarqué reste vérifié. Écarté : ne rien faire, ce test et AC-17 étant incompatibles.
- D2 : le dessin de la flèche du tri (AC-10) se vérifie dans un navigateur à la revue ; les tests vérifient `aria-pressed` et `aria-sort`. Écarté : tester la feuille de style, qui figerait l'écriture des sélecteurs.
- U4 : la règle du champ d'origine est une fonction exportée d'`overview-table-script.mjs`, `matchesIdentifier(id, title, query, helpers)`, `helpers` valant `{ matchesWords, normalize }` ; « tec-1 » vaut « TEC-1 ». Écarté : la glisser dans `isRowShown`, moins lisible.

## 2026-12-28 (Claude) : TD2, l'égalité dans Chantier d'origine suit l'ordre par défaut
- Contexte : relecture des tests ; AC-10 veut FEAT-9/F2 avant FEAT-9/F10, un test sur un modèle fabriqué attend l'inverse.
- Retenu : garder le test ; `openFollowUps` range déjà F2 avant F10 dans une même origine, donc AC-10 est tenu sur toute page réelle.
- Écarté : un départage de plus, parce qu'il serait sans effet et changerait un test figé de FEAT-143 ; amender la spec, dont le comportement est respecté.
- Conséquence : à regarder dans un navigateur à la revue : la flèche sur le seul bouton actif (AC-10), la date à la ligne (AC-18), la couleur d'« Ouverte » (AC-17), avec AC-21.

## 2026-12-28 (Claude) : assertions existantes changées en tranche 2 (liste d'U3)
- Contexte : aucun cas n'est retiré, aucune assertion n'est affaiblie (relu par `test-reviewer`) ; `overview-page-follow-ups-table` est scindé en `-sort` et `-filters`, à l'identique.
- Branches des chantiers citeurs, attendues puis interdites : `overview-page-follow-ups`, `overview-page-follow-ups-table` ; retirées du texte visible dans `overview-escape` (D1).
- Colonne « Close le » devenue « clos le » et bouton « Clos le » de Chantier d'origine : `-table`, `-sort`.
- Bouton « N° » au lieu du titre : `-table`, `-sort`, `-filters`, `overview-page-work-items-sort`.
- Liste des origines devenue champ : `-table`, `-filters`, `overview-page-follow-link` (la liste masquante y est maintenant EPIC, et le champ s'ajoute).
- Majuscules des relations : `overview-page-popup`, et l'utilitaire de `overview-page-popup-opening`.
- `state` ajouté aux `by` des modèles : `overview-page-follow-link`, `overview-page-links`, `overview-page-popup-opening`, `overview-escape`.
- Écarté : des tests neufs à côté des anciens, qui échoueraient toujours.

## 2026-12-28 (Claude) : choix d'implémentation de la tranche 2
- Contexte : décisions rendues par `implementer`, et regard sur la page de ce dépôt dans Chromium.
- Départage par lot : un attribut `data-tie-value`, lu sans suivre le sens du tri ; écarté : un rang composé, qui s'inverserait.
- Majuscules des relations : posées au rendu de la popup ; écarté : dans `TEXTS`, où « Remplace » serait un terme du vocabulaire en dur.
- Compteurs enfoncés : style limité aux compteurs et à la barre de filtres ; écarté : exclure les en-têtes un à un.
- Champ d'origine : sans `autocomplete="off"`, qui risque de couper les suggestions dans Firefox (non vérifié ici) ; un champ sans nom n'a pas d'historique de saisie à craindre.
- Vu dans Chromium : flèche sur le seul bouton actif (AC-10), date à la ligne (AC-18), pastille « Ouverte » (AC-17), colonnes centrées (AC-21), majuscules (AC-19).

## 2026-12-28 (Claude) : OD2 écarté, un mot comme « utf-8 » est pris pour un identifiant
- Contexte : le champ « Chantier d'origine » compare exactement toute saisie de la forme « lettres-chiffres » ; « utf-8 » ne trouverait pas un titre qui le contient.
- Écarté : limiter aux types de chantier, parce que la liste serait en double dans le script, sans cas réel aujourd'hui.
- Conséquence : limite connue ; « utf 8 » ou un autre mot trouve la suite.

## 2026-12-28 (Claude) : forme de la navigation de la tranche 3
- Contexte : les tests ont besoin d'une forme fixée avant le code ; complète les deux décisions du plan (onglets, panneau).
- Retenu, bandeau :
  - `<nav data-tabs>` avec quatre liens vers `#atelier-section-work-items`, `-follow-ups`, `-problems` et `-relations`, `id` des quatre `<section>`, dont le titre reste ; aucun rôle ARIA ni section masquée à la génération ;
  - `startTabs(document)`, seule fonction exportée d'`overview-tabs-script.mjs`, pose `tablist`, `tab`, `tabpanel`, `aria-controls`, `aria-selected`, le `tabindex` de l'onglet choisi, et masque les autres sections ; flèches gauche et droite (en boucle), Début, Fin et Espace ouvrent l'onglet visé, qui prend le focus ;
  - l'onglet ouvert est celui de la section qui porte ou contient l'élément de l'adresse ; adresse vide ou inconnue : « Chantiers » ; il est lancé avant les tableaux et suit `hashchange` ;
  - une partie du modèle que la page ne connaît pas et qui est non disponible reste dite hors des onglets, toujours visible.
- Retenu, historique :
  - colonne `history`, la dernière, en-tête et cellules `hidden` à la génération, montrés par le script ; bouton dont le texte est le jour UTC du commit le plus récent, toutes actions confondues, et dont le nom accessible contient ce jour et l'identifiant ; `aria-expanded` et `aria-controls` ;
  - panneau `id="atelier-history"`, `role="dialog"` sans `aria-modal`, `hidden`, hors de `<main>`, avec un bouton « Fermer » ; un bloc `data-history-of="<ID>"` par chantier, `hidden`, titré par l'identifiant et le titre, qui nomme le panneau ouvert ;
  - `startHistoryPanel(document)`, seule fonction exportée d'`overview-history-script.mjs`, lancée avant `startPopup` ; à l'ouverture le focus va dans le panneau ; le bouton d'un panneau ouvert le referme ; Échap et « Fermer » rendent le focus au bouton d'origine ; un lien suivi ou un changement d'adresse ferme sans déplacer le focus ;
  - période en tête de la section « Chantiers », avant le tableau : « Colonne « Historique » : actions du … au …. », suivie des mentions actuelles ; la phrase « Aucune action rattachée… » disparaît (AC-9 : la période seule) ;
  - « Sans chantier (30 derniers jours) » : un `<h3>` à la fin d'« Incohérences », avec les débrayages puis le nombre de commits.
- Écarté : masquer la colonne par une feuille de style `noscript`, parce que les tests ne liraient pas ce qui est montré ; un panneau par chantier, déjà écarté au plan.

## 2026-12-28 (Claude) : les tests existants que la tranche 3 contredit sont rouverts (U5)
- Contexte : la section « Historique », sa place entre deux sections, son bloc « Sans chantier » et sa phrase sans action sont affirmés par des tests de FEAT-90 et d'autres qui lisent la page entière.
- Autorisé : changer la seule valeur ou le seul endroit contredit par AC-1 à AC-9 et AC-22, retirer la seule vérification de la phrase disparue, adapter les utilitaires, déplacer à l'identique pour scinder ; sans retirer un cas encore vrai ni affaiblir une assertion.
- Écarté : garder une section « Historique » masquée pour laisser ces tests verts, parce que la spec la supprime.
- Conséquence : la liste des assertions changées est inscrite ici après la relecture.

## 2026-12-28 (Claude) : D1 et D2 de la tranche 3, et précisions de forme
- D1 : U5 s'étend à `overview-page-popup-opening.test.mjs` (liens montrés par la popup) : quatre sections au lieu de cinq, chaque lien vérifié dans son onglet. Écarté : ne vérifier que l'onglet ouvert, qui perdrait trois sections.
- D2 : U5 s'étend à `overview-page-follow-link.test.mjs` (retour en arrière) : deux retours, le premier passant par l'onglet du lien. Écarté : changer le modèle du test, qui ne vérifierait plus un lien d'une autre section.
- Bandeau hors de `<main>`, avant lui : des tests figés veulent que tout lien de `<main>` mène à une ligne.
- Flèches, Début, Fin et Espace d'un onglet ne font pas défiler la page ; sans bandeau ou sans panneau, les deux scripts ne font rien, comme `startPopup`.

## 2026-12-28 (Claude) : relecture des tests de la tranche 3 (TD3, TD4)
- TD3 : AC-9, « la période seule » n'était pas vérifiée ; le texte au-dessus du tableau doit être le même avec ou sans action. Écarté : interdire l'ancienne phrase, qui ferait citer au test une forme retirée (ADR 0058).
- TD4 : les liens du panneau sortaient de « chaque lien de la page a une cible » ; le test lit aussi le panneau (U5). Écarté : s'en remettre à `linkWriter`, commun à toute la page.
- Pour le code : les flèches avec une touche de modification ne sont pas interceptées (Alt+Gauche est le retour du navigateur).

## 2026-12-28 (Claude) : assertions existantes changées en tranche 3 (liste d'U5)
- Contexte : aucun cas n'est retiré ; relu par `test-reviewer`, corrections faites. `helpers-overview-nodes` est scindé de `helpers-overview-dom`, à l'identique.
- `overview-page-history` : blocs lus dans le panneau, bornes et mentions au-dessus du tableau, « Sans chantier » à la fin d'« Incohérences » ; les trois vérifications de « Aucune action rattachée… » sont retirées, remplacées par TD3.
- « Historique » sort de l'ordre des sections : `overview-page-history`, `overview-page-problems` ; `overview-page` cherche la dernière occurrence de « Relations », que le bandeau contient aussi.
- « Historique » entre dans les colonnes : `overview-page-work-items`, `overview-page-work-items-sort`.
- Historique lu dans le panneau et dans « Incohérences » : `overview-page-links` (avec TD4), `overview-escape`, `history-command`.
- Quatre sections au lieu de cinq, liens vérifiés onglet par onglet : `overview-page-popup-opening` (D1) ; deux retours au lieu d'un : `overview-page-follow-link` (D2).

## 2026-12-28 (Claude) : U6, la colonne « Historique » suit « État » au lieu d'être la dernière
- Contexte : vu dans Chromium, le panneau couvrait la dernière colonne ; pour la garder visible, `implementer` faisait défiler la page de côté, ce qui sort Identifiant et Titre de l'écran : on ne voit plus de quel chantier on lit l'historique.
- Retenu : la colonne après « État » ; mesurée à gauche du panneau de 1280 à 1920 px de large. Le défilement horizontal ajouté est retiré.
- Autorisé dans les tests figés, et fait : la seule place d’« Historique » dans la liste des colonnes d’`overview-page-work-items` (nom du test compris) et d’`overview-page-work-items-sort`.
- Écarté : garder la dernière place et le défilement ; rétrécir la page, qui déplace la ligne pressée d'environ 1 600 px.
- Conséquence : sous 1280 px, le panneau peut couvrir la colonne ; le fermer la rend.

## 2026-12-28 (Claude) : choix d'implémentation de la tranche 3
- Contexte : décisions rendues par `implementer`.
- Bandeau en `position: fixed`, de hauteur connue (`--tabs-height`), dont dépendent le panneau et les marges de défilement ; écarté : `sticky`, qui glisse avec un défilement horizontal (tableau plus large que la fenêtre).
- Le focus va à l'onglet que l'adresse désigne, retour en arrière compris ; une section n'est amenée à l'écran que si l'onglet change.
- Chaque section est nommée par son onglet (`aria-labelledby`).
- « Historique » n'est plus une partie que la page dit non disponible : `overview.mjs` ne produit pas ce cas.
- Limite connue : la popup d'un lien du panneau se décale de lui si la page défile pendant qu'elle est ouverte.

## 2026-12-28 (Claude) : points de surapprentissage de la tranche 3 (OD3 à OD5)
- OD3 corrigé, un élément focalisé au clavier pouvait être caché sous le bandeau : un seul `scroll-padding-top` sur `:root` ; écarté : des `scroll-margin-top` par élément, qui en oubliaient.
- OD4, le focus rendu à l'onglet n'était protégé par aucun test : test ajouté (clic, retour en arrière, flèche vers l'onglet déjà ouvert).
- OD5 corrigé, `latestActionDate` s'écrit en une ligne : les dates sont toutes en ISO 8601 UTC.
- TD5, limite connue : cliquer l'onglet déjà ouvert, ou y presser Entrée, lui fait perdre le focus (confirmé dans Chromium à la revue ; la touche Tab suivante reprend au début de la section) ; écarté : le traiter, le geste n'ouvrant aucun onglet.
- `overfit-checker` n'a pas été relancé après ces corrections (deux règles de style, une ligne de tri, un test) : la revue de la tranche les relit.

## 2026-12-28 (Claude) : RD6 écarté, les protections contre un bandeau ou un panneau absent restent
- Contexte : la revue de la tranche 3 les jugeait sans cas réel ; leur retrait, essayé, met au rouge deux tests d'`overview-script-mark`, qui lancent le script de la page sur un document réduit, sans bandeau ni panneau.
- Écarté : les retirer en complétant ce document dans des tests antérieurs au chantier, pour six lignes de code.

## 2026-12-29 (Claude) : conduite des ajustements de la revue du chantier (RD9 à RD13)
- Contexte : l'utilisateur les veut dans ce chantier, par amendement, puis un nouveau cycle.
- Retenu : tests rouverts, code et revue 2 dans la portée « revue du chantier » ; le plan les décrit hors de « Tranches ».
- Écarté : une tranche 4, que `atelier` ne sait pas commencer à ce stade et que `close-check` réclamerait.
- Dans le modèle, `history.unattachedCount` est remplacé par `history.unattachedCommits`, des `HistoryCommit` du plus récent au plus ancien ; écarté : garder aussi le nombre, que la longueur donne.

## 2026-12-29 (Claude) : tests des ajustements (D1, D2)
- D1 : la modification des assertions figées sur `history.unattachedCount` s'étend à `history-decisions-command` (5) et `history-merges-command` (3), que la réouverture n'avait pas nommés ; écarté : garder aussi le nombre dans le modèle.
- D2, forme que la spec laissait ouverte :
  - « À propos » : dernière section, sous son `<h2>`, avec les textes de l'ancien en-tête ; l'avertissement d'une page incomplète est écrit une fois, avant la première section.
  - Suites : colonnes Suite, EPIC, Texte, État, Créée le ; la date seule, ou « date inconnue ».
  - Commits sans chantier : visibles sans déplier, après les débrayages ; un titre par jour, une ligne par commit (7 premiers caractères du hash, sujet, auteur).
  - Relations : libellés actuels, triés par ordre alphabétique ; « (introuvable) » et « (suite F2) » dans la cellule du chantier lié.
- Assertions figées changées, hors D1 : `overview-page-tabs`, `overview-page-history-panel`, `overview-page-problems` (cinquième onglet) ; `overview-page-follow-ups-table`, `overview-page-follow-ups-sort` (colonnes et boutons ; les cas de tri par « Chantier d'origine » disparaissent avec elle) ; `overview-page-links`, `overview-page-popup-opening` (lien et popup dans « Suite ») ; `overview-graph` (lignes du tableau au lieu des puces) ; `overview-page-history`, `history-command`, `history-companion-command`, `history-bypasses-command` (commits au lieu du nombre).
- TD6 retenu : les suggestions du champ « Chantier » des relations sont celles des relations montrées, chantier introuvable compris (titre vide).
- TD7 : `overview-page-history` attend aussi « À propos » comme dernier titre ; écarté : retirer le titre de la section, qui n'en aurait plus sans JavaScript.

## 2026-12-29 (Claude) : choix d'implémentation des ajustements
- Contexte : décisions rendues par `implementer`.
- Une seule règle pour le champ de chantier des suites et des relations : chaque ligne porte les couples [identifiant, titre] qu'elle nomme, et reste si l'un d'eux correspond ; écarté : garder `data-origin` et un second jeu d'attributs pour les relations.
- Le filtre par relation ne propose que les relations présentes, comme celui des EPIC.
- Le graphe reste dans `overview-page.mjs`, que FEAT-117 remaniera ; seul le tableau a son module. La phrase qui le suit renvoie au tableau.
- « Vue d'ensemble » reste le `<h1>` de la page, dans « À propos », sous le `<h2>` de la section.
- Pas de passe de surapprentissage : à la revue du chantier, la revue 2 relit ce code.

## 2026-12-29 (Claude) : RD15 reporté, les réservations de numéros restent dans « Sans chantier »
- Contexte : sur ce dépôt, 37 des 54 commits listés sont des `reserve …` qu'atelier écrit sur sa branche registre ; la page est conforme à AC-8, mais la liste est bruyante.
- Écarté pour l'instant : les exclure, ce qui demande d'amender AC-8, donc l'accord de l'utilisateur ; la question lui est posée avec la validation de la revue.
- Conséquence : une suite au bilan s'il valide en l'état.

## 2026-12-29 (Claude) : formes de la seconde série d'ajustements
- RD15 n'est plus reporté : l'utilisateur a accepté l'amendement (AC-8, AC-28, AC-29).
- Modèle : chaque commit de `history.unattachedCommits` porte `kind`, `adr-reservation`, `work-item-reservation`, `merge` (au moins deux parents) ou `other` ; le débrayage garde sa liste à part (`unattachedBypasses`), la page réunit les deux.
- Une réservation se reconnaît par la règle de `registry.mjs`, qui écrit ces sujets, jamais par une seconde expression.
- Tableau « Sans chantier » : colonnes Date, Type, Commit, Description, Auteur. La description d'une réservation est « FEAT-153 : titre », celle d'un débrayage ses raisons, celle d'un autre commit sa première ligne. Le type est une pastille, « Hors chantier » et « Débrayage » en couleur ; écarté : masquer les autres types à l'ouverture, qui cacherait des commits sans le dire.
- Tableau des chantiers signés : Chantier, Dernier commit, À l'arrêt ; le nombre de jours reste jugé à l'affichage.
- Les titres de section restent dans la page et le script des onglets les masque ; écarté : les retirer, ce qui laisserait cinq sections sans titre sans JavaScript.
- Champ de chantier : modèle ARIA `combobox` ; un identifiant exact est celui d'un chantier de la liste, tout autre texte suit la règle de mots ; écarté : garder `<datalist>`, qui ne s'ouvre pas dans tous les navigateurs.

## 2026-12-29 (Claude) : tests de la seconde série
- La liste du champ suit la règle de mots même pour un identifiant exact : « TEC-1 » propose TEC-1 et TEC-101, le tableau ne garde que TEC-1 ; écarté : la même règle que le tableau, qui obligerait à effacer pour voir les voisins.
- Un clic dans la popup d'un identifiant ferme le panneau « Historique », comme tout clic en dehors ; écarté : une exception pour une popup qui se lit au survol.
- La liste se ferme aussi quand le focus quitte le champ ; la flèche rend le focus au champ ; aucun choix n'est annoncé avant la première touche fléchée.
- Module `lib/overview-choices-script.mjs`, une fonction `startChoices(document, helpers)` ; `matchesIdentifier` reçoit en plus les identifiants de la liste.
- Assertions figées changées : `history-command`, `overview-contract` (`kind`) ; `overview-page-history` (tableau, ordre par date) ; `overview-page-problems` (lignes au lieu de puces) ; `overview-page-tabs` (« Vue d'ensemble » retirée) ; `overview-page-follow-ups-filters`, `overview-page-relations` (« TEC-10 » montre TEC-101, liste de la page) ; `overview-page-popup-opening` (repère du pointeur) ; `architecture-embedded-scripts` (exemples) ; `helpers-overview-table` (plus de `<datalist>`).
- TD8 et TD9 retenus : la liste suit le contenu du champ, remise à zéro comprise ; écrire abandonne le choix annoncé par une flèche.
- TD10 : la touche flèche bas ouvre la liste fermée, champ vide ou après Échap, comme le veut le modèle `combobox` ; écarté : rendre seulement le bouton atteignable par Tab.

## 2026-12-29 (Claude) : code de la seconde série
- Le tableau des chantiers signés est un simple tableau, sans tri ni filtre ; écarté : les briques des autres tableaux, qui imposent une barre de filtres que la spec ne demande pas.
- « Sans chantier » a son module, `overview-page-unattached.mjs`, pour éviter un cycle d'imports entre les textes de l'historique et les tableaux.
- La colonne « À l'arrêt » dit « depuis 25 jours », son titre disant le reste.
- La flèche du champ de chantier ouvre et ferme la liste, hors de l'ordre de tabulation (la touche flèche bas fait de même au clavier) ; la liste reste fermée quand rien ne correspond.

## 2026-12-29 (Claude) : points de la revue 3
- RD21, espace sous le bandeau : le défilement s'arrête 1rem plus bas ; écarté : une marge en haut de chaque section, qui s'ajouterait à celle de l'ouverture.
- RD22, sélection de texte dans le panneau : « en dehors » se juge à l'enfoncement de la souris ; écarté : ignorer le clic quand une sélection est en cours. Un clic droit dehors ferme donc aussi le panneau, et activer au clavier un bouton hors du panneau ne le ferme plus. Vérifié dans Chromium, sans test nouveau, qui aurait demandé de rouvrir les tests pour un geste rare.
- RD20, RD21 et RD22 n'ont pas été relus par une nouvelle revue.

## 2026-12-30 (Claude) : formes de la troisième série d'ajustements
- RD23 : la règle `[<ID>]` s'ajoute à `commitFormat`, qui passe d'abord ; écarté : la seule règle `[<ID>]`, qui ferait perdre son historique à un projet au format `<ID>: <description>`. Elle vaut aussi quand `commitFormat` vaut `null`.
- RD23 : fonction à part dans `conventions.mjs`, utilisée par le seul historique ; écarté : élargir `subjectIdentifier`, dont dépendent les contrôles de commit et la numérotation.
- RD24 : teintes vives pour « Hors chantier » et « Débrayage », claires et distinctes pour les réservations et les fusions, contraste AA.
- RD25 : retour de `matchesIdentifier` à la forme de la saisie, sans la liste des identifiants présents ; la liste du champ garde la règle de mots.
- Un `commitFormat` invalide suit la même règle que `null` : `[<ID>]` rattache quand même.
- Assertions figées changées : `history-command` et `history-companion-command` (sujets `[FEAT-1]` désormais rattachés) ; `overview-page-follow-ups-filters` et `overview-page-relations` (« TEC-10 » et « feat-9 » ne montrent plus rien dans le tableau) ; `overview-page-choices` (saisie « feat » au lieu de « feat-9 ») ; `architecture-embedded-scripts` (signature de `matchesIdentifier`).
- TD11, TD12 : deux tests figés d'autres fichiers (`history-decisions-command`, `history-bypasses-command`) comptaient sur un sujet `[FEAT-x]` non rattaché avec `commitFormat` à `null` ; leur sujet perd ses crochets, ce qu'ils protègent reste vérifié. Écarté : inverser leurs attentes, qui répéterait AC-31.
- TD13 : une phrase ordinaire suivie de deux-points (« Suite du correctif: [FEAT-1] titre ») ne rattache rien ; écarté : s'en remettre à la relecture du code.
- RD23 : quand `commitFormat` désigne un chantier inconnu, les crochets ne sont pas relus ; aucun cas réel.

## 2026-12-30 (Claude) : point de la revue 4
- RD26, barre de défilement : l'appui de la souris note seulement s'il commence dans le panneau, et le clic décide ; remplace la règle retenue pour RD22, ses effets de bord compris (un clic droit dehors ne ferme plus le panneau). Écarté : reconnaître la barre à la position de la souris. Vérifié dans Chromium, sans test nouveau.
- RD20 à RD22 ont été relus par la revue 4 ; RD26 ne l'a pas été.

## 2026-12-30 (Claude) : formes de la quatrième série d'ajustements
- RD27 : une seule brique de pastilles pour les quatre tableaux, bâtie sur les compteurs d'état existants (`data-counter`), qui portent désormais eux-mêmes le choix ; écarté : garder les listes, masquées, derrière les pastilles.
- RD27 : aucune pastille choisie ne filtre rien ; écarté : tout allumé au départ, qui rendrait « seulement les prêts » long à obtenir (dit à l'utilisateur avant son accord).
- RD27 : le nombre écrit à la génération est celui que le script calcule à l'ouverture, clos masqués compris pour les types ; sans JavaScript, il reste tel quel.
- RD27 : les pastilles d'état gardent leurs couleurs, celles de « Sans chantier » prennent celles de ses types ; celles des types de chantier et des relations sont neutres. Seules les valeurs présentes ont une pastille, sauf les états des chantiers, tous montrés comme aujourd'hui.
- RD28 : un champ rempli montre les chantiers clos, comme la recherche ; la liste du champ les propose aussi.
- RD29 : un lien vers une ligne masquée remet les filtres à zéro, puis choisit la pastille de son état si elle est close ; écarté : ne montrer que cette ligne, sans filtre visible qui l'explique.
- RD30 : la date des commits du panneau reste le jour UTC ; le bloc reste repliable.

## 2026-12-30 (Claude) : assertions figées changées par la quatrième série
- Les tests des listes « État », « Type », « Relation », des nombres fixes, du choix unique, de « Montrer les clos », de « Travaux en cours » sans limite et des autres commits repliés suivent l'amendement (AC-7, AC-17, AC-27, AC-28, AC-32, AC-33, AC-35, AC-36). Deux cas disparaissent avec ce qu'ils vérifiaient : l'accord entre pastille et liste « État », et le bouton « Montrer les clos ».
- Une saisie sans aucun mot (« - ») dans le champ « Chantier » ne montre pas les clos, comme dans la recherche.

## 2026-12-30 (Claude) : relecture des tests de la quatrième série (TD21, TD22)
- TD21, deux tests nouveaux à aérer : retenu, sans toucher à leurs assertions.
- TD22, deux assertions gardent la mémoire du bouton « Montrer les clos » retiré : retirées, dont une figée, l'invariant positif (« Réinitialiser » pour seul autre bouton, quatre tableaux) les remplace (ADR 0058) ; écarté : ne corriger que le test nouveau.
- Un lien vers un chantier « Clos (en attente de livraison) » masqué par un filtre vide les filtres, sans choisir de pastille : ce chantier est déjà montré à l'ouverture.

## 2026-12-30 (Claude) : choix du code de la quatrième série
- Chaque groupe de pastilles a sa ligne et son nom (`role="group"`, titre de sa colonne) ; écarté : un seul bloc mêlant états et types.
- Les puces d'une colonne centrée restent avec leur texte ; la place de la flèche de tri est réservée des deux côtés du titre, pour qu'il soit centré sur ses cellules.
- Libérer une pastille à 0 la rend inactive (AC-33), et le focus clavier la quitte : accepté.

## 2026-12-30 (Claude) : formes de la cinquième série d'ajustements
- RD36, RD37 : une seule brique de champ (saisie, flèche, liste, règle d'identifiant exact) pour chantiers et EPIC ; ouverte sous l'en-tête par le bouton de filtre, sauf dans « Relations », dont le champ cherche dans deux colonnes et reste au-dessus du tableau.
- RD37 : le nom du bouton porte la saisie en cours ; écarté : un rappel de plus au-dessus du tableau.
- RD38 : le modèle donne `documents: { review, report }` par chantier, chemins depuis la racine du dépôt des documents, `null` sans fichier dans l'arbre courant ; la page en tire un chemin relatif à son propre emplacement. Écartés : un chemin absolu, qui porterait le nom du dossier personnel ; un lien vers un hébergeur, dont atelier ne dépend pas.
- RD39 : la provenance est un `title` sur le nom de la branche ; écarté : la popup des identifiants, trop lourde pour une ligne. Elle n'est donc pas donnée au clavier.
- RD40 : `historyDays` se lit et se valide comme `staleDays` ; écarté : une option de commande de plus, deux réglages pour la même chose. `schemaVersion` reste à 4, pas encore livrée.

## 2026-12-30 (Claude) : le cinquième amendement est commité avec la réouverture des tests
- Contexte : `atelier commit-docs` a refusé de commiter ensemble les specs de FEAT-151 et d'EPIC-73 ; celle de FEAT-151 est partie avec le commit d3e61e6 (« reopen tests »), au lieu d'un commit « amend spec ». L'accord de l'utilisateur (« Oui, avec 90 jours ») le précède.
- Écarté : réécrire l'historique, déjà poussé.

## 2026-12-30 (Claude) : forme des favoris
- RD41 : le stockage local a une clé par emplacement de page (`atelier-favorites:` suivi du `pathname`), parce que toutes les pages locales partagent le même stockage dans Chromium. Écarté : une clé unique, qui mêlerait les projets ; le nom du projet, que la page ne porte pas.
- RD41 : la valeur est la liste JSON des identifiants ; une valeur illisible vaut une liste vide, et un identifiant inconnu est ignoré.
- RD41 : la pastille est un groupe de filtre à elle seule (`data-counter="favorite"`), le premier de la rangée ; la pastille choisie n'est pas conservée d'une ouverture à l'autre, comme les autres filtres.

## 2026-12-30 (Claude) : tests de la cinquième série
- Les assertions figées sur le chantier dans « État », la liste « EPIC », les champs dans la barre, la provenance dans « Branche » et les 30 jours suivent les amendements (AC-8, AC-9, AC-17, AC-21, AC-37 à AC-42, AC-44) ; aucun cas ne disparaît.
- Après Échap ou un choix dans le cadre de filtre, le focus revient au bouton de filtre, comme pour le panneau « Historique » ; écarté : ne rien exiger, et perdre la place au clavier.
- Le support de `<select>` dans le document de test reste jusqu'à une prochaine réouverture : la page d'avant le code en a encore besoin.

## 2026-12-30 (Claude) : relecture des tests de la cinquième série (TD23 à TD28)
- TD23, TD24, TD26, TD27, TD28 (lien vers un chantier que la pastille masque, dernière étoile retirée, documents d'un chantier montré depuis sa branche, aucune liste restée à côté d'un champ, un commentaire) : retenus.
- TD25, un favori clos croisé avec le champ « EPIC » : il reste montré, la pastille « Favoris » levant le masquage des clos comme le fait « Livré ». Écarté : une exception à « clos compris ».
- Un favori absent d'une génération de la page garde sa place dans le stockage : son étoile revient avec lui.

## 2026-12-30 (Claude) : un cas figé de la cinquième série est faux, corrigé après le code
- Contexte : `overview-page-column-filters.test.mjs`, cas « clic au-dessus du tableau », clique le titre de la section, que la page masque dès que le script tourne (AC-1) : il échouerait avec tout code.
- Décision : écrire d'abord tout le code, puis rouvrir les tests une seule fois ; le cas cliquera le nombre de lignes affichées. Écarté : rouvrir aussitôt, au risque de recommencer pour un autre cas que seul le code révèle.

## 2026-12-30 (Claude) : choix du code de la cinquième série
- L'entonnoir du bouton de filtre est dessiné par le style ; écarté : un SVG, qu'un test figé refuse dans une page sans graphe.
- `historyDays` invalide se lit dans « Incohérences » de la vue d'ensemble, pas dans `atelier list --problems`, qui n'a pas d'historique.
- RD41 : un clic sur une étoile repart de la liste conservée, pour que deux onglets de la même page ne s'effacent pas leurs favoris ; écarté : synchroniser l'affichage entre onglets.
- Laissés en l'état : le cadre de filtre reste ouvert quand on en sort par Tab ; un `historyDays` de l'ordre du milliard fait échouer la commande.

## 2026-12-30 (Claude) : relecture des deux tests rouverts (TD29)
- TD29, une étoile retirée dans un onglet, ou mise dans les deux, n'est pas couverte : retenu, un test ajouté.

## 2026-12-30 (Claude) : décisions de la revue 6 (RD45, RD46, RD47)
- RD45, commit 2b3ffb4 au nom d'EPIC-73 : exception acceptée, comme RD3 ; le corriger demanderait un push forcé.
- RD46, bouton de filtre vide en contraste élevé : corrigé par une règle de style, la marque étant une bordure (un contour se confondait avec le focus) ; écarté : documenter la limite, qui coûte autant.
- RD47, support de `<select>` resté dans le document de test : contrairement à l'entrée « tests de la cinquième série », il n'est pas parti à la réouverture suivante ; il devient une suite du bilan. Écarté : une réouverture, une relecture et un gel pour une quinzaine de lignes mortes.

## 2026-12-30 (Claude) : formes de la sixième série d'ajustements
- RD48 : le tri lit l'étoile au moment du clic sur l'en-tête, seul rang qui ne vienne pas de la génération ; écarté : déplacer la ligne dès l'étoile cliquée, sous la souris.
- RD50 : le lien ne remet à zéro que ce qui est au-dessus du tableau ; suivre un lien vers une ligne masquée libère toujours tous les filtres, ceux des en-têtes compris (AC-3).
- RD52 : le badge du nombre est de la couleur de sa pastille, en plus foncé, comme l'utilisateur le pressent ; écarté : un badge blanc, celui de la maquette.
- RD53 : l'âge se juge toujours à l'affichage ; la page porte tous les chantiers signés, et le script retire du tableau ceux qui avancent, avant de compter les lignes.
- RD53 : les sous-onglets reprennent le script des onglets plutôt qu'un second mécanisme ; l'adresse `#…` désigne le sous-onglet, dont l'onglet se déduit.

## 2026-12-30 (Claude) : tests de la sixième série
- Les assertions figées sur « Réinitialiser », l'étoile dans « Identifiant », le libellé des pastilles, le tableau de tous les chantiers signés et les titres d'« Incohérences » suivent l'amendement (AC-8, AC-20, AC-28, AC-32, AC-39, AC-42 à AC-50). Deux cas disparaissent avec la ligne « Aucune incohérence », qu'ils étaient seuls à vérifier, remplacée par les phrases des sous-onglets (AC-49, AC-50).
- « Branche introuvable » se lit dans « À l'arrêt » et vient après les dates dans les deux sens du tri, comme une date inconnue (AC-18).
- Quand le lien « Effacer les critères ci-dessus » disparaît, le focus n'est pas déplacé ; écarté : l'envoyer à la recherche, à revoir si l'essai au clavier gêne.
- Un filtre qui ne retient aucun chantier à l'arrêt a son propre texte, « Aucun chantier à l'arrêt » étant alors faux.
- Le support de `<select>` a quitté les utilitaires de test avec cette réouverture : RD47 n'est plus une suite du bilan.

## 2026-12-30 (Claude) : relecture des tests de la sixième série (TD30 à TD34)
- TD30, TD31 (croix d'un champ vidé par un lien suivi, nom de la croix en toutes lettres) : retenus.
- TD32 : la liste du champ des chantiers à l'arrêt ne propose que ceux du tableau ; écarté : y laisser les chantiers qui avancent, des choix sans aucune ligne.
- TD33 : un test tient le texte propre d'un filtre sans résultat. TD34 : une lecture de l'ordre sans double retournement.

## 2026-12-30 (Claude) : choix du code de la sixième série
- La croix d'un champ reste atteinte par Tab, contrairement à la flèche, que la touche du bas remplace ; écarté : la retirer de l'ordre de tabulation.
- Choisir un sous-onglet ne fait pas défiler la page, sa barre sortirait de l'écran ; revenir à « Incohérences » par son onglet rouvre « Chantiers à l'arrêt », l'adresse portant seule le sous-onglet.
- Les pastilles des relations ont une majuscule, les cellules du tableau restent en minuscules : elles se lisent dans la phrase de la ligne.
- Le total de « Lignes affichées » est écrit par le script d'après les lignes présentes, pour tous les tableaux.

## 2026-12-30 (Claude) : formes de la septième série d'ajustements
- RD56 : le badge se calcule de la teinte de la pastille, assombrie et avivée ; sur une pastille foncée, une teinte bien plus sombre est donnée à part (`#660000` pour « Bloqué », choisi parmi cinq essais). Écarté : mêler la couleur à du noir, qui la grise.
- RD59 : seul le tri par favoris se rejoue quand une étoile change ; écarté : rejouer tout tri, aucune autre colonne ne changeant sans régénération.
- RD62 : orange pour « dépend de », violet pour « a pour parent », turquoise pour « a pour origine », rose pour « remplace » ; le style des traits du graphe reste. Écarté : reprendre des teintes d'état, qui diraient autre chose.
- RD63 : « Effacer les tris » vide aussi les champs des en-têtes, comme demandé, et le dit au survol ; écarté : le faire dire au libellé, trop long pour l'utilisateur.
- RD63 : une icône à petite croix, une barre rendant l'icône de tri illisible à cette taille.

## 2026-12-30 (Claude) : tests de la septième série
- Les assertions figées sur les libellés d'effacement, l'ordre « N° » puis « ID », la période « 90 jours », les phrases d'« À propos », les colonnes centrées et l'étoile qui ne déplace pas sa ligne suivent l'amendement (AC-10, AC-21, AC-24, AC-42, AC-45, AC-47, AC-51).
- Dans les tests, un élément retiré du document perd le focus, comme dans un navigateur : sinon, rien ne verrait l'étoile perdre le sien.
- `overview-table-script.mjs` (391 lignes) n'est pas scindé : l'ajout doit tenir dans 400 lignes en regroupant les fonctions d'effacement. Écarté : une scission, remaniement sans rapport avec la demande ; elle se fera si l'ajout nuit à la lecture.

## 2026-12-30 (Claude) : relecture des tests de la septième série (TD35 à TD39)
- TD35 à TD38 (en-têtes d'« À propos » associés à leur valeur, marque et croix retirées par « Effacer les tris », texte au survol, couleurs lues dans le style) : retenus.
- TD39 : chaque cause est dans un élément de bloc ; écarté : ne le vérifier qu'à l'œil, deux causes sur une même ligne passeraient la suite.

## 2026-12-30 (Claude) : code de la septième série
- RD56 : le nombre est centré sur la hauteur de ses chiffres (`text-box`), non par une marge fixe, juste avec une seule police ; sur un navigateur qui l'ignore, le badge est un peu plus haut. Les couleurs relatives demandent Chrome ou Edge 122, Firefox 128 ou Safari 18, dit dans `limites.md` : ni repli ni couleurs recopiées.
- RD59 : la ligne se replace quand la valeur triée a changé, ce que seuls les favoris font ; écarté : nommer la colonne des favoris dans la brique commune des tableaux.
- RD62 : une pointe de flèche par relation, `context-stroke` n'étant pas pris en charge partout ; la légende du graphe suit les couleurs forcées, où elle était illisible.
- `overview-table-script.mjs` tient en 400 lignes juste : le prochain ajout demandera une scission.

## 2026-12-30 (Claude) : formes de la huitième série d'ajustements
- RD67 : « Ouverts » est une pastille du groupe des états, exclusive des autres ; écarté : choisir d'office les cinq états ouverts, qui demanderait plusieurs clics pour n'en voir qu'un, et montrer les clos à l'ouverture, liste qui ne ferait que grandir.
- RD67 : la recherche, les champs et les favoris ne montrent plus d'office les clos ; le nombre des pastilles dit où sont les lignes trouvées. Écarté : garder l'exception, encore une règle invisible.
- RD67 : « Effacer les filtres » libère aussi « Ouverts » ; écarté : revenir à l'ouverture, qui laisserait un filtre après « effacer ».
- RD68 : un champ d'en-tête nomme lui-même ce qu'il cherche dans les lignes, au lieu d'un cas par colonne dans le script.
- `overview-table-script.mjs`, à 400 lignes, est scindé : filtrage et tri des lignes (fonctions pures) d'un côté, tableau vivant de l'autre ; les exemples des scripts embarqués suivent.

## 2026-12-30 (Claude) : tests de la huitième série
- Les assertions figées sur les clos montrés d'office, l'effet d'aucune pastille choisie, « Effacer les filtres », la pastille choisie après un lien et les en-têtes centrés suivent l'amendement (AC-21, AC-32, AC-34, AC-36, AC-38, AC-44, AC-47, AC-55). Le test FEAT-143 AC-10 qui montrait un clos par une recherche est réécrit sous FEAT-151 AC-36.
- RD67 : « Ouverts » garde la couleur neutre des types, qu'aucun test ne fixe ; écarté : la valeur `opened`, trop proche d'`open`, ou l'orange de « Ouverte », état d'une suite.
- `overview-table-script.test.mjs` devient `overview-rows-script.test.mjs`, à l'identique, avec les fonctions qu'il teste.

## 2026-12-30 (Claude) : relecture des tests de la huitième série (TD40 à TD43)
- TD40 à TD42 (un brouillon parmi les ouverts, un test à sa place, un nom de variable) : retenus.
- TD43 : l'exemple de `startTable` choisit « Livré », « Ouverts », puis « FEAT », pour que chaque geste agisse ; écarté : le laisser, avec un clic sur une pastille inactive.

## 2026-12-30 (Claude) : code de la huitième série
- RD67 : un attribut `data-opening` dit qu'une pastille est choisie à l'ouverture et exclusive des autres de son groupe ; écarté : deux attributs pour ce seul usage, ou un nom d'état dans le script commun.
- RD68 : chaque ligne liste dans un seul attribut ce que cherchent ses champs, par nom de champ. Les cadres de « Causes » et « Traitée par » s'ouvrent vers la gauche, par le style ; écarté : mesurer leur place en script.
- RD69 : la flèche de tri se pose dans la marge de la cellule, sans place réservée ; centrer les en-têtes faisait sinon défiler la page à 1280 px.
- Un test figé cliquait sur « Ouverts » à 0 et non choisie, donc inactive (AC-33) : tests rouverts pour vider la recherche d'abord ; écarté : rendre cette pastille toujours active, contre l'AC-33.

## 2026-12-30 (Claude) : formes de la neuvième série d'ajustements
- Colonnes EPIC sans boutons « ID » et « N° », proposé à l'utilisateur avec l'amendement : tous ces identifiants ont le même type, les deux tris donneraient le même ordre.
- Relations : le champ au-dessus du tableau reste, renommé ; écarté : le remplacer par les deux champs d'en-tête, qui se croisent et ne disent jamais « d'un côté ou de l'autre ».
- « Ouverts » reste exclusive des seuls états qu'elle réunit ; écarté : la cumuler avec eux, ce qui ne changerait aucune ligne montrée.

## 2026-12-30 (Claude) : tests de la neuvième série
- TD44 : l'exemple du tri de « Causes » reçoit un second chantier du même type, pour que « ID » vérifie aussi le numéro au sein du type.
- TD45 : retouches de forme (import inutile, exports, en-tête de fichier).
- Un lien suivi vers un chantier clos garde son effet : la pastille de son état est choisie seule, sans « Ouverts » ; écarté : les additionner, l'amendement ne portant que sur les clics.

## 2026-12-30 (Claude) : code de la neuvième série
- RD70 : « Ouverts » remplace les pastilles écrites avec elle dans son groupe (`data-gathering`), celui que montre le cadre ; écarté : une liste de noms d'états dans le script commun.
- RD72 : les en-têtes à boutons de tri ont une marge latérale réduite, les trois boutons de « Causes » faisant sinon défiler la page à 1280 px ; écarté : rétrécir les boutons partout.
- RD73 : le cadre de « Chantier lié » s'ouvre vers la droite, où il tient ; seul celui d'« Auteur » rejoint ceux qui s'ouvrent vers la gauche.
- RD74 : l'`id` d'un choix de liste est formé de son rang, un nom d'auteur pouvant contenir des espaces ; écarté : nettoyer le nom, deux noms pouvant alors donner le même `id`.

## 2026-12-31 : passe de simplification avant la clôture, demandée par l'utilisateur
- Contexte : au verdict, l'utilisateur préfère retarder la livraison pour simplifier un code qui va rester ; les neuf séries d'ajustements n'avaient pas eu de passe d'ensemble.
- Retenu : paramètres à une seule valeur, `Map` de titres et textes écrits plusieurs fois, objet transmis entre deux modules des chantiers ; tests inchangés, HTML identique à l'octet près sur un même modèle.
- Écarté : découper `startTable`, dont le cœur partage tout son état, les scripts embarqués n'ayant pas de variable libre ; avis confirmé par la revue 11.
- Conséquence : une revue de plus, et sa validation redemandée.

## 2026-12-31 (Claude) : points de la revue 11 (RD76, RD77)
- RD77 : tout champ de chantier ou d'EPIC passe par `citedField` ; écarté : laisser deux façons de faire, dont le prochain champ aurait à choisir.
- Pas de nouvelle revue : le relecteur a lui-même essayé cette correction, et le HTML reste identique.
