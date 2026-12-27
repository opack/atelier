# Décisions : FEAT-62 Langue du projet

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : la langue des documents se fixe par chantier, avec un défaut par projet
- Contexte : une langue unique par projet (ADR 0009) rend l'historique illisible dès qu'elle change. L'utilisateur propose une langue par chantier, sans ajouter une clé partout.
- Écarté : signaler sans bloquer les documents de l'autre langue, parce que l'historique resterait à traduire ; refuser le changement, parce qu'un seul document mal formé bloquerait le projet.
- Conséquence : ADR 0009 à remplacer, cadre d'EPIC-14 à amender.
- Portée : projet, ADR 0056

## 2026-12-23 (Claude) : une spec sans `language` est en français, et ne suit pas la langue du projet
- Contexte : pour éviter la clé partout, il faut donner un sens à son absence.
- Écarté : suivre la langue du projet, parce que changer ce réglage ferait relire toutes les anciennes specs dans la mauvaise langue.
- Conséquence : seules les specs dans une autre langue portent la clé, posée par le template.
- Portée : projet, ADR 0056

## 2026-12-23 : les valeurs d'en-tête sont techniques et toujours en anglais
- Contexte : `slice: chantier` et `chantier-review` (REF-41/F1). Règle posée par l'utilisateur, sauf `title` et éventuellement `branch`.
- Écarté : des valeurs traduites, parce qu'une valeur machine changerait avec la langue ; un REF séparé, parce que le sujet est le même.
- Conséquence : rupture annoncée, specs du dépôt corrigées dans ce chantier.
- Portée : projet, ADR 0057

## 2026-12-23 : FEAT-62 livre une consigne de langue, sans réécrire les skills
- Contexte : les skills citent des titres français jusqu'au lot 6 d'EPIC-14.
- Écarté : la CLI seule, parce qu'un projet anglais resterait inutilisable jusqu'au lot 6.
- Conséquence : la consigne disparaît avec le lot 6.

## 2026-12-23 (Claude) : la suite FEAT-119/F8 est reprise ici
- Contexte : `atelier move` écrit des textes français en dur dans `decisions.md`, ce qui contredit l'AC-5.
- Écarté : la laisser ouverte, parce qu'un chantier anglais recevrait une entrée française.
- Conséquence : `rel_origin` la cite, elle se ferme à la clôture.

## 2026-12-23 : la langue d'un chantier se fige à la signature
- Contexte : SB2 de la relecture de spec ; changer `language` sur une spec signée ferait lire son plan et ses amendements dans la mauvaise langue, sans message.
- Écarté : le permettre par amendement, parce que la garde ne reconnaîtrait plus les amendements déjà écrits.
- Conséquence : `language` rejoint `tdd`, `id` et `type` parmi les champs figés.
- Portée : projet, ADR 0056

## 2026-12-23 : le renommage de `slice: chantier` est la dernière tranche, menée avec la CLI de la branche
- Contexte : SB1 ; le plugin de `main`, actif dans les sessions, ne sait pas lire `work-item` : la clôture serait bloquée.
- Écarté : corriger les specs à la main sans méthode, parce que la garde refuse l'édition de `slice`.
- Conséquence : script jetable, un commit de documents par chantier corrigé.

## 2026-12-23 : la typographie des deux-points reste unique, l'espace devient facultatif à la lecture
- Contexte : SD6 ; la première version de la spec demandait une ponctuation anglaise, contre la décision de REF-34 du 2026-11-25.
- Écarté : écrire `:` sans espace en anglais, parce que cela rouvre cette décision pour un gain faible.
- Conséquence : la CLI écrit « Libellé : » dans toutes les langues ; un document écrit sans l'espace est lu aussi.
- Portée : projet, ADR 0059

## 2026-12-23 : un chantier illisible prend l'étape `unreadable`
- Contexte : SD4 ; la spec disait « signalé illisible » sans forme définie.
- Écarté : un avertissement et le chantier omis du JSON, parce qu'un lecteur du JSON ne saurait pas qu'il manque.
- Conséquence : un code de plus dans le contrat d'`overview` (ADR 0024).

## 2026-12-23 : le vocabulaire est passé en paramètre aux fonctions de lecture
- Contexte : question ouverte de la spec ; une constante lue à l'import n'admet qu'une langue par processus.
- Écarté : des lecteurs fabriqués par langue, parce que les modules s'appellent entre eux et que les tests existants seraient à rouvrir.
- Conséquence : défaut français, avec une règle d'architecture qui impose de passer le paramètre dans `lib/`.

## 2026-12-23 : FEAT-62 reste un seul chantier, en 14 tranches
- Contexte : 19 critères, plus qu'un FEAT courant.
- Écarté : couper après la tranche 9, parce que la lecture par langue seule n'est pas utilisable sans les réglages et la consigne.
- Conséquence : la tranche 13 (site) est la seule sans TDD ; la 14 (renommage) reste la dernière, en TDD.

## 2026-12-23 : `schemaVersion` augmente avec le renommage, pas avec l'ajout d'`unreadable`
- Contexte : le planner le plaçait en tranche 9 ; l'ADR 0024 n'incrémente que pour un changement incompatible.
- Écarté : l'incrémenter en tranche 9, parce qu'ajouter un code est compatible.
- Conséquence : AC-14 entier en tranche 14.

## 2026-12-23 : les commits de correction des specs reçoivent une exception unique à la revue
- Contexte : `atelier commit-docs` impose un commit par chantier, et `atelier check-commits` signale ceux d'un autre identifiant.
- Écarté : une dispense dans la commande, parce que ce serait du code pour un cas unique.
- Conséquence : un seul point `exception acceptée` dans `review.md`.

## 2026-12-23 : les sources rendues par `atelier agent-settings` sont aussi des codes techniques en anglais
- Contexte : relecture de l'ADR 0057 ; la commande rend `utilisateur` et `recommandé` dans son JSON, et la liste de l'ADR (étape, cause, portée) ne disait pas si la règle les couvre.
- Écarté : les laisser hors de la règle, parce que la CLI doit rendre des valeurs techniques, donc en anglais.
- Conséquence : « source » ajouté à la liste de l'ADR ; ces deux valeurs du code sont en écart avec la règle et restent à renommer.
- Portée : projet, ADR 0057

## 2026-12-23 : l'ADR 0056 est précisé avant son acceptation
- Contexte : relecture critique ; la règle du vocabulaire contredisait l'ADR 0015 (AB1), la configuration ne donnait « que » deux langues puis une troisième (AD1), le gel à la signature n'avait ni raison ni coût (AD2), la raison de lire un ADR à ses titres était fausse (AD3), deux coûts manquaient (AD4).
- Écarté : scinder l'ADR en plusieurs (AD5), parce que la distinction des deux langues relie ses règles, comme dans l'ADR 0009.
- Conséquence : texte de l'ADR seul, aucune règle voulue ne change.
- Portée : projet, ADR 0056

## 2026-12-23 : ADR 0056 acceptée par Claude
- Accord donné par l'utilisateur dans la session, en réponse à la question d'acceptation ; « Claude » est le nom git de la session cloud.

