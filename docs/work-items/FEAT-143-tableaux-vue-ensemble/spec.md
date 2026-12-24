---
id: FEAT-143
type: FEAT
title: Tableaux exploitables dans la vue d'ensemble
status: draft
tdd: yes
supervision: full        # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-143-tableaux-vue-ensemble
created_at: 2026-12-24
signed_by:
signed_at:
rel_parent: EPIC-73
rel_origin: FEAT-89/F2
spec_reviewed_at: 2026-12-24
---

# FEAT-143 Tableaux exploitables dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
La page de `/atelier:overview` montre les bonnes données mais ne permet pas de les exploiter. Constats de l'utilisateur, le 2026-12-24 :
- aucun compte : rien ne dit combien de chantiers sont à chaque état ;
- l'EPIC d'un chantier ne se lit que dans « Prêts et bloqués », son lot nulle part ;
- un même chantier se lit dans plusieurs tableaux (« Ouverts », « Prêts », « Bloqués », « Clos »), sans tri ni filtre ;
- les suites ouvertes forment une liste à puces d'environ 160 entrées venues d'une soixantaine de chantiers, inexploitable ;
- un identifiant cité ailleurs dans la page ne dit rien du chantier : il faut le chercher à la main.

FEAT-87 avait renvoyé le filtre des chantiers au lot 4 ou au lot 7 d'EPIC-73 ; le lot 4 (FEAT-89) a été livré sans lui, et le lot 7 (FEAT-92) porte sur les décisions et les ADR.

Sans ce chantier, retrouver quoi faire dans une centaine de chantiers demande de passer par `/atelier:list` et `/atelier:follow-ups`, ce que la page devait éviter.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**État d'un chantier.** Chaque chantier a un seul état, qui suit son parcours :

| État | Condition |
|---|---|
| Brouillon | spec non signée |
| Prêt | spec signée, travail pas commencé, toutes les dépendances livrées : peut démarrer |
| Bloqué | spec signée, travail pas commencé, au moins une dépendance pas livrée |
| Signé | spec signée, travail pas commencé, dépendances impossibles à juger faute de branche de référence (ADR 0041) |
| En cours | spec signée, travail commencé ; la colonne Avancement précise l'étape et la tranche |
| Clos | `done` dans la version montrée, livraison non établie : pas encore dans la branche de référence, branche de référence introuvable, ou projet suivi par un compagnon (ADR 0017) |
| Livré | `done` dans la branche de référence du projet |
| Abandonné | `abandoned` |

**Travail commencé.** Un chantier signé est commencé dès qu'une de ces traces existe :
- un `plan.md`, un commit de tests, une tranche ou une revue enregistrés dans ses documents ;
- sur sa branche (`branch:`), un commit postérieur au commit de signature, hors fusions et absent de la branche de référence, qui touche un fichier autre que les documents d'atelier. Ce contrôle ne sert que sans trace dans les documents : cas d'un FIX, TEC ou SPIKE, qui n'a pas de plan.

Un EPIC est commencé dès qu'il a un enfant. Seul ce qui est commité et connu du clone se voit : un travail fait ailleurs et pas encore poussé n'apparaît pas.

**Une seule définition partout.** `atelier list --ready` et la page emploient les mêmes règles de « prêt », « bloqué » et « commencé » :
- un FIX, TEC ou SPIKE signé et pas commencé est jugé prêt ou bloqué, alors qu'il n'est aujourd'hui dans aucune des deux listes ;
- les travaux en cours, comparés à `wipLimit`, ne comptent plus que les chantiers commencés ;
- un brouillon n'est plus « prêt » : il reste à cadrer et à signer. `--ready` montre les brouillons dans un groupe à part, « Brouillons », avec leurs dépendances pas livrées.

Cela change l'AC-7, l'AC-8 et le cadre d'EPIC-73 (« Commencé, non commencé »), par l'amendement d'EPIC-73 du 2026-12-24, à accepter avant la signature de ce chantier.

**Dépendances d'un brouillon.** Un brouillon reste « Brouillon », avec ses dépendances pas livrées dans la colonne Causes.

