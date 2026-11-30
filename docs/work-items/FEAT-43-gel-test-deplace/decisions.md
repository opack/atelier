# Décisions : FEAT-43 Le gel accepte un test seulement déplacé

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-29 : deux tests figés contredits par la spec sont retirés en tranche 1
- Contexte : « en tranche 2, un fichier de test renommé compte comme supprimé [FEAT-7 AC-7] » (`test/tdd.test.mjs`) attend un refus du gel après un `git mv`, que AC-2 accepte ; le test de `removedTestLines` porte sur une fonction remplacée.
- Écarté : inverser l'attente du test de renommage, parce que AC-2 le couvre déjà dans le nouveau fichier ; garder `removedTestLines` pour son test, parce que ce serait du code mort.
- Conséquence : les deux tests sont retirés au commit des tests de la tranche 1 (pas de `slice_base` en tranche 1, le gel ne s'y oppose pas) ; les nouveaux tests vont dans `test/tdd-freeze.test.mjs`, `test/tdd.test.mjs` faisant déjà 387 lignes.

## 2026-11-29 : tranche 2 sans TDD
- Contexte : AC-6 et AC-7 portent sur des textes (reviewer, skills, site).
- Écarté : TDD oui, parce que des tests par mots-clés figés avant le texte n'apportent rien.
- Conséquence : les tests d'AC-6 et AC-7 s'écrivent avec le texte en tranche 2.

## 2026-11-29 : une ligne retirée s'apparie d'abord dans son propre fichier
- Contexte : un décompte global en ordre du diff attribuait à un fichier de seuls déplacements une ligne commune (`})`) perdue par un autre fichier, et citait le mauvais fichier (AC-4).
- Écarté : décompte global en un seul passage, parce qu'il fait citer à tort un fichier qui n'a rien perdu.
- Conséquence : appariement en deux passes, d'abord avec les lignes ajoutées du même fichier, puis avec celles de tout le diff ; le décompte reste en multiensemble.

## 2026-11-29 : OD1 documenté, OD4 reporté en tranche 2 pour moitié
- Contexte : vérification du surapprentissage de la tranche 1.
- OD1 (un fichier de seuls déplacements vers un autre fichier peut être cité à tort) : limite écrite dans le commentaire de `unmatchedRemovedLines` ; écarté : appariement par blocs, parce que 20 à 30 lignes d'heuristique dans la zone critique pour un message parfois imprécis, la décision de gel restant juste.
- OD4 : test pur de l'appariement dans le propre fichier ajouté en tranche 2 (sans TDD, sans réouverture) ; écarté : test du refus d'un fichier binaire, cas sans usage réel qui fonctionne déjà.

## 2026-11-29 : tranche 2, traitement de RD1, RD3 et OD4
- RD1 : consigne de laisser les lignes d'origine telles quelles (imports du fichier quitté compris) dans write-tests et le site, et « à l'identique » dans le message de refus ; écarté : traiter les imports à part dans le code, parce que ce serait une heuristique de plus dans la zone critique.
- RD3 : ligne découpée, commentaire de `candidatesDiff` complété ; écarté : retirer l'appel git `deleted` du gel, parce qu'il faudrait scinder `candidatesDiff`, partagé avec `committedTestChanges`, pour un coût négligeable.
- OD4 : test pur de l'appariement dans le propre fichier ajouté (tdd-freeze.test.mjs).
- AC-6 et AC-7 : tests par motifs simples sur les textes, en fin de tdd-freeze.test.mjs, puis déplacés dans test/docs.test.mjs, leur domaine (RD8).

## 2026-11-30 : FIX-42 fusionné d'abord, résolution de la fusion de main
- Contexte : FIX-42 (lot 3) a pris la version 0.12.0 et a écrit les règles de scission dans write-tests, build, implementer, reviewer et le site.
- Conséquence : version 0.13.0 ; write-tests et `site/cycle/tests.md` gardent la règle du gel de FEAT-43 avec un renvoi à la scission (RD19 de FIX-42, reporté ici) ; `reviewer.md` § Taille renvoie à la consigne des déplacements au lieu de la doubler ; `site/cycle/revue.md` aligné.
- RD16 : en tranche « TDD : non », implementer peut scinder en déplaçant à l'identique des tests d'une tranche précédente (build, implementer, site) ; remplace l'OD2 de FIX-42 (« ne scinde pas »). Écarté : s'aligner sur FIX-42, parce que cela contredit AC-7 et demanderait un amendement.