## 2026-12-23 : l'ADR 0057 est précisé avant son acceptation
- Contexte : relecture critique ; la liste des codes JSON était fermée et sans critère (AD6), les clés d'en-tête n'étaient dans aucun ADR (AD8), le contexte comptait mal les valeurs françaises (AD9), la règle sur les codes n'était pas motivée (AD10), l'exception oubliait les textes libres comme `source` (AD11).
- Écarté : répéter l'exclusion du vocabulaire (AD7), parce que l'ADR 0056 accepté la porte déjà.
- Conséquence : un code se reconnaît à un critère, plus à une liste.
- Portée : projet, ADR 0057

## 2026-12-23 : ADR 0057 acceptée par Claude
- Accord donné par l'utilisateur dans la session, en réponse à la question d'acceptation ; « Claude » est le nom git de la session cloud.

## 2026-12-23 : l'ADR 0059 est précisé avant son acceptation
- Contexte : relecture critique ; la règle excluait à la lettre les champs des ADR (AD20) et oubliait des deux-points (AD21), ne disait ni son lien avec les ADR 0037 et 0056 (AD22), ni quel espace (AD23), ni si les templates sont concernés (AD24) ; titre trop large (AD25), deux affirmations inexactes (AD26).
- Écarté : scinder écriture et lecture (AD27), parce que c'est un seul compromis.
- Conséquence : les templates anglais suivent la règle ; la lecture accepte aussi l'espace insécable.
- Portée : projet, ADR 0059

## 2026-12-23 : ADR 0059 acceptée par Claude
- Accord donné par l'utilisateur dans la session, en réponse à la question d'acceptation ; « Claude » est le nom git de la session cloud.

## 2026-12-23 : mesure de référence des tests avant la tranche 1
- Contexte : le plan demande `npm run measure:tests` avant la tranche 1 et après la tranche 14.
- Résultat : durée en série 312 701 ms ; `git` des tests 48 200 ; `git` de la CLI 1 947 ; `node` 793 ; tous les fichiers de test passent.
- Conditions : commit `191e5a4`, arbre propre, Node 22.24.0, git 2.43.0, Linux, 4 cœurs, session cloud, un seul passage.
- Conséquence : après la tranche 14, comparer d'abord les nombres de processus ; les durées ne se comparent que sur une machine équivalente.

## 2026-12-23 : les libellés de `supervision` sortent du vocabulaire, `VOCABULARY` devient un alias
- Contexte : le plan sort ces textes affichés du vocabulaire, mais `band.test.mjs` et `next-step-supervision.test.mjs` lisent `VOCABULARY.supervision`. La cible est `VOCABULARIES`, qui porte toutes les langues.
- Écarté : les garder dans `VOCABULARY` seul, parce que `VOCABULARY` et `VOCABULARIES.fr` resteraient deux objets différents ; les laisser dans chaque langue, parce que ce ne sont pas des termes de documents.
- Conséquence : les libellés vont dans une constante à part ; les deux fichiers de tests changent de source, pas de textes attendus ; `VOCABULARY` est `VOCABULARIES.fr`, le temps de convertir ses usages.