**Tableau unique des chantiers.** Il remplace les tableaux « Ouverts », « Clos », « Prêts » et « Bloqués ». Colonnes : Identifiant, Titre, EPIC, Lot, État, Avancement (étape, et tranche « 2/5 »), Causes (dépendances pas livrées), Branche (avec l'emplacement de la version montrée quand ce n'est pas l'arbre courant).
- Les travaux en cours, leur limite et les avertissements du calcul des prêts se lisent au-dessus du tableau.
- Ordre par défaut : en cours, prêts, bloqués, signés non jugés, brouillons, EPIC pas clos, puis clos, livrés et abandonnés. Prêts, bloqués et brouillons suivent la priorité des EPIC (AC-9 d'EPIC-73) ; les autres groupes, le numéro.
- Chaque ligne a un fond léger selon l'état, et l'état une pastille plus marquée. « Prêt » et « Bloqué » ont les couleurs les plus marquées. Les clos, livrés et abandonnés sont en gris. L'état est toujours écrit.

**EPIC et lot.** L'EPIC est le parent déclaré par `rel_parent`. Le lot est le numéro d'ordre du lot qui cite le chantier dans le plan de cet EPIC : lu d'abord dans la branche de la version montrée du chantier (un enfant s'inscrit au plan sur sa propre branche), sinon dans la branche où le plan de l'EPIC se lit déjà pour les incohérences. Sans parent ou sans lot qui le cite, la cellule est vide.

**Compteurs.** Au-dessus du tableau, un compteur par état, calculés sur tous les chantiers et indépendants des filtres. Cliquer un compteur filtre le tableau sur lui ; le recliquer retire le filtre. Un compteur à zéro est montré et ne se clique pas.

**Tri et filtres du tableau des chantiers.** Chaque colonne se trie par son en-tête (croissant, décroissant, ordre par défaut) ; les identifiants et les lots se trient par numéro. Des listes filtrent par état, EPIC et type ; un champ cherche des mots dans l'identifiant, le titre, l'EPIC, les causes et la branche. Les filtres se cumulent.
- Par défaut, les chantiers clos sont masqués, sauf ceux qui attendent leur livraison. Un filtre d'état ou une recherche les prend en compte ; un bouton les montre tous.
- Le nombre de lignes montrées sur le total est affiché ; un bouton remet l'affichage par défaut. Aucun résultat : une ligne le dit.

**Tableau des suites ouvertes.** Il remplace la liste à puces. Colonnes : Suite (`TEC-1/F2`), Chantier d'origine, EPIC de ce chantier, Texte, État (ouverte ; ou en cours, avec les chantiers qui la traitent et leurs branches), Close le (date de clôture de l'origine). Même tri, filtres par chantier d'origine, EPIC et état, et recherche de mots dans la référence et le texte.

**Recherche de mots.** Même règle que l'AC-11 d'EPIC-73 : une ligne est retenue quand un de ses mots commence par chacun des mots tapés, sans tenir compte de la casse ni des accents. FEAT-92 reprendra ces fonctions.

**Liens et popup.** Tout identifiant de chantier présent dans le modèle, où qu'il soit dans la page (colonnes EPIC et Causes, textes des suites, incohérences, historique, liste des relations), est un lien vers sa ligne.
- Suivre un lien aboutit toujours : si la ligne est masquée, les filtres qui la masquent sont levés, puis la ligne est amenée à l'écran et surlignée brièvement.
- Une référence de suite (`TEC-1/F2`) mène à la ligne de la suite si elle est dans le tableau, sinon à celle de son chantier d'origine.
- La colonne Identifiant n'a pas de lien. Un identifiant absent du modèle, ou pris dans un nom de branche ou de fichier, reste du texte.
- Au survol ou au focus d'un identifiant (colonne Identifiant comprise), une popup donne : identifiant, titre, EPIC et lot, état et avancement, causes, relations dans les deux sens (dépend de, attendu par, a pour origine, à l'origine de, remplace, remplacé par). Elle est informative, sans lien ni bouton, et se ferme par Échap, à la perte du survol ou du focus.

