---
id: FEAT-143
type: FEAT
title: Tableaux exploitables dans la vue d'ensemble
status: done
branch: feat/FEAT-143-tableaux-vue-ensemble
created_at: 2026-12-24
signed_by: Opack
signed_at: 2026-12-24
rel_parent: EPIC-73
rel_origin: FEAT-89/F2
spec_reviewed_at: 2026-12-24
slice_tdd: 
tests_reviewed_at: 
tests_commit: a1b16c5
slice: work-item
overfit_checked_at: 
slice_base: f5a4d069255d5a2938fe22868bdfc091ec7bb9d4
last_slice: 8
reviewed_commit: a8e9550290cf839ad7d21b7032a05ba35e3fb56d
done_at: 2026-12-28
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
| Prêt | spec signée, travail pas commencé, aucune cause de blocage : peut démarrer |
| Bloqué | spec signée, travail pas commencé, au moins une cause : dépendance pas livrée, ou branche de base indisponible (branche d'intégration introuvable ou divergée) |
| Signé | spec signée, travail pas commencé, dépendances impossibles à juger parce que la branche de base est inconnue (ADR 0041) |
| En cours | spec signée, travail commencé ; la colonne Avancement précise l'étape et la tranche |
| Clos | `done` dans la version montrée, livraison non établie : pas encore dans la branche de référence, branche de référence introuvable, ou projet suivi par un compagnon (ADR 0017) |
| Livré | `done` dans la branche de référence du projet |
| Abandonné | `abandoned` |

Dans un projet, `done` dans la branche de référence l'emporte sur tout autre état : un chantier livré depuis une autre branche est « Livré », même si l'arbre courant le montre encore signé (SB3). Une dépendance est « livrée » quand elle est `done` dans la branche de base du chantier qui l'attend (ADR 0041), ce qui n'est pas l'état « Livré ».

Un chantier illisible (en-tête que la CLI ne sait pas lire, FEAT-62) prend l'état que donne son statut ; signé et sans plan, il est « Signé », faute de pouvoir être jugé. Sa mention « illisible (clé : valeur) » se lit dans Avancement, quel que soit son état.

**Travail commencé.** Un chantier signé est commencé quand il n'attend plus son plan : `plan.md` existe dans la version montrée. La règle ne lit aucun commit : elle vaut en projet comme en compagnon, et dans un clone superficiel (SB1, SB2, SD3, SD4, SD12).
- Un type sans plan obligatoire (aujourd'hui FIX, TEC et SPIKE) n'attend aucun plan : il est commencé dès sa signature, comme aujourd'hui. FEAT-147 rend le plan obligatoire pour tous ; ces chantiers seront alors jugés prêts ou bloqués par la même règle.
- Un EPIC est commencé dès qu'il a un enfant ; son plan ne compte pas (SD1).
- Limite : pendant sa conception, et tant que son plan n'est pas poussé, un chantier paraît encore libre aux autres clones.

**Une seule définition partout.** `atelier list --ready` et la page emploient les mêmes règles de « prêt », « bloqué » et « commencé » :
- les travaux en cours, comparés à `wipLimit`, ne comptent plus que les chantiers commencés ;
- un brouillon n'est plus « prêt » : il reste à cadrer et à signer. `--ready` montre les brouillons dans un groupe à part, « Brouillons », avec leurs dépendances pas livrées.

Cela applique les amendements d'EPIC-73 du 2026-12-24 et du 2026-12-27 (AC-7, AC-8 et cadre « Commencé, non commencé »).

La section « Incohérences » garde sa règle (AC-13 d'EPIC-73 : signé et pas clos), mais son titre dit « Chantiers signés » et non plus « commencés » (SD6).

**Causes.** Elles sont calculées pour tout chantier signé et pas commencé et pour tout brouillon, EPIC compris (SB4). Un brouillon reste « Brouillon », avec ses causes montrées. Quand la branche de base est inconnue, aucune cause n'est montrée : l'avertissement au-dessus du tableau suffit (SD2).

**Tableau unique des chantiers.** Il remplace les tableaux « Ouverts », « Clos », « Prêts » et « Bloqués ». Colonnes : Identifiant, Titre, EPIC, Lot, État, Avancement (étape, et tranche « 2/5 », d'un chantier en cours ; mention « illisible » d'un chantier illisible ; vide sinon, SD8), Causes, Branche (avec l'emplacement de la version montrée quand ce n'est pas l'arbre courant).
- Les « Travaux en cours (hors EPIC) », leur limite et les avertissements du calcul des prêts se lisent au-dessus du tableau.
- Ordre par défaut : en cours, prêts, bloqués, signés non jugés, brouillons, EPIC pas clos, puis clos, livrés et abandonnés. Prêts, bloqués et brouillons suivent la priorité des EPIC (AC-9 d'EPIC-73) ; les autres groupes, le numéro.
- Chaque ligne a un fond léger selon l'état, et l'état une pastille plus marquée. « Prêt » et « Bloqué » ont les couleurs les plus marquées. Les clos, livrés et abandonnés sont en gris. L'état est toujours écrit.

**EPIC et lot.** L'EPIC est le parent déclaré par `rel_parent`. Le lot est le numéro d'ordre du lot qui cite le chantier dans le plan de cet EPIC : lu d'abord dans la branche de la version montrée du chantier (un enfant s'inscrit au plan sur sa propre branche), sinon dans la branche où le plan de l'EPIC se lit déjà pour les incohérences. Sans parent ou sans lot qui le cite, la cellule est vide.

**Compteurs.** Au-dessus du tableau, un compteur par état, calculés sur tous les chantiers et indépendants des filtres. Cliquer un compteur filtre le tableau sur lui ; le recliquer retire le filtre. Un compteur à zéro est montré et ne se clique pas.

**Tri et filtres du tableau des chantiers.** Chaque colonne se trie par son en-tête (croissant, décroissant, ordre par défaut) ; les identifiants, les lots et les suites se trient par numéro (F2 avant F10), l'état dans l'ordre des groupes ci-dessus, l'avancement dans l'ordre des étapes puis des tranches. Des listes filtrent par état, EPIC et type ; un champ cherche des mots dans l'identifiant, le titre, l'EPIC, les causes et la branche. Les filtres se cumulent.
- Par défaut, les chantiers clos sont masqués, sauf ceux qui attendent leur livraison. Un filtre d'état ou une recherche les prend en compte ; un bouton les montre tous.
- Le nombre de lignes montrées sur le total est affiché ; un bouton remet l'affichage par défaut. Aucun résultat : une ligne le dit.

**Tableau des suites ouvertes.** Il remplace la liste à puces. Colonnes : Suite (`TEC-1/F2`), Chantier d'origine, EPIC de ce chantier, Texte, État (ouverte ; ou en cours, avec les chantiers qui la traitent et leurs branches), Close le (date de clôture de l'origine). Même tri, filtres par chantier d'origine, EPIC et état, et recherche de mots dans la référence et le texte.

**Recherche de mots.** Même règle que l'AC-11 d'EPIC-73 : une ligne est retenue quand un de ses mots commence par chacun des mots tapés, sans tenir compte de la casse ni des accents. Tout caractère autre qu'une lettre ou un chiffre sépare deux mots, dans le texte comme dans la recherche : « 143 » et « FEAT-143 » trouvent FEAT-143, « ensemble » trouve « d'ensemble » (SD9). FEAT-92 reprendra ces fonctions.

**Liens et popup.** Tout identifiant de chantier présent dans le modèle, où qu'il soit dans la page (colonnes EPIC et Causes, textes des suites, incohérences, historique, liste des relations), est un lien vers sa ligne.
- Suivre un lien aboutit toujours : si la ligne est masquée, les filtres et la recherche de son tableau sont remis à zéro et, si c'est un chantier clos, tous les clos sont montrés (SD11) ; puis la ligne est amenée à l'écran et surlignée brièvement.
- Une référence de suite (`TEC-1/F2`) mène à la ligne de la suite si elle est dans le tableau, sinon à celle de son chantier d'origine.
- La colonne Identifiant n'a pas de lien. Un identifiant absent du modèle, ou pris dans un nom de branche ou de fichier, reste du texte.
- Au survol ou au focus d'un identifiant (colonne Identifiant comprise), une popup donne : identifiant, titre, EPIC et lot, état et avancement, causes, relations dans les deux sens (dépend de, attendu par, a pour origine, à l'origine de, remplace, remplacé par). Elle est informative, sans lien ni bouton, et se ferme par Échap, à la perte du survol ou du focus.

**Langage naturel.** Il ne passe pas par la page : `/atelier:follow-ups` filtre déjà les suites selon une demande. Sa consigne, limitée aux mots présents dans le texte, s'élargit au sens de la demande. EPIC-73 (§5) écarte la recherche sémantique de la page : cette consigne n'y change rien.

Sans JavaScript, la page montre tous les chantiers et toutes les suites dans l'ordre par défaut, avec les compteurs, les couleurs et les liens, sans commande de tri ni de filtre utilisable : la barre de filtres est masquée, et les boutons des en-têtes sont désactivés, d'aspect texte, jusqu'à ce que le script les active.

Hors périmètre :
- le graphe des relations : FEAT-117 le refait, ce chantier n'y touche pas (ni lien ni popup sur ses nœuds) ;
- toute action depuis la page (signer, fermer une suite) : EPIC-73 §5 ;
- la mémorisation des filtres d'une ouverture à l'autre, et l'export du tableau ;
- tri et filtres des incohérences et de l'historique ;
- le tri du stock de suites ouvertes lui-même (en fermer, en écarter) ;
- la récupération du remote avant l'écriture de la page : déjà livrée par FIX-142.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- **Modèle** (`lib/overview.mjs`, `types/overview.d.ts`) : trois clés ajoutées à chaque chantier, `state` (code : `draft`, `ready`, `blocked`, `signed`, `in-progress`, `done`, `delivered`, `abandoned`), `lot` (ordre, ou `null`) et `causes` (même forme que `BlockingCause`, vide sans cause, EPIC compris). La section `ready` (EPIC exclus) gagne `drafts` et le sens de `ready`, `blocked` et `wip` change : `schemaVersion` passe de 2 à 3 (ADR 0024). Annonce dans `site/reference/mises-a-jour.md`, version mineure au moins. La règle de l'état vit dans `lib/`, pas dans la page (ADR 0026).
- **Travail commencé** : la règle existe déjà pour les types à plan obligatoire (`needsPlan`, `lib/next-step.mjs`, étape `plan` dans `lib/list.mjs`) ; la réutiliser, sans recopier la liste des types, pour que FEAT-147 n'ait rien à changer ici. Cas réels qui resteront « En cours » jusqu'à FEAT-147 : TEC-70 et FIX-138.
- **Lot** : l'index des chantiers porte déjà les lots de chaque plan, sur toutes les branches (`lots`, `lib/work-item-facts.mjs`) ; le choix de la branche du plan d'un EPIC existe aussi (`epicPlanRefs`, `lib/problems-epic-plans.mjs`). Un EPIC clos lit son plan dans la branche de référence. Aucun appel à git de plus. Cas réel : FEAT-117 n'est inscrit au lot 9 que sur sa propre branche.
- **JavaScript de page** (ADR 0034) : un module de `lib/` sans import pour le tri, le filtre et la recherche, embarqué fonction par fonction. Aucune règle de la CLI n'y est recopiée (SD10) : les rangs de tri sont calculés à la génération et posés en attributs `data-`, la page ne compare que des nombres ou du texte ; `normalize` (`lib/common.mjs`) passe dans le module embarqué, d'où la CLI l'importe. L'ADR exige que chaque module embarqué soit testé sans import, ce que le test actuel ne fait que pour `overview-script.mjs` : ce chantier traite la suite FEAT-89/F2.
- **Liens dans le texte** : un seul utilitaire, appliqué au texte déjà échappé ; types reconnus par `WORK_ITEM_TYPES`. La popup lit titre, EPIC, lot, état, avancement et causes dans la ligne du chantier, et les relations dans le modèle embarqué ; elle est remplie par `textContent` seulement.
- `lib/overview-page.mjs` a 297 lignes, ses textes étant dans `lib/overview-page-texts.mjs` : sortir le tableau des chantiers et celui des suites dans leurs modules (limite de 400).
- **Chantiers voisins** qui touchent les mêmes fichiers : FEAT-117 (signé, graphe), FEAT-92 (brouillon). FEAT-147 (brouillon), livré après celui-ci, change `needsPlan`. Aucune dépendance ; conflits de fusion probables dans `overview-page.mjs` et `overview.d.ts`.
- Tests existants de la page à adapter : tableaux « Ouverts » et « Clos », « Prêts » et « Bloqués », liste des suites.
- Documentation (SD7) : `site/reference/commandes.md`, `configuration.md` (`wipLimit`, `staleDays`), `glossaire.md`, `limites.md` (conception en cours ou plan pas poussé) et `mises-a-jour.md` (modèle en version 3, et JSON de `atelier list --ready`, qui n'a pas de version) ; skills `overview`, `list` et `follow-ups`.
- Découpage pressenti : 1. état, lot et causes dans le modèle, `atelier list --ready` aligné, tableau unique ; 2. compteurs, tri, filtres, recherche ; 3. tableau des suites et consigne de `follow-ups` ; 4. liens et popup.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un brouillon, un FEAT signé sans plan ni dépendance, un FEAT signé sans plan dont une dépendance n'est pas livrée, un FEAT signé avec un plan, un EPIC signé avec un plan mais sans enfant et un autre avec un enfant, un chantier `done` sur sa seule branche, un autre `done` dans la branche de référence, un EPIC signé dans l'arbre courant mais `done` dans la branche de référence, et un abandonné, quand `atelier overview --json` est lancée, alors leurs `state` sont, dans cet ordre, `draft`, `ready`, `blocked`, `in-progress`, `ready`, `in-progress`, `done`, `delivered`, `delivered`, `abandoned`.
- [ ] AC-2 : Étant donné un chantier `done` dans un projet suivi par un compagnon, ou dans un projet dont la branche de référence est introuvable, quand le modèle est calculé, alors son `state` est `done`, jamais `delivered` ; sans branche de référence, un chantier signé et pas commencé dont la branche de base est inconnue est `signed`, ni `ready` ni `blocked` ; l'enfant d'un EPIC à branche d'intégration, dont la base est connue, reste `ready` ou `blocked`.
- [ ] AC-3 : Étant donné un enfant inscrit au lot 9 du plan de son EPIC sur sa seule branche, un autre inscrit au lot 2 dans la branche de référence seulement, un enfant qu'aucun lot ne cite et un chantier sans parent, quand le modèle est calculé, alors leurs `lot` sont l'ordre 9, l'ordre 2, `null` et `null`, et le nombre d'appels à git ne dépend pas du nombre de chantiers.
- [ ] AC-4 : Étant donné un modèle avec des chantiers de chaque état, quand la page est générée, alors un seul tableau montre chaque chantier une seule fois, avec les colonnes et dans l'ordre par défaut du §2, et les anciens tableaux n'y sont plus.
- [ ] AC-5 : Étant donné un brouillon, un FEAT signé sans plan et un EPIC signé sans enfant, qui ont chacun une dépendance pas livrée, quand la page est générée, alors le premier est « Brouillon », les deux autres « Bloqué », et tous trois montrent leurs causes ; les « Travaux en cours (hors EPIC) », leur limite et les avertissements sont montrés au-dessus du tableau ; l'avancement n'est rempli que pour les chantiers en cours, et pour un chantier illisible, qui y porte sa mention ; signé et sans plan, ce dernier est « Signé ».
- [ ] AC-6 : Étant donné la page générée, quand on la lit sans les couleurs, alors l'état de chaque ligne est écrit ; et chaque état a sa classe de couleur.
- [ ] AC-7 : Étant donné un modèle, quand la page est générée, alors chaque état a un compteur égal au nombre de chantiers concernés, zéro compris, que les filtres ne changent pas.
- [ ] AC-8 : Étant donné des lignes avec FEAT-9, FEAT-86 et TEC-10, et des lots 2, 10 et vide, quand on trie par Identifiant puis par Lot, alors l'ordre est celui des numéros (FEAT-9, TEC-10, FEAT-86 ; 2, 10, vide), le tri inverse garde les vides à la fin, et un troisième clic rend l'ordre par défaut.
- [ ] AC-9 : Étant donné des filtres d'état, d'EPIC et de type et une recherche, quand ils sont actifs ensemble, alors seules les lignes qui les satisfont tous sont montrées, avec leur nombre sur le total ; sans aucune ligne, un texte le dit ; la remise à zéro rend l'affichage par défaut.
- [ ] AC-10 : Étant donné la page ouverte sans filtre, quand on la lit, alors les chantiers livrés, abandonnés et clos sans livraison en attente sont masqués, et ceux qui attendent leur livraison sont montrés ; filtrer sur « Livré » ou chercher un mot du titre d'un chantier livré le montre.
- [ ] AC-11 : Étant donné la recherche « revue shell », quand elle s'applique, alors est retenue une ligne qui contient « Shells » et « revues », et pas une ligne qui ne contient que « PowerShell » et « revue » ; « reference » trouve « référence » ; « 143 » et « FEAT-143 » trouvent FEAT-143 ; « ensemble » trouve « d'ensemble ».
- [ ] AC-12 : Étant donné des suites ouvertes et en cours, quand la page est générée, alors un tableau montre chacune une seule fois avec les colonnes du §2, les chantiers qui traitent une suite en cours étant nommés avec leurs branches ; il se filtre par chantier d'origine, EPIC, état et mots, et se trie, comme celui des chantiers. Sans suite, ou sans branche de référence, la page le dit comme aujourd'hui.
- [ ] AC-13 : Étant donné un texte de suite, d'incohérence ou d'historique qui cite `FEAT-86`, `FEAT-999` (absent du modèle), `feat/FEAT-86-slug` et `TEC-1/F2`, quand la page est générée, alors `FEAT-86` est un lien vers sa ligne, `FEAT-999` et le nom de branche restent du texte, et `TEC-1/F2` mène à la ligne de la suite, ou à celle de TEC-1 quand la suite n'est pas dans le tableau ; chaque lien de la page a une cible qui existe.
- [ ] AC-14 : Étant donné un lien vers un chantier ou une suite dont la ligne est masquée, par défaut ou par un filtre, quand on le suit, alors les filtres de son tableau sont remis à zéro, les clos sont montrés si la cible est close, et sa ligne est amenée à l'écran et surlignée (la remise à zéro est testée ; le défilement et le surlignage sont vérifiés dans un navigateur à la revue).
- [ ] AC-15 : Étant donné un identifiant survolé ou qui reçoit le focus, quand la popup s'ouvre, alors elle montre les informations du §2, relations inverses comprises, et Échap la ferme (le contenu est testé ; l'ouverture et la fermeture sont vérifiées dans un navigateur à la revue, à la souris et au clavier).
- [ ] AC-16 : Étant donné un titre, une branche ou un texte de suite qui contient `</script>`, `"`, `&` ou `<img onerror=…>`, quand la page est générée puis la popup remplie, alors ce texte est montré tel quel et rien n'est interprété, y compris quand il contient un identifiant transformé en lien.
- [ ] AC-17 : Étant donné la page générée, quand on la lit sans exécuter le JavaScript, alors toutes les lignes, les compteurs et les liens y sont, la barre de filtres est masquée et les boutons de tri des en-têtes sont désactivés.
- [ ] AC-18 : Étant donné les modules embarqués dans la page, quand la suite de tests tourne, alors elle vérifie que chacun n'a aucun import et que chacune de ses fonctions exportées s'exécute seule (suite FEAT-89/F2).
- [ ] AC-19 : Étant donné la demande « les suites qui parlent de lenteur des tests » à `/atelier:follow-ups`, quand une suite parle de durée d'exécution sans employer « lenteur », alors la skill la retient (vérifié par un essai sur ce dépôt à la revue).
- [ ] AC-20 : Étant donné un FEAT signé sans plan ni dépendance, en projet comme en compagnon, quand son `plan.md` est commité, alors son `state` passe de `ready` à `in-progress`.
- [ ] AC-21 : Étant donné des chantiers de chaque état, quand `atelier list --ready` est lancée, en texte et en JSON, alors les prêts, les bloqués et le compte des travaux en cours sont ceux de `state` dans la page (EPIC exclus), et les brouillons sont dans leur propre groupe avec leurs causes.
- [ ] AC-22 : Étant donné la page générée, quand on lit son HTML, alors chaque en-tête de tri est un bouton dans une cellule qui porte `aria-sort`, chaque filtre a une étiquette, le nombre de résultats est dans une zone `aria-live`, et chaque identifiant de la colonne Identifiant reçoit le focus et est relié à la popup par `aria-describedby` ; le contraste AA des couleurs d'état est calculé une fois et noté au bilan.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; toute donnée passe par l'utilitaire d'échappement unique, avant la pose des liens, et la popup n'emploie que `textContent` (AC-16)
- Performance : tri, filtre et recherche sans délai perceptible sur 150 chantiers et 160 suites, vérifié dans un navigateur à la revue ; aucun appel git par chantier ; durée de génération et poids de la page avant et après relevés au bilan
- Accessibilité : état jamais porté par la seule couleur, contraste AA ; en-têtes de tri en boutons avec `aria-sort`, filtres étiquetés, nombre de résultats annoncé (`aria-live`), popup ouverte au focus et reliée par `aria-describedby`
- Données personnelles : N/A, aucune donnée de plus que le modèle actuel
- Compatibilité : navigateurs à jour, sans dépendance ni réseau ; identifiants d'éléments préfixés par `atelier-` ; `schemaVersion` à 3

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire (`helpers-overview-page.mjs`) pour la page ; dépôts git de test pour l'état et le lot. Essai et mesures sur ce dépôt, après `git fetch --all`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-26 : supervision `light` → `minimal`, à la demande de l'utilisateur ; `schemaVersion` passe à 3 et non à 2, et précisions relevées à la conception, parce que FEAT-62, FIX-142 et FEAT-82 sont arrivés sur `main` après la signature.
  - `schemaVersion` : FEAT-62 l'a déjà porté à 2 (§3, §6).
  - Chantier illisible (étape ajoutée par FEAT-62) : état et avancement précisés (§2, AC-5).
  - En-têtes de tri sans JavaScript : boutons présents mais désactivés, pour accorder AC-17 et AC-22 (§2, AC-17).
  - Popup : contenu lu dans la ligne du chantier et relations dans le modèle embarqué, pour ne pas recopier en JavaScript les phrases de la CLI (§3).
  - Points techniques mis à jour : FIX-142 livré, lots déjà lus dans l'index, taille de `overview-page.mjs`, template de spec inchangé (§2, §3).
- 2026-12-27 : `started_at` abandonné, un chantier est commencé quand son plan existe, parce que FEAT-147 rendra le plan obligatoire pour tous les types : le plan suffit alors à dire qu'un chantier est pris, sans champ, commande ni commit de plus.
  - §2 et §3 : ni champ `started_at`, ni commande qui l'écrit, ni appel dans `plan`, `write-tests` et `build` ; l'ADR 0067 n'a plus d'objet.
  - AC-20 et AC-23 supprimés, sans renuméroter ; AC-1 et AC-5 : « sans plan » remplace « sans trace de travail » ; AC-21 : plus de FIX prêt.
  - Reporté à FEAT-147, sans rien changer à la page : un FIX, TEC ou SPIKE signé sans plan est jugé prêt ou bloqué. D'ici là, il reste « En cours » dès sa signature, comme aujourd'hui.
- 2026-12-27 : nouvel AC-20, le passage de « Prêt » à « En cours » par le plan, en projet comme en compagnon, parce que l'amendement précédent a retiré avec `started_at` le seul critère qui vérifiait « commencé » en compagnon, et que `atelier check-plan` lit encore l'identifiant AC-20 en tête d'une de ses lignes.
- 2026-12-27 : tests rouverts (gel quitté : 0433348116b8a3ce7ccd7f439a1c8f1be3854839) (Claude) : U3, clés state, lot et causes attendues par AC-1 et AC-3 dans WORK_ITEM_KEYS
- 2026-12-27 : AC-2 limité aux chantiers dont la branche de base est inconnue, parce que sa lettre contredisait le §2 et AC-21 pour l'enfant d'un EPIC à branche d'intégration.
- 2026-12-27 : tests regelés : 3980b54
- 2026-12-27 : tests rouverts (gel quitté : 9521d582db0b025ac96eea0514eb46187dd4c659) (Claude) : U4, tests de la page qui décrivent les anciens tableaux, remplacés par AC-4
- 2026-12-27 : tests regelés : 5f8455d
- 2026-12-27 : tests rouverts (gel quitté : b8e514784e529ce9f3d52d9023dffe1bd06f44bf) (Claude) : U11, tests de la page qui décrivent la liste à puces des suites, remplacée par le tableau d'AC-12
- 2026-12-27 : tests regelés : 3f2ba75
- 2026-12-27 : tests rouverts (gel quitté : b1587fb67e57d0f22004f7fdd58d7d17677d8de0) (Claude) : U14, utilitaire visibleText des tests de la page, qui sépare un lien de sa ponctuation (prévu au plan pour la tranche 7)
- 2026-12-27 : tests regelés : 4dd6e26
- 2026-12-27 : tests rouverts (gel quitté : 4dd6e26) (Claude) : U15, un test figé ouvre la page sur l'ancre #FEAT-32, que la spec (§6) interdit : identifiants d'éléments préfixés par atelier-
- 2026-12-27 : tests regelés : 6f73d78
- 2026-12-27 : tests rouverts (gel quitté : da079a2c1b9d8789a7e4e2774e0aa4d8386fe41a) (Claude) : RD9, le document de test offre des API que ni le script de la page ni les tests n'utilisent
- 2026-12-27 : tests regelés : b097edf
- 2026-12-27 : tests rouverts (gel quitté : b097edf) (Claude) : OD6, trois règles de la popup (AC-15) sans test
- 2026-12-27 : tests regelés : a1b16c5
- 2027-01-01 : `tdd: yes` et `supervision: minimal` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
