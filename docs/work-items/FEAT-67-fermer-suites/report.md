# Bilan : FEAT-67 Fermer une suite depuis /atelier:follow-ups

## 1. Résumé
Une suite se ferme désormais depuis `/atelier:follow-ups` (« écarte TEC-1/F2 : plus d'actualité ») : la nouvelle commande `atelier close-follow-up <ID>/Fn <done|dismissed>` écrit le sous-élément daté dans le bilan d'origine, texte lu sur l'entrée standard, et le skill commite chaque fermeture à part (`close <ID>/Fn`). Pour qui trie la liste des suites, qui ne faisait que grossir faute d'outil. Livré en trois tranches, tous les critères tenus, revue du chantier à jour (be6f60b).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `follow-ups-close-command.test.mjs` `[FEAT-67 AC-1]` |
| AC-2 | Livré | `follow-ups-close.test.mjs` et `follow-ups-close-command.test.mjs` `[FEAT-67 AC-2]` |
| AC-3 | Livré | `follow-ups-close.test.mjs` `[FEAT-67 AC-3]` (8 tests : indentation, `1. F1`, continuations, CRLF, fin de fichier) |
| AC-4 | Livré | `follow-ups-close.test.mjs` `[FEAT-67 AC-4]` |
| AC-5 | Livré | `follow-ups-close.test.mjs` (`closeRefusal`) et `follow-ups-close-command.test.mjs` `[FEAT-67 AC-5]` |
| AC-6 | Livré | `follow-ups-close-command.test.mjs` `[FEAT-67 AC-6]` (8 tests, bilan vérifié intact octet pour octet) |
| AC-7 | Livré | `follow-ups-close.test.mjs` `[FEAT-67 AC-7]` (test pur ; inatteignable depuis la commande, qui refuse avant tout texte multi-ligne) |
| AC-8 | Livré | Revue du skill `follow-ups` (tranche 3) |
| AC-9 | Livré | Revue du skill `follow-ups` (tranche 3) |
| AC-10 | Livré | Revue du skill `close` (tranche 3) |
| AC-11 | Livré | Revue de la documentation, `npm test` vert (`docs-follow-ups.test.mjs`, `docs.test.mjs`) |

Écarts par rapport à la spec signée, tous amendés : refus sur la branche par défaut déplacé du skill dans la commande (ADR 0002) ; cas AC-7 `<!--` retiré des tests (un `<!--` en milieu de ligne n'ouvre aucun commentaire) ; `README.md` retiré d'AC-11 (il ne liste plus de commandes depuis TEC-56). Ajoutés en cours de route sans changer la spec : refus d'une HEAD détachée, d'un argument en trop et d'une entrée standard sur un terminal.

## 3. Choix techniques
- Le texte de fermeture passe par l'entrée standard, jamais en argument : aucun échappement du shell à réussir (backticks, `$`, apostrophes).
- Un seul lecteur des suites : `readFollowUpsSection` retient `lastLine` et `subIndent`, et l'insertion se fait par position dans le texte brut ; aucune autre ligne du bilan ne bouge (fins de ligne, absence de fin de ligne finale gardées).
- Contre-lecture : `closeFollowUp` relit tout le bilan produit et refuse s'il diffère d'autre chose que la fermeture de la suite visée (AC-7).
- Contrôles de la commande du moins cher au plus cher, aucune écriture avant le dernier ; refus d'AC-5 avant `closeFollowUp` (`closeRefusal`) pour un message qui nomme la vraie cause.
- Entrée standard lue avec `isatty(0)` plutôt que `process.stdin.isTTY`, qui rendait le flux non bloquant sous Unix (RD8).
- La commande affiche trois lignes stables (référence normalisée, chemin relatif, ligne écrite) ; le skill les reprend sans recalcul et compare la ligne écrite au texte voulu avant de commiter (RD12, RD16), sinon `git restore <bilan>`.
- Un commit par suite : `closesFollowUp` (`lib/conventions.mjs`) ne tolère sur la branche d'un autre chantier que le sujet `close <ID>/Fn` d'une seule suite.
- Le refus sur la branche d'un SPIKE reste dans le skill (RD17) ; celui sur la branche par défaut est dans la commande.

## 4. Éléments de code principaux
- `plugins/atelier/lib/follow-ups.mjs` : `readFollowUpsSection` (lecture, positions des suites), `closeFollowUp` (insertion et contre-lecture, rend la ligne écrite), `closeRefusal` (les trois refus d'AC-5), `citersOf` (chantiers qui citent une suite, partagé avec la liste).
- `plugins/atelier/lib/cli/follow-ups.mjs` : `commandCloseFollowUp` (contrôles, lecture brute de l'entrée standard par `readRawStandardInput`, écriture, sortie) ; entrée `close-follow-up` dans `lib/cli.mjs`.
- `plugins/atelier/skills/follow-ups/SKILL.md` : la fermeture (heredoc `<<'EOF'`, comparaison de la ligne écrite, commit par suite, `git revert`).
- `plugins/atelier/skills/close/SKILL.md` : renvoi d'un argument `<ID>/Fn`.
- Tests : `plugins/atelier/test/follow-ups-close.test.mjs` (pur), `plugins/atelier/test/follow-ups-close-command.test.mjs` (dépôts jetables).

## 5. Pistes écartées
- Texte en argument avec l'échappement `'\''` : c'est précisément l'échappement qu'un modèle rate.
- Avertir sans refuser une suite en cours ou une fermeture sur la branche par défaut : la suite resterait citée par un chantier qui croit la traiter ; le commit divergerait.
- Repérage des positions séparé du lecteur : il dupliquerait ses règles et divergerait.
- Fichier temporaire écrit avec Write pour le texte : intercepté par `hook-guard`, et la perte d'antislash a lieu avant le shell, il passerait par la même couche.
- Refuser `<!--` dans le texte : la règle ne protège de rien.
- Quatre tranches dont deux de texte seul : une revue de plus sans rien protéger.
- Factoriser les contrôles d'entrée de la commande et de `closeFollowUp` (RD18) : doublon assumé d'une fonction pure utilisable seule.

## 6. Dette assumée
- Une ligne de fermeture mal formée reste en place sous la fermeture ajoutée ; la ligne valide l'emporte (RD5).
- Les contrôles d'entrée (genre, texte vide, suite introuvable) sont écrits dans la commande et dans `closeFollowUp`, avec des messages différents (RD18).
- Un antislash double peut arriver simple, réduit entre l'agent et l'outil Bash : seule la comparaison du skill le détecte, sans le corriger.
- `today()` donne la date UTC (une fermeture à 0 h 30 à Paris porte la veille), comme `signed_at` et `done_at`.
- Deux branches qui ferment des suites du même bilan au même endroit se fusionnent avec un conflit trivial.

## 7. Suites
- F1 : un `fail` (afficher puis sortir avec 1) partagé dans `lib/cli/common.mjs`, à la place des copies locales `refuse` et `fail` (RD11) ; petit chantier REF.
- F2 : déplacer le refus de fermer une suite sur la branche d'un SPIKE dans `atelier close-follow-up`, avec un test et un amendement d'AC-6 (RD17).

## 8. Verdict de revue
Revues de tranche : tranche 1 (2 revues, d062ffb puis f07ad10), tranche 2 (2 revues, f73791f puis 96ba264), tranche 3 (3 revues, 72861ed, 7f8be17, d42a709). Revue du chantier : 2 revues (2306795 puis be6f60b), commit revu enregistré be6f60b. Aucun point bloquant sur l'ensemble du chantier.

| Point | Traitement |
|---|---|
| RD1. Champ `line` jamais lu | corrigé (085ed39) |
| RD2. Journal faux sur le `\r` isolé | corrigé (f07ad10) |
| RD3. « nature » au lieu de « genre » | corrigé (085ed39) |
| RD4. En-tête du module sans l'écriture | corrigé (085ed39) |
| RD5. Ligne de fermeture mal formée | exception acceptée (Opack, 2026-12-03 : hors périmètre, la ligne valide l'emporte) |
| RD6. Commentaire non replié | corrigé (14539f9), reporté de la tranche 1 |
| RD7. Tests des refus reportés, `assertRefused` trop large | test ajouté (20fb621) |
| RD8. `process.stdin.isTTY` non bloquant sous Unix | corrigé (14539f9) |
| RD9. Règle des citeurs recopiée dans la CLI | corrigé (14539f9) |
| RD10. `rel_origin` en dur, singulier | corrigé (14539f9) |
| RD11. Copie locale de `refuse` / `fail` | reporté (suite F1) |
| RD12. Antislash double réduit | corrigé (69561b6, 1aed7ca) |
| RD13. Liste déroulée et double fetch sur une fermeture | corrigé (69561b6) |
| RD14. Pas d'avertissement sur une branche de SPIKE | corrigé (69561b6) |
| RD15. `plan.md` cite `README.md` | corrigé (1aed7ca) |
| RD16. Comparaison ligne entière contre texte | corrigé (fae3bba) |
| RD17. Refus SPIKE dans le skill seul | reporté (suite F2 ; choix consigné, b227abb) |
| RD18. Contrôles d'entrée en double | exception acceptée (Opack, 2026-12-04 : doublon assumé, aucun échec réel) |
| RD19. Glossaire et référence pas à jour | corrigé (b1bdc1f) |
| RD20. `plan.md` périmé | corrigé (b227abb) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-05
