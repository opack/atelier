# Décisions : FEAT-143 Tableaux exploitables dans la vue d'ensemble

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-24 : branche officielle de FEAT-143 : claude/brave-cerf-jmgboo → feat/FEAT-143-tableaux-vue-ensemble
- Raison : La branche imposée par la session cloud ne suit pas la convention de nommage du projet ; bascule demandée par l'utilisateur
- Conséquence : claude/brave-cerf-jmgboo existe encore avec son en-tête périmé ; feat/FEAT-143-tableaux-vue-ensemble fait foi.

## 2026-12-24 : le début du travail est une date écrite par la CLI dans la spec
- Contexte : la page et `atelier list --ready` doivent distinguer un chantier prêt d'un chantier déjà pris par quelqu'un (relecture de la spec, SB1, SB2, SD3, SD4, SD12, SD15, SD16, SD18).
- Écarté : déduire le début des commits de la branche postérieurs à la signature, parce que l'ordre n'existe pas entre un compagnon et son projet, qu'un clone superficiel peut ignorer le commit de signature et que l'ADR 0041 fait lire l'avancement dans la version montrée.
- Écarté : garder « commencé dès la signature » pour les FIX, TEC et SPIKE, parce qu'un chantier signé que personne n'a pris passait pour commencé.
- Conséquence : `plan`, `write-tests` et `build` marquent le début ; les traces déjà enregistrées servent de repli.
- Portée : projet, ADR 0067

## 2026-12-27 (Claude) : un seul chantier, en neuf tranches, toutes en TDD
- Contexte : la conception couvre 23 critères ; la spec pressentait cinq tranches.
- Écarté : sortir les tranches 1 à 3 (début, `list --ready`, modèle) dans un chantier à part, parce que la page est leur premier usage.
- Écarté : cinq tranches, parce que chacune dépasserait une relecture de 15 minutes, surtout sur l'échappement et les liens.
- Conséquence : la tranche 5 livre un module que la page n'appelle qu'en tranche 6. Aucune preuve ponctuelle : « les anciens tableaux n'y sont plus » (AC-4) devient un invariant, un seul tableau et une ligne par chantier.

## 2026-12-27 (Claude) : la commande qui marque le début s'appelle `atelier start`
- Contexte : la spec demande une commande sans la nommer.
- Écarté : ajouter `started_at` aux templates de spec, parce que la CLI ajoute elle-même la clé absente.
- Conséquence : elle écrit la spec et affiche la commande `atelier commit-docs` à lancer ; les skills commitent et poussent.

## 2026-12-27 (Claude) : `main` fusionné dans la branche avant la tranche 1
- Contexte : FEAT-62, FIX-142, FEAT-82, EPIC-131 et FEAT-69 étaient sur `main`, les trois premiers dans les fichiers du chantier.
- Écarté : fusionner à la clôture, parce que les tests et le code seraient écrits contre une page et un modèle périmés.
- Conséquence : fusion sans conflit, contrôles verts ; la version de départ est 0.50.

## 2026-12-27 : ADR 0067 rejetée par Opack

## 2026-12-27 : `started_at` abandonné, FEAT-143 livré avant FEAT-147
- Contexte : FEAT-147 rend le plan obligatoire pour tous les types ; le plan suffit alors à dire qu'un chantier est commencé.
- Écarté : livrer FEAT-147 en préalable, parce que c'est la règle prévue qui simplifie ce chantier, pas l'ordre de livraison, et que FEAT-147 est encore en brouillon.
- Écarté : garder `started_at` pour la seule durée de la conception, parce que son coût (commande, garde, trois skills, un commit par chantier) dépasse ce gain.
- Conséquence : la décision du 2026-12-24 sur la date écrite par la CLI est annulée. D'ici FEAT-147, un FIX, TEC ou SPIKE signé reste « En cours ».

## 2026-12-27 (Claude) : plan refait en huit tranches, sans `atelier start` ni module d'état
- Contexte : sans `started_at`, la tranche 1 du premier plan n'a plus d'objet ; aucune tranche n'était commencée, elles sont donc renumérotées.
- Écarté : le module `lib/work-item-state.mjs`, parce que la commande de début était son troisième appelant ; l'état se calcule dans `lib/ready.mjs`.
- Conséquence : remplace les entrées du 2026-12-27 sur les neuf tranches et sur `atelier start` ; le reste de la conception ne change pas.

## 2026-12-27 (Claude) : défaut de `check-plan` noté pour les suites du bilan, pas corrigé ici
- Contexte : `specCriteria` (`lib/slices.mjs`) lit les critères dans toute la spec, amendements compris ; une ligne « - AC-20 et AC-23 supprimés » a donc fait réclamer un critère retiré.
- Écarté : le corriger dans ce chantier, parce qu'il est étranger à la vue d'ensemble.
- Conséquence : à inscrire dans les suites du bilan ; d'ici là, ne jamais commencer une ligne d'amendement par un identifiant de critère.

## 2026-12-27 (Claude) : tests existants à mettre à jour en tranche 1 (U1)
- Contexte : AC-21 change le sens de « prêt » et des travaux en cours, et `schemaVersion` passe de 2 à 3 ; des tests d'autres chantiers affirment l'ancien comportement.
- Écarté : garder ces assertions et n'ajouter que des tests, parce que les deux se contrediraient.
- Conséquence : dans les fichiers nommés aux risques du plan pour la tranche 1, seules changent les assertions sur les brouillons « prêts », le compte des travaux en cours, le titre « Chantiers signés » et `schemaVersion` ; leurs étiquettes d'origine restent.

