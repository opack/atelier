# Décisions : FEAT-146 État « Livré » d'un chantier en mode compagnon

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-25 : en compagnon, la livraison vit dans la spec, à côté du statut
- Contexte : `done` ne dit pas si le client a fusionné le code.
- Écarté : la branche registre `atelier`, parce qu'elle sert à réserver des numéros (ADR 0055) et que l'état d'un chantier vit dans sa spec (ADR 0003).
- Écarté : une base SQLite, et tout stockage nouveau en mode projet.
- Conséquence : `pr_url` (une URL, pas un numéro de PR) et `delivered_at` dans l'en-tête ; une dépendance se lève toujours à `done`.
- Portée : projet, ADR 0068

## 2026-12-25 : une PR lue fusionnée s'affiche « Livré » sans demander, et ne s'écrit qu'avec un accord
- Contexte : la vue d'ensemble lit l'état de la PR à chaque ouverture.
- Écarté : écrire dans la spec sans demander.
- Portée : projet, ADR 0068

## 2026-12-25 : une PR fermée sans fusion laisse le chantier « Clos » et se signale
- Écarté : un champ et un état « non livré ».
- Conséquence : le signalement dure jusqu'à un autre lien ou une déclaration à la main.

## 2026-12-26 : un lien de PR manquant se signale, et la PR trouvée par la branche se suggère
- Contexte : la PR naît après la clôture, souvent dans une autre session ; un lien oublié rendrait la détection aveugle.
- Écarté : signaler seulement, parce que tout reposerait sur la mémoire de l'utilisateur.
- Écarté : enregistrer la PR trouvée sans validation, parce qu'une branche partagée peut porter celle d'un autre chantier.

## 2026-12-26 : FEAT-146 rejoint EPIC-14 par un lot 9
- Contexte : aucun lot du plan ne visait la livraison chez le client.

## 2026-12-27 : la PR se retrouve seule par la branche quand un seul chantier la déclare
- Contexte : donner ou valider un lien était un geste de plus qu'en projet, contre le « un seul mode » d'EPIC-14.
- Écarté : écrire `pr_url` aussi en projet, parce que ce serait un commit et une CI de plus par PR pour une information que la branche de référence donne déjà.
- Conséquence : remplace l'entrée du 2026-12-26 sur le lien manquant, qui ne vaut plus que pour une branche partagée ; `pr_url` et `/atelier:delivered` sont des secours.
- Portée : projet, ADR 0068

## 2026-12-27 : un chantier est livré dès sa première PR fusionnée
- Contexte : une PR complémentaire peut suivre la première, dans la foulée ou plus tard.
- Écarté : juger la PR la plus récente, parce qu'une complémentaire ouverte ramènerait le chantier à « Clos ».
- Conséquence : une complémentaire oubliée ne se voit pas, comme en projet ; un complément suivi passe par un nouveau chantier.
- Portée : projet, ADR 0068

## 2026-12-27 (Claude) : une PR fusionnée avant la création du chantier est ignorée
- Contexte : une branche longue (`dev`) déclarée par un seul chantier porte aussi d'anciennes PR, qui le feraient passer pour livré.

## 2026-12-27 : branche officielle de FEAT-146 : claude/serene-bardeen-3w9lt3 → feat/FEAT-146-etat-livre-compagnon
- Raison : La branche imposée par la session cloud ne suit pas la convention de nommage du projet ; bascule demandée par l’utilisateur
- Conséquence : claude/serene-bardeen-3w9lt3 existe encore avec son en-tête périmé ; feat/FEAT-146-etat-livre-compagnon fait foi.

## 2026-12-27 : la PR d'un chantier se retrouve par son commit revu, jamais par sa branche (SB1)
- Contexte : relecture de la spec. Une PR partie de la bonne branche peut avoir été fusionnée sans le code du chantier, qui passerait pour livré sans signal.
- Écarté : ignorer les PR fusionnées avant la clôture et celles d'un fork, parce que la règle de la branche partagée resterait nécessaire.
- Conséquence : remplace les entrées du 2026-12-26 sur le lien manquant et du 2026-12-27 sur la branche et sur la date de création ; plus de PR suggérée ni de validation du lien (SD1, SD9 sans objet).
- Portée : projet, ADR 0068

## 2026-12-27 : `delivered_at` est la date d'enregistrement, sans lire la PR (SD5)
- Écarté : la date de la fusion, parce que rien ne l'utilise et qu'elle coûte un appel réseau.