## 2026-12-23 : deux points du plan placés dans les tranches 2 et 3
- Contexte : le plan limite `docs.test.mjs` aux fichiers `.md` dès la tranche 1 et ne rattache à aucune tranche la règle d'architecture qui exige `vocabulary` à chaque appel dans `lib/`.
- Écarté : les faire à la tranche 1, parce que `templates/en/` n'existe pas encore et que la règle ne contrôlerait aucun code.
- Conséquence : `docs.test.mjs` est modifié à la tranche 3 (accord de l'utilisateur donné) ; la règle d'appel s'écrit à la tranche 2, sous AC-15, et refuse aussi une fonction concernée passée telle quelle à `.map(…)`.

## 2026-12-23 : OD1, les termes anglais du vocabulaire sont fixés avant les templates
- Contexte : relevé par l'overfit-checker ; ni la spec ni les tests ne jugent le sens des termes anglais, et les changer après livraison serait une rupture de format (ADR 0037).
- Traitement : corrigé. « gel quitté » s'écrit `previous freeze` (et non `freeze left`), « TDD de la tranche » `TDD of slice` (et non `slice TDD`, le numéro suit le terme), « Cadre » `Ground rules` (et non `Framework`, qui évoque un framework logiciel).
- Écarté : `rejected by` pour « rejetée par », parce que `architecture-names.test.mjs`, figé, refuse le mot `rejected` dans toute chaîne de `lib/` ; `declined by` est gardé.
- Conséquence : les templates anglais (tranche 3) reprennent ces termes.

## 2026-12-23 : choix de l'implémentation de la tranche 1
- « Lot » s'écrit `Batch` et la section `Batches`. Écarté : `Lot`, qui n'est pas idiomatique en anglais. Le template anglais du plan d'EPIC (tranche 3) les reprend.
- `lib/language.mjs` lève une erreur pour une langue inconnue. Écarté : rendre `{ value, problem }`, parce que les tests attendent directement `fr` ou `en`.
- Conséquence : le message ne nomme pas encore le fichier (AC-3, AC-4) ; les tranches qui branchent ces fonctions l'ajoutent, et `status`, le démarrage de session, `list` et `overview` interceptent l'erreur.

## 2026-12-23 : la règle d'appel accepte `VOCABULARY` explicite jusqu'à la tranche 12
- Contexte : la règle d'architecture (tranche 2, AC-15) refuse un appel de `lib/` qui oublie son vocabulaire ; des modules des tranches 4 à 9 lisent déjà les amendements sans savoir lire la langue du chantier.
- Écarté : interdire `VOCABULARY` dès maintenant, parce que la tranche 2 absorberait une partie des tranches 4, 8 et 9 ; ne jamais durcir, parce qu'un français provisoire oublié lirait un document anglais en français sans message.
- Conséquence : ces modules passent le français explicitement, chaque tranche convertit les siens, et un test ajouté à la tranche 12 interdit tout `VOCABULARY` restant dans `lib/`, ce qui permet de supprimer l'alias.

## 2026-12-23 : OD8, un titre de section s'écrit avec ses accents
- Contexte : relevé par test-reviewer (tranche 2) ; la comparaison retirait les accents, donc « Criteres d'acceptation » passait. Distinguer « Verification » de « Vérification » (AC-6) demande de les comparer, et la spec ne tranche pas pour les titres sans équivalent anglais proche.
- Écarté : tolérer un titre sans accents sauf s'il est celui de l'autre langue, parce que chaque comparaison devrait connaître les deux vocabulaires.
- Conséquence : écart assumé avec le « comme avant » d'AC-1 ; une spec au titre sans accents est refusée, avec le titre attendu dans le message (lecture stricte, ADR 0037). Aucune spec du dépôt n'est concernée. À annoncer sur le site et au bilan (tranche 13).

## 2026-12-23 : choix d'implémentation de la tranche 2
- Contexte : la spec et ses amendements se lisent dans la langue de l'en-tête ; `atelier status` contrôle aussi les brouillons.
- `checkSpecParts` lit toujours la langue de l'en-tête et n'a pas de paramètre `vocabulary`. Écarté : l'ajouter, parce que `status` et `check-spec` devraient calculer eux-mêmes un vocabulaire et gérer l'erreur.
- Dans `checkSpecParts`, une langue inconnue devient un problème de la spec et les sections ne sont pas contrôlées. Écarté : laisser remonter l'erreur (`status` planterait sur un brouillon), ou lire en français.
- `check-spec` et `sign` refusent une langue inconnue (code 2) par ce seul message, avec le chemin de la spec. Écarté : la liste habituelle des problèmes, qui ne nomme pas le fichier.
- Un titre est reconnu si aucune lettre, aucun chiffre ni accent combinant ne suit le terme attendu. Écarté : `\b`, sans frontière après une lettre accentuée.
- Conséquence : une spec signée dont la langue devient inconnue par une modification à la main fait encore lever une erreur à `amendmentsDiffer` ; à traiter avec la lecture stricte de la tranche 9. Les écritures sont traitées par OD9, ci-dessous.

## 2026-12-23 : OD9, une langue inconnue est refusée avant toute écriture de la spec
- Contexte : relevé par overfit-checker (tranche 2) ; avec une langue inconnue mise à la main dans une spec signée, `reopen-tests`, `set-tdd` et `freeze-tests` modifiaient l'en-tête, puis échouaient avant d'écrire l'amendement. La trace de la réouverture était perdue.
- Écarté : lire dans une langue de remplacement (projet, puis utilisateur, puis anglais), parce que la spec (§3, AC-4) et l'ADR 0056 refusent tout repli et qu'une section pourrait s'écrire dans une autre langue que celle du document ; ne rien faire, parce que relancer la commande ne répare pas la trace perdue.
- Conséquence : la langue se contrôle avant la première écriture ; la commande nomme le fichier, la valeur et les valeurs admises, et ne modifie rien.

## 2026-12-23 : OD10, OD11, OD12, tests ajoutés
- Contexte : relevés par overfit-checker (tranche 2) ; le code est juste, mais trois comportements ne sont protégés par aucun test.
- OD10 : une commande écrit l'amendement dans la section de la langue de la spec. OD11 : une réouverture se reconnaît avec ou sans espace avant les deux-points. OD12 : `atelier status` ne plante pas sur un brouillon de langue inconnue et en donne la cause.
- Conséquence : `test ajouté` pour les trois, avec la réouverture d'OD9.

## 2026-12-23 : OD13, le test d'OD12 refuse un repli sur le français
- Contexte : relevé par test-reviewer au regel de la tranche 2 ; le brouillon du test avait un corps français complet, ce qui cachait une lecture en français après le signalement de la langue inconnue.
- Conséquence : corrigé avant le gel ; le brouillon est vide et `specProblems` ne doit contenir que le problème de langue.

## 2026-12-23 : OD9, le contrôle de la langue est dans `updateSpec`
- Contexte : toutes les commandes qui peuvent tracer un amendement écrivent l'en-tête par `updateSpec` ; seul le champ `branch` s'écrit ailleurs (`writeBranchAndPointer`), sans amendement.
- Écarté : répéter le contrôle dans `reopen-tests`, `set-tdd` et `freeze-tests`, parce qu'une prochaine commande pourrait l'oublier.
- Conséquence : toute commande qui passe par `updateSpec` refuse une langue inconnue, `set-status abandoned` et `set-reviewed` compris ; il faut d'abord corriger `language`.

## 2026-12-23 : tranche 3, ce que le test de parité des templates contrôle
- Contexte : AC-7 ne cite que les titres et les colonnes ; les templates portent aussi des libellés, des mots-clés d'exemple, des variables `{{…}}` et des valeurs d'en-tête que la CLI lit ou remplace, et des textes qu'elle ne lit pas.
- U2, termes lus hors titres et colonnes : un test ajouté à la tranche 3, sous AC-7. Écarté : attendre les tranches 4 à 7, parce qu'un libellé mal écrit ne serait vu que si leurs tests partent des templates.
- Textes que la CLI ne lit pas (ordre des sections sans numéro des plans, colonnes des tableaux du bilan) : laissés à la revue. Écarté : une table de traduction dans le test ou des termes de plus dans le vocabulaire, qui figeraient des mots que le code ne lit pas.

## 2026-12-23 : OD14, la parité compte aussi les lignes hors commentaires
- Contexte : relevé par test-reviewer (tranche 3) ; un commentaire fermé trop tôt transformerait un exemple en contenu lu par la CLI (lot, tranche, suite), et une ligne visible oubliée ne serait pas vue.
- Conséquence : corrigé avant le gel ; chaque section doit avoir autant de lignes visibles non vides dans les deux langues.

## 2026-12-23 : tranche 3, traductions hors vocabulaire et corrections OD15, OD16
- Traductions retenues là où un mot anglais désigne déjà autre chose : `Discarded approaches` (`dismissed` ferme une suite ou un point), `rerun` pour une relance de revue (`follow-up` est une suite), `Review summary` pour le bilan de la revue (`report` est le bilan), `closing` pour la clôture.
- OD15, espace avant un point-virgule dans la section Process : corrigé ; l'ADR 0059 ne couvre que les deux-points.
- OD16, calques du français dans cinq consignes (`spec-feat`, `spec-ref`, `spec-tec`, `review`) : corrigé.

## 2026-12-23 : RB1 et RD5, langue des ADR et titres anglais
- RB1 : les templates d'ADR demandent la langue du chantier, comme l'ADR 0056. Écarté : corriger l'anglais seul. Les ADR existants, qui recopient l'ancien commentaire, ne changent pas.
- RD5 : `Risks and caveats` et `Technical notes`. Écarté : `Risks and watch points` et `Technical considerations`, moins courants ; garder les calques, qui figureraient dans les documents des clients.

## 2026-12-23 : tranche 4, mots-clés cités, langue inconnue et AC-6
- U1, mots-clés cités par les messages : une consigne qui dit quoi écrire dans un document cite les mots-clés de la langue de ce document (« TDD : yes », « no code deliverable », « previous freeze ») ; un affichage d'état (« TDD de la tranche 1 : oui ») reste en français jusqu'à FEAT-63. Écarté : tout citer en français, qui ferait écrire des mots qu'atelier refuse ; tout citer dans la langue du document, qui mêlerait deux langues dans l'affichage.
- Langue inconnue sur un chantier signé : `status` et le bandeau sont traités à la tranche 9, avec l'étape `unreadable`. Écarté : un test et du code provisoires à la tranche 4, parce que le cas demande une modification à la main après la signature et que rien n'est livré avant la fin du chantier.
- U2, AC-6 est rattaché aussi à la tranche 4 : le refus d'un titre français dans un plan anglais y est testé.

## 2026-12-23 : OD17, tranche reprise d'un chantier anglais qui a déjà des amendements
- Contexte : relevé par test-reviewer (tranche 4) ; `sliceResumed` compare la spec du début de la tranche et la spec actuelle, et aucun test anglais n'avait d'amendement au début : une conversion à moitié faite serait passée.
- Conséquence : test ajouté avant le gel.

## 2026-12-23 : tranche 4, choix d'implémentation, OD18 et OD19
- `sliceResumed` lit les deux versions de la spec dans la langue de la version actuelle. Écarté : un paramètre `vocabulary`, parce que la fonction reçoit des specs avec leur en-tête et que la langue est figée à la signature.
- `sliceState` ne lit la langue que s'il y a un plan : `status` répond encore sur un brouillon de langue inconnue sans plan.
- OD18, commentaire de `sliceResumed` trop long : corrigé.
- OD19, `new-tests` refuse une langue inconnue en code 2 par le message commun, sans l'objet JSON `error` : code gardé, à documenter sur le site à la tranche 13. Écarté : un motif `language-unknown` avec son test, pour un cas qui demande une modification à la main après la signature.

## 2026-12-23 : RD7, citer le libellé de couverture attendu
- `check-plan` : « AC-1 : couvert par aucune tranche » cite aussi le segment à écrire, dans la langue du plan (« ACs covered : AC-1 »). Raison : un libellé français dans un plan anglais donne un refus qui n'en dit pas la cause.
- Écarté : le citer aussi dans « sans AC couvert », parce qu'un test figé compare la liste exacte des citations ; reporter à la tranche 12 ; ne rien faire.

## 2026-12-23 : tranche 5, langue inconnue et tableau français vide
- AC-4 rattaché à la tranche 5 : `set-reviewed` et `record-review` refusent une langue inconnue avant d'écrire (même règle qu'OD9). Écarté : étiqueter ces tests AC-5, qui ne désignerait plus le bon critère.
- AC-6 : dans un `review.md` anglais, un tableau au titre français (`### Bloquant`) est refusé même sans aucun point, en citant le titre anglais. Écarté : l'accepter parce qu'aucun point n'est perdu, un écart à AC-6 alors que les skills citent encore les titres français.

