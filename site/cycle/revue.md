# 6. Revue

Objectif : faire relire chaque tranche, puis le chantier, par un regard indépendant, traiter chaque point, et enregistrer quel commit a été relu.

## Avec atelier

```text
/atelier:review
```

## Revue de tranche, revue du chantier

La revue se fait par tranche, juste après son implémentation : un diff de la taille d’une tranche se relit vraiment, et un défaut de la tranche 1 est vu avant que la tranche 2 ne s’appuie dessus.

| Revue | Moment | Diff relu | Mandat |
|---|---|---|---|
| **De tranche** | Après chaque tranche | Depuis le début de la tranche (`slice_base`), depuis la base du chantier pour la tranche 1 | Ligne à ligne, les huit dimensions ci-dessous |
| **Du chantier** | Après la dernière tranche | Tout le chantier, depuis sa base | Transversal : chaque AC couvert par un test qui passe, ou par le moyen hors test que la spec nomme (ou par une [preuve ponctuelle](#tests-de-chantier-et-preuves-ponctuelles) retirée et tracée), cohérence entre tranches, restes de tranches précédentes, écarts entre spec, plan, décisions et code |

Un chantier à une seule tranche a une seule revue, sur tout le diff, ligne à ligne : il n’y a pas de revue du chantier.

La revue d’une tranche suit le niveau de [supervision](../fondations/supervision) de cette tranche ; la revue du chantier, le plus strict des niveaux du plan, et l’utilisateur la valide toujours. Un `SPIKE` suit le même cycle : sa revue vérifie que le code exploré soutient la réponse donnée, avant qu’il soit [retiré](./cloture#cloture-d-un-spike).

La [base du chantier](../fondations/chantier#la-base-d-un-chantier) est celle que donne `atelier base --json` : pour l’enfant d’un [EPIC à branche d’intégration](../fondations/types#epic-a-branche-d-integration), la branche d’intégration de l’EPIC. Fusionner la base dans un chantier déjà revu ne compte que par ses résolutions de conflits sur du code.

### Revue d’ensemble d’un EPIC à branche d’intégration

Un EPIC sans l’option n’a pas de revue. Un EPIC à branche d’intégration en a une, obligatoire avant sa clôture : la **revue d’ensemble**, sur tout le diff de la branche d’intégration depuis la base de l’EPIC. Chaque enfant a été revu seul, contre une base qui bougeait ; la revue d’ensemble relit l’assemblage : cohérence entre lots, atteinte des critères globaux, résolutions de conflits des fusions de cette base. Elle ne refait pas la revue ligne à ligne de chaque enfant. Un point bloquant se corrige par un **enfant correctif** (`FIX` ou `REF` rattaché à l’EPIC) fusionné dans la branche d’intégration, puis une nouvelle revue d’ensemble ; jamais par du code écrit sur la branche de l’EPIC.

## 1. Contrôles

- La spec est signée.
- Tous les contrôles sont verts (`atelier checks`).
- En TDD, les tests sont figés et aucun n’a changé depuis leur gel (`atelier tests-changed`).
- Le travail est commité : la revue porte sur un commit, pas sur un état de travail.
- Les sujets des commits du chantier suivent la convention de commit du projet (`atelier check-commits`, voir les [conventions déclarées](../reference/configuration#conventions-de-branche-et-de-commit)). Seul le dernier commit, s’il n’est pas poussé, se corrige (`git commit --amend`) : les autres ne se réécrivent jamais, puisque le gel, les tranches et la revue reposent sur eux. Chacun devient un point de revue qui cite ses hashs courts, consigné `exception acceptée` si l’utilisateur (en `minimal`, l’IA) l’accepte ; la revue et la clôture l’écartent ensuite.

## 2. Relecture indépendante

Le sous-agent `reviewer` relit le diff sans avoir participé à l’écriture du code. Il ne modifie rien. Il reçoit la liste des ADR en vigueur et ouvre ceux qui touchent au diff, ainsi que le dossier des [fichiers de référence](../projet/pret-pour-ia#les-fichiers-de-reference). Il vérifie :

| Dimension | Exemples |
|---|---|
| Conformité à la spec | Chaque AC couvert par un test qui passe, ou par le moyen hors test que la spec nomme (ou par une preuve ponctuelle retirée et tracée) ; pas de hors périmètre |
| Sécurité | Autorisation vérifiée côté serveur, entrées validées, aucun secret |
| Performance | Requêtes en boucle, lectures excessives, abonnements non nettoyés |
| Accessibilité | Clavier, ARIA, contraste, textes localisés |
| Maintenabilité | [Clarté du code](#clarte-du-code), conventions, duplication, code mort, sur-ingénierie, code réécrivable en plus court, test redondant, taille et rangement des fichiers (voir ci-dessous) |
| Évolutivité | Frontières entre couches, couplages, choix difficiles à défaire, contradiction avec un ADR en vigueur (bloquante), décision de portée projet non marquée (à discuter) |
| Pièges du code généré | API inventées, dépendances ajoutées, tests affaiblis |
| Livraison | Commits portant l’identifiant du chantier, aucun fichier hors périmètre |

Dans toute revue, une modification de `docs/code-references/` dans le diff est une décision, parce que l’utilisateur seul écrit ce dossier : il la confirme, ou elle est annulée. En supervision `minimal`, l’IA tranche, comme pour toute décision (voir les [limites](../reference/limites#les-fichiers-de-reference)).

Ses remarques sont classées bloquant / à discuter, avec `fichier:ligne`, et portent un identifiant stable : `RB1`, `RB2`… pour les bloquants, `RD1`, `RD2`… pour les points à discuter. La numérotation est continue sur tout le chantier, revues de tranche et du chantier confondues : un numéro n’est jamais réutilisé. Le relecteur ne compte pas lui-même : `/atelier:review` lui passe les AC à couvrir (`workItem.sliceCriteria` d’`atelier status --json`), les prochains numéros et les points à reprendre, ouverts et reportés (`atelier review-ids`). Pour un numéro attribué en cours de session (requalification, information devenue un point, relance d’un sous-agent), la skill redemande les numéros à la CLI, avec `--after` si des identifiants attribués ne sont pas encore écrits. On écrit alors « je corrige RB2, on écarte RD3 », et le bilan, la spec et les commits peuvent y renvoyer.

- Un point encore ouvert à la revue suivante garde son identifiant, marqué `(repris)` : `RB2 (repris). Push non vérifié`.
- Un point qui change de gravité prend un nouvel identifiant dans l’autre série et renvoie à l’ancien : `RB4 (ex-RD3)`. L’ancien est fermé par `requalifié (RB4)`.

### Classement des points

Le relecteur rend quatre listes : les bloquants (`RB`), puis les points à discuter, classés en corrections directes et décisions (`RD` toutes deux), et les informations, sans identifiant.

- **Correction directe** : une seule correction s’impose, et elle ne touche ni la spec, ni un test figé, ni une interface publique (ajouter un test, corriger un message, retirer du code mort…).
- **Décision** : un compromis, plusieurs options, une question de périmètre, un report, une exception. Dans le doute, c’est une décision ; une correction qui touche la spec, un test figé ou une interface publique en est toujours une.
- **Information** : une remarque sans rien à trancher. Elle n’a ni identifiant ni traitement, et n’entre jamais dans les tableaux de `review.md` : elle s’écrit en texte libre sous la revue. Si l’utilisateur veut la traiter, elle devient un point nouveau, avec son numéro.

L’agent peut relever une correction directe en décision (elle touche en fait la spec, ou admet plusieurs options), jamais abaisser une décision ni un bloquant. Ce classement dit qui tranche selon le [niveau de supervision](../fondations/supervision) : voir [Traiter chaque point](#_3-traiter-chaque-point). L’`overfit-checker` classe ses points de la même façon ([Implémentation](./implementation)).

#### Code supprimable

Une suppression n’a pas à justifier son intérêt, seulement à prouver qu’elle ne casse rien : le code est inatteignable (aucun appelant, usages dynamiques et externes compris), ou un test exerce son comportement et reste vert sans lui. Une réécriture plus courte et au moins aussi lisible demande la seconde preuve.

Pour le relecteur et l’`overfit-checker`, une remarque prouvée est une correction directe, sans échec à démontrer ; sans preuve, une information, même dans le doute. Un point de lisibilité (nom, commentaire, forme) n’est pas concerné : il se classe comme tout autre point. Les règles sur le hors périmètre, les interfaces publiques et la relance l’emportent, et l’interdiction précise d’un ADR reste bloquante. Un test redondant n’est jamais une correction directe : information, ou décision quand son retrait est recommandé. Si une suppression ou une réécriture demandée par un point met un test au rouge, le code est rétabli et le point devient une décision.

### Clarté du code

Le relecteur juge la clarté à la revue de chaque tranche, ou d’un chantier à tranche unique, avec ou sans TDD. La revue du chantier et la revue d’ensemble d’un EPIC ne la jugent pas : une correction faite pendant la revue du chantier n’a donc pas de jugement de clarté.

Pour chaque fonction ajoutée ou modifiée, le relecteur dit en une phrase ce qu’elle fait, à partir du code seul. S’il hésite, il cherche pourquoi : quand une des [règles de lisibilité](./implementation#les-regles-de-lisibilite) ou une référence l’explique, c’est un point ; sinon, une information.

- **Contenu d’un point** : la règle ou la référence en cause, et la réécriture proposée.
- **Portée** : ce que le diff ajoute ou dégrade. Un défaut antérieur est une information.
- **Classement** : jamais bloquant. Correction directe quand une seule réécriture raisonnable s’impose, décision sinon, sans échec à démontrer.
- **Retrait de code** : demander de retirer ou de fusionner un cas, une protection, un paramètre ou une valeur rendue suit la règle du [code supprimable](#code-supprimable) ; sans preuve, c’est une information. Découper ou renommer n’est pas une remarque de minimalisme.

Les règles sur le hors périmètre, les interfaces publiques, les tests figés et la [relance](#relance) l’emportent. Les références montrent un style, jamais une règle métier ni une API à exiger ; ni la clarté de ces copies, ni leur duplication avec le code dont elles sont tirées ne sont jugées. Sans `README.md` des références, le relecteur le signale en information, que `/atelier:review` relaie une fois à l’utilisateur.

### Tests de chantier et preuves ponctuelles

Le relecteur applique la règle des [tests du projet et des tests de chantier](./tests#tests-du-projet-et-tests-de-chantier) :

- **`RD`** : un test de chantier qui n’est ni un invariant positif ni une preuve nommée ; un retrait sans trace dans `decisions.md`, ou une trace non complétée après une correction qui touche ce que la preuve vérifiait ;
- **`RB`** : une preuve encore présente à la revue de la dernière tranche qui livre du code, ou à celle du chantier.

Il ne signale ni une preuve nommée présente dans une tranche antérieure, ni son retrait tracé, ni un AC que seule la preuve retirée couvrait quand `decisions.md` en porte la trace.

La correction d’une preuve encore présente est son [retrait](./implementation#retrait-d-une-preuve-ponctuelle). En `light` et `minimal`, il se fait sans question ; en `light`, la validation de la revue reste à l’utilisateur, comme pour tout bloquant. En `full`, l’accord est donné à la réouverture des tests, sans TDD à la validation du commit. Tant que le test est nommé preuve, ce point n’admet ni exception, ni report, ni requalification qui laisserait le test en place ; `écarté` ne vaut que pour un point non fondé (preuve déjà retirée, ou test qui n’est pas la preuve), sur décision de l’utilisateur (en `minimal`, de l’IA). Pour garder le test, l’utilisateur (en `minimal`, l’IA) le fait réécrire en invariant positif durable, ou ne le nomme plus preuve au plan ; sinon la [clôture](./cloture#preuves-ponctuelles-au-bilan) refuse.

### Taille et rangement

Pour chaque fichier de code ou de tests touché par le diff d’une tranche (ni Markdown, ni JSON, ni fichier binaire ou généré), le relecteur compare son nombre de lignes à la base de la tranche et à `HEAD`. Il ne les compte pas lui-même : `atelier review-measures --json --base <base>` les lui donne, avec le statut de chaque fichier. Un fichier renommé ou déplacé se compare à son ancien chemin ; un fichier créé compte 0 ligne à la base, un fichier supprimé 0 à `HEAD`. Il signale un point à discuter pour un fichier qui :

- passe de 400 lignes ou moins à plus de 400 ;
- grossit alors qu’il dépassait déjà 400 lignes, au lieu d’être scindé ;
- reçoit du code ou des tests d’un autre domaine que le sien, ou est un fichier propre au chantier, créé par le diff.

Un fichier scindé selon la règle de rangement ([tests](./tests#ranger-les-tests), [implémentation](./implementation#ranger-le-code)) ne déclenche aucune remarque, ni de taille, ni de test modifié : un test déplacé à l’identique n’est pas modifié, mais le relecteur vérifie que chacun l’est en entier (voir [Tests d’abord](./tests)). Sur un fichier fourre-tout qui existait déjà à la base (fichier unique, fichier par ticket ou par chantier), le relecteur ne signale que la taille, pas le mélange de domaines.

### Bilan de chaque point

Le relecteur cherche et signale tout ce qu’il trouve, petits problèmes compris : le bilan ne réduit pas la recherche, il outille la décision de l’utilisateur. Pour chaque point, bloquant ou à discuter, il donne, en plus de la correction proposée (un ajout n’est recommandé qu’avec l’exigence qu’il sert) :

- le **coût de la correction** : lignes de code et de tests, et tout nouveau concept à maintenir (option, champ, cas particulier, commande) ;
- le **coût de la non-correction** : le scénario concret dans l’usage réel du projet, et si l’échec est **silencieux** (rien ne le signale : revue validée à tort, donnée perdue ou fausse) ou **bruyant** (erreur claire, visible tout de suite) ;
- un **verdict** : corriger ou ne pas corriger, avec sa raison.

L’usage réel (qui utilise le projet, comment, dans quel environnement) se lit dans `CLAUDE.md` et le `README` : aucun réglage de plus. S’ils n’en disent rien, le relecteur le signale une fois.

Un bloquant est toujours à corriger : son bilan justifie sa gravité. Si le coût de la non-correction ne montre aucun échec réel dans l’usage du projet, le point est à discuter, pas bloquant.

Quand la correction pèse nettement plus lourd que le problème, le relecteur propose aussi l’**option la moins chère** : documenter la limite, un message d’erreur clair, ou un chantier séparé. Pour un bloquant, cette option doit supprimer le problème (refuser un cas par une erreur claire plutôt que le prendre en charge, par exemple) : documenter ou reporter ne suffit pas.

En `full` et `light`, l’agent présente à l’utilisateur chaque point par son identifiant suivi d’un résumé du problème, puis la correction, les deux coûts, le verdict du relecteur et son propre avis : `RD1, la liste vide plante l’affichage : je propose…, ça coûte…, sinon…, avis : …`. Une décision ou un bloquant vient en plus avec les options, une recommandation et la conséquence de chacune. Corriger n’est pas le choix par défaut, à aucun niveau : l’utilisateur tranche avec les deux coûts sous les yeux, sauf les corrections directes en supervision `light`, que l’agent fait sans demander à l’utilisateur et lui annonce en une ligne chacune, et le [retrait d’une preuve ponctuelle](#tests-de-chantier-et-preuves-ponctuelles). En `minimal`, l’IA tranche chaque point et annonce son traitement en une ligne. Les mêmes règles de présentation valent pour `spec-critic` à la [signature](./signature), où l’utilisateur tranche chaque point à tous les niveaux, et pour `overfit-checker` à l’[implémentation](./implementation), qui classe ses points comme le relecteur.

La revue de l’agent précède celle de l’utilisateur, elle ne la remplace pas. Voir [Relire du code généré](../agent/revue).

### Cas improbable

Quand le scénario d’un point n’arrive pas dans l’usage réel du projet, le relecteur en fait un point à discuter ordinaire, avec son identifiant et son bilan, au verdict « ne pas corriger » : il ne recommande ni code, ni test, ni chantier, car un besoin supposé ne justifie pas un ajout. L’utilisateur, ou l’IA en `minimal` hors spec et ADR, garde le choix. La recherche ne change pas, seul le verdict change. La règle vaut pour `reviewer`, `overfit-checker`, `spec-critic` et `test-reviewer`, qui classe ce point en décision.

Le point garde le verdict et la gravité que son bilan justifie quand :

- le cas touche la sécurité ou fait perdre des données ;
- il relève de ce qu’exigent la spec, un critère d’acceptation et ses cas limites, ou un ADR en vigueur ;
- il se juge sans scénario d’usage : clarté, code supprimable prouvé, preuve ponctuelle encore présente.

## 3. Traiter chaque point

Qui décide du traitement dépend du [niveau de supervision](../fondations/supervision) :

- **`full`** : l’utilisateur décide du traitement de chaque point ;
- **`light`** : l’agent fait les corrections directes sans demander à l’utilisateur (`corrigé` ou `test ajouté`) et les lui annonce ; les décisions et les bloquants reviennent à l’utilisateur, comme en `full`, et requalifier un bloquant aussi. Une correction directe qui se révèle autre chose en cours de route (elle touche la spec, un test figé, une interface publique, ou une autre correction s’impose) redevient une décision et revient à l’utilisateur ;
- **`minimal`** : l’IA tranche tous les points, décisions et bloquants compris, parmi les mêmes traitements. Un traitement qu’elle décide, autre que `corrigé`, `test ajouté` ou `requalifié (<ID>)`, porte `Claude` en tête de sa parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `sans objet (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude`), ou `reporté (Claude, pourquoi)`, sans aucune « tranche N » dans le motif, pour un report ailleurs. Quand elle tranche entre plusieurs options, même pour corriger, elle écrit aussi une entrée `(Claude)` dans `decisions.md`.

À tous les niveaux, une correction qui demande d’amender la spec arrête l’agent, qui sollicite l’utilisateur avec options, recommandation et conséquence. En `full` et `light`, de même pour modifier ou retirer une assertion figée ; en `minimal`, l’IA en décide et le dossier de décisions le montre. Ajouter un test, ou le reformuler sans changer ses assertions, n’est pas soumis à l’utilisateur en `light` et `minimal`. En `full` et `light`, seule exception à l’arrêt sur une assertion figée : le retrait d’une preuve ponctuelle nommée au plan, dans la tranche qui la retire ou sur un point `RB`.

Les traitements possibles :

| Le point révèle… | Traitement (mot-clé dans `review.md`) |
|---|---|
| Une erreur dans le code | **corrigé** (commit), comme une tranche (`/atelier:build`) |
| Un test manquant ou faux | **test ajouté** : `/atelier:write-tests`, qui en TDD rouvre les tests figés, raison à l’appui |
| Une spec fausse ou incomplète | **spec amendée** : [amendement](./amendement) (`/atelier:amend`) |
| Un écart que l’utilisateur assume, ou un point qu’il choisit de ne pas corriger après son bilan | **exception acceptée**, explicitement par l’utilisateur (en `minimal`, par l’IA), avec sa raison (le verdict, le cas échéant) |
| Rien de fondé | **écarté**, avec la raison |
| Un sujet pour plus tard, ou un chantier séparé | **reporté** : vers un autre chantier, la section « Suites » du bilan (une suite `Fn`, citable `FIX-22/F1`), ou une tranche suivante (`reporté (tranche N)`), où il devra être repris et traité |
| Une gravité mal évaluée | **requalifié** (`requalifié (RB4)`), repris sous son nouvel identifiant |
| Un point devenu caduc | **sans objet** |

Les points reportés à reprendre sont donnés par `atelier review-ids` (`postponed`) : pendant une revue de tranche, ceux qui visent la tranche en cours ou une tranche passée ; pendant la revue du chantier, celle d’un chantier à tranche unique ou la revue d’ensemble d’un EPIC, tous les reports à une tranche, puisqu’aucune revue de tranche ne suivra. Un traitement `reporté` qui nomme une tranche compte comme un report à cette tranche, même s’il cite aussi un autre chantier.

Une limite documentée plutôt que corrigée se consigne `corrigé`, avec le commit de la documentation. `écarté` reste réservé au point non fondé.

La cellule « Traitement » commence par l’un de ces mots-clés (casse ignorée), suivi du détail libre. Vide, ou sans mot-clé (« À corriger au build »), elle laisse le point ouvert. Un commit qui traite un point le cite en tête de sa description : `fix(plugin): [TEC-15] RB2 refuse an empty treatment` avec la convention par défaut.

Après des corrections, on relance une revue. On continue jusqu’à ce que chaque point ait un traitement, les points à discuter compris.

`plan.md` décrit ce qui a été fait. Si une correction s’écarte du plan (fichier, approche, découpage), `plan.md` est mis à jour et la raison va dans `decisions.md`, tous deux commités par `atelier commit-docs` aussitôt après le commit de code qui s’écarte, jamais dans ce commit. Qui le décide : voir [l’écart au plan](./implementation#l-ecart-au-plan). Une entrée de `decisions.md` écrite sans l’accord de l’utilisateur porte le marqueur `(Claude)` : `## AAAA-MM-JJ (Claude) : …`.

### Relance

Les revues d’une même portée (même tranche, ou le chantier) sont numérotées : revue 1, revue 2… Une **relance** est une revue 2 ou suivante, faite après correction de points de la revue précédente. La revue de la tranche suivante et la revue du chantier sont des premiers passages, qui couvrent tout leur périmètre.

Sans règle, un relecteur relancé tire de nouvelles remarques à chaque passage, y compris sur du code qu’il avait déjà lu : les revues s’enchaînent sans converger. Une relance porte donc sur le diff des corrections : `/atelier:review` donne au reviewer le commit de la revue précédente, qui borne ce diff, et la liste des corrections faites depuis ; le reviewer :

- vérifie les corrections et signale leurs régressions ;
- retient, quelle que soit sa gravité, un point causé par une correction, même sur du code déjà relu (un appelant devenu faux, une vérification devenue inutile), en nommant la correction qui le cause ;
- ne retient un point sur du code inchangé, que la revue précédente pouvait déjà voir, que s’il est bloquant. Sinon, il le cite en une ligne parmi les informations, sans identifiant : une information n’entre pas dans les tableaux de `review.md` et n’exige aucun traitement. Si l’utilisateur veut la traiter, elle devient un point nouveau, avec son numéro ;
- ne remonte que des bloquants et des décisions : ses autres remarques sont des informations, ou des corrections de forme que l’agent fait sans nouvelle relance, contrôles au vert.

Un relecteur passe au plus `maxReviewPasses` fois d’affilée sur une même portée, `2` par défaut ([réglage du projet](../reference/configuration#claude-atelier-json)) : un premier passage, puis les relances. La limite vaut pour `reviewer`, `overfit-checker` et `spec-critic`. Les revues de la portée sont comptées par la CLI (`reviewCount` d’`atelier review-ids --json`), jamais par l’agent ; les passages d’`overfit-checker` et de `spec-critic`, par la commande qui les lance, depuis son début : la relancer remet le compte à zéro.

À la limite, l’agent ne relance pas de lui-même. En `full` et `light`, et à tous les niveaux pour une spec ou un ADR, il présente à l’utilisateur ce qui reste (points sans traitement, corrections de bloquants ou de décisions non relues), avec les options : un passage de plus, ou le traitement de ce qui reste sans relecture. En `minimal`, pour la revue et l’implémentation, l’IA traite ce qui reste sans nouveau passage et nomme, dans une entrée `(Claude)` de `decisions.md`, les points corrigés qui n’ont pas été relus. L’utilisateur peut demander un passage de plus à tout moment. Ne comptent pas dans la limite de la revue : la revue refaite parce que la revue enregistrée est devenue obsolète, et celle qui relit la [correction d’une entrée contestée](#dossier-de-decisions-en-minimal).

## 4. Consigner, valider, passer à la suite

Chaque revue est consignée dans `review.md`, dans le dossier du chantier : une section `## ` par revue, avec son numéro dans sa portée et cette portée (`## Revue 2 : tranche 1 : <date>` ; « chantier » pour la revue du chantier et pour un chantier à tranche unique, « ensemble » pour la revue d’ensemble d’un EPIC), la date, le commit revu (le `head` que donne `atelier status --json`, jamais une valeur que l’agent tire de git) (et, pour une [relance](#relance), la ligne `Corrections depuis la revue 1 :` qui cite les commits de correction), puis les tableaux `### Bloquant` et `### À discuter`, une ligne par point (`RB2. Intitulé`, ou `Aucun`) avec son traitement, et enfin la ligne `- Informations :`, une information par ligne (`Aucune` s’il n’y en a pas). Le relecteur lit les revues précédentes pour ne pas revenir sur ce qui est tranché. Cette section est la trace du passage du `reviewer` : `atelier set-reviewed` refuse sans section de la portée en cours, et refuse tout titre `## Revue …` à la portée absente ou mal formée ; les autres titres de niveau 2 sont ignorés.

Quand chaque point a un traitement, `atelier review-ids --json` dit qui valide la revue de la portée en cours (voir [Validation par l’IA](../fondations/supervision#validation-par-l-ia)) :

- **l’IA** (`ai`) : seulement en supervision `light` ou `minimal`, pour une revue de tranche dont aucun point n’attend. L’agent enregistre la revue sans question, puis annonce à l’utilisateur ce qui a été validé : la portée, le nombre de revues, les points corrigés et la raison ;
- **l’utilisateur** (`user`) : en `full` ; à tous les niveaux, pour la revue du chantier ou d’un chantier à tranche unique (y compris quand elle se refait parce que la revue enregistrée est devenue obsolète), ou quand un point attend alors qu’une revue de la portée est consignée (en `minimal`, l’IA le règle sans question, puis relance la commande) ; ou encore, sans revue de la portée, quand une section de `review.md` est illisible comme revue (l’agent la montre à l’utilisateur pour en corriger le titre ou la place, avant toute validation). L’agent présente à l’utilisateur le résultat, avec chaque point qui l’attend et sa raison, et lui demande explicitement de valider, avec les options (valider, ou reprendre un point nommé), la recommandation de l’agent et leur conséquence ;
- **personne** (vide) : aucune revue de la portée n’est consignée (et aucune section de `review.md` n’est illisible comme revue), le niveau en vigueur est absent ou illisible, ou la portée n’attend pas de revue (spec non signée, revue enregistrée et à jour). L’agent reprend la revue, ou s’arrête et donne la raison à l’utilisateur.

Sans validation de l’IA ni accord de l’utilisateur, rien n’est écrit : la tranche reste en cours. Après cette validation, la section de la dernière revue de la portée reçoit la ligne `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, à tous les niveaux, la raison étant celle que donne la CLI (`validationReason`), écrite dans la [langue du chantier](../reference/configuration#consigne-de-langue). Puis `atelier set-reviewed` :

- **tranche N avant la dernière** : passe à la tranche N+1. Le début de la nouvelle tranche (`slice_base`) est le commit revu ; elle prend le TDD et le niveau que le plan lui déclare (`slice_tdd`, `slice_supervision`) : en TDD, elle repart en phase « tests d’abord », sinon directement en implémentation ;
- **dernière tranche** : passe à la revue du chantier (`slice: work-item`), au niveau le plus strict du plan ;
- **revue du chantier**, chantier à tranche unique ou revue d’ensemble d’un EPIC : écrit le hash complet du commit revu (`reviewed_commit`), celui que la clôture vérifie.

Puis la spec et `review.md` sont commitées, avec le sujet qu’indique `set-reviewed`, construit selon la convention de commit (`docs(work-items): [<ID>] review <tranche>` par défaut). Dans un [compagnon](../projet/compagnon), `atelier set-reviewed` indique à la place `atelier commit-docs <ID> 'review <tranche>' <spec> <review.md>`, qui commite dans le compagnon, avec le sujet `docs(work-items)` quel que soit `commitFormat`, et le pousse. Il n’y a pas de commande « tranche suivante » : c’est la validation de la revue qui fait avancer.

La commande refuse sans spec signée ni plan accepté, avec du code ou une spec non commités, en TDD si les tests ne sont pas figés ou ont changé depuis leur gel, pour une « tranche vide » (rien n’a été commité hors du dossier du chantier depuis le début de la tranche ; en TDD, les tests ne comptent pas ; hors compagnon, deux écritures d’atelier dans le dossier d’un autre chantier ne comptent pas non plus : la fermeture d’une suite, c’est-à-dire le `report.md` du chantier nommé par un commit `close <ID>/Fn` ou par son annulation par `git revert`, et le `plan.md` de l’EPIC parent (`rel_parent`), quel que soit le commit ; exception, hors compagnon : une tranche que le plan déclare « Livrable : sans code » n’est pas vide dès qu’un document du dossier du chantier autre que `spec.md` et `review.md` a été commité depuis son début, dans un commit qui ne touche ni l’un ni l’autre), si le début de la tranche n’est plus un ancêtre de `HEAD` (après un rebase : c’est à l’utilisateur de corriger `slice_base`), pour une tranche en TDD sans trace du passage d’`overfit-checker` (voir [Implémentation](./implementation)), pour une revue devenue obsolète sans nouvelle section de la portée dont le commit revu est postérieur à l’ancien `reviewed_commit`, ou si `review.md` a un problème, notamment : aucune section de la portée en cours, un titre de revue mal formé, un point dont la dernière occurrence n’a pas de traitement, un identifiant présenté deux fois comme nouveau, un `RB` sous « À discuter » (ou l’inverse), une cellule « Point » mal formée (`B1.` au lieu de `RB1.`), une ligne `RB…` / `RD…` hors d’un tableau de points, une ligne au nombre de cellules différent de l’en-tête (un `|` non échappé en `\|`), un titre proche de `### Bloquant` dont les points ne seraient pas lus, un `(repris)`, un `(ex-…)` ou un `requalifié` sans renvoi. Elle refuse aussi d’avancer si le [plan est illisible](../reference/configuration#plan-illisible), ce qui comprend une conduite (TDD ou supervision) manquante ou invalide à n’importe quelle tranche.

### Dossier de décisions {#dossier-de-decisions-en-minimal}

À la revue du chantier, ou d’un chantier à tranche unique, l’utilisateur valide sur le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions) quand la CLI dit qu’il est à présenter (`toPresent` d’`atelier decisions --json`) : revue en `minimal`, ou, à tout niveau, décision attribuée à Claude ou entrée illisible. Une entrée seulement dépourvue du marqueur `(Claude)` est tenue pour une décision de l’utilisateur.

1. Tout ce que liste `waiting` est réglé, puis `review.md` et `decisions.md` commités, pour que chaque entrée ait un commit à citer.
2. L’agent lance `atelier decisions --json`. Un avertissement de clone superficiel (`warning`) signale un dossier tronqué : `git fetch --unshallow`, puis relance.
3. Quand le dossier est à présenter, l’agent lance `atelier decisions` et donne la sortie **en entier**, avertissement, défauts et dernière ligne compris, puis demande de valider, ou de contester une entrée nommée.

Une **entrée contestée** devient un nouveau point `RD7. Contestation de <référence> : <grief>` au tableau « À discuter » de la dernière revue du chantier (`Challenge to <référence> : <grief>` dans un chantier en anglais), la référence étant celle de l’entrée. Le point se traite selon la réponse de l’utilisateur : c’est sa décision, sans `Claude`. L’entrée d’origine reste au dossier, annotée « contestée, voir RD7 ». Une correction de code qui en découle est relue par une revue sur son diff, hors de la limite de passages. Le dossier est ensuite présenté de nouveau et la validation redemandée.

## Obsolescence de la revue

La [clôture](./cloture) vérifie que le code clôturé est celui qui a été relu. La revue devient obsolète, et il faut la refaire, après :

- un commit de code depuis le commit revu, tests compris ; une fusion de la base du chantier ne compte que par sa résolution, c’est-à-dire ce qui diffère de la fusion automatique sur un fichier de code (conflit résolu, retouche), pas par le code qu’elle apporte de cette base ; le code qu’apporte la fusion d’une autre branche, branche par défaut comprise quand elle n’est pas la base, compte comme celui du chantier ([version de git](../reference/limites#la-version-de-git)) ;
- une modification de `.claude/` : on ne doit pas pouvoir affaiblir les contrôles ou les hooks après la revue ;
- un amendement de la spec : le code a été relu contre une autre version ;
- un rebase, qui fait disparaître le commit revu de l’historique. Pour un EPIC à branche d’intégration, un rebase de la branche d’intégration ou un enfant fusionné par squash efface les commits revus des enfants : la clôture de l’EPIC le refuse en nommant l’enfant.

Exception pour un `SPIKE` dont la revue du chantier est enregistrée : un fichier ramené à son état de la base et commité ([retrait du code avant la clôture](./cloture#cloture-d-un-spike)) ne la rend pas obsolète, et un test figé ramené ainsi ne compte pas comme modifié ; toute autre modification compte.

Exception pour la [montée de version](./cloture#_5-montee-de-version) : avec une clé [`version`](../reference/configuration#montee-de-version) valide, un commit qui n’est pas une fusion, qui ne touche que des fichiers de `version.files` et qui ne fait qu’y remplacer un numéro de version par un autre, ligne pour ligne, ne rend pas la revue obsolète. Toute autre modification de ces fichiers compte comme du code. Cette exception ne vaut que pour la revue : la tranche vide, la garde TDD et l’étape suivante voient ce commit comme du code.

Les commits de documentation (chemins libres, dossier du chantier) ne la rendent pas obsolète : le bilan s’écrit après. `/atelier:status` indique si la revue est à jour, et sinon pourquoi.

Un changement par [`atelier set-tdd` ou `atelier set-supervision`](./debrayage#changer-la-conduite-en-cours-de-route) n’est pas un amendement : la revue reste à jour.