## 2026-12-27 (Claude) : autres assertions existantes à mettre à jour en tranche 1 (D1 à D5)
- Contexte : `test-writer` a relevé des assertions qu'AC-21 et le §2 contredisent, hors de U1.
- D1, brouillons rangés parmi les bloqués : lus avec leurs causes dans `drafts`, mêmes valeurs. Écarté : passer les fixtures en FEAT signés, parce que cela réécrit les données de nombreux tests.
- D2, `list-language.test.mjs` : les brouillons illisibles sont dans `drafts`. Écarté : les exclure, parce que le §2 leur donne l'état de leur statut.
- D3, `history-command.test.mjs` et `problems-command.test.mjs` : `schemaVersion` à 3. Écarté : ne rien faire, la suite resterait rouge.
- D4, sans branche de référence : les brouillons restent montrés, sans cause. Écarté : les masquer, parce que `--ready` ne suivrait plus `state`.
- D5, noms de tests devenus faux et fixture de page en version 2 : corrigés, étiquettes inchangées. Écarté : les laisser, parce que les noms mentiraient.
- Conséquence : en tranche 2, un test compare `--ready` à `state` sur les mêmes chantiers.

## 2026-12-27 (Claude) : dernières retouches des tests existants de la tranche 1 (A et B)
- Contexte : une fixture de `ready.test.mjs` passe à `formatReady` un rapport sans `drafts`, et des noms de tests appellent « prêt » ou « bloqué » ce qui est désormais un brouillon.
- A : `drafts: []` ajouté à la fixture. Écarté : un défaut dans le code, parce qu'il tolérerait un rapport hors contrat qu'aucun appel réel ne produit.
- B : noms corrigés avant le gel, étiquettes inchangées. Écarté : les laisser, parce que les corriger ensuite demanderait une réouverture.
- Conséquence : dans `remote-git.test.mjs`, deux fixtures changent aussi (U2), pour que l'intention d'origine se vérifie sur `drafts`.

## 2026-12-27 (Claude) : relecture des tests de la tranche 1
- Contexte : `test-reviewer` relève quatre trous, dus au passage des anciennes fixtures en brouillons : texte d'un brouillon illisible, signé bloqué par une base indisponible, contenu des entrées prêtes et bloquées, ordre par priorité d'EPIC. Tous corrigés dans `ready.test.mjs`.
- C, deux titres de groupe devenus faux (`ready`, `ready-git`) : corrigés avant le gel. Écarté : les laisser, parce que les corriger ensuite demanderait une réouverture.
- Écarté : un test qu'un FIX signé sans plan est en cours, parce que FEAT-147 change cette règle ; la revue du code le contrôle.
- Conséquence : AC-21 est aussi couvert par la tranche 2, qui compare `--ready` à `state`.

## 2026-12-27 (Claude) : choix d'implémentation de la tranche 1
- Chantier illisible signé : commencé seulement si `plan.md` existe, quel que soit son type (spec §2). Écarté : lui appliquer `needsPlan`, parce qu'un FIX illisible sans plan serait compté en cours.
- `readyReport` reçoit la branche de référence, nulle en compagnon (ADR 0017) : un chantier `done` dans cette branche n'est ni listé ni compté. Écarté : l'appliquer au compagnon, où la livraison ne s'y lit pas.
- Texte d'un brouillon illisible : étape « illisible », la clé fautive restant sur la sortie d'erreur. Écarté : une clé de plus dans le rapport.
- Groupe vide : « Brouillons : aucun », comme les deux autres. `drafts` reprend le type `BlockedItem`, avec `causes` vide sans cause. Écarté : un type de plus.
- Conséquence : jusqu'à la tranche 3, la section « Prêts et bloqués » de la page ne montre pas les brouillons, et dit « Aucun chantier non commencé » quand il n'y a qu'eux ; la tranche 3 retire cette section.

## 2026-12-27 (Claude) : surapprentissage de la tranche 1
- Contexte : aucun bloquant. OD1 : sans branche de référence, le texte dit « Prêts : aucun » dès qu'un brouillon existe, sans parler des signés non jugés.
- OD1 : écarté (Claude, l'avertissement de la sortie d'erreur le dit à chaque appel, et le corriger changerait le contrat JSON pour un cas rare).
- Conséquence : aucune.

## 2026-12-27 (Claude) : RD3, commits d'EPIC-73 sur la branche du chantier
- Contexte : cinq commits qui ne modifient qu'un document d'EPIC-73 portent son identifiant, et `atelier check-commits` les signale.
- Écarté : réécrire l'historique, parce qu'il est poussé, que les sujets nommeraient le mauvais chantier et que le gel des tests y perdrait son commit.
- Conséquence : exception acceptée, comme dans FEAT-100, FEAT-108 et FEAT-111 ; la règle de `check-commits` ne change pas ici.

## 2026-12-27 (Claude) : clés exactes d'un chantier du modèle (U3)
- Contexte : `overview-command.test.mjs` fixe les clés d'un chantier (`WORK_ITEM_KEYS`) sans `state`, `lot` ni `causes`, que la spec §3 ajoute.
- Écarté : remplacer l'égalité par une inclusion, parce qu'une clé ajoutée par erreur ne se verrait plus ; ne rien faire, parce que la suite resterait rouge.
- Conséquence : les trois clés entrent dans la liste, par une réouverture tracée ; nom et étiquette du test inchangés.

## 2026-12-27 (Claude) : état d'un signé sans branche de référence
- Contexte : AC-2 dit `signed` pour un signé pas commencé sans branche de référence, mais l'enfant d'un EPIC à branche d'intégration a une base connue, que `--ready` juge déjà.
- Écarté : le dire `signed` aussi, parce que `state` contredirait `--ready` (AC-21) et le §2 (« branche de base inconnue »).
- Conséquence : `signed` ne vaut que pour une base inconnue.

## 2026-12-27 (Claude) : relecture des tests de la tranche 2
- Contexte : `test-reviewer` relève trois trous, tous corrigés avant le gel : lot d'un EPIC clos dont la branche d'intégration existe encore, ou ouvert dont elle est introuvable ; prêt dont la dépendance est livrée ; illisible brouillon ou livré.
- Décision en attente : AC-2 dit `signed` pour tout signé pas commencé sans branche de référence, plus largement que le §2 (« branche de base inconnue ») ; l'aligner demande un amendement, qui revient à l'utilisateur.