## 2026-12-23 : OD22, titre de revue français à côté d'une section anglaise
- Dans un `review.md` anglais, un titre `## Revue …` est refusé par `set-reviewed` même à côté d'une section anglaise valide, en citant le titre anglais attendu (AC-6, même règle que le tableau français vide). Écarté : l'accepter, parce que `set-reviewed` enregistrerait une revue que `review-ids` signale.

## 2026-12-23 : OD21, motifs d'attente de `review-ids` en anglais
- Test ajouté : un tableau mal titré ou un point hors tableau, dans une revue anglaise, attend l'utilisateur et cite les titres anglais. Sans lui, `review-ids` pourrait valider une revue que `set-reviewed` refuse.

## 2026-12-23 : OD24 et OD25, revue à moitié traduite
- OD24 : dans une revue qui n'est pas en français, un report qui garde le mot français (`postponed (tranche 3)`) est refusé en citant `postponed (slice N)`. Sans ce refus, le point passe pour reporté à un autre chantier et se perd sans message. Écarté : le reconnaître comme un report à une tranche (double lecture, contraire à l'ADR 0037) ; compter sur la seule consigne de langue de la tranche 12.
- OD25 : le refus d'une cellule Point mal formée cite les formes admises dans la langue de la revue (`None`, `(carried over)`, `(ex-…)`). Écarté : attendre la tranche 12.

## 2026-12-23 : tranche 5, choix d'implémentation et OD23
- « L'autre langue » signalée est le français, et seulement dans une revue qui n'est pas en français. Écarté : la symétrie, qui changerait le comportement d'une revue française.
- Un titre de tableau français passe par le contrôle existant des titres approchés, donc `### Bloquants` est refusé aussi. Écarté : un contrôle et un message à part.
- Un titre `## Revue …` dans une revue anglaise est refusé avec les titres mal formés ; le message ajoute le titre attendu.
- `review-ids` refuse aussi une langue inconnue, et rend `scope` dans la langue du chantier (`slice 2`, `work item`) jusqu'à la tranche 14.
- Le motif « reporté vers tranche N, non repris » reste en français : c'est un affichage d'état.
- OD23, commentaires faux ou trop longs dans `review-points.mjs` et `review-points-validation.mjs` : corrigés.

## 2026-12-23 : OD25, un test figé précisé
- Le message français cite lui aussi les formes admises, dont `Aucun`. Le test `[TEC-15 AC-6]` de `review-points-checks.test.mjs` cherchait la cellule fautive n'importe où dans le message ; il la cherche désormais en tête, où elle est citée. Le résultat attendu ne change pas (AC-1). Écarté : une exception pour le français dans le code ; un message français sans `Aucun`.

## 2026-12-23 : tranche 6, langue inconnue, portée à moitié traduite et fermeture française
- Contexte : trois décisions rendues avec les tests de la tranche 6.
- Décisions :
  - AC-4 s'ajoute à la tranche 6 : `close-follow-up`, `move`, `close-check` et `set-status done` refusent une langue inconnue avant toute écriture.
  - Une ligne de portée à moitié traduite dans un `decisions.md` anglais (`- Scope : projet, ADR 0099`, `- Portée : project, …`) est refusée par `close-check`, en citant `Scope : project`, comme les reports à moitié traduits (OD24).
  - Une fermeture de suite écrite en français dans un bilan anglais (`- faite le …`) n'est pas signalée : ni code ni test.
- Options écartées : reporter AC-4 à la tranche 9 ; ne pas refuser la portée à moitié traduite ; refuser la fermeture française.
- Raison de la dernière : `close-follow-up` écrit la fermeture dans la langue du bilan ; le cas demande une saisie à la main dans la mauvaise langue.
- Conséquence : une telle fermeture est lue comme un détail de la suite, qui reste affichée comme ouverte.

## 2026-12-23 : OD26, titre français à côté de la section anglaise du bilan, écart accepté
- Contexte : dans un bilan anglais, une section `## Suites` ajoutée à côté d'une section `## Follow-ups` valide n'est pas signalée par `close-check`, alors qu'AC-6 demande de refuser un titre français.
- Décision : accepter cet écart à AC-6, sans code ni test. `Suites` à la place de `Follow-ups` reste refusé.
- Option écartée : refuser, en citant « Follow-ups », comme pour les revues (OD22).
- Raison : cas improbable ; il faut remplir la section anglaise du modèle, puis en ajouter une seconde en français.
- Conséquence : les suites écrites sous ce second titre ne sont pas lues, sans message.

## 2026-12-23 (Claude) : tranche 6, choix d'implémentation
- Phrases de l'entrée de `atelier move` : elles entrent dans le vocabulaire (`decisionEntry`), ponctuation comprise (« ; » en français, « ; » collé au mot en anglais). Écarté : un séparateur à part.
- `decideMove` rend toujours « aucune branche déclarée » en français, pour le message final de `move` ; `moveEntry` le traduit pour `decisions.md`. Écarté : une clé de plus dans la décision.
- Portée française ou à moitié traduite dans un `decisions.md` anglais : le message nomme l'entrée et dit d'écrire « Scope : project ».
- `move` contrôle la langue juste avant sa première écriture. Écarté : la contrôler dès la lecture des en-têtes.
- OD27, « déjà fermée : faite le … » pour une suite d'un bilan anglais : écarté, c'est un affichage d'état, qui reste en français jusqu'à FEAT-63 (U1, tranche 4).
- OD28, langue du template de `decisions.md` française par défaut dans `decisionsLogText` : corrigé, le paramètre est obligatoire ; `writeTrace` passe `'fr'` jusqu'à la tranche 7.
- OD29, spec d'origine lue deux fois par `close-follow-up` : corrigé.

## 2026-12-23 : tranche 7, critères ajoutés et langue d'un ADR aux titres incomplets
- Contexte : deux décisions rendues avec les tests de la tranche 7.
- Décisions :
  - AC-4, AC-5 et AC-6 s'ajoutent à la tranche 7, pour la part des ADR : langue inconnue refusée, ADR et trace écrits en anglais, titres et champs français refusés dans un ADR anglais.
  - Un ADR accepté est d'une langue dès qu'il porte un de ses titres de section et aucun de l'autre langue.
