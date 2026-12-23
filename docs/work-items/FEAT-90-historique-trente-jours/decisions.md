# Décisions : FEAT-90 Historique des chantiers sur 30 jours

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : chantier mené en TDD
- Contexte : décision obligatoire avant signature ; le plan de l'EPIC-73 l'envisageait.
- Écarté : sans TDD, parce que les règles (rebase, squash, clone superficiel) se cassent en silence.
- Conséquence : `tdd: yes`, valeur par défaut des tranches.

## 2026-12-23 : dans la page, décisions et débrayages visibles, autres commits repliés
- Contexte : environ 250 commits sur 30 jours sur ce dépôt, jusqu'à 94 pour un chantier.
- Écarté : tout déplié, parce que trop long ; un fil chronologique unique, parce qu'il s'écarte du « par chantier » de l'AC-3 de l'EPIC.
- Conséquence : un bloc par chantier, le plus récemment actif d'abord, avec un repli natif.

## 2026-12-23 : les commits non rattachés sont comptés, pas devinés
- Contexte : les titres de PR squashées (`[<ID>] Titre (#n)`) et les fusions de `main` ne suivent pas `commitFormat`.
- Écarté : les ignorer en silence, parce que le lecteur croirait l'historique complet ; lire aussi `[<ID>] Titre`, parce que c'est une règle de plus que l'AC-3 de l'EPIC.
- Conséquence : une ligne « N commits non rattachés » ; un squash qui livre un chantier reste montré par ses décisions.

## 2026-12-23 : une spec directement `done` et signée compte comme une signature
- Contexte : après un squash et la suppression de la branche, aucun commit ne fait passer la spec à `signed` (vérifié sur `26da716`).
- Écarté : la lettre de l'AC-3 de l'EPIC, parce que presque aucune signature d'un chantier livré ne serait montrée.
- Conséquence : règle acceptée par l'utilisateur ; l'AC-3 de l'EPIC-73 est amendé le même jour.

## 2026-12-23 : traitement de la relecture de spec (SB1 à SB3, SD1 à SD11)
- Contexte : premier passage de `spec-critic` ; l'utilisateur a accepté tous les traitements proposés.
- Corrigés dans la spec : SB1 à SB3, SD1 à SD4, SD6 à SD8, SD10, SD11.
- Documentés sans corriger : SD5 (la première valeur reste), parce que le cas est rare et demanderait de définir une « version actuelle » ; SD9 (anciens emplacements), parce que l'ADR 0037 exclut la double lecture.
- SB1 : lire toute ligne du message ne suffit pas quand le squash ne reprend pas les messages (vérifié sur `eec07d3`, FIX-123, dont le débrayage n'est plus sur `main`).
- Conséquence : AC-3 et AC-14 de l'EPIC-73 amendés ; suite à inscrire au bilan : à la clôture, reporter les débrayages dans le message de squash.

## 2026-12-23 : traitement de la relance de spec (SD12 à SD17)
- Contexte : second passage de `spec-critic`, sans point bloquant ; l'utilisateur a accepté les traitements proposés.
- Corrigés dans la spec : SD12 à SD16.
- Documenté sans corriger : SD17, parce qu'une clé de contrat de plus pèse plus lourd qu'un cas rare.
- Conséquence : AC-14 de l'EPIC-73 amendé (rattachement par la décision que porte le commit).

## 2026-12-23 : plan validé, en sept tranches
- Contexte : proposition du planner, validée par l'utilisateur ; tranche 7 (skill et site) sans TDD, parce que c'est du texte.
- Écarté : hash courts de `mergeCommits` (un appel de plus, longueur de commande sous Windows) ; un `for-each-ref` propre à l'historique ; le trailer dans `VOCABULARY`, parce qu'il ne se traduit pas ; la section en dernier dans la page.
- Conséquence : `plan.md` ; la borne d'appels git de FEAT-88 AC-10 est remplacée dans son test.

## 2026-12-23 : cinq précisions de la spec, tranchées à la conception
- Contexte : manques relevés par le planner ; ils complètent la spec sans la contredire.
- `commitFormat` invalide : aucun rattachement par le sujet, et un avertissement sur la sortie d'erreur (règle d'EPIC-73 pour une configuration invalide). Test à la tranche 1.
- Décision d'un chantier inconnu (renuméroté, supprimé de toutes les branches) : non montrée. Test à la tranche 2.
- Signataire « Claude » écrit en session cloud puis corrigé dans un autre commit : la première valeur reste (SD5), cas cité dans les Limites du site ; la cause relève de FIX-104.
- Commit daté après `generatedAt` : hors fenêtre.
- « Jour » d'un commit : jour UTC, comme `signed_at`.
- Écarté : un amendement pour les deux premiers, parce qu'aucun critère signé ne change.