## 2026-12-27 : AC-2 amendé, sans branche de référence
- Contexte : sa lettre disait `signed` tout signé pas commencé, contre le §2 et AC-21 pour l'enfant d'un EPIC à branche d'intégration.
- Écarté : AC-2 à la lettre, parce que la vue et `--ready` se contrediraient.
- Conséquence : la décision en attente de la relecture des tests est prise ; un test couvre ces enfants, prêts ou bloqués.

## 2026-12-27 (Claude) : un seul calcul pour `state` et `--ready`
- Contexte : la page et `atelier list --ready` doivent dire la même chose (AC-21), et `ready.test.mjs` fixe les clés du rapport.
- Écarté : une fonction d'état appelée après `readyReport`, qui ferait deux calculs parallèles ; ajouter les états au rapport, dont les clés sont figées.
- Conséquence : `readyAnalysis` rend les états et le rapport dans la même boucle ; `overviewModel` reçoit les états en paramètre facultatif, absents des modèles en mémoire des tests.

## 2026-12-27 (Claude) : branche où se lit le lot
- Contexte : le lot se lit dans la branche de l'enfant, sinon là où se lit le plan de l'EPIC ; la spec §3 lit un EPIC clos dans la branche de référence.
- Écarté : juger aussi « clos » sur la livraison dans la branche de référence, pour un EPIC livré dont la version montrée serait restée signée : cas improbable.
- Conséquence : `epicPlanRefs`, partagée avec les incohérences, lit un EPIC clos à branche d'intégration dans la branche de référence ; « clos » se juge sur la version montrée.