## 2026-12-27 : l'ADR 0068 est précisé avant son acceptation (AB1, AD1 à AD8)
- Contexte : relecture de l'ADR ; aucune règle ne change, ni la spec signée.
- Conséquence : le remplacement à la main du lien d'une PR fusionnée par celui d'une PR ouverte peut ramener un chantier pas enregistré à « Clos » (AD8) ; à écrire dans les limites du site.

## 2026-12-27 : ADR 0068 acceptée par Opack

## 2026-12-28 : les PR se cherchent par `gh pr list --search`
- Contexte : essai de l'utilisateur sous Windows avec le hash complet : une PR fusionnée et une PR fermée sans fusion sont retrouvées, avec leur état.
- Écarté : `gh api search/issues`, parce qu'il est limité à 30 appels par minute, demande de fournir le dépôt et ne rend pas l'état « fusionnée » directement.
- Conséquence : une PR fusionnée qui cite le hash complet d'un autre chantier pourrait compter à tort. Cas pas essayé et rare : une limite sur le site, pas de code. Sur ce dépôt, trois PR qui citent un hash court ne remontent pas à la recherche du hash complet.

## 2026-12-28 : `atelier record-pr` refuse un brouillon et un chantier abandonné
- Contexte : AC-7 ne parle que d'un chantier signé ou `done`.
- Écarté : accepter tous les statuts, parce qu'un brouillon n'a pas encore de code et que le lien d'un chantier abandonné n'est jamais lu.

## 2026-12-28 : la tranche des skills, des templates et du site se fait sans TDD
- Écarté : le TDD du chantier, parce que ces textes n'ont pas d'entrée et de sortie à vérifier ; la spec prévoit un essai à la revue.

## 2026-12-28 (Claude) : `atelier record-pr` accepte un chantier sans rien à livrer
- Contexte : AC-6 ne refuse un SPIKE ou un EPIC sans branche d'intégration que pour la commande de livraison.
- Écarté : les refuser aussi pour le lien, parce que la spec ne le demande pas et que le lien n'est alors jamais lu.

## 2026-12-28 (Claude) : un chantier introuvable reprend le message d'`atelier path`
- Écarté : un message propre aux deux commandes, parce que la cause est la même.
- Conséquence : pour un chantier présent sur une autre branche seulement, le message dit « bascule dessus pour l'ouvrir ».

## 2026-12-28 : la livraison se prouve par git seul, sans `gh` ni lien de PR
- Contexte : `gh` ne lit que GitHub, demande un outil connecté et ne répond pas dans une session cloud. Mesure sur ce dépôt : fusionner le commit revu n'ajoute rien pour 88 chantiers livrés sur 97, sans aucun faux « Livré ».
- Écarté : git d'abord et `gh` en complément, parce que la déclaration à la main règle les cas restants à moindre coût.
- Écarté : une commande réglable par projet, parce que chaque outil rend un format et des mots différents.
- Conséquence : la spec est amendée ; `pr_url` et `atelier record-pr`, codés dans la tranche 1 et jamais publiés, sont retirés. Remplace les entrées sur la recherche des PR, leur état et `atelier record-pr`.
- Portée : projet, ADR 0078

## 2026-12-28 : les fusions se simulent en un appel, avec git 2.39
- Contexte : l'ADR 0041 demande un nombre d'appels git indépendant du nombre de chantiers.
- Écarté : un processus par simulation avec git 2.38, parce qu'il faudrait remplacer l'ADR 0041 et que Windows lance les processus lentement.

## 2026-12-28 : seuls comptent les états postérieurs au départ du chantier
- Contexte : un chantier qui refait à l'identique un code annulé passerait pour livré avant sa fusion.
- Conséquence : essai de l'algorithme sur ce dépôt, documents et fichiers de version exclus : 89 chantiers prouvés sur 96, chaque preuve tombant sur leur propre commit de fusion. Le premier état candidat a suffi pour les 89 (96 simulations en 0,3 s, contre 35 s pour tous les états).
- Portée : projet, ADR 0078

## 2026-12-28 : plan refait en six tranches, retrait du lien de PR en tranche 2
- Contexte : la spec amendée supprime AC-7, que la tranche 1 couvrait.
- Écarté : une tranche à part pour le retrait, parce qu'elle n'aurait aucun test nouveau.
- Conséquence : l'utilisateur accepte la modification des assertions figées que liste `plan.md`.