- Options écartées : retirer les tests de ces trois critères ; exiger les quatre titres ; ne pas fixer la règle.
- Raison de la seconde : un projet client peut déjà avoir des ADR « Context, Decision, Consequences », que la garde interdit de corriger ; les quatre titres exigés, ils seraient signalés à chaque `adr list` et impossibles à remplacer.
- Conséquence : un ADR proposé doit toujours porter les quatre titres pour être accepté.

## 2026-12-23 : OD30, section française ajoutée à un ADR anglais complet, écart accepté
- Contexte : un ADR proposé anglais qui porte ses quatre titres et, en plus, une section `## Contexte` est accepté, alors qu'AC-6 demande de refuser un titre français.
- Décision : accepter cet écart à AC-6, sans code ni test. Un titre français à la place d'un titre anglais reste refusé.
- Option écartée : le refuser à l'acceptation, pour les ADR non français.
- Raison : cas improbable, comme OD26.
- Conséquence : l'ADR accepté mêle deux langues ; `adr list` le signale, et le remplacer demande une correction à la main.

## 2026-12-23 (Claude) : tranche 7, choix d'implémentation
- Tous les champs français qui diffèrent sont refusés dans un ADR proposé anglais, y compris « Décision prise le » et « Remplacée par ». Écarté : ne contrôler que « Chantiers d'origine » et « Remplace », car un champ facultatif en français se perdrait sans message.
- Une ligne « Statut » dans un ADR anglais est refusée avec « Ligne « Status » à retirer ». Écarté : « écris « Status » », qui ferait écrire une ligne elle aussi refusée.
- `adr new` contrôle la langue après le slug, le titre et le statut du chantier, avant toute écriture.
- Le chemin d'un template par langue est composé par `readTemplate` (`lib/cli/common.mjs`), pour l'ADR et `decisions.md`.

## 2026-12-23 : section `## Amendements` dans une spec anglaise en brouillon, écart accepté
- Contexte : `check-spec` et `sign` ne signalent pas ce titre français, alors qu'AC-6 demande de le refuser. Le template anglais fournit `## Amendments`.
- Décision : accepter cet écart à AC-6, sans code ni test. Après signature, la garde refuse une entrée mise sous le titre français.
- Option écartée : refuser dans `check-spec`, en citant le titre anglais.
- Raison : cas improbable, il faudrait renommer à la main la section du template.
- Conséquence : si cela arrive, le premier amendement écrit par la CLI crée `## Amendments` à côté.

## 2026-12-23 : langue inconnue corrigée à la main, la garde lit la langue du fichier sur le disque
- Contexte : sur une spec signée de langue inconnue, seul l'utilisateur corrige `language`. La spec ne dit pas si l'agent peut amender avant le commit de cette correction.
- Décision : oui. La garde lit les amendements dans la langue du fichier sur le disque, y compris ceux de la version commitée. Pas de test, le cas est rare.
- Options écartées : le même comportement avec un test ; lire la langue de la version commitée, ce qui bloquerait jusqu'au commit en demandant une correction déjà faite.
- Conséquence : l'agent peut amender dès que l'utilisateur a corrigé la valeur.

## 2026-12-23 (Claude) : tranche 8, choix d'implémentation
- `language` rejoint les champs figés après la signature, avec son propre message. Elle sort donc de la comparaison d'en-tête avec la version commitée : une correction manuelle non commitée de la seule langue n'exige pas d'amendement. Écarté : une comparaison à part.
- Pour le code, la langue du chantier n'est contrôlée que si la phase TDD en dépend (plan à lire, réouverture). Un chantier signé de langue inconnue, sans plan, suit les règles ordinaires, comme avant : rien de plus ne passe (AC-18). Écarté : refuser tout code dès que la langue est inconnue.
- Le refus d'un ADR figé cite le champ dans la langue du chantier actif, en français sans chantier actif ou si sa langue est inconnue.

## 2026-12-24 : tranche 9, critères ajoutés et forme de la cause d'un chantier illisible
- Contexte : la tranche convertit le tableau des lots d'un EPIC sans porter les critères correspondants ; la spec demande la cause (fichier, clé, valeur) dans `list --json` et `overview --json` sans en fixer la forme.
- Décision : la tranche 9 porte aussi AC-5, AC-6 et AC-15, pour la part des lots d'EPIC. Un chantier illisible porte un champ `unreadable: { file, key, value }`, le même dans les deux sorties, absent des autres chantiers.
- Options écartées : garder AC-3, AC-4 et AC-9 seuls, et aucune tranche ne vérifierait `check-plan` sur un EPIC anglais ; un champ `cause` en texte, contraire au contrat d'`overview` (des données, aucun texte affiché).
- Conséquence : le type déclaré de `overview` gagne le code `unreadable` et ce champ.

## 2026-12-24 : tranche 9, chantier actif illisible en fin de tour et spec liée illisible
- Contexte : avec un chantier actif de langue inconnue, le contrôle de fin de tour ne lance plus les contrôles du projet et ne nomme pas la spec. `check-spec` d'une spec valide sort en erreur sans dire quelle spec corriger quand une spec liée (EPIC parent, origine d'une suite) est illisible.
- Décision : en fin de tour, les contrôles du projet tournent quand même et le message nomme la spec à corriger. Rien n'est fait pour la spec liée, ni code ni test.
- Options écartées : garder l'arrêt en nommant la spec, ce qui couperait le filet de sécurité ; signaler ou refuser la spec liée dans `check-spec`.
- Raison : les contrôles ne dépendent pas de la langue. Une spec liée illisible est improbable, car `sign` refuse une langue inconnue.
- Conséquence : la clôture d'un EPIC dont un enfant est illisible se traite à la tranche 14, où `slice: chantier` rend une spec illisible.

## 2026-12-24 : OD31, chemin de la spec d'un chantier illisible en compagnon
- Contexte : la forme `unreadable: { file, key, value }` ne dit pas ce que vaut `file` quand les documents vivent dans un compagnon.
- Décision : dans le JSON, `file` est relatif à la racine du dépôt des documents, dans les deux modes. Les messages (`follow-ups`, `list --ready`, `status`, démarrage de session, fin de tour) donnent le chemin absolu en compagnon, comme les refus existants.
- Options écartées : un chemin absolu partout en compagnon, qui désignerait un fichier absent du disque pour un chantier d'une autre branche ; ne rien fixer.
- Conséquence : deux tests en compagnon, un pour le JSON et un pour les messages.

## 2026-12-24 : tranche 9, sorties ajoutées et tests d'OD32 et OD33
- Contexte : `status --json` et `autopilot --json` n'avaient rien pour dire qu'un chantier est illisible. L'overfit-checker relève en outre quatre gardes sans test efficace (OD32 : fin de tour en « tests d'abord » ; OD33 : `atelier title`, chantier ou EPIC illisible, et segment du bandeau).
- Décision : `status --json` porte `workItem.unreadable` (même objet que `list --json`) et `languageProblem` (texte), présents seulement en cas de problème ; l'autopilot a le motif d'arrêt `unreadable`. Les tests d'OD32 et OD33 s'écrivent en tranche 14.
- Options écartées : réutiliser `no-spec`, qui renvoie vers `/atelier:new` ; rouvrir les tests maintenant ; ne pas écrire ces tests.
- Conséquence : jusqu'à la tranche 14, une régression sur ces quatre gardes ne serait pas vue. OD34 (ajouts absents des rappels de la tranche 13) : corrigé au plan.