## 2026-12-27 (Claude) : base demandée aussi pour les EPIC pas commencés
- Contexte : un EPIC a désormais un état, donc une base ; un EPIC pas commencé au parent introuvable donne un avertissement `base-fallback` nouveau dans `--ready`.
- Écarté : taire cet avertissement pour les EPIC, parce qu'il dit une vraie erreur de rattachement.
- Conséquence : rien à changer. Un EPIC illisible suit la règle des illisibles (commencé s'il a un plan).

## 2026-12-27 (Claude) : surapprentissage de la tranche 2
- Contexte : aucun bloquant ; OD2, `site/reference/commandes.md` décrivait mal `unreadable` et `delivered` depuis l'ajout des trois clés.
- Écarté : laisser la page telle quelle, parce que la tranche l'a elle-même rendue fausse ; retirer `readyReport`, sans appelant hors tests, parce qu'il faudrait rouvrir des tests figés pour quatre lignes.
- Conséquence : OD2 corrigé (ca66cdd). Pour les tranches 3 à 5 : masquage, couleurs et avancement se fondent sur `state`, jamais sur `closed` ni `status` (un chantier livré peut être montré signé), et les modèles en mémoire des tests de la page portent `state`.

## 2026-12-27 (Claude) : pas de seconde revue de la tranche 2
- Contexte : la revue 1 n'a qu'un point, RD4, corrigé dans une description du type, une phrase du site et un commentaire.
- Écarté : une revue 2 pour ces trois lignes, sans effet sur le comportement.
- Conséquence : la correction de RD4 (4ee032b) n'est pas relue à part ; la revue du chantier relit tout le diff.

## 2026-12-27 (Claude) : tests existants de la page à adapter en tranche 3 (U4)
- Contexte : AC-4 remplace « Ouverts », « Clos », « Prêts » et « Bloqués » par un tableau ; la spec §3 prévoit d'adapter les tests de la page (FEAT-87, FEAT-88, FEAT-89) qui les décrivent.
- Écarté : garder ces tests à côté des nouveaux, parce qu'ils se contredisent ; réécrire toute leur assertion, parce que ce qu'ils protègent encore (libellés, causes en phrases, avertissements, sections non disponibles) doit rester vérifié.
- Conséquence : chaque test garde ce qui vaut toujours, sur le nouveau tableau ; seuls partent les assertions sur les titres, blocs repliés et sections disparus, et le test des phrases « Aucun chantier jugé » et « Aucun chantier non commencé ».

## 2026-12-27 (Claude) : détails de la page que la spec laisse ouverts, tranche 3
- La section « Prêts et bloqués » disparaît : travaux en cours et avertissements se lisent dans la section « Chantiers », au-dessus du tableau ; quand le calcul des prêts n'est pas disponible, « non disponible » et sa raison prennent leur place, et le tableau reste.
- Un clos qui attend sa livraison garde sa mention « Clos (en attente de livraison) » dans la colonne État.
- L'ordre des prêts, bloqués et brouillons est celui des listes de `ready` dans le modèle, déjà triées par priorité d'EPIC : la page ne recalcule rien.
- Chaque ligne porte la classe `state-<code>`, les codes étant ceux du modèle.
- Écarté : garder une section à part pour les travaux en cours, parce que la spec les place au-dessus du tableau.
- Conséquence : sans JavaScript, les clos sont montrés sans repli ; ils ne sont masqués par défaut qu'en tranche 5.

## 2026-12-27 (Claude) : étape attendue par les tests de FIX-142 (U6)
- Contexte : `overview-fetch.test.mjs` exige l'étape « à planifier » dans la ligne d'un FEAT signé sans plan ; AC-5 vide l'avancement d'un chantier prêt.
- Écarté : donner un plan à ce chantier, parce que le test sur le modèle attend l'étape `plan` ; ne rien faire, parce que la tranche ne pourrait pas être verte.
- Conséquence : la ligne est reconnue à son état « Prêt » ; les deux tests sont renommés « avec son état et sa branche », leur intention est gardée.
- Complément (U7) : trois tests de FIX-142 AC-2 passent par la même assertion ; sans remote choisi, la base est inconnue et l'état est « Signé ». L'état attendu devient un paramètre, plutôt que de ne plus vérifier que la branche.

## 2026-12-27 (Claude) : chantier livré montré signé dans les tests de la page (U5)
- Contexte : un chantier `delivered` peut avoir `status: signed` et `closed: false` (FIX-116 aujourd'hui).
- Écarté : des modèles de test sans `state`, qui laisseraient passer une page fondée sur `status` ou `closed`.
- Conséquence : les modèles des tests de la page portent `state`, et un test montre ce chantier « Livré », rangé avec les livrés.

## 2026-12-27 (Claude) : relecture des tests de la tranche 3
- D1, travaux en cours et avertissements d'une page sans chantier : test ajouté. Écarté : ne rien montrer au-dessus d'un tableau absent, parce qu'un réglage invalide ne se verrait plus dans un projet neuf.
- D2, règle de style par état : elle doit contenir une couleur (fond ou texte), sans teinte fixée. Écarté : comparer les couleurs entre états, parce que le test dépendrait de l'écriture du CSS ; les nuances se jugent à la revue.
- Conséquence : deux renforcements avant le gel ; les cas peu probables cités par le relecteur ne sont pas testés.

## 2026-12-27 (Claude) : choix d'implémentation, tranche 3
- Le calcul des prêts indisponible s'écrit « Calcul des prêts non disponible : raison ». Écarté : « Section non disponible », parce que la section et son tableau restent affichés.
- L'emplacement s'écrit « (lu dans origin/…) » après la branche, et rien pour l'arbre courant. Écarté : garder « ici », parce qu'il se répéterait sans rien apprendre.
- Les couleurs sont des variables CSS par état, dans le module du tableau ; texte à 4,5 de contraste au moins. Écarté : un thème sombre, parce que la page n'en a pas.
- Conséquence : l'en-tête « Lot » vient du vocabulaire des documents, comme l'exige le test d'architecture.

## 2026-12-27 (Claude) : aspect du tableau, tranche 3
- Contexte : dans un navigateur, « EPIC-73 » se coupait à son trait d'union et les puces des causes étaient décalées.
- Écarté : interdire la coupure dans toute la colonne, parce que plusieurs parents doivent pouvoir aller à la ligne entre eux.
- Conséquence : chaque identifiant est insécable, et les listes du tableau ont un retrait court. Vérification du surapprentissage : aucun point.

## 2026-12-27 (Claude) : interface du module de tri et de recherche, tranche 4
- Contexte : la page ne l'appelle qu'en tranche 5 ; les tests de la tranche 4 ont besoin de ses fonctions, qui tiennent chacune seule (ADR 0034).
- `lib/overview-table-script.mjs` exporte :
  - `normalize(text)`, déplacée de `lib/common.mjs` sans changement ;
  - `matchesWords(text, query, normalize)` : vrai quand chaque mot tapé commence un mot du texte ; toujours vrai sans mot tapé ;
  - `nextSort(sort, column)` : tri suivant au clic d'un en-tête (croissant, décroissant, `null` pour l'ordre par défaut) ; une autre colonne repart en croissant ;
  - `sortRows(rows, sort)` : nouvelle liste ; une ligne est `{ position, values }`, `position` étant son rang par défaut et `values` ses valeurs de tri par colonne (nombre, texte, ou `null` si la cellule est vide). Les vides restent à la fin dans les deux sens ; à égalité, l'ordre par défaut.
- Les textes se comparent sans tenir compte de la casse ni des accents. Les numéros sont déjà des nombres : les rangs se calculent à la génération, en tranche 5.
- Écarté : comparer les identifiants dans la page, parce que la règle de la CLI y serait recopiée (SD10) ; écrire ici le filtre par liste, parce que son critère (AC-9) est en tranche 5.
- Conséquence : la tranche 4 livre le tri et la recherche ; le filtre par état, EPIC et type s'ajoute au module en tranche 5.

## 2026-12-27 (Claude) : contrôle des modules embarqués (AC-18, suite FEAT-89/F2)
- Contexte : seul `overview-script.mjs` est contrôlé aujourd'hui.
- Un module embarqué se reconnaît à son nom, `lib/*-script.mjs` ; le test vérifie que la page n'en embarque aucun autre, que chacun n'a aucun import, et que chaque fonction exportée, reconstruite depuis son texte dans un contexte sans API de node, rend le même résultat que l'originale sur un exemple.
- Écarté : une liste de modules tenue à la main, parce qu'un nouveau module y serait oublié.
- Conséquence : une fonction exportée sans exemple fait échouer le test.

## 2026-12-27 (Claude) : relecture des tests de la tranche 4
- D1, égalités après un tri précédent : test renforcé ; l'ordre par défaut doit départager, pas la seule stabilité du tri.
- D2, AC-8 rattaché aussi à la tranche 5 : la tranche 4 trie des nombres donnés par les tests, la tranche 5 les calcule (identifiants, lots, états, avancement) et ses tests le vérifieront sur la page générée.
- Écarté : avancer le calcul des rangs en tranche 4, parce qu'il appartient au rendu ; ne rien faire, parce qu'un rang alphabétique passerait tous les tests.
- Conséquence : `plan.md` change, tranche 5.

## 2026-12-27 (Claude) : choix d'implémentation, tranche 4
- Les textes se trient par `localeCompare` avec `sensitivity: 'base'`, selon la langue du navigateur.
- Écarté : passer `normalize` à `sortRows`, parce que l'interface n'a pas besoin d'un argument de plus.
- Conséquence : un tri est `{ column, direction }`, où `direction` est la valeur d'`aria-sort`.

## 2026-12-27 (Claude) : RD5 reporté à la tranche 5
- Contexte : le code est juste, mais aucun test ne protège la recherche par numéro (« 143 » ne doit pas retenir FEAT-86).
- Écarté : rouvrir les tests de la tranche 4, parce que cela referait relire les tests et le surapprentissage pour six lignes.
- Conséquence : le test s'écrit avec ceux de la tranche 5, qui doit traiter RD5.

## 2026-12-27 (Claude) : tri, filtres et compteurs dans la page, tranche 5
- Contexte : la spec fixe le comportement ; ces détails restaient ouverts.
- **Clos masqués** : `done` sans livraison en attente, `delivered` et `abandoned`. Un filtre d'état ou une recherche les prend en compte ; un filtre d'EPIC ou de type seul ne les montre pas. Le bouton « Montrer les clos » porte `aria-pressed` et se referme en le recliquant.
- **Compteurs** : un bouton par état, dans l'ordre des états, au-dessus du tableau. Cliquer un compteur choisit cet état dans la liste « État » ; les deux restent toujours d'accord, et le compteur choisi porte `aria-pressed="true"`. Un compteur à zéro reste désactivé. Sans chantier, ni compteurs ni barre.
- **Tri** : les cellules dont l'ordre n'est pas celui de leur texte portent leur rang (`data-sort-value`, vide pour une cellule vide) : Identifiant, EPIC (premier parent) et Lot par numéro ; État dans l'ordre des états ; Avancement par étape (tests, implémentation, revue du chantier, revue enregistrée, puis les étapes d'EPIC, puis illisible) et par tranche. Titre, Causes et Branche se trient par leur texte.
- Un EPIC trié par État se range avec les chantiers de son état : « EPIC pas clos » est un groupe de l'ordre par défaut, pas un état.
- **Listes** : État (les huit), EPIC (les parents présents, par numéro) et Type (les types présents), avec une première option qui ne filtre pas. Un chantier à plusieurs parents répond à chacun.
- **Recherche** : dans Identifiant, Titre, EPIC, Causes et Branche, à chaque frappe.
- **Remise à zéro** : filtres, recherche, clos montrés et tri reviennent à l'affichage d'ouverture.
- Écarté : filtrer depuis le modèle embarqué, parce que les lignes portent déjà ce qu'il faut et que le tableau des suites (tranche 6) emploiera les mêmes fonctions.
- Conséquence : `overview-table-script.mjs` gagne `isRowShown` (règle de filtre, pure) et `startTable` (branchement d'un tableau, aides passées en argument) ; l'amorce appelle `startTable` pour chaque élément `[data-table]`.

## 2026-12-27 (Claude) : éprouver le script de la page sans navigateur, tranche 5
- Contexte : aucun test ne tourne dans un navigateur (ADR 0034) et le plugin n'a aucune dépendance.
- Les tests lisent la page générée dans un petit document de test (`test/helpers-overview-dom.mjs`), y exécutent le script de la page, puis cliquent, choisissent et tapent comme un lecteur. Une API que ce document n'offre pas échoue avec un message qui la nomme.
- Écarté : ne tester que les fonctions pures, parce que le branchement, où sont les erreurs, ne serait vu qu'à la revue ; ajouter jsdom, parce que le projet n'a aucune dépendance (ADR 0026).
- Conséquence : la page est aussi essayée dans un vrai navigateur à la revue de chaque tranche qui change son script.

## 2026-12-27 (Claude) : signatures d'`isRowShown` et de `startTable`, tranche 5 (D1 du rédacteur des tests)
- `isRowShown(row, display, helpers)` : `row` vaut `{ filterValues, searchedText, closed }`, `filterValues` donnant une liste de valeurs par filtre ; `display` vaut `{ filters, query, closedShown }`, une chaîne vide ne filtrant pas.
- `startTable(element, helpers)` : `element` est l'élément `[data-table]` ; `helpers` porte les fonctions exportées du module.
- Une recherche sans aucun mot (espaces, ponctuation) vaut une absence de recherche : les clos restent masqués.
- Écarté : laisser l'implémentation choisir, parce que les exemples du contrôle des modules embarqués les appellent.
- Conséquence : la tranche 6 les emploie avec d'autres clés de filtre.

## 2026-12-27 (Claude) : relecture des tests de la tranche 5
- D1 à D5, corrections retenues : le clic part de l'élément le plus profond du bouton, comme dans un navigateur ; deux causes sur un chantier ; Lot et Avancement exclus de la recherche ; recherche sans aucun mot ; seuls les éléments montrés sont lus.
- D6, une règle CSS peut annuler `hidden` : la feuille de style doit porter `[hidden]{display:none !important}`, et un test l'exige.
- Écarté : ne le contrôler que dans un navigateur à la revue, parce qu'une régression des tranches 6 à 8 passerait inaperçue.
- Conséquence : l'ordre des compteurs et de la liste « État » est celui de la liste des états (brouillon, prêt, bloqué, signé, en cours, clos, livré, abandonné), à regarder à la revue.

## 2026-12-27 (Claude) : choix de l'implémentation, tranche 5
- Le tri par État suit l'ordre des groupes (en cours, prêt, bloqué, signé, brouillon, clos, livré, abandonné), comme la spec §2 et le test ; « l'ordre des états » de l'entrée « tri, filtres et compteurs dans la page » était faux pour le tri. Il ne vaut que pour les compteurs et la liste « État ».
- Compteurs et barre de filtres ont leur module, `overview-page-work-items-filters.mjs`. Écarté : tout garder dans `overview-page-work-items.mjs`, qui mêlerait deux sujets.
- La recherche lit la cellule Branche en entier, mention « (lu dans …) » comprise. Écarté : un attribut qui répéterait la branche.
- Le nombre de lignes montrées est aussi écrit sans JavaScript (toutes).
- Essai dans Chromium sur 141 chantiers : ouverture, recherche (50 ms), tri, compteur, rechargement, page sans JavaScript, aucune erreur. Deux défauts d'aspect à corriger : la flèche de tri passe à la ligne, un compteur à zéro a l'air cliquable.

## 2026-12-27 (Claude) : refactorisation et surapprentissage de la tranche 5
- Les colonnes tiennent dans une seule liste (`COLUMNS`). La place de la flèche de tri est réservée dans chaque en-tête ; un compteur à zéro se reconnaît à `data-count="0"`, pas à `:disabled`, pour que les compteurs gardent leur couleur sans JavaScript.
- OD3, corrigé : Causes et Branche triaient les numéros comme du texte (FEAT-100 avant FEAT-86) ; les nombres d'un texte se comparent maintenant comme des nombres.
- U10, corrigé : l'étape « à planifier » manquait dans l'ordre d'Avancement ; un EPIC en cours sans plan n'était en tête que par accident.
- Écarté : rouvrir les tests pour OD3, parce que la tranche 6 teste le même tri (F2 avant F10). Son test y ajoute le cas FEAT-86 et FEAT-100.
- Conséquence pour la tranche 6 : `startTable` exige aujourd'hui tous les contrôles, dont « Montrer les clos », que le tableau des suites n'aura peut-être pas ; le rendre facultatif, sinon l'amorce s'arrête et ne marque plus les chantiers à l'arrêt.

## 2026-12-27 (Claude) : RD6, texte affiché sans aucune ligne
- Contexte : filtrer sur un EPIC dont tous les enfants sont clos disait « Aucun chantier ne correspond. », ce qui est faux (4 EPIC sur 9 dans ce dépôt).
- Choix : le texte dit que les clos sont peut-être masqués et nomme le bouton qui les montre.
- Écarté : montrer les clos dès qu'un EPIC est choisi, parce que la spec prévoit l'inverse ; compter les clos masqués, parce que cela ajoute du code pour un gain faible.
- Conséquence : la correction, une ligne de texte, n'a pas eu de seconde revue ; contrôles verts.

## 2026-12-27 (Claude) : tests existants des suites à adapter en tranche 6 (U11)
- Contexte : AC-12 remplace la liste à puces par un tableau ; trois tests de `overview-page-follow-ups.test.mjs` (FEAT-88) lisent des `<li>`.
- Écarté : garder la liste à côté du tableau, parce que chaque suite n'est montrée qu'une fois.
- Conséquence : chaque test garde ce qu'il protège (nombre dans le titre, ordre du modèle, référence, texte, état en toutes lettres, date, chantiers qui la traitent), lu dans le tableau ; seule la forme en liste disparaît.

## 2026-12-27 (Claude) : tableau des suites, tranche 6
- Contexte : la spec fixe colonnes, tri et filtres ; ces détails restaient ouverts.
- **Colonnes** : Suite, Chantier d'origine, EPIC, Texte, État, Close le. EPIC est vide si l'origine n'a pas de parent ou n'est pas dans le modèle.
- **État** : « ouverte » ou « en cours » ; une suite en cours liste dessous chaque chantier qui la traite, avec ses branches ou « branche de référence ».
- **Ordre par défaut** : celui du modèle.
- **Tri** : Suite par numéro de chantier puis de suite (F2 avant F10) ; origine et EPIC par numéro ; État, ouverte puis en cours ; Close le par date, « date inconnue » en dernier dans les deux sens ; Texte par son texte.
- **Filtres** : listes « Chantier d'origine » et « EPIC » (celles présentes, par numéro) et « État » ; recherche dans la référence et le texte seulement ; nombre de lignes sur le total ; remise à zéro. Sans compteurs ni « Montrer les clos » : aucune suite n'est masquée à l'ouverture.
- **Sans résultat** : « Aucune suite ne correspond. »
- **Indépendance** : trier ou filtrer un tableau ne change pas l'autre.
- **Skill `follow-ups`** : la demande se comprend par son sens, pas seulement par ses mots. AC-19 se vérifie par un essai à la revue, comme le plan le prévoit ; aucun test ne fige le texte de la skill.
- Écarté : des compteurs par état comme pour les chantiers, parce que deux états seulement et une liste suffisent.
- Conséquence : `startTable` accepte un tableau sans compteurs ni bouton des clos. OD3 reçoit son test (FEAT-86 avant FEAT-100 dans Causes et Branche).

## 2026-12-27 (Claude) : relecture des tests de la tranche 6
- D1, origine rattachée à plusieurs EPIC : elle se montre, se trie et se filtre comme dans le tableau des chantiers (tous montrés, tri par le premier, filtre sur chacun).
- Écarté : un test, parce qu'aucun chantier du dépôt n'a deux EPIC et que la même règle est déjà testée pour les chantiers.
- Conséquence : à relire à la revue ; aucune autre correction avant le gel.

## 2026-12-27 (Claude) : choix de l'implémentation, tranche 6
- Ce que les deux tableaux partagent (cellules, en-têtes, filtres, recherche, style) est dans `overview-page-table.mjs`. Écarté : le recopier, parce qu'une correction devrait alors se faire deux fois.
- Une suite en cours montre « en cours » puis « FEAT-40 (branches) », sans « citée par ». Écarté : garder ce texte, propre à l'ancienne liste.
- Rang de Suite : numéro de chantier × 1000 + numéro de suite ; rang de Close le : la date en nombre, vide si elle manque.
- Essai dans Chromium sur 161 suites : aucune erreur, filtres et tri de 20 à 80 ms, l'autre tableau ne bouge pas. À reprendre : colonne État trop étroite, « Affichés » mal accordé.

## 2026-12-27 (Claude) : aspect et surapprentissage, tranche 6
- U12, colonne État trop étroite : Texte 45 %, État 25 % ; un nom de branche tient sur deux lignes au lieu de cinq. Écarté : l'interdire de se couper, parce que la plus longue branche fixerait la largeur.
- U13, « Affichés » mal accordé avec des suites : « Lignes affichées : N sur M » dans les deux tableaux.
- OD4, condition sur l'état avant de lire `by`, sans effet : corrigé (42e06c2). Le modèle rend toujours `by` vide pour une suite ouverte.
- AC-19, deux essais de `/atelier:follow-ups` sur ce dépôt : « lenteur des tests » retient EPIC-55/F1, TEC-75/F3, FEAT-65/F2 et FEAT-74/F4, dont aucune n'écrit « lenteur » ; « messages d'erreur peu clairs », sujet absent de la skill, en retient six, avec une raison quand le lien n'est pas évident.
- Conséquence : un seul passage du surapprentissage ; la revue relit la correction.

## 2026-12-27 (Claude) : revue de la tranche 6
- RD7, régression due à U12 : corrigé (b1587fb). À 1400 px, la colonne État des chantiers repasse de 338 à 99 px et le tableau de 3079 à 2385 px de haut ; celui des suites ne change pas.
- Écarté : une seconde revue, parce que la correction tient en une ligne de CSS et qu'elle est mesurée. Écarté aussi : un test, parce qu'une largeur ne se voit que dans un navigateur.
- Conséquence : RD7 sera relu à la revue du chantier. Après tout changement d'aspect, regarder les deux tableaux.

## 2026-12-27 (Claude) : utilitaire `visibleText` à adapter en tranche 7 (U14)
- Contexte : il remplace chaque balise par une espace ; un lien posé dans une phrase s'y lirait « ( FEAT-86 ) ».
- Conséquence : il lit un lien sans ajouter d'espace. Aucune assertion ne change.
- Écarté : retoucher les textes attendus par les tests, parce que le lecteur voit toujours la même phrase.

## 2026-12-27 (Claude) : liens, tranche 7
- Contexte : la spec fixe où sont les liens et ce qui se passe quand on les suit ; ces détails restaient ouverts.
- **Ancres** : chaque ligne porte sa référence comme `id` (`FEAT-86`, `TEC-1/F2`) ; un lien est `<a href="#FEAT-86">`.
- **Reconnaissance** : en capitales, types de `WORK_ITEM_TYPES`, dans le modèle et dont la ligne est rendue. Ni lettre, ni chiffre, ni `-`, `_` ou `/` ne touche l'identifiant, ni un point suivi d'une lettre : `feat/FEAT-86-slug`, `FEAT-86/spec.md` et `FEAT-86.md` restent du texte ; `[FEAT-86]`, `(FEAT-86)` et « FEAT-86. » donnent un lien.
- **Où** : tout texte et toute cellule de la page, titres et avertissements compris. Sans lien : colonnes Identifiant et Suite (la ligne elle-même), noms de branches, listes de filtre, en-tête de la page et graphe (FEAT-117 le reprend).
- **Référence de suite** : un seul lien sur `TEC-1/F2`, vers sa ligne, sinon vers celle de TEC-1, sinon du texte.
- **Suivre un lien** : si la ligne est masquée, filtres et recherche de son tableau sont vidés, et les clos montrés si la cible en est un ; le tri reste. Si elle est déjà visible, rien ne change dans le tableau. L'autre tableau ne change jamais. Puis la ligne est amenée à l'écran et surlignée, à chaque clic, même répété sur la même cible.
- **Adresse** : même effet à l'ouverture de la page avec une ancre et au retour en arrière. Une ancre inconnue ne fait rien.
- Écarté : le surlignage par `:target` en CSS, parce qu'un second lien vers la même ligne ne la surlignerait plus. Écarté aussi : remettre le tri à zéro, que la spec ne demande pas.
- Conséquence : le document de test gagne ce que suivre un lien demande (adresse, ancre, défilement).

## 2026-12-27 (Claude) : décisions sur les tests de la tranche 7
- D1, suivi d'un lien dans le JavaScript embarqué : dans `startTable`, qui possède les filtres de son tableau. Écarté : une fonction exportée à part, parce qu'il faudrait lui rendre l'accès à ces filtres.
- Des clos déjà montrés par le lecteur le restent quand il suit un lien vers une ligne masquée par un filtre. Écarté : les masquer, que la spec ne demande pas.
- `shownText` du document de test lit les liens comme `visibleText` (U14), sans changer d'assertion.

## 2026-12-27 (Claude) : choix de l'implémentation, tranche 7
- U15, ancres des lignes : `atelier-FEAT-86` et `atelier-TEC-1/F2`, et non la référence seule comme l'écrivait l'entrée « liens, tranche 7 ». La spec (§6) impose ce préfixe aux identifiants d'éléments ; elle l'emporte.
- Un lien vers une autre adresse est laissé au navigateur, puis traité sur `hashchange` ; un lien vers l'adresse courante, au clic. Écarté : tout traiter au clic, parce qu'il faudrait gérer l'historique soi-même.
- Ctrl, Cmd ou Maj + clic restent au navigateur, qui ouvre la page ailleurs.
- Surlignage de 1,5 s par une classe retirée à la fin de l'animation, fixe si le lecteur demande moins de mouvement. Écarté : un minuteur.
- Une ligne masquée pendant son surlignage le rejoue quand elle réapparaît : laissé tel quel, sans gravité.
- La page passe de 582 à 614 Ko pour 1 112 liens.

## 2026-12-27 (Claude) : test figé contraire à la spec, tranche 7 (U15)
- Contexte : `overview-page-follow-link.test.mjs` ouvre la page sur `#FEAT-32`, sans le préfixe `atelier-` du §6 de la spec. L'erreur vient de l'entrée « liens, tranche 7 », pas du rédacteur des tests.
- Décision : l'assertion figée change ; le test prend l'ancre dans le lien lui-même, et un autre vérifie le préfixe.
- Écarté : accepter les deux ancres dans le code, qui n'aurait servi qu'au test. Écarté aussi : amender la spec, dont la règle évite une collision avec un autre élément.
- Conséquence : tests rouverts et relus pour ce seul point, puis le code suit.
- Refactorisation : les sections de la page reçoivent toutes la même paire `{ e, link }`.

## 2026-12-27 (Claude) : surapprentissage, tranche 7
- U15, ancres préfixées : corrigé (16ffd7b).
- OD5, `preventDefault` et contrôle inutiles dans le suivi d'un lien vers l'adresse courante : corrigé (16ffd7b).
- Laissés sans test : Ctrl + clic, fin du surlignage et relance de l'animation, que le document de test ne reproduit pas ; vérifiés dans Chromium.
- Conséquence : un seul passage du surapprentissage ; la revue relit ces corrections.

## 2026-12-27 (Claude) : revue de la tranche 7
- RD8, documentation des liens inexacte : corrigé (da079a2).
- RD9, API inutilisées du document de test : reporté à la tranche 8. Écarté : les retirer maintenant, parce qu'il faudrait une troisième réouverture des tests et que la popup rouvre ce document.
- Écarté : une seconde revue, parce que seule de la documentation a changé depuis.

## 2026-12-27 (Claude) : popup, tranche 8
- Contexte : la spec fixe le contenu et la fermeture de la popup ; ces détails restaient ouverts.
- **Un seul élément**, `atelier-popup`, de rôle `tooltip`, écrit masqué dans la page avec ses libellés et rempli par le script en `textContent` ; une ligne vide est masquée. Écarté : créer les éléments en JavaScript, parce que les libellés resteraient à recopier dans le script.
- **Déclencheurs** : les identifiants de la colonne Identifiant et tous les liens vers une ligne, tous reliés par `aria-describedby`. Une référence de suite (`TEC-1/F2`) montre son chantier d'origine. Sans popup : la colonne Suite, les noms de branches, le graphe et un chantier sans ligne dans la page.
- **Contenu** : identifiant, titre, EPIC, lot, état, avancement et causes lus dans la ligne du chantier, sous les titres des colonnes ; relations lues dans le modèle embarqué, sous « dépend de », « attendu par », « a pour origine », « à l'origine de », « remplace », « remplacé par ». Le parent n'y figure pas : la ligne EPIC le dit. Une origine qui est une suite s'écrit `TEC-1/F2`.
- **Ouverture** : l'identifiant survolé, sinon celui qui a le focus. Échap ferme jusqu'au prochain survol ou focus. Le pointeur peut passer sur la popup sans la fermer. Écarté : la fermer dès que le pointeur quitte l'identifiant, ce qui empêcherait de lire un texte agrandi (WCAG 1.4.13).
- **Sans minuteur** : un éventuel délai d'apparition se fait en CSS.
- **Code** : `lib/overview-popup-script.mjs`, embarqué (ADR 0034), qui exporte `relationsOf(relations, id)` et `startPopup(document, relations, helpers)`.
- RD9 : traité ici, tests rouverts pour retirer du document de test ce que le script n'emploie pas.

## 2026-12-27 (Claude) : décisions sur les tests de la tranche 8
- D1, focus donné après Échap, le pointeur restant sur un autre identifiant : la popup montre celui qui vient de recevoir le focus. Échap oublie donc le survol et le focus en cours. Écarté : le survol l'emporte toujours, parce qu'au clavier la popup décrirait un autre identifiant que celui atteint.
- D2, RD9 : `classList.contains`, `currentTarget`, `button` et `altKey` du clic et `window.document`, sans usage, sont retirés aussi. Le reste, prévu pour placer la popup, se juge à la revue. Écarté : une réouverture de plus après le code.
- « À l'origine de » nomme un chantier une seule fois, même s'il reprend plusieurs suites du même.
- Test ajouté : focus perdu après Échap, le pointeur restant sur un identifiant.

## 2026-12-27 (Claude) : choix de l'implémentation, tranche 8
- Placement : à droite de l'identifiant, collée ; sans place, dessous, ou dessus en bas de la fenêtre. Écarté : toujours dessous, parce qu'elle couvrirait les identifiants suivants de la colonne.
- Taille : 28rem de large et 45 % de la hauteur de la fenêtre au plus, avec défilement. Au clavier, le reste d'une popup plus haute ne se fait pas défiler : laissé tel quel, aucun chantier du dépôt n'atteint cette hauteur.
- Fermée par Échap sous le pointeur, elle ne se rouvre pas sur l'identifiant qu'elle découvre.
- Suivre un lien la ferme, comme Échap. Écarté : la laisser ouverte loin de son identifiant.
- Délai d'apparition de 150 ms, en CSS.
- U18, popup fermée : elle se vide, parce qu'un lecteur d'écran annonce le contenu d'un élément relié même masqué, donc celui d'un autre chantier.
- La page passe de 635 à 686 Ko, pour les attributs `aria-describedby`.

## 2026-12-27 (Claude) : surapprentissage, tranche 8
- U18, popup vidée à la fermeture : corrigé (90c7d47). Ses libellés restent dans la page. Écarté : recréer les lignes à chaque ouverture, plus de code pour un gain faible.
- OD6, trois règles sans test (popup vidée, fermée par un lien suivi, pas de réouverture sur l'identifiant découvert) : test ajouté, tests rouverts pour ces seuls ajouts. Écarté : ne tester que la première, parce que les utilitaires existent et que les trois tiennent en quelques lignes.
- Conséquence : le code ne change pas ; un second passage, limité à ces tests, confirme que chacun garde sa règle (13 mutations, toutes vues).

## 2026-12-27 (Claude) : revue de la tranche 8
- RD10, libellés vides lus par un lecteur d'écran : corrigé (2201832), sans recréer les lignes, ce qui annule le motif retenu plus haut pour les garder. Vérifié dans l'arbre d'accessibilité de Chromium. Écarté : un test de plus, parce qu'il demanderait une troisième réouverture dans la tranche. Sans JavaScript, les libellés restent.
- RD11, documentation d'une suite survolée : corrigé (f5a4d06).
- Écarté : une seconde revue de la tranche, parce que la revue du chantier relit ces quelques lignes.

## 2026-12-27 (Claude) : revue du chantier
- RD12 : `main` (0.53) fusionnée dans la branche, l'annonce vise 0.54 (81f16ff). Un seul conflit, dans `commandes.md` : ligne `follow-ups` de la branche, lignes `use` et `move` de `main`. Le numéro est à revérifier à la clôture.
- RD13 à RD15 : corrigés (81f16ff, 408d0b9, 443a71c).
- Écarté : une seconde revue du chantier, parce que seules la documentation, une variable jamais lue et une propriété CSS ont changé, et que les contrôles sont verts après la fusion. Points non relus : RD12 à RD15.

## 2026-12-28 (Claude) : seconde revue du chantier
- Contexte : `main` est passé en 0.54 (FEAT-140) avant la clôture ; l'annonce vise donc 0.55 (d084bae), ce qui a rendu la revue obsolète. La seconde revue a aussi relu RD12 à RD15.
- RD16, « En cours » coupé par la correction de RD15 : corrigé (cc8a102) par une largeur maximale de pastille. Mesuré dans Chromium à 1100, 1400 et 1920 px : chaque état affiché tient sur une ligne, et une pastille « Clos (en attente de livraison) » porte la colonne à 129 px, au lieu de 249 avant RD15.
- Écarté : remettre `white-space:nowrap`, qui ramène RD15 ; ne rien faire, parce que « En cours » est l'état le plus lu.
- Conséquence : pas de troisième revue ; RD16, une règle CSS, n'est pas relu.