## 2026-12-28 : l'ADR 0078 est précisé avant son acceptation (AB2, AD9 à AD14)
- Contexte : relecture de l'ADR ; la spec signée ne change pas.
- Conséquence : « postérieurs au départ du chantier » (spec) se lit « que le commit revu ne contient pas déjà » (AD9). Un clone superficiel, fréquent dans une session cloud, laisse les chantiers anciens « non vérifiables » : à écrire dans les limites du site, avec la branche partagée et la déclaration que rien ne vérifie (AD10 à AD12).

## 2026-12-28 : ADR 0078 acceptée par Opack

## 2026-12-28 : les tests ne parlent plus de `gh`, et ne dépendent pas de l'état d'un SPIKE signé
- Contexte : `gh` n'est plus dans la conception. Un SPIKE signé sans plan est `in-progress` aujourd'hui ; FEAT-147, qui rend le plan obligatoire pour tous les types, changera cet état.
- Écarté : attendre `in-progress` dans le test d'AC-1, parce qu'il casserait à la fusion de FEAT-147.
- Conséquence : assertion et faux `gh` retirés du test d'AC-5 ; le chantier « rien à livrer, pas clos » du test d'AC-1 est un SPIKE en brouillon.

## 2026-12-28 : atelier ne dépend que de git, jamais d'un hébergeur
- Contexte : l'utilisateur veut qu'atelier marche aussi avec GitLab et Bitbucket ; l'ADR 0078 ne pose la règle que pour la livraison.
- Écarté : une simple convention de `CLAUDE.md`, parce que c'est un principe d'architecture, avec ses options écartées et ses coûts ; `CLAUDE.md` y renverra en une ligne (tranche 6).
- Conséquence : texte précisé avant son acceptation (AD15 à AD20) : titre resserré, l'agent peut créer une PR à la demande de l'utilisateur.
- Portée : projet, ADR 0079

## 2026-12-28 : ADR 0079 acceptée par Opack

## 2026-12-28 : sans preuve cherchée, la livraison vaut `null` et le chantier reste « Clos »
- Contexte : c'est le cas de tout chantier à livrer jusqu'à la tranche 3, qui cherche les preuves.
- Écarté : `unverifiable`, parce que rien n'a été tenté et qu'aucune cause du contrat ne le dit.

## 2026-12-28 : les textes des cinq causes d'une livraison non vérifiable sont écrits dès la tranche 2
- Contexte : un test figé (`[FEAT-87 AC-5]`) exige un texte pour toute cause déclarée dans le contrat.
- Écarté : attendre la tranche 5, qui affiche ces causes, parce que ce test échouerait d'ici là.

