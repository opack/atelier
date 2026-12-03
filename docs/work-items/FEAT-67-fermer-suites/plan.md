# Plan : FEAT-67 Fermer une suite depuis /atelier:follow-ups

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un seul lecteur des suites : `readFollowUpsSection` retient en plus, pour chaque suite, `line`, `lastLine` (dernière ligne de continuation ou de sous-élément) et `subIndent`. Une fonction pure `closeFollowUp(reportText, id, { kind, date, text })` insère la ligne par position dans le texte brut (fin de ligne voisine, fichier sans fin de ligne finale gardé ainsi) puis relit le résultat et refuse s'il ne ferme pas exactement la suite visée (AC-7). `closeRefusal(followUp, citing)` distingue les trois refus d'AC-5. La commande `atelier close-follow-up <ID>/Fn <done|dismissed>` lit le texte sur l'entrée standard (refus si terminal), fait tous ses contrôles du moins cher au plus cher, branche par défaut comprise (`defaultBranchOf`), puis écrit et affiche trois lignes stables : référence normalisée, chemin relatif, ligne écrite. Le skill passe le texte par un heredoc à délimiteur entre apostrophes.

Écarté : un repérage séparé des positions dans la fonction d'insertion (il dupliquerait les règles du lecteur et divergerait) ; un fichier temporaire écrit avec Write pour le texte (`hook-guard` intercepte Write), gardé comme repli si le heredoc perd des caractères (tranche 3).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `plugins/atelier/lib/follow-ups.mjs` : positions des suites dans `readFollowUpsSection`, `closeFollowUp`, `closeRefusal` (environ 340 lignes, sous 400).
- `plugins/atelier/lib/cli/follow-ups.mjs` : commande `close-follow-up`, lecture brute de l'entrée standard.
- `plugins/atelier/lib/cli.mjs` : entrée `close-follow-up` dans la table des commandes.
- `plugins/atelier/test/follow-ups-close.test.mjs` : tests purs (tranche 1).
- `plugins/atelier/test/follow-ups-close-command.test.mjs` : tests de la commande, avec son propre lanceur qui fournit l'entrée standard (tranche 2).
- `plugins/atelier/skills/follow-ups/SKILL.md` : fermeture, question unique, heredoc, un commit par suite, en-tête.
- `plugins/atelier/skills/close/SKILL.md` : renvoi d'un argument `<ID>/Fn` en tête du skill, puce « Suites » du §2.
- `plugins/atelier/templates/report.md`, `site/cycle/cloture.md`, `site/reference/commandes.md`, `README.md` : la commande et la fermeture depuis `/atelier:follow-ups`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Insertion pure et contre-lecture (`readFollowUpsSection` enrichi, `closeFollowUp`) — AC couverts : AC-2, AC-3, AC-4, AC-7 — TDD : oui
   - Cas : indentation par sous-élément existant ou par colonne du contenu (`- F1`, `1. F1`, `10. F10`) ; continuation et sous-éléments, y compris après une ligne vide ; CRLF, fins de ligne mélangées, fichier sans fin de ligne finale ; suite d'exemple dans le commentaire du modèle (cas de FEAT-47) ; `done` donne « faite le … » ; texte piégé (`a\n- F9 : b`) refusé par la contre-lecture ; texte en NFD accepté.
2. Commande `atelier close-follow-up` (`closeRefusal`, lecteur de l'entrée standard, contrôles, sortie) — AC couverts : AC-1, AC-2, AC-5, AC-6, AC-7 — TDD : oui
   - Dépôts jetables : les trois refus d'AC-5 (dont un chantier citeur sur une autre branche) ; chaque refus d'AC-6, branche par défaut comprise, avec le bilan vérifié intact octet pour octet ; texte avec backticks, `$` et apostrophes écrit tel quel ; `atelier follow-ups` ne liste plus la suite.
3. Skills `follow-ups` et `close`, documentation — AC couverts : AC-8, AC-9, AC-10, AC-11 — TDD : non
   - Vérifié par revue et par `npm test` (`docs-follow-ups.test.mjs`, `docs.test.mjs`). Le heredoc est éprouvé pour de vrai avec un texte qui contient `\b`, des backticks et une apostrophe ; s'il perd un caractère, repli sur un fichier du scratchpad lu par `<`.

## Risques et points d'attention
<!-- - risque : parade -->
- Le skill retombe sur `echo` ou `printf` et réintroduit l'échappement : heredoc écrit tel quel dans le skill, relu ligne à ligne en tranche 3.
- Le heredoc perd des antislashs dans cet environnement (constaté pendant le tri du 2026-12-02, cause non établie) : essai réel en tranche 3, repli prévu.
- Commande bloquée sur un terminal (`readFileSync(0)`) : refus si `process.stdin.isTTY`, erreur de lecture traitée comme un texte vide.
- Faux refus de la contre-lecture (NFC, `trim`) : comparaison sur `normalize('NFC')` du texte nettoyé, testée.
- Lignes modifiées hors de l'insertion (fins de ligne mélangées, BOM) : insertion par position, test octet pour octet du reste du fichier.
- Conflit de fusion quand deux branches ferment des suites du même bilan au même endroit : accepté, conflit trivial.
- `today()` donne la date UTC (une fermeture à 0 h 30 à Paris porte la veille), comme `signed_at` et `done_at` : hors périmètre.
- À relire ligne à ligne : insertion par position et contre-lecture (tranche 1), ordre des contrôles et aucune écriture avant le dernier (tranche 2), heredoc et `git commit -- <bilan>` (tranche 3).