## 2026-12-24 (Claude) : tranche 9, choix d'implémentation
- `lib/cli/language.mjs` est créé ; `shownSpecPath`, `requireWorkItemVocabulary` et `configFileLabel` y passent à l'identique depuis `lib/cli/spec.mjs`, pour éviter un cycle d'import avec `lib/cli/epic-lots.mjs`.
- `follow-ups` et `list --ready` signalent tous les chantiers illisibles, quels que soient leur statut et leur branche. Écarté : seulement ceux dont la commande aurait lu les documents.
- En fin de tour, la phase d'un chantier illisible vient de son seul en-tête. Limite acceptée, cas improbable : en revue du chantier avec des tests rouverts, les contrôles tournent, car la réouverture n'est écrite que dans les amendements, qui ne sont pas lus.
- Le démarrage de session calcule l'état par `activeState`, comme `status`.
- Suite de la décision sur les specs liées : `check-spec` sort aussi en erreur quand l'EPIC parent est illisible, son plan n'étant plus lu en français.

## 2026-12-24 : tranche 10, argument inconnu d'`atelier template`
- Contexte : la commande ignore aujourd'hui un argument en trop ou une option mal écrite (`spec-feat en`, `--langue en`).
- Décision : elle le refuse, en le nommant.
- Option écartée : l'ignorer, ce qui rendrait la spec dans la mauvaise langue sans rien dire.
- Conséquence : un test le fixe.

## 2026-12-24 (Claude) : tranche 10, choix d'implémentation et OD35
- Une langue de configuration inconnue est refusée en code 1. Écarté : le code 2, que `check-process` emploie déjà pour « lignes absentes ».
- `atelier template` lit la configuration pour tous les templates, sauf une spec avec `--language` : avec un compagnon inutilisable ou un `atelier.json` illisible, il échoue au lieu de rendre le français. Écarté : le repli sur le français.
- Si plusieurs chantiers sont candidats sur la branche, aucun n'est actif : la langue du projet s'applique.
- `atelier companion create` ne contrôle pas `language` : `status` et les commandes qui s'en servent signalent une valeur inconnue.
- OD35 (rappels du plan en retard sur la tranche 10) : corrigé au plan.

## 2026-12-24 (Claude) : tranche 11, section Process en compagnon et langue inconnue
- Contexte : au démarrage de session, un compagnon dont la configuration porte une langue inconnue reçoit la section Process en français.
- Décision : la section n'est pas rendue ; « Section Process non rendue : <raison> » la remplace, comme pour une convention refusée, et le démarrage aboutit.
- Option écartée : garder le français, un repli que la spec refuse.
- Dans le template anglais, « recommended convention: » reçoit l'espace avant les deux-points (ADR 0059).

## 2026-12-24 (Claude) : tranche 11, choix d'implémentation du rendu
- Ligne de branche : le rendu prend le mot qui précède le format par défaut, quel qu'il soit, puis le terme `recommendedConvention` du vocabulaire. Écarté : une entrée « branch », que `architecture-vocabulary.test.mjs` signalerait partout dans `lib/`, ou une entrée qui recopierait le format par défaut.
- Ligne propre au compagnon : trois termes du vocabulaire autour de la commande `atelier commit-docs`, qui reste dans le code, la même dans toutes les langues.
- `renderProcessResult` rend lui-même l'erreur d'une langue inconnue : les commandes sortent en code 1, le démarrage de session l'affiche.

## 2026-12-24 (Claude) : OD36 et OD37, propreté du code de la tranche 11
- OD36, corrigé : `pluginRoot` n'est plus exporté par `lib/cli/common.mjs`, son dernier importateur passant par `readTemplate`.
- OD37, corrigé : commentaire de `renderProcessSection` replié.

## 2026-12-24 : OD38, imports inutiles dans un test figé
- Contexte : depuis le déplacement de RD14, quatre imports ne servent plus dans `templates-command.test.mjs` (`pointTo`, `clientWithDecoys`, `companionRepository`, `writeRegistry`).
- Décision de l'utilisateur : rouvrir les tests maintenant et les retirer, avant le commit de la tranche.
- Options écartées : ne rien faire ; attendre la tranche 12, qui aurait demandé la même réouverture.

## 2026-12-24 : `atelier status --json` donne la consigne de langue en texte prêt
- Contexte : la spec veut que la consigne se lise dans `atelier status --json`, sans fixer la clé (interface publique).
- Décision de l'utilisateur : `languageInstruction`, à la racine, le même texte qu'au démarrage de session et dans `atelier use` ; il existe aussi sans chantier actif, dans la langue du projet.
- Écarté : un objet `language` et des paires de termes, parce que chaque skill devrait le remettre en phrases et qu'aucun programme ne le lit.

## 2026-12-24 : `lib/` ne passe plus `VOCABULARY` à un appel ; l'alias reste jusqu'à FEAT-63
- Contexte : la décision du 2026-12-23 interdisait tout `VOCABULARY` dans `lib/` à la tranche 12. Il reste deux usages légitimes : la valeur par défaut des fonctions, dont dépendent les tests figés, et des textes affichés, en français jusqu'à FEAT-63.
- Décision de l'utilisateur : la règle d'appel refuse le français donné en dur comme vocabulaire (`VOCABULARY` ou `VOCABULARIES.fr`), sans liste d'exceptions.
- Écarté : interdire hors d'une liste d'une vingtaine d'exceptions ; supprimer l'alias, qui garderait le même français en dur sous un autre nom et rouvrirait dix fichiers de tests.
- Conséquence : remplace la fin de la décision du 2026-12-23 sur la règle d'appel.

## 2026-12-24 : U18, `atelier use --json` porte aussi `languageInstruction`
- Contexte : la skill `use` lance toujours `atelier use` avec `--json` ; sans la consigne dans cette sortie, l'agent garderait celle du chantier précédent (AC-12). Un test figé de TEC-96 fixe l'objet JSON exact.
- Décision de l'utilisateur : ajouter la clé, et compléter l'objet attendu de ce test après une réouverture.
- Écarté : relire `atelier status --json` depuis la skill, parce que rien ne garantit que l'agent le fasse ; ne rien faire.