## 2026-12-28 (Claude) : surapprentissage de la tranche 2
- Contexte : passage d'`overfit-checker`, sans bloquant ni décision ; un seul point, OD1.
- OD1 : test ajouté (Claude, l'attente de livraison en compagnon ne doit pas dépendre de la branche de référence du compagnon).

## 2026-12-29 : trois cas limites de la preuve, que la spec ne tranche pas
- Contexte : un chantier clos sans commit revu, ou dont le commit revu n'est pas un hash complet, est « non vérifiable : commit revu introuvable » ; un code sans histoire commune avec la branche de référence, dans un clone complet, est « non prouvé ».
- Écarté : ne pas les tester, parce que le code choisirait seul la réponse.
- Conséquence : aucun chantier ne reste « Clos » sans explication, et un nom de branche ne passe pas pour une preuve.

## 2026-12-29 : le délai dépassé en cours de route et l'échec de git sont testés
- Contexte : relecture des tests de la tranche 3 ; aucun test ne vérifiait que les preuves déjà rendues comptent à l'échéance, ni qu'un échec de git laisse la vue d'ensemble s'afficher.
- Écarté : provoquer un vrai appel lent, parce que le plan exclut toute attente réelle et que le test serait fragile sous Windows ; laisser ces deux règles à la seule revue.
- Conséquence : les tests fixent trois fonctions internes, `deliveryProofs`, `unverifiableWarnings` et `proofsFromSimulations`. L'échéance de 10 s, la limite passée à chaque appel et un échec de git en cours de simulation (à dire `git-failed`, pas `timeout`) se contrôlent à la revue.

## 2026-12-29 : la base commune se calcule sur un seul graphe lu dans git
- Contexte : `git merge-base` demanderait un appel par chantier, ce qu'interdit l'ADR 0041. Un seul `rev-list --parents` donne le graphe, et le code y cherche la base ; les bases dont une autre descend sont écartées, sinon une branche qui a fusionné `main` partirait de trop loin.
- Écarté : un appel par chantier.
- Conséquence : avec plusieurs bases possibles (historiques croisés), une seule est retenue.

## 2026-12-29 : les mots des causes n'ont qu'une source
- Contexte : la page (tranche 2) et la sortie d'erreur disent les mêmes cinq causes.
- Écarté : deux listes, qui divergeraient.
- Conséquence : `UNVERIFIABLE_CAUSES`, dans `lib/delivery.mjs`, lue par `overview-page-texts.mjs`.

## 2026-12-30 : surapprentissage de la tranche 3
- Contexte : passage d'`overfit-checker`, sans bloquant ; deux corrections directes, OD2 et OD3.
- OD2 : test ajouté (l'état présent de la branche de référence est toujours essayé, en dernier : un code livré après un renommage, un historique croisé ou une branche remise à jour restait « non prouvé »).
- OD3 : corrigé (l'historique se lit depuis le plus ancien départ utile, pas depuis le premier commit : 100 000 commits et 40 chantiers dépassaient l'échéance). Limite : un seul chantier très ancien et jamais enregistré recule cette borne pour tous.

## 2026-12-30 : un état sans histoire commune n'arrête plus les autres simulations (OD4)
- Contexte : `merge-tree --stdin` s'arrête en entier sur un état passé sans ancêtre commun avec le commit revu (clone superficiel, historique importé) ; des chantiers livrés étaient « échec de git ».
- Écarté : écarter ces états par le graphe, parce que c'est une règle de plus à maintenir ; documenter la limite, parce qu'un seul chantier masquerait toutes les livraisons.
- Conséquence : `--allow-unrelated-histories` est passé à la simulation. Un faux « Livré » reste possible, très improbable : l'état sans lien contient déjà tous les fichiers du chantier et il n'y manque qu'une suppression.
- OD4 : test ajouté.
- Second passage, après les corrections : aucun point.

## 2026-12-30 (Claude) : la mesure de fiabilité avec le vrai code confirme la règle
- Contexte : mesure demandée par le plan, sur les 102 chantiers clos à livrer de ce dépôt, dans un clone complet jetable, sans `docs/` (en compagnon, les documents du chantier ne sont pas dans le dépôt du client), commits revus récupérés par leur hash.
- Résultat : 89 livrés reconnus sur 100, en 2 à 3 s ; aucun faux « Livré » sur les 100 jugés juste avant leur fusion ; 2 sans commit revu exploitable (TEC-1, TEC-2).
- Conséquence : les 11 non reconnus ont un code fusionné différent du code revu (`CLAUDE.md`, numéro de version, site) : limite déjà écrite dans la spec, la déclaration à la main la couvre.

## 2026-12-30 : le plafond de huit demandes au remote est gardé, sa limite documentée
- Contexte : relecture des tests de la tranche 4 ; en protocole 2, git ne nomme qu'un commit introuvable par demande. À partir de huit commits disparus du remote, les huit demandes échouent et aucun commit n'est récupéré, même ceux qu'il a encore.
- Écarté : couper la demande en deux après un refus (règle plus complexe, résultat qui dépend de la répartition des introuvables) ; retirer le plafond (à chaque ouverture, autant de demandes que de commits perdus).
- Conséquence : limite à écrire sur le site en tranche 6. Déclarer livrés les chantiers au commit perdu les retire de la recherche.

## 2026-12-30 : un commit que le remote n'a pas jugé reste « commit revu introuvable »
- Contexte : la spec ne dit pas quelle cause donner quand le remote est injoignable ou que les huit demandes sont épuisées.
- Écarté : une cause de plus (« commit revu pas récupéré »), qui touche au contrat, aux textes et à la spec pour une nuance.
- Conséquence : l'échec du remote se lit à part, sur la sortie d'erreur.

## 2026-12-30 : le délai de la récupération se contrôle à la revue
- Contexte : aucun test ne vérifie qu'une récupération lente respecte l'échéance de 10 s.
- Écarté : un test avec un remote lent, fragile sous Windows et contraire au plan.
- Conséquence : à la revue de la tranche 4, contrôler que la récupération par hash entre dans l'échéance commune et ne reprend pas les 60 s de la récupération habituelle, qu'une coupure donne `timeout` et non `commit-not-found`, et que le tri des hash refusés ignore la casse.

## 2026-12-30 : les commits absents sont récupérés avant toute simulation
- Contexte : la récupération et la recherche des preuves partagent l'échéance de 10 s.
- Écarté : prouver d'abord les commits présents, puis récupérer et prouver le reste, ce qui lirait deux fois le graphe et l'historique.
- Conséquence : une récupération qui atteint l'échéance rend « délai dépassé » tous les chantiers pas encore jugés, même ceux dont le commit est présent.

## 2026-12-30 : un refus qui ne cite aucun commit demandé arrête les demandes
- Contexte : le libellé d'un refus varie selon l'hébergeur et la langue de git ; seul le hash cité est lu, casse ignorée.
- Écarté : réessayer sans savoir quel commit retirer, ce qui échouerait de la même façon.
- Conséquence : les commits de cette demande restent « commit revu introuvable ».

## 2026-12-30 : le coût d'une demande dans un clone superficiel est documenté (OD5)
- Contexte : passage d'`overfit-checker` sur la tranche 4, sans bloquant. Dans un clone superficiel, demander un commit revu antérieur à la limite du clone télécharge presque tout l'historique, pour une réponse « historique incomplet » ; au-delà de 10 s, tous les chantiers pas encore jugés sont « délai dépassé » et chaque ouverture recommence.
- Écarté : donner à la récupération une part de l'échéance (une règle de plus, peu de preuves sauvées dans un clone cloud neuf) ; ne rien demander dans un clone superficiel (perd les commits récents et contredit un test figé).
- Conséquence : limite et remèdes (`git fetch --unshallow`, enregistrer les livraisons) à écrire sur le site en tranche 6.
- OD5 : exception acceptée (par Opack : aucun faux « Livré », limite documentée).

## 2026-12-30 : deux limites de la récupération sont documentées, pas corrigées (RD4, RD5)
- Contexte : revue de la tranche 4. Une récupération coupée laisse un fichier temporaire dans le `.git` du client (RD4) ; dans un clone partiel, git demande lui-même les commits absents un par un, hors du plafond de huit (RD5).
- Écarté : supprimer ces fichiers (atelier effacerait dans le `.git` du client, au risque de viser une autre récupération) ; `GIT_NO_LAZY_FETCH` (sans usage connu, ignoré par certaines versions de git, pas essayé).
- Conséquence : une phrase chacune sur le site, en tranche 6. Depuis RD2, le fichier temporaire vaut aussi pour les petites récupérations.
- Second passage d'`overfit-checker`, après RD2 : aucun point. Sans l'option, 22 coupures sur 43 laissaient un commit incomplet ; avec elle, aucune sur 47.

## 2026-12-30 : deux renforts des tests de la tranche 5
- Contexte : relecture des tests ; la cause `toString` passait même lue dans le prototype, et chaque cas de livraison n'avait qu'un chantier.
- Écarté : ne rien changer (un nom de test trompeur ; un code qui ne nomme que le premier chantier de chaque cas passerait).
- Conséquence : une garde et un second chantier à enregistrer, sans test ni lancement de plus.

## 2026-12-30 : résultat de la livraison sous la pastille d'état (tranche 5)
- Contexte : écrit dans la pastille, « livraison non vérifiable : <cause> » l'étirait sur 4 à 7 lignes et gonflait chaque ligne du tableau.
- Décision : la pastille dit « Clos », le résultat se lit dessous en texte simple.
- Écarté : tout garder dans la pastille.
- Conséquence : FEAT-151 retravaille la même page. À la fusion du second des deux chantiers, garder pour la colonne « État » `html: stateHtml(item, e)` et le `centered: true` de FEAT-151 ; le test AC-9 de la page, qui clique sur « Montrer les clos », est à adapter si FEAT-151 a supprimé ce bouton ; `history-command`, `overview-command` et `overview-contract` ont aussi des conflits de tests. Les deux branches portent aussi `SCHEMA_VERSION = 4` avec des contenus différents, sans conflit git : le second fusionné passe à 5.

## 2026-12-30 : lignes de livraison de `--html` et `--open`
- Contexte : AC-14 demande de nommer chaque chantier avec son cas, sans en fixer la forme.
- Décision : une ligne par cas (à enregistrer, non prouvée, non vérifiable), sur le modèle des avertissements ; la cause reste sur la sortie d'erreur ; un seul affichage pour toutes les issues de l'ouverture (`openPage`).
- Écarté : une ligne par chantier ; répéter l'affichage dans chacune des issues ; séparer les deux familles de `TEXTS.causes`, sans besoin ici.
- Conséquence : les issues « commande absente » et « commande en échec » n'ont pas de test propre.

## 2026-12-30 : Claude propose d'enregistrer une livraison quand l'utilisateur l'affirme
- Contexte : une skill réservée à la frappe (`disable-model-invocation`) est invisible pour Claude, qui ne peut pas la suggérer sur « ça y est, FEAT-12 est livré ».
- Décision : `/atelier:delivered` est invocable par Claude. Sur une telle phrase, elle vérifie que la livraison n'est pas déjà enregistrée, la propose, et n'écrit que sur un oui. Tapée, elle écrit sans question.
- Écarté : la skill verrouillée, avec un rappel ajouté par le hook de début de session (code de hook, tests, spec à amender) ; aucune suggestion.
- Conséquence : la protection est une consigne, plus un verrou. Huit phrases dites à deux modèles, hypothèses et questions comprises : aucune déclaration écrite sans oui. Une déclaration faite par erreur se corrige à la main dans la spec.

## 2026-12-30 (Claude) : limites de la livraison dans `reference/limites.md`
- Contexte : `projet/compagnon.md` a sa propre section « Limites ».
- Décision : les limites de la livraison sont dans `reference/limites.md`, comme le prévoit le plan, avec un renvoi depuis le compagnon.
- Écarté : les écrire dans `projet/compagnon.md`.

## 2026-12-31 : essai d'AC-11 et AC-18 sous Windows réussi (RD9)
- Contexte : la spec demande cet essai sous Windows ; la revue de la tranche 6 l'avait reporté avant la clôture.
- Résultat : fait par l'utilisateur sur un client et un compagnon jetables, conforme à l'attendu : `/atelier:overview` avec un non puis un oui, enregistrement proposé sur une phrase, `/atelier:delivered` tapée.
- Conséquence : RD9 est levé, rien ne reste à essayer avant la clôture.

## 2026-12-31 : fusion de FEAT-151 (0.57.0), livré en premier
- Contexte : FEAT-151 refait la page de la vue d'ensemble et a publié `schemaVersion` 4 avec un autre contenu.
- Décision : la structure de FEAT-151 sert de base, l'état et le résultat de la livraison s'y ajoutent. `schemaVersion` passe à 5, l'annonce du site à 0.58. Tests rouverts : AC-9 libère la pastille « Ouverts » au lieu de cliquer « Montrer les clos », supprimé, et rejoint le groupe des chantiers clos ; huit fichiers attendent la version 5.
- Écarté : garder 4 (deux contenus différents sous le même numéro).
- Conséquence : le code résolu à la fusion est relu par une nouvelle revue du chantier.

## 2026-12-31 : état d'une suite reprise par un chantier livré, en compagnon
- Contexte : l'ADR 0077 veut pour une suite l'état que la vue d'ensemble donne au chantier qui la reprend. En compagnon, un chantier livré lui donne « Clos » : la livraison n'est ajoutée qu'à la liste des chantiers.
- Décision : laisser, et le noter au bilan. Le cas demande un chantier clos sur une autre branche du compagnon ; sinon la suite est fermée.
- Écarté : interroger git sur la livraison dans `atelier follow-ups` aussi.

## 2026-12-31 : chantier rouvert avant sa fusion pour F1 et F2
- Contexte : le bilan reportait en suites deux défauts dus au chantier : une phrase inexacte du site sur la récupération d'un commit revu absent (F1), et des causes de blocage qui disent « livrée » pour « close » (F2), alors que « Livré » veut maintenant dire « fusionné chez le client ».
- Décision : les corriger ici. La clôture est annulée, la version reste 0.58.0. « pas livrée » devient « pas close », « livrée mais pas dans la branche de base » devient « close mais pas dans la branche de base », dans `atelier list --ready`, la page et le contrôle de clôture ; les textes attendus par les tests figés suivent.
- Étendu, dans le même sens : messages du contrôle de clôture sur les enfants d'un EPIC, skills `close` et `new`, pages `cycle/cloture`, `fondations/chantier` et `fondations/types`.
- Écarté : un chantier séparé après la livraison (la 0.58 sortirait avec un vocabulaire ambigu).
- Conséquence : une nouvelle revue sur ces changements, puis un nouveau verdict.