## 2026-12-23 : une décision humaine se reconnaît dans les documents, jamais à l'auteur git
- Contexte : règle posée par la spec et l'EPIC-73, que la publication (FEAT-93) et la future app de gestion devront suivre.
- Écarté : la laisser dans la seule spec, parce qu'elle ne s'imposerait pas aux chantiers suivants.
- Conséquence : ADR proposé, à accepter ou rejeter avant la clôture.
- Portée : projet, ADR 0060

## 2026-12-23 : relecture de l'ADR 0060 (AD1 à AD6)
- Contexte : passage de `spec-critic`, sans point bloquant ; l'utilisateur a retenu les six précisions.
- Conséquence : l'ADR fixe la valeur et la date montrées (AD1), les ancêtres d'une fusion (AD2), la portée au-delà des trois décisions (AD3), la lecture à l'emplacement actuel (AD4), et dit ses limites (AD5, AD6).

## 2026-12-23 : ADR 0060 acceptée par Opack

## 2026-12-23 : un chantier sans action dans la fenêtre est absent de `history.workItems`
- Contexte : ni la spec ni le plan ne le disaient ; relevé à l'écriture des tests de la tranche 1, tranché par l'utilisateur.
- Écarté : le lister vide, parce que le modèle grossirait (environ 100 chantiers sur ce dépôt) et que la page devrait filtrer.
- Conséquence : le modèle ne porte que des actions ; un test de la tranche 1 le fige.

## 2026-12-23 : le test de FEAT-88 AC-10 change de nom avec sa borne
- Contexte : son nom annonce « aucun de plus que list --ready sans bilan », faux dès que l'historique lit git ; retrait autorisé par l'utilisateur.
- Écarté : garder le nom, parce qu'il annoncerait une borne que le test ne vérifie plus.
- Conséquence : seul ce membre de phrase est retiré ; aucune assertion ne change.

## 2026-12-23 : la liste figée des clés du modèle (FEAT-88 AC-1) gagne `history`
- Contexte : `overview-follow-ups.test.mjs` exige la liste exacte des clés ; oublié au plan, relevé par `test-reviewer`, tranché par l'utilisateur.
- Écarté : ne mettre `history` au modèle que si l'appelant le fournit, parce qu'une clé obligatoire du contrat pourrait manquer en silence.
- Conséquence : `history` entre `problems` et `unavailable` ; `plan.md` complété.

## 2026-12-23 : la fin de l'AC-10 (décisions montrées sans rattachement par le sujet) se teste en tranche 2
- Contexte : les décisions sont vides en tranche 1 et aucune tranche ne couvrait ce point ; relevé par `test-reviewer`, tranché par l'utilisateur.
- Écarté : une simple note au plan, parce que rien n'obligerait à écrire le test.
- Conséquence : AC-10 ajouté aux AC de la tranche 2, avec un test sur une spec signée (`commitFormat` à `null` et sans `<ID>`).

## 2026-12-23 : points OD1 à OD4 de l'overfit-checker (tranche 1), tous corrigés
- Contexte : premier passage, sans point bloquant ; l'utilisateur a tranché chaque point.
- OD1 (corriger) : une date de commit hors limites faisait échouer toute la commande ; les secondes restent des nombres, la date n'est écrite que pour les commits de la fenêtre.
- OD2 (corriger) : une adresse précédée de `]`, `)` ou `"` n'était pas réduite, et un nom très long prenait plusieurs secondes.
- OD3 (corriger) : l'ordre promis par le contrat (du plus récent au plus ancien) n'était vérifié par aucun test.
- OD4 (corriger ici) : un sujet qui contient deux fois le motif était rattaché au dernier identifiant ; le premier gagne, dans `subjectPattern` (`lib/conventions.mjs`), partagé avec `next-id` et la clôture des suites.
- Écarté pour OD4 : un FIX séparé ou une limite documentée, parce que l'historique garderait une erreur silencieuse.
- Conséquence : tests rouverts pour ajouter les quatre cas ; `lib/conventions.mjs` ajouté aux fichiers touchés du plan.

