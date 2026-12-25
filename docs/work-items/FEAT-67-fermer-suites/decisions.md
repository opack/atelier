# Décisions : FEAT-67 Fermer une suite depuis /atelier:follow-ups

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-03 : la fermeture d'une suite « en cours » est refusée
- Contexte : une suite citée par un chantier ni `done` ni `abandoned` est déjà prise en charge ; la fermer à la main ferait doublon avec la fermeture automatique à la clôture de ce chantier.
- Écarté : prévenir sans refuser, parce que la suite fermée resterait citée par un chantier qui croit la traiter.
- Conséquence : AC-5 ; pour l'écarter vraiment, abandonner le chantier qui la traite ou retirer la référence de son `rel_origin`.

## 2026-12-03 : le texte de fermeture passe par l'entrée standard
- Contexte : relecture de la spec ; un texte entre guillemets doubles fait exécuter ses backticks par le shell, une apostrophe casse un texte entre apostrophes simples.
- Écarté : la règle d'échappement `'\''` des autres skills, parce que c'est précisément l'échappement qu'un modèle rate ; l'entrée standard n'a qu'un chemin.
- Conséquence : `atelier close-follow-up <ID>/Fn <done|dismissed>` sans texte en argument (AC-1, AC-8).

## 2026-12-03 : aucune fermeture sur la branche par défaut
- Contexte : relecture de la spec ; sur la branche par défaut, « la fermeture compte une fois la branche fusionnée » est faux, et la branche par défaut passe par PR.
- Écarté : avertir sans refuser, parce que le commit resterait local ou divergerait ; même règle que `/atelier:new`, qui ne laisse jamais de brouillon sur la branche par défaut.
- Conséquence : AC-9 ; le skill propose de créer une branche d'abord.

## 2026-12-03 : chantier renuméroté de FEAT-65 en FEAT-67
- Contexte : collision d'identifiant ; un autre chantier, `feat/FEAT-65-statut-en-fin-de-reponse`, a pris FEAT-65 vingt minutes plus tôt dans une session parallèle, avant que son brouillon soit visible au `next-id` de celui-ci.
- Écarté : renuméroter l'autre, parce qu'il est arrivé en premier et qu'il est plus avancé (tests de la tranche 1 écrits).
- Conséquence : spec et journal recopiés sans autre changement que l'identifiant, signature conservée (contenu signé identique) ; la branche `feat/FEAT-65-fermer-suites` est supprimée.

## 2026-12-03 : trois tranches, skills et documentation réunis
- Contexte : le planner proposait quatre tranches, dont deux de texte seul (skill `follow-ups`, puis skill `close` et documentation, une soixantaine de lignes en tout).
- Écarté : deux tranches de texte, parce qu'elles coûtent une revue de plus sans rien protéger de plus.
- Conséquence : tranche 3 « Skills et documentation », TDD : non, AC-8 à AC-11.

## 2026-12-03 : le texte passe par un heredoc, éprouvé pour de vrai en tranche 3
- Contexte : pendant le tri du 2026-12-02, un antislash écrit dans un heredoc `<<'EOF'` a été perdu (cause non établie : harnais ou rédaction).
- Écarté : un fichier temporaire écrit avec Write comme chemin par défaut, parce que `hook-guard` intercepte Write ; il reste le repli si l'essai échoue.
- Conséquence : la tranche 3 essaie le heredoc avec un texte qui contient `\b`, des backticks et une apostrophe.

## 2026-12-03 : la commande affiche trois lignes stables
- Contexte : AC-1 exige la référence normalisée et le chemin, AC-8 veut que le skill montre la ligne écrite.
- Conséquence : la commande affiche la référence, le chemin relatif à la racine et la ligne écrite ; le skill reprend ces valeurs sans les recalculer.

## 2026-12-03 : fichier sans fin de ligne finale gardé ainsi, texte nettoyé des espaces de bord
- Contexte : précisions laissées ouvertes par la spec (AC-3, AC-6).
- Écarté : ajouter une fin de ligne finale au fichier, parce que rien d'autre que l'insertion ne doit changer ; garder les espaces de bord, parce que le lecteur relit le texte de fermeture avec `trim`.
- Conséquence : tests de la tranche 1 et de la tranche 2.

## 2026-12-03 : la contre-lecture compare toute la lecture du bilan, avant et après
- Contexte : tranche 1, implémentation de `closeFollowUp` (AC-7).
- Écarté : ne vérifier que la fermeture de la suite visée, parce qu'un texte pourrait créer une autre suite ou un titre sans être vu.
- Conséquence : seule la suite visée peut changer ; une suite déjà fermée est aussi refusée par la contre-lecture (la première fermeture lue l'emporte), d'où l'ordre des contrôles en tranche 2 (refus d'AC-5 avant `closeFollowUp`).

## 2026-12-03 : `closeFollowUp` refuse d'emblée les entrées invalides
- Contexte : tranche 1 ; genre inconnu, date invalide, texte vide après `trim`, identifiant introuvable.
- Écarté : laisser la contre-lecture les rejeter, parce que son message ne nommerait pas la vraie cause.
- Conséquence : un `\r` isolé, ` ` ou ` ` dans le texte n'est refusé que par la contre-lecture, avec son message générique (le `.` des expressions du lecteur ne les traverse pas) ; la commande de la tranche 2 refuse les textes sur plusieurs lignes (AC-6) avec `/[\r\n  ]/`, et le teste (RD2).

## 2026-12-03 : OD1 et OD3 reportés en tranche 2
- Contexte : vérification de surapprentissage de la tranche 1.
- OD1 : une suite déjà fermée est refusée par la contre-lecture avec un message qui accuse le texte ; la commande de la tranche 2 fait les refus d'AC-5 avant `closeFollowUp`, avec un test.
- OD3 : aucun test ne couvre une suite à lignes de continuation seules (AC-3) ; le cas s'ajoute à l'écriture des tests de la tranche 2, les tests de la tranche 1 étant figés.

## 2026-12-03 : une ligne de fermeture mal formée reste en place sous la fermeture ajoutée
- Contexte : revue 1 de la tranche 1 (RD5) ; fermer une suite qui porte déjà une ligne de fermeture mal formée ajoute la ligne valide dessous.
- Écarté : retirer ou corriger la ligne mal formée, parce que modifier une ligne existante est hors périmètre (§2).
- Conséquence : la ligne valide l'emporte ; le skill `follow-ups` le mentionne en tranche 3.

## 2026-12-04 : refus d'AC-5 avant `closeFollowUp`, par `closeRefusal` (OD1 traité)
- Contexte : tranche 2 ; la contre-lecture refuse aussi une suite déjà fermée, mais avec un message qui accuse le texte.
- Conséquence : `closeRefusal(followUp, citing)` donne le message de chacun des trois refus (genre et date de la fermeture ; chantier et `done_at` ; chantiers et branches, « ici » pour l'arbre courant, avec la sortie : abandonner le chantier ou retirer la référence de son `rel_origin`).

## 2026-12-04 : `closeFollowUp` rend la ligne écrite
- Contexte : la commande affiche la ligne écrite (troisième ligne de sa sortie).
- Écarté : recomposer la ligne dans la commande, parce que cela dupliquerait le format de `closeFollowUp`.

## 2026-12-04 : branche par défaut contrôlée avant l'index des chantiers
- Contexte : ordre des contrôles de la commande, du moins cher au plus cher.
- Conséquence : sur la branche par défaut, la commande refuse sans lire les autres branches.

## 2026-12-04 : cas AC-7 `<!--` de la commande retiré des tests
- Contexte : le test exigeait le refus de `voir <!-- masque la suite` ; un `<!--` en milieu de ligne n'ouvre aucun commentaire (lecteur d'atelier comme CommonMark), le bilan relu ferme bien la suite.
- Écarté : refuser `<!--` dans le texte (amendement), parce que cette règle ne protège de rien.
- Conséquence : la contre-lecture est inatteignable depuis la commande (un texte multi-ligne est refusé avant, AC-6) ; AC-7 reste couvert par le test de `closeFollowUp` de la tranche 1.

## 2026-12-04 : points de surapprentissage de la tranche 2
- OD5 corrigé : refus sans branche courante (HEAD détachée), message distinct de celui de la branche par défaut ; sans test (tests figés).
- OD6 corrigé : refus d'un argument en trop, avant la lecture de l'entrée standard (le texte passe sur l'entrée standard, jamais en argument) ; sans test (tests figés).
- OD8 corrigé : exemple de nom de branche retiré du refus sur la branche par défaut (il pouvait contredire `branchFormat`).
- OD4 reporté : `assertRefused` prend un plantage de Node pour un refus (sortie 1, chemin dans la trace) ; à exiger l'absence de trace de pile à la prochaine réouverture des tests, avec des tests pour OD5 et OD6.
- OD7 reporté : `closeRefusal` sans test pur (« (ici) » et sortie proposée non vérifiés) ; même réouverture.
- OD9 écarté : un bilan qui n'est pas en UTF-8 serait réécrit au-delà de l'insertion (U+FFFD), parce qu'atelier écrit ses bilans en UTF-8 et que le diff du commit le montrerait.

## 2026-12-04 : OD4 à OD7 traités dans la tranche 2 (RD7)
- Contexte : revue 1 de la tranche 2 ; la tranche 3 est « TDD : non », le report « à la prochaine réouverture » revenait à jamais.
- Conséquence : tests rouverts et regelés (20fb621) : `assertRefused` refuse une trace de pile, refus HEAD détachée et argument en trop testés, test pur de `closeRefusal` ; le message « en cours » s'accorde au nombre de chantiers, possessif compris (« son » / « leur ») (RD10).

## 2026-12-04 : le skill passe le texte par un heredoc `<<'EOF'`, sans repli
- Contexte : tranche 3, essai réel dans un dépôt jetable, par l'outil Bash, avec un texte qui contient `\b`, `\d`, des backticks, `$HOME`, `"$(id)"` et une apostrophe : la ligne écrite dans le bilan les contient tels quels (vérifié octet pour octet).
- Écarté : le repli par fichier du scratchpad lu par `<`, parce que l'essai n'a perdu aucun caractère ; la perte du tri du 2026-12-02 venait de la rédaction, pas du harnais.
- Conséquence : autre délimiteur entre apostrophes (`FIN_TEXTE`) si le texte contient une ligne `EOF`.

## 2026-12-04 : une demande sans référence `<ID>/Fn` explicite renvoie à la liste
- Contexte : tranche 3, AC-9.
- Écarté : proposer une fermeture déduite de la demande, parce que la spec exige une référence explicite.

## 2026-12-04 : le skill compare la ligne écrite au texte avant de commiter (RD12)
- Contexte : revue 1 de la tranche 3 ; l'essai du heredoc ne contenait que des antislashs isolés. Refait par le reviewer, un antislash double ressort simple, réduit avant le shell (entre l'agent et l'outil), pas par le heredoc. L'entrée « le skill passe le texte par un heredoc `<<'EOF'`, sans repli » concluait donc trop vite que rien ne se perd.
- Écarté : le repli par fichier du scratchpad, parce qu'il passerait par la même couche.
- Conséquence : heredoc gardé ; le skill compare la troisième ligne affichée au texte de l'utilisateur et, si elle diffère, ne commite pas et lance `git restore <bilan>`.

## 2026-12-04 : la règle « pas de fermeture sur la branche d'un SPIKE » reste dans le skill (RD17)
- Contexte : revue du chantier ; le refus sur la branche par défaut est dans la commande (ADR 0002), celui sur la branche d'un SPIKE seulement dans le skill (RD14), qui lit `atelier status --json`.
- Écarté : le refus dans la commande dans ce chantier, parce qu'il lui ferait résoudre le chantier actif (nouveau couplage) pour un cas sans usage réel, et que l'erreur reste visible : `atelier close-check` du SPIKE refuse le bilan étranger.
- Conséquence : reporté en suite du bilan (déplacer le refus dans `atelier close-follow-up`, avec un test et un amendement).