## 2026-12-24 : OD39, la consigne écarte les termes que seule la CLI écrit
- Contexte : AC-12 demande chaque titre, colonne ou mot-clé français du vocabulaire. Les tests écartent `decisionEntry` (phrases d'`atelier move`) et `process`. « Conséquence », que l'agent écrit aussi dans `decisions.md`, en fait partie ; le template anglais le donne.
- Décision de l'utilisateur : écart accepté, à reprendre dans « Livré vs spécifié » du bilan, à la ligne d'AC-12.
- Écarté : trier des clés à l'intérieur de `decisionEntry` ; amender la spec.

## 2026-12-24 (Claude) : précisions sur la consigne de langue
- `languageInstruction` vaut `null`, clé présente, quand la langue est inconnue : le problème est déjà signalé, sans repli sur le français.
- La consigne anglaise renvoie à `atelier template` pour un titre absent de la correspondance (« Corrections depuis la revue 1 », « Informations »…), que le vocabulaire ne porte pas.
- Retours de la relecture des tests traités : règle d'appel étendue aux propriétés et aux variables (U19) ; absence de consigne vérifiée sans dépendre de sa première ligne (U20).

## 2026-12-24 (Claude) : choix d'implémentation de la consigne de langue
- La correspondance part de la langue des skills, nommée `SKILLS_LANGUAGE` dans `lib/language.mjs`, et parcourt le vocabulaire entier : une clé nouvelle y entre d'elle-même. La règle d'appel ne voit pas cette forme ; le français y est la source des termes cités, jamais le vocabulaire d'un document. Écarté : nommer chaque partie de `VOCABULARIES.fr`, parce qu'une partie nouvelle serait oubliée.
- Même angle mort pour `REQUIRED_SECTIONS` (`lib/spec.mjs`), calculé par `workItemVocabulary({})` : une spec sans clé `language` est en français. Il n'est importé que par un test figé.
- Chantier actif sans spec : la consigne suit la langue du projet. Écarté : le français.
- Compagnon inutilisable ou atelier absent : `status --json` ne porte pas `languageInstruction`, faute de configuration où lire la langue. `null` reste réservé à une langue inconnue.
- `atelier status` en texte n'affiche pas la consigne : la spec ne la demande qu'en JSON, au démarrage de session et par `use`.

## 2026-12-24 (Claude) : tranche 13, le site décrit dès maintenant l'état livré
- Les valeurs renommées par la tranche 14 (`work-item`, `work-item-review`, `slice N`, `user`, `recommended`, `schemaVersion` 2) sont déjà écrites sur le site, publié seulement à la fusion sur `main`. Écarté : décrire les anciennes valeurs, à reprendre aussitôt.
- L'annonce de la rupture nomme la version 0.41.0, prochaine version mineure : à revérifier avant la fusion, si `main` a changé de version mineure entre-temps.
- Elle couvre toute spec qui porte `slice: chantier`, chantiers clos compris : les 50 specs concernées de ce dépôt sont toutes closes, et leurs suites ne seraient plus lues. Elle couvre aussi les libellés seuls sans espace et une clé `language` posée auparavant avec une autre valeur. Écarté : les seuls chantiers ouverts.
- La référence unique de `language` est `site/reference/configuration.md` ; les autres pages y renvoient. Écarté : une page dédiée.
- Les templates anglais sont décrits, pas reproduits : la page garde les templates français, et `atelier template` affiche les autres.

## 2026-12-25 : tranche 14, tests figés rouverts pour les valeurs renommées
- Contexte : les tests de `main` et des tranches précédentes attendent les anciennes valeurs ; les renommer (AC-13, AC-14) les fait échouer. Au plus 228 lignes, dans 54 fichiers.
- Décision de l'utilisateur : rouvrir pour remplacer valeur pour valeur, et rien d'autre : `slice: chantier` par `work-item`, `chantier-review` par `work-item-review`, portée `tranche N` ou `chantier` de `review-ids` par `slice N` ou `work-item`, sources `utilisateur` et `recommandé` par `user` et `recommended`, `schemaVersion` de la vue d'ensemble de 1 à 2. Aucune assertion retirée ni affaiblie ; les titres de `review.md` ne changent pas. Tout autre changement d'un test figé revient à l'utilisateur.
- Écarté : ne renommer que `slice` et l'étape (AC-14 à amender, site à corriger) ; ne pas rouvrir (tranche impossible).

## 2026-12-25 : U22, le sujet de commit après la revue du chantier suit la langue du chantier
- Contexte : le sujet proposé reprenait la valeur d'en-tête, renommée `work-item` ; un test figé fixe `review chantier`.
- Décision de l'utilisateur : le mot vient du vocabulaire du chantier, `review chantier` en français, `review work item` en anglais (ADR 0056).
- Écarté : `review work-item` partout, un code technique dans des commits français.

## 2026-12-25 : U23, clôture d'un EPIC dont un enfant clos est illisible
- Décision de l'utilisateur : avertir en nommant la spec, la clé et la valeur, puis continuer, comme `follow-ups` et `list --ready` ; la preuve de revue de l'enfant reste lisible dans son en-tête.
- Écarté : refuser, qui bloquerait l'EPIC jusqu'à une correction à la main.

## 2026-12-25 : OD40, la garde refuse le code d'un chantier dont `slice` est inconnu
- Contexte : un chantier resté à `slice: chantier` sur une autre branche ou dans un compagnon. La garde refusait déjà le code pour une langue inconnue, rien ne le prévoyait pour `slice`.
- Décision de l'utilisateur : même règle que pour la langue, avec un message qui nomme la spec et la valeur et renvoie la correction à l'utilisateur.
- Écarté : laisser passer le code, avec un simple avertissement au démarrage de session.

## 2026-12-25 (Claude) : tranche 14, une seule règle d'en-tête illisible, dans `slices.mjs`
- Contexte : `language` et `slice` rendent un chantier illisible de la même façon.
- Choix : `headerProblem` et son message dans `lib/slices.mjs`, suivis par toutes les commandes, le bandeau, le titre, la fin de tour et la garde. Toute commande qui refusait une langue inconnue refuse donc aussi un `slice` inconnu. Un numéro de tranche est un entier à partir de 1.
- Écarté : un module d'en-tête séparé, pour trois fonctions ; une liste de commandes propre à `slice`, qui divergerait.

## 2026-12-25 (Claude) : OD40, la garde refuse aussi la spec signée et les tests
- Choix : avec un `slice` inconnu, les éditions de la spec signée et des fichiers de test sont refusées comme le code, comme pour une langue inconnue.
- Écarté : ne refuser que le code, une règle différente de celle de la langue.

## 2026-12-25 (Claude) : U23, l'avertissement de clôture nomme tout enfant clos illisible
- Choix : même un enfant exempt de revue est nommé ; l'avertissement reste limité aux EPIC à branche d'intégration, les seuls dont la clôture lit la revue des enfants.
- Écarté : ne nommer que les enfants soumis à revue.

## 2026-12-25 (Claude) : libellés des sources dans les skills
- Choix : les codes `recommended`, `user` et `argument` s'annoncent « recommandé », « réglage de l'utilisateur » et « argument ».
- Écarté : « utilisateur » seul, moins clair dans une annonce.

## 2026-12-25 (Claude) : points OD41 et OD42 de la vérification du surapprentissage, tranche 14
- OD41, le site ne décrivait ni le refus de la garde (OD40) ni l'avertissement de clôture (U23) : corrigé dans `site/reference/`.
- OD42, le refus d'écrire dans la spec signée et les tests avec un `slice` inconnu n'était pas testé : test ajouté, tests rouverts sans changer d'assertion.

## 2026-12-25 (Claude) : précision sur OD40, langue inconnue sans plan
- Contexte : la garde refuse le code d'un chantier de langue inconnue seulement quand elle doit lire le plan ou une réouverture ; sans plan, le code passe. Avec un `slice` inconnu, le refus est systématique.
- Choix : écart laissé et décrit sur le site (règle 9 de la garde). `sign` refuse une langue inconnue : le cas demande une spec signée modifiée à la main.
- Écarté : un refus systématique, du code pour un cas improbable.

## 2026-12-25 (Claude) : point OD43, relance de la vérification du surapprentissage, tranche 14
- Le site disait qu'un enfant « clos » illisible est signalé à la clôture d'un EPIC ; seul un enfant `done` l'est, un enfant abandonné n'ayant pas de revue à contrôler : corrigé dans `site/reference/commandes.md`.

## 2026-12-25 : RD21, `main` intégrée avant la revue du chantier, en tranches
- Contexte : `main` a 20 PR d'avance (0.48.1), dont du code nouveau qui ne lit que le français (dossier de décisions, historique).
- Décision de l'utilisateur : ajouter des tranches pour fusionner `main`, corriger les 8 specs et la version annoncée, et adapter le code nouveau aux deux langues ; la revue du chantier vient après.
- Écarté : fusionner sans adapter, un mode anglais livré incomplet ; fusionner après la revue du chantier, qui serait à refaire.

## 2026-12-25 : plan des tranches 15 et 16, intégration de `main`
- Décision de l'utilisateur : deux tranches, la 15 pour la fusion et la remise au vert (sans TDD), la 16 pour le dossier de décisions et l'historique dans la langue du chantier (TDD, dernière). Ces deux fonctions restent en français pendant la 15.
- Écarté : trois tranches, qui reprendraient deux fois `installation.md` et `CLAUDE.md`.

## 2026-12-25 : AC-5 amendé, la signature sans nom est refusée
- Décision de l'utilisateur : suivre l'ADR 0065 ; le signataire `unknown` et son test sont retirés en tranche 15.
- Écarté : garder `unknown`, qui demanderait de remplacer l'ADR 0065.

## 2026-12-25 : termes anglais des titres arrivés avec `main`
- Décision de l'utilisateur : « One-off proofs » (« Preuves ponctuelles ») et « Challenge to … » (« Contestation de … »).
- Écarté : « Temporary proofs », « Objection to … ».
- Conséquence : les changer après publication serait une rupture de format.

## 2026-12-25 : valeurs renommées dans les tests venus de `main`
- Décision de l'utilisateur : l'accord donné pour la tranche 14 s'étend aux tests de `main` qui portent `slice: 'chantier'` ou `schemaVersion` 1 : remplacement valeur pour valeur, contrôlé par script ; tout autre changement lui revient.

## 2026-12-25 (Claude) : mesure des tests après la tranche 14, avant la fusion de `main`
- `npm run measure:tests` : durée en série 263 015 ms (référence : 312 701) ; `git` des tests 52 136 (48 200) ; `git` de la CLI 2 199 (1 947) ; `node` 859 (793).
- Conditions : commit `98c1404`, arbre propre, Node 22.24.0, git 2.43.0, Linux, 4 cœurs, session cloud, un seul passage.
- Lecture : environ 10 % de processus en plus, dus aux tests ajoutés ; la durée varie d'une machine à l'autre et ne se compare pas seule.

## 2026-12-25 (Claude) : tranche 15, choix de la fusion et de la remise au vert
- Vocabulaire français provisoire du dossier de décisions : un seul export, `DECISIONS_VOCABULARY` (`lib/decisions-entries.mjs`), à retirer en tranche 16. Écarté : transmettre dès maintenant la langue du chantier, sans test qui le demande.
- `lib/overview-page.mjs` dépassait 400 lignes après la fusion : ses textes vont, à l'identique, dans `overview-page-texts.mjs`. Écarté : déplacer le graphe des relations, qui créait un cycle d'import.
- `status --json` d'un chantier illisible rend `sliceCriteria: null`, comme ses autres champs de tranche.
- La ligne « Validée par » de `review.md` a son libellé anglais dans le template et la skill, sans entrer au vocabulaire : la CLI ne la lit pas.
- Le test « signataire tiré de git » [FEAT-53 AC-19] n'est pas gardé : `main` l'a remplacé (FIX-104, ADR 0065).
- À reprendre en tranche 16 : `decisions-proofs.mjs`, `history-decisions.mjs` et d'autres modules `decisions*` lisent encore `VOCABULARY.<terme>` directement ; `decisions-slices.mjs` lit `slice` dans l'historique git des specs, où l'ancienne valeur subsiste.

## 2026-12-25 : U27, références composées du dossier de décisions en anglais
- Contexte : `atelier decisions` compose deux références qui ne sont écrites dans aucun document (« revue du chantier », « TDD écarté à la signature : tranches 1, 2 ») ; l'agent les recopie dans `review.md` quand l'utilisateur les conteste.
- Décision : dans un chantier anglais, elles s'écrivent « review of the work item » et « TDD dropped at signature : slices 1, 2 » ; leurs termes entrent au vocabulaire.
- Écarté : les garder en français, ou laisser le mélange que donnerait le code simplement paramétré.
- Conséquence : changer ces libellés après la livraison serait une rupture.

## 2026-12-25 : OD44, ligne d'OB hors forme et en français dans un chantier anglais
- OD44 : exception acceptée par l'utilisateur. Dans un chantier anglais, une ligne d'OB à la fois hors forme et au traitement français (« OB3 (repris) : écarté … ») passe pour une mention : le point manque au dossier de décisions sans message.
- Raison : trois erreurs réunies, cas improbable, de même nature que les titres français déjà acceptés.
- Écarté : repérer aussi les traitements français hors du français (2 à 3 lignes, réouverture des tests).
- À reprendre à la ligne d'AC-6 du bilan.

## 2026-12-25 : choix de l'implémentation de la tranche 16, validés avec le commit
- Références composées (U27) : trois termes sous `review` du vocabulaire (`ofWorkItem`, `droppedAtSignature`, `slicesPlural`). Écarté : un terme entier « revue du chantier », que d'autres modules écrivent en dur et que le test d'architecture refuserait.
- Historique : la langue d'un bilan est celle de la version montrée du chantier ; seule une langue inconnue supprime le verdict, pas un `slice` inconnu. Écarté : la langue de chaque ancienne version de la spec, qui coûtait des lectures git.
- Contestations et gel quitté : lus sans tenir compte de l'espace avant les deux-points (ADR 0059) ; la lecture du gel quitté est partagée avec `tdd.mjs`.
- Ancienne valeur `slice: chantier` dans l'historique git des specs : sans effet, rien à faire.

## 2026-12-25 : RD24, texte recopié dans un document
- Contexte : la CLI et les modèles donnent en français des textes que l'agent recopie dans les documents (raison de validation dans `review.md`, ligne `PR du client` du bilan).
- Décision : l'agent écrit dans la langue du document tout texte qu'il y recopie ; la consigne de langue le dit. La CLI continue d'afficher ces textes en français à l'utilisateur.
- Écarté : une phrase traduite par la CLI (deux versions de chaque phrase à tenir, 6 à 8 termes par langue) ; reporter au lot 6 d'EPIC-14.
- Conséquence : la tournure exacte peut varier, sans effet, car la CLI ne relit pas ces lignes.
- Exception (RD26, choix de l'utilisateur) : un nom de test, un chemin ou une référence se recopient tels quels, sinon ils ne désigneraient plus rien. Correction d'une demi-phrase, sans troisième revue.