## 2026-12-23 : OD1 abandonné, aucun code pour un cas tordu et improbable
- Contexte : une date de commit que `Date` ne représente pas ne vient que d'un commit forgé ou d'un outil bogué ; la section « Incohérences » (`staleProblems`) a le même défaut. L'utilisateur refuse d'alourdir le code pour ce genre de cas, et revient sur son accord pour OD1.
- Écarté : corriger l'historique, corriger `lib/problems.mjs`, ouvrir un FIX.
- Conséquence : ni code ni test pour OD1, ni suite au bilan ; `atelier overview` échoue avec « Invalid time value » sur un tel commit. Pour OD2, pas de test de durée sur un nom d'auteur très long : seules les formes d'adresses sont traitées. OD3 et OD4 inchangés.

## 2026-12-23 : noms d'auteur, seules les formes courantes sont traitées (OD2 réduit, OD4 gardé)
- Contexte : l'utilisateur a précisé la limite entre rare et courant, après avoir refusé le code pour des cas improbables.
- Écarté : traiter `x[bot]@…`, `jean(dev)@…` et `"Jean Dupont"@…`, parce que ces formes sont rares ; elles s'affichent entières.
- Conséquence : un test couvre les formes courantes, `@jeandupont` laissé tel quel et `Jean Dupont (jean@x.fr)` réduit à `Jean Dupont (jean)` ; `withoutAddresses` ne change pas. OD4 (premier identifiant d'un sujet) est gardé.

## 2026-12-23 : choix d'implémentation de la tranche 1
- Contexte : points que la spec et le plan laissaient ouverts, tranchés à l'implémentation.
- Graphe lu avec `--ignore-missing` : un `HEAD` sans commit ne fait pas échouer la commande. Écarté : vérifier `HEAD` d'abord, parce que c'est un appel git de plus.
- `committedAt` écrit en UTC, comme les autres dates du modèle. Écarté : `%cI`, parce qu'il garde le fuseau de chaque auteur de commit.
- Ordre fixé dans le modèle (du plus récent au plus ancien, ordre topologique à la même seconde). Écarté : le tri dans la page, parce qu'elle n'a pas les parents.
- Conséquence : `gitRaw` accepte une entrée standard (`input`), pour lire les détails des seuls commits de la fenêtre.

## 2026-12-23 : une adresse de forme inhabituelle est affichée telle quelle, et c'est dit
- Contexte : RD2 de la revue 1 ; l'utilisateur précise son intention pour OD2 : ce qui ne se lit pas facilement comme une adresse n'est pas exclu, il s'utilise tel quel, et cela se dit.
- Écarté : un avertissement à l'exécution, parce que c'est du code et un test pour une forme rare.
- Conséquence : AC-12 à amender (`/atelier:amend`), limite à écrire sur le site en tranche 7 ; les commentaires du contrat le disent déjà (RD1). Aucun changement de code.

## 2026-12-23 : trois tests ajoutés après relecture (tranche 2), trois écartés
- Contexte : `test-reviewer` propose six ajouts, sans décision ; l'utilisateur en retient trois.
- Retenus : l'ordre des chantiers qui ont à la fois une décision et des commits ; un descendant éloigné qui porte la même signature, à la même date ou daté avant ; un commit de décision dont le sujet nomme un autre chantier.
- Écarté : la signature au tout premier commit d'un dépôt complet, deux commits sans lien à la même seconde (plus petit hash, SD1) et un `signed_at` vide, parce que ces cas sont improbables.
- Conséquence : la spec garde ces trois règles, sans test ; seule la revue les vérifie.

## 2026-12-23 : date d'une décision montrée telle qu'écrite, seul le format `AAAA-MM-JJ` est lisible
- Contexte : la spec ne dit ni la forme de `date` dans le modèle, ni ce qu'est une date illisible ; figé par les tests de la tranche 2, accepté par l'utilisateur.
- Écarté : lire `08/12/2026`, parce que JavaScript le comprend comme le 12 août.
- Conséquence : `date` reprend `signed_at` ou la ligne « Date » du bilan ; sinon, le `committedAt` du commit, avec `dateFromCommit` à `true`.

## 2026-12-23 : choix d'implémentation de la tranche 2
- Contexte : points que la spec et le plan laissaient ouverts, tranchés à l'implémentation, validés par l'utilisateur ; `overfit-checker` n'a levé aucun point.
- Une date impossible (`2026-02-30`) compte comme illisible, par `isRealDate`. Écarté : un motif seul, qui l'accepterait.
- Le verdict et sa date sont les premières lignes `- Verdict :` et `- Date :` visibles du bilan. Écarté : les chercher dans leur seule section, parce que tous les bilans suivent le template et qu'il faudrait un titre de plus dans `VOCABULARY`.
- En compagnon, aucun document n'est lu dans le dépôt du projet : pas de décision montrée avant la tranche 5. Écarté : y lire le dossier des chantiers, qui peut contenir des fichiers du client.
- Conséquence : l'ordre verdict puis signature d'un même commit (SD14) est codé, sans test ; à figer en tranche 3, avec l'AC-5.

## 2026-12-23 : relecture des tests de la tranche 3
- Contexte : points relevés par `test-writer` et `test-reviewer`, tranchés par l'utilisateur.
- `dateFromCommit` vaut `false` pour une fusion (et pour une clôture, tranche 5) : il ne signale qu'une date de document absente ou illisible. Écarté : `true`, parce que la page devrait traiter la fusion à part. Le contrat le dira.
- AC-13 ajouté aux AC de la tranche 3 : une fusion déjà portée par la limite d'un clone superficiel n'est pas montrée. Écarté : s'en remettre au test de FEAT-100, qui ne voit pas ce que l'historique en fait.
- Le test des trois modes de fusion vérifie aussi le nombre de commits non rattachés.
- Conséquence : `plan.md` complété ; un test et deux assertions de plus avant le gel.

## 2026-12-23 : choix d'implémentation de la tranche 3, et OD5
- Contexte : points que la spec et le plan laissaient ouverts, tranchés à l'implémentation, validés par l'utilisateur.
- La branche de référence est lue par son ref complet, ou `HEAD` si c'est la branche courante. Écarté : son nom court, qu'un tag homonyme pourrait détourner.
- Les fusions sont cherchées pour tous les chantiers connus. Écarté : les seuls chantiers dont un document change dans la fenêtre, parce qu'un commit de fusion récent peut apporter une clôture ancienne.
- `--no-show-signature` est ajouté à la recherche partagée avec `atelier branches`. Écarté : la laisser telle quelle, parce que `log.showSignature` brouillerait la sortie relue.
- OD5 (`overfit-checker`) : aucun test ne couvre un commit de fusion qui livre plusieurs chantiers, cas que le code traite bien. Test à écrire en tranche 4. Écarté : rouvrir les tests de la tranche 3, plus long pour le même résultat.
- Conséquence : AC-7 ajouté à la tranche 4 du plan. L'historique fait 8 appels git, le maximum que permet le test de FEAT-88 AC-10 : les débrayages devront se lire dans un appel existant.

## 2026-12-23 : écriture des tests de la tranche 4
- Contexte : points relevés par `test-writer`, tranchés par l'utilisateur.
- Raison répétée : une même raison sur plusieurs lignes d'un message n'est gardée qu'une fois, à sa première place. Un squash qui concatène les messages la répète autant de fois que de commits. Écarté : une raison par ligne, lettre de la spec, parce que la page répéterait le même texte.
- Squash local : `git merge --squash` avec le message par défaut de git indente les messages repris, la ligne ne commence plus par `Atelier-Bypass: ` et ce débrayage n'est pas montré. La règle de la spec reste. Écarté : accepter une ligne indentée, parce qu'une citation indentée compterait comme un débrayage.
- Conséquence : une assertion de plus avant le gel ; une phrase de plus dans Limites, ajoutée à la tranche 7 du plan.

## 2026-12-23 : choix d'implémentation de la tranche 4, et OD6
- Contexte : points que la spec et le plan laissaient ouverts, tranchés à l'implémentation, validés par l'utilisateur.
- `BYPASS_TRAILER` est dans `lib/write-guard.mjs`. Écartés : `lib/common.mjs`, prévu au plan, qui compte déjà 400 lignes ; `lib/vocabulary.mjs`, parce que ce n'est pas un terme de document de chantier.
- Le `branch:` qui rattache est celui de la version affichée du chantier, comme pour les débrayages actifs de FEAT-89. Écarté : réunir ceux de toutes les versions connues, qui ferait compter des en-têtes périmés.
- Les débrayages restent dans `lib/history.mjs`, loin des 400 lignes. Écarté : `lib/history-bypasses.mjs`.
- Aucun appel git de plus : les messages se lisent dans l'appel des commits de la fenêtre, les pointes des branches dans le `for-each-ref` de l'index.
- OD6 (`overfit-checker`) : dans un clone superficiel, un débrayage de la branche par défaut sans identifiant peut être attribué à tort à un chantier, quand cette branche a avancé de plus que la profondeur du clone. À documenter dans Limites. Écarté : ne rien rattacher par la branche dans un clone superficiel, parce que les bons rattachements disparaîtraient aussi en session cloud.
- Conséquence : plan corrigé ; une phrase de plus dans Limites, en tranche 7. Tranche 5 : le dépôt du projet devra recevoir ses propres branches et sa propre branche par défaut.

## 2026-12-23 : choix d'implémentation de la tranche 5
- Contexte : points que la spec et le plan laissaient ouverts, tranchés à l'implémentation, validés par l'utilisateur.
- Une ligne `Atelier-Bypass:` dans un commit du compagnon n'est pas un débrayage : ce commit est traité comme un commit ordinaire. L'AC-15 dit « les débrayages du dépôt du projet ». Écarté : les montrer aussi. Sans test : `atelier commit-docs` n'écrit que le sujet, le cas demanderait un commit écrit à la main.
- En compagnon, les branches du projet et sa branche par défaut sont lues une seule fois et partagées avec la section des incohérences. Écarté : un second `for-each-ref` propre à l'historique.
- L'indicateur de clone superficiel est passé à la recherche des fusions. Écarté : un second `rev-parse` par dépôt.
- `branchAttachments` n'est pas retouchée. Écarté : arrêter la propagation aux commits déjà livrés, sans effet visible à l'échelle de ce dépôt.
- Conséquence : 18 appels git sur ce dépôt au lieu de 19 ; 23 au lieu de 16 dans un compagnon, nombre constant. Plan complété.

## 2026-12-23 : la liste figée des sections de la page (FEAT-89 AC-21) gagne « Historique »
- Contexte : ce test exige la liste exacte des titres à partir de « Prêts et bloqués ». La section « Historique », placée par le plan entre « Incohérences » et « Relations », le rendrait rouge. Décidé par l'utilisateur.
- Un titre s'ajoute à la liste attendue, une seule ligne change. Écartés : ne comparer que l'ordre des quatre sections, qui affaiblit l'assertion ; placer la section avant « Prêts et bloqués », qui contredit le plan.
- Conséquence : tests rouverts pour cette seule ligne ; la prochaine section ajoutée à la page demandera la même retouche.

## 2026-12-23 : choix d'implémentation de la tranche 6
- Contexte : points que la spec et le plan laissaient ouverts, tranchés à l'implémentation, validés par l'utilisateur.
- En compagnon, la mention est « Clôtures non disponibles ». Écarté : « Fusions » partout, mot qui n'y désigne rien. Aucun test ne fixe ce texte.
- En compagnon, le nombre de commits non rattachés précise « (dépôts du projet et du compagnon) ». Écarté : le texte unique, qui laisserait croire qu'il s'agit des seuls commits du projet. Aucun test ne fixe ce texte.
- La page garde l'ordre du modèle et ne trie que pour mêler décisions et débrayages. Écarté : retrier ce que le contrat garantit déjà.
- `overview-page-history.mjs` reçoit aussi `reasonText`, le texte des codes d'indisponibilité. Écarté : le recopier, ou importer la page (cycle).
- L'auteur du commit d'une décision n'est pas affiché : il se lirait comme celui de la décision. Ni hash ni dépôt ne sont affichés : la spec ne les demande pas.
- Conséquence : page de ce dépôt de 375 à 434 Ko ; plan précisé.

## 2026-12-23 : trois pages du site complétées hors du plan
- Contexte : `reference/configuration.md`, `guide/demarrage-rapide.md` et `fondations/chantier.md` décrivent la vue d'ensemble ou `commitFormat` et devenaient incomplètes. Tranche 7, validé par l'utilisateur.
- Une phrase ou quelques mots ajoutés dans chacune. Écarté : s'en tenir aux deux pages du plan, qui laisserait le site se contredire.
- Dans Commandes, « le modèle ne contient que des codes » est reformulé : il porte maintenant des noms d'auteur, des sujets et des verdicts tels qu'écrits.
- Conséquence : plan complété.

## 2026-12-23 : fusion de main avant la revue du chantier
- Contexte : 13 commits de `main`, deux conflits. Résoudre du code après la revue du chantier l'aurait rendue obsolète. Décidé par l'utilisateur.
- `gitRaw` reçoit un seul objet d'options `{ encoding, input }`, qui réunit l'ajout de `main` et celui du chantier ; l'appel de `version-bump.mjs` est adapté. Écarté : deux paramètres positionnels, peu lisibles.
- Conséquence : la revue du chantier porte sur le code fusionné.
