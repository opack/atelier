# Décisions : TEC-64 Essai d'atelier sur un dépôt client

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : l'ADR qui remplace 0011 se rédige avant l'essai
- Contexte : une friction corrigée pendant l'essai peut toucher un format lu par le code (registre, configuration du compagnon, en-têtes) ; il faut savoir quelle règle suivre.
- Écarté : le rédiger à la clôture, parce que les corrections de l'essai seraient faites sous une règle déjà caduque.
- Conséquence : tranche 3, avant l'essai ; l'ADR reste proposé, donc modifiable après l'essai, et s'accepte en tranche 6. Le fond (migration outillée, rupture détectée et annoncée, double lecture) se tranche en tranche 3 avec Didier.

## 2026-12-09 : seules les tranches de code suivent le TDD
- Contexte : `tdd: yes` dans la spec ; ADR, essai et clôture n'ont pas de paire entrée / sortie à tester.
- Écarté : tout en TDD, parce que des tests sur un constat manuel ou une version seraient factices.
- Conséquence : tranches 1 et 2 en TDD, 3 à 6 sans ; une tranche de correction insérée pendant l'essai est en TDD.

## 2026-12-09 : le registre est contrôlé en tête de la garde, sans git, avec un motif qui cite le chemin du registre
- Contexte : tranche 1, le registre doit être refusé partout où la garde tourne, avec le même motif.
- Écarté : citer le chemin écrit (comme les autres fichiers d'état), parce qu'il varie (lien, `..`) et que le motif doit être identique dans tous les modes ; contrôler après `resolveConfig`, parce qu'il lance git.
- Conséquence : `registryRefusal` (pur) en tête de `decideWrite`, et `denyRegistryWrite` en tête de `guardWrite`, avec la casse du système de fichiers (`ignoresCase()`, OD1) ; le refus du registre devenu mort dans `unusableCompanionRefusal` est retiré (OD2). Le site dit la limite : une écriture par commande (Bash, PowerShell) n'est pas vue par la garde (OD4).

## 2026-12-09 : OD3 écarté, une erreur de résolution du chemin laisse passer l'écriture là où atelier est muet
- Contexte : `canonicalPath` relance une erreur autre que ENOENT/ENOTDIR (boucle de liens, accès refusé) ; `hookGuard` ne refuse sur erreur que dans un projet atelier ou un compagnon.
- Écarté : refuser le registre sur erreur de résolution, parce que ça change le garde-fou (ADR 0004 : une erreur ne bloque pas là où atelier est muet) pour un chemin fabriqué exprès.
- Conséquence : limite acceptée, sans test.

## 2026-12-09 : la limite « hors projet atelier » de l'ADR 0020 est levée par la tranche 1 (RD2)
- Contexte : l'ADR 0020 (accepté, figé) dit en Conséquences que, dans un dépôt sans atelier, la garde ne tourne pas et qu'un registre vidé depuis là rend atelier muet sans signal. Depuis la tranche 1, la garde refuse le registre partout où elle tourne, même dans un dépôt muet ou hors de tout dépôt git.
- Écarté : un ADR qui remplace 0020 pour cette seule phrase, parce que la Décision de l'ADR reste juste et que le poids d'une acceptation ne se justifie pas.
- Conséquence : restent l'écriture par une commande (Bash, PowerShell), que le site documente, et l'erreur de résolution du chemin là où atelier est muet (OD3, ci-dessus) ; le bilan reprend cet écart de texte de l'ADR 0020.