**Langage naturel.** Il ne passe pas par la page : `/atelier:follow-ups` filtre déjà les suites selon une demande. Sa consigne, limitée aux mots présents dans le texte, s'élargit au sens de la demande. EPIC-73 (§5) écarte la recherche sémantique de la page : cette consigne n'y change rien.

Sans JavaScript, la page montre tous les chantiers et toutes les suites dans l'ordre par défaut, avec les compteurs, les couleurs et les liens, sans commande de tri ni de filtre.

Hors périmètre :
- le graphe des relations : FEAT-117 le refait, ce chantier n'y touche pas (ni lien ni popup sur ses nœuds) ;
- toute action depuis la page (signer, fermer une suite) : EPIC-73 §5 ;
- la mémorisation des filtres d'une ouverture à l'autre, et l'export du tableau ;
- tri et filtres des incohérences et de l'historique ;
- le tri du stock de suites ouvertes lui-même (en fermer, en écarter) ;
- la récupération du remote avant l'écriture de la page : FIX-142.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **Modèle** (`lib/overview.mjs`, `types/overview.d.ts`) : deux clés ajoutées à chaque chantier, `state` (code : `draft`, `ready`, `blocked`, `signed`, `in-progress`, `done`, `delivered`, `abandoned`) et `lot` (ordre, ou `null`). La section `ready` gagne `drafts` et le sens de `ready`, `blocked` et `wip` change : `schemaVersion` passe à 2 (ADR 0024). Annonce dans `site/reference/mises-a-jour.md`, version mineure au moins. La règle de l'état vit dans `lib/`, pas dans la page (ADR 0026).
- **Travail commencé** : `readyReport` (`lib/ready.mjs`) juge aujourd'hui sur la seule étape (`draft`, `plan`) ; il reçoit en donnée les chantiers signés dont la branche porte un commit de travail. Git n'est interrogé que pour les chantiers signés sans trace dans leurs documents. Le compte part du commit de signature, jamais de la base commune : une vieille branche peut ne pas en avoir (TEC-70 paraît porter 62 commits de travail face à `main`, aucun depuis sa signature). Cas réels de chantiers signés et pas commencés : TEC-70, FIX-138 et FIX-142.
- **Lot** : `lotOrderOf` (`lib/epic-lots.mjs`) existe ; le choix de la branche du plan d'un EPIC aussi (`epicPlanRefs`, `lib/problems-epic-plans.mjs`). Un EPIC clos lit son plan dans la branche de référence. Lecture des plans en un seul lot git, sans appel par chantier. Cas réel : FEAT-117 n'est inscrit au lot 9 que sur sa propre branche.
- **JavaScript de page** (ADR 0034) : un module de `lib/` sans import pour le tri, le filtre et la recherche, embarqué fonction par fonction. L'ADR exige que chaque module embarqué soit testé sans import, ce que le test actuel ne fait que pour `overview-script.mjs` : ce chantier traite la suite FEAT-89/F2.
- **Liens dans le texte** : un seul utilitaire, appliqué au texte déjà échappé ; types reconnus par `WORK_ITEM_TYPES`. La popup est remplie depuis le modèle embarqué, par `textContent` seulement.
- `lib/overview-page.mjs` a 393 lignes : sortir le tableau des chantiers et celui des suites dans leurs modules (limite de 400).
- **Chantiers voisins** qui touchent les mêmes fichiers : FEAT-117 (signé, graphe), FIX-142 (signé, clé `fetch` et avertissement dans l'en-tête), FEAT-92 (brouillon). Aucune dépendance ; conflits de fusion probables dans `overview-page.mjs` et `overview.d.ts`.
- Tests existants de la page à adapter : tableaux « Ouverts » et « Clos », « Prêts » et « Bloqués », liste des suites.
- Documentation : `site/reference/commandes.md`, `site/guide/vue-ensemble.md` s'il existe à la conception, skills `overview` et `follow-ups`.
- Découpage pressenti : 1. état et lot dans le modèle, `atelier list --ready` aligné, tableau unique ; 2. compteurs, tri, filtres, recherche ; 3. tableau des suites et consigne de `follow-ups` ; 4. liens et popup.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un brouillon, un FEAT signé sans plan ni dépendance, un FEAT signé dont une dépendance n'est pas livrée, un FEAT signé avec un plan, un EPIC signé sans enfant et un autre avec un enfant, un chantier `done` sur sa seule branche, un autre `done` dans la branche de référence et un abandonné, quand `atelier overview --json` est lancée, alors leurs `state` sont, dans cet ordre, `draft`, `ready`, `blocked`, `in-progress`, `ready`, `in-progress`, `done`, `delivered`, `abandoned`.
- [ ] AC-2 : Étant donné un chantier `done` dans un projet suivi par un compagnon, ou dans un projet dont la branche de référence est introuvable, quand le modèle est calculé, alors son `state` est `done`, jamais `delivered` ; sans branche de référence, un chantier signé et pas commencé est `signed`, ni `ready` ni `blocked`.
- [ ] AC-3 : Étant donné un enfant inscrit au lot 9 du plan de son EPIC sur sa seule branche, un autre inscrit au lot 2 dans la branche de référence seulement, un enfant qu'aucun lot ne cite et un chantier sans parent, quand le modèle est calculé, alors leurs `lot` sont l'ordre 9, l'ordre 2, `null` et `null`, et le nombre d'appels à git ne dépend pas du nombre de chantiers.
- [ ] AC-4 : Étant donné un modèle avec des chantiers de chaque état, quand la page est générée, alors un seul tableau montre chaque chantier une seule fois, avec les colonnes et dans l'ordre par défaut du §2, et les anciens tableaux n'y sont plus.
- [ ] AC-5 : Étant donné un brouillon et un chantier signé qui ont chacun une dépendance pas livrée, quand la page est générée, alors le premier est « Brouillon », le second « Bloqué », et tous deux montrent leurs causes ; les travaux en cours, leur limite et les avertissements sont montrés au-dessus du tableau.
- [ ] AC-6 : Étant donné la page générée, quand on la lit sans les couleurs, alors l'état de chaque ligne est écrit ; et chaque état a sa classe de couleur.
- [ ] AC-7 : Étant donné un modèle, quand la page est générée, alors chaque état a un compteur égal au nombre de chantiers concernés, zéro compris, que les filtres ne changent pas.
- [ ] AC-8 : Étant donné des lignes avec FEAT-9, FEAT-86 et TEC-10, et des lots 2, 10 et vide, quand on trie par Identifiant puis par Lot, alors l'ordre est celui des numéros (FEAT-9, TEC-10, FEAT-86 ; 2, 10, vide), le tri inverse garde les vides à la fin, et un troisième clic rend l'ordre par défaut.
- [ ] AC-9 : Étant donné des filtres d'état, d'EPIC et de type et une recherche, quand ils sont actifs ensemble, alors seules les lignes qui les satisfont tous sont montrées, avec leur nombre sur le total ; sans aucune ligne, un texte le dit ; la remise à zéro rend l'affichage par défaut.
- [ ] AC-10 : Étant donné la page ouverte sans filtre, quand on la lit, alors les chantiers livrés, abandonnés et clos sans livraison en attente sont masqués, et ceux qui attendent leur livraison sont montrés ; filtrer sur « Livré » ou chercher un mot du titre d'un chantier livré le montre.
- [ ] AC-11 : Étant donné la recherche « revue shell », quand elle s'applique, alors est retenue une ligne qui contient « Shells » et « revues », et pas une ligne qui ne contient que « PowerShell » et « revue » ; « reference » trouve « référence ».
- [ ] AC-12 : Étant donné des suites ouvertes et en cours, quand la page est générée, alors un tableau montre chacune une seule fois avec les colonnes du §2, les chantiers qui traitent une suite en cours étant nommés avec leurs branches ; il se filtre par chantier d'origine, EPIC, état et mots, et se trie, comme celui des chantiers. Sans suite, ou sans branche de référence, la page le dit comme aujourd'hui.
- [ ] AC-13 : Étant donné un texte de suite, d'incohérence ou d'historique qui cite `FEAT-86`, `FEAT-999` (absent du modèle), `feat/FEAT-86-slug` et `TEC-1/F2`, quand la page est générée, alors `FEAT-86` est un lien vers sa ligne, `FEAT-999` et le nom de branche restent du texte, et `TEC-1/F2` mène à la ligne de la suite, ou à celle de TEC-1 quand la suite n'est pas dans le tableau ; chaque lien de la page a une cible qui existe.
- [ ] AC-14 : Étant donné un lien vers un chantier masqué, par défaut ou par un filtre, quand on le suit, alors sa ligne est montrée, amenée à l'écran et surlignée (la levée des filtres est testée ; le défilement et le surlignage sont vérifiés dans un navigateur à la revue).
- [ ] AC-15 : Étant donné un identifiant survolé ou qui reçoit le focus, quand la popup s'ouvre, alors elle montre les informations du §2, relations inverses comprises, et Échap la ferme (le contenu est testé ; l'ouverture et la fermeture sont vérifiées dans un navigateur à la revue, à la souris et au clavier).
- [ ] AC-16 : Étant donné un titre, une branche ou un texte de suite qui contient `</script>`, `"`, `&` ou `<img onerror=…>`, quand la page est générée puis la popup remplie, alors ce texte est montré tel quel et rien n'est interprété, y compris quand il contient un identifiant transformé en lien.
- [ ] AC-17 : Étant donné la page générée, quand on la lit sans exécuter le JavaScript, alors toutes les lignes, les compteurs et les liens y sont, et les commandes de tri et de filtre sont masquées.
- [ ] AC-18 : Étant donné les modules embarqués dans la page, quand la suite de tests tourne, alors elle vérifie que chacun n'a aucun import et que chacune de ses fonctions exportées s'exécute seule (suite FEAT-89/F2).
- [ ] AC-19 : Étant donné la demande « les suites qui parlent de lenteur des tests » à `/atelier:follow-ups`, quand une suite parle de durée d'exécution sans employer « lenteur », alors la skill la retient (vérifié par un essai sur ce dépôt à la revue).
- [ ] AC-20 : Étant donné un FIX signé dont la branche ne porte après sa signature que des documents d'atelier ou une fusion de la branche par défaut, quand le modèle est calculé, alors il est `ready` ; dès qu'un commit de sa branche, locale ou distante, postérieur à la signature, touche un autre fichier, il est `in-progress`, en projet comme en compagnon ; une branche sans ancêtre commun avec la branche de référence se juge de même.
- [ ] AC-21 : Étant donné des chantiers de chaque état, quand `atelier list --ready` est lancée, en texte et en JSON, alors les prêts, les bloqués et le compte des travaux en cours sont ceux de `state` dans la page (EPIC exclus), et les brouillons sont dans leur propre groupe avec leurs dépendances pas livrées.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; toute donnée passe par l'utilitaire d'échappement unique, avant la pose des liens, et la popup n'emploie que `textContent` (AC-16)
- Performance : tri, filtre et recherche sans délai perceptible sur 150 chantiers et 160 suites ; aucun appel git par chantier ; durée de génération et poids de la page avant et après relevés au bilan
- Accessibilité : état jamais porté par la seule couleur, contraste AA ; en-têtes de tri en boutons avec `aria-sort`, filtres étiquetés, nombre de résultats annoncé (`aria-live`), popup ouverte au focus et reliée par `aria-describedby`
- Données personnelles : N/A, aucune donnée de plus que le modèle actuel
- Compatibilité : navigateurs à jour, sans dépendance ni réseau ; identifiants d'éléments préfixés par `atelier-` ; `schemaVersion` à 2

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire (`helpers-overview-page.mjs`) pour la page ; dépôts git de test pour l'état et le lot. Essai et mesures sur ce dépôt, après `git fetch --all`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
