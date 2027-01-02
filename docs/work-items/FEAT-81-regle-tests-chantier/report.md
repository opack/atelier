# Bilan : FEAT-81 Règle des tests de chantier

## 1. Résumé
Lot 5 d'EPIC-55. Un test qui ne sert qu'à valider le chantier qui l'écrit ne reste plus dans la suite : il devient un invariant positif durable ou, à défaut, une preuve ponctuelle nommée d'avance, lancée une dernière fois, tracée, retirée, puis citée au bilan.
La règle est portée par les agents, les skills, les templates, le site, l'ADR 0058 et `CLAUDE.md`, sans rien changer à la CLI ni aux hooks. Version 0.42.0.
État final : livré et relu ; aucun chantier réel n'a encore retiré de preuve.

## 2. Livré vs spécifié
Vérifié en revue, comme le veut la spec : la règle interdit de tester une formulation. Aucun test ajouté.

| Critère | Statut | Test |
|---|---|---|
| AC-1 : règle énoncée ou renvoyée, sans contradiction | livré | revue (revue 2 du chantier, après RB1 et RD36) |
| AC-2 : preuve proposée et nommée au plan, templates | livré | revue |
| AC-3 : preuve non nommée rendue comme une décision | livré | revue (revue 2 du chantier, après RB1) |
| AC-4 : retrait en TDD, avant le commit du code | livré | revue ; parcours `light` joué avec la CLI ; `full` et `RB` tardif joués côté CLI à la revue de la tranche 3 |
| AC-5 : retrait sans TDD, second commit | livré | revue ; joué côté CLI à la revue de la tranche 3 |
| AC-6 : trace, échec, rejeu | livré | revue ; rejeu joué, avec et sans fixture |
| AC-7 : `reviewer` et `overfit-checker` | livré | revue |
| AC-8 : citation au bilan et PR | livré | revue ; commit `report pr` joué après une clôture |
| AC-9 : compagnon | livré | revue ; seul le cas sans TDD joué côté CLI |
| AC-10 : ADR 0058 accepté, cité dans `CLAUDE.md` | livré | revue |
| AC-11 : contrôles verts, `lib/`, `bin/` et `hooks/` inchangés | livré en local, CI à constater sur la PR | `npm test` (2838 réussis, 0 échec, 3 ignorés), `npm run build` du site, `claude plugin validate`, `git diff --stat` vide |

Les parcours ont été joués dans des dépôts jetables, le rôle des sous-agents étant tenu à la main.

Écarts :
- Avec le plan d'EPIC-55 : `spec-tec.md` au lieu de `process.md` ; une skill peut renvoyer à l'agent qui énonce la règle ; la « dernière tranche » est la dernière qui livre du code.
- Avec le plan du chantier : la tranche 3 a aussi retouché `implementer`, `test-writer` et `close`.
- Le journal attribue l'acceptation de l'ADR 0058 à « Claude », nom git de la session cloud : c'est l'utilisateur qui l'a accepté (défaut connu, FEAT-79/F3).

## 3. Choix techniques
- ADR 0058 : un test de chantier devient un invariant durable, ou une preuve ponctuelle nommée puis retirée.
- Nommer la preuve au plan ou à la spec validés vaut décision de la retirer ; en `full`, l'utilisateur donne en plus son accord à la réouverture (sans TDD, à la validation du commit).
- En TDD, le retrait précède le commit du code : dans l'ordre inverse, la CLI proposerait `/atelier:build` sans fin (SB1). Sans TDD, il fait un second commit.
- La trace est commitée avant la réouverture : un commit de documents entre celui des tests et le gel ferait refuser `atelier freeze-tests`.
- L'exception est fermée et écrite partout dans les mêmes mots, pour qu'aucun agent ne l'élargisse. La règle est énoncée par les agents, la procédure une seule fois, dans `build`.
- Une preuve encore présente n'admet pas d'exception (RD26), et un test déjà écrit ne devient jamais une preuve (RB1).

## 4. Éléments de code principaux
- `skills/build/SKILL.md`, « Retirer une preuve ponctuelle » : la procédure complète, rejeu compris. À lire en premier.
- `agents/{test-writer,implementer,reviewer}.md`, « Tests du projet et tests de chantier » : la règle, six puces identiques dans les trois.
- `skills/write-tests/SKILL.md` §0 (réouverture), `skills/review/SKILL.md` §3 (`RB` et `RD`), `skills/close/SKILL.md` §2 (citation, preuve sans trace).
- `agents/planner.md` et `templates/plan.md`, « Preuves ponctuelles » : nommer la preuve.
- `site/cycle/tests.md` et `site/cycle/implementation.md` : la version publiée.

## 5. Pistes écartées
- Un contrôle ou une commande de la CLI pour les preuves : hors périmètre d'EPIC-55, la revue en répond.
- Un dossier de tests propre au chantier, ou la preuve déplacée au lieu d'être supprimée (ADR 0058).
- Une dernière tranche toujours « TDD : non » pour retirer la preuve : une tranche de plus pour rien (SB1).
- Une consigne propre à `minimal` : ce niveau est à FEAT-82 (RD13, RD15).
- Laisser la clôture accepter une exception sur une preuve restée dans la suite (RD26).

## 6. Dette assumée
- Rien n'est vérifié automatiquement : une preuve oubliée ne se voit qu'à la revue et à la clôture.
- Le résultat d'une preuve retirée est périmé si le code change sans rejeu (ADR 0058). Après un squash, seule la PR garde son commit.
- Une preuve dont l'utilitaire, hors des chemins de test, naît dans la même dernière tranche en TDD ne se rejoue pas : l'utilitaire n'est dans aucun commit.
- En compagnon, l'annotation du plan peut manquer si la session s'interrompt juste après le retrait.
- Sans TDD, retirer un test ancien non nommé, même sur décision de l'utilisateur, peut arrêter `implementer` une fois de plus.
- L'étape affichée peut être fausse après un regel tardif (FIX-48/F1, portée par FIX-58), et un ADR accepté avant tout code compte comme livré (accepté au bilan de FIX-130).

## 7. Suites
- F1 : supervision `minimal` (FEAT-82, à mener après la fusion de ce chantier) : lire les preuves dans la section « Preuves ponctuelles » du plan, ou la spec sans plan, et corriger alors la phrase qui dit qu'atelier ne la lit pas ; compter chaque preuve parmi les choix `(Claude)` ; appliquer ce que l'ADR 0058 dit de `minimal`.
  - faite le 2026-12-25 : par FEAT-82
- F2 : EPIC-131, lot 1 : la refactorisation au premier vert doit précéder le dernier lancement d'une preuve, sinon il faut la rejouer.
- F3 : EPIC-131, lot 3 : réduire l'exception répétée sans la perdre, et décompter à part les quelque 3 900 mots ajoutés ici aux skills et aux agents (+8 %). Trancher avant de l'écrire si un test de plafond de mots est compatible avec l'ADR 0058, qui n'admet un test sur un texte que pour un contrat avec le code ou une forme interdite.
- F4 : au premier chantier réel qui a une preuve, vérifier le parcours mené par les vrais sous-agents, en particulier en `full`, sans TDD et en compagnon.

## 8. Verdict de revue
Deux revues pour chacune des quatre tranches, puis quatre revues du chantier ; les deux dernières relisent les fusions de `main` (FEAT-99 et la version 0.42.0, puis TEC-101). Un bloquant et 36 points à discuter, tous corrigés. Revue validée par l'utilisateur.

| Point | Traitement |
|---|---|
| RB1. Nommer une preuve après coup contredit l'ADR 0058 | corrigé (a136126) : réécrire en invariant ou retirer sur décision de l'utilisateur, à son choix |
| RD1. Le bilan du relecteur peut déclasser en `RD` une preuve encore présente | corrigé (5be0f58) |
| RD2. Le plan nu d'un compagnon n'est « sans plan » que pour deux agents | corrigé (5be0f58) |
| RD3. Un retrait sans trace, ou à la trace périmée, n'est pas signalé | corrigé (5be0f58) |
| RD4. `test-writer` n'a aucune consigne d'écrire la preuve prévue par le plan | corrigé (5be0f58) |
| RD5. « Sans TDD » et « En TDD » ambigus dans un chantier mixte | corrigé (5be0f58) |
| RD6. Deux formulations difficiles à lire | corrigé (5be0f58) |
| RD7. La trace complétée à la clôture n'est jamais commitée | corrigé (f83d64a) |
| RD8. « Preuve nommée sans trace » confond plusieurs situations et ne dit pas où prendre le commit | corrigé (f83d64a) |
| RD9. La mention « pas de PR » du bilan peut devenir fausse ou contradictoire | corrigé (f83d64a) |
| RD10. Le planner peut perdre une preuve nommée dans la spec | corrigé (f83d64a) |
| RD11. Une reconception déplace le retrait d'une preuve déjà retirée | corrigé (f83d64a) |
| RD12. Portée et moment du retrait imprécis | corrigé (f83d64a) |
| RD13. En `minimal`, `plan` fait inscrire la preuve à un dossier de décisions qui n'existe pas encore | corrigé (54a5bb5) : phrase retirée, sur décision de l'utilisateur |
| RD14. Le lien de PR semble demandé à tous les chantiers en projet | corrigé (fdf96b6) |
| RD15. Les trois agents demandent encore d'inscrire la preuve au dossier de décisions en `minimal` | corrigé (fdf96b6) : fragment retiré, sur décision de l'utilisateur |
| RD16. Rien ne distingue une preuve « jamais écrite » d'une preuve « retirée sans trace » | corrigé (fdf96b6) : un appui est exigé, sur décision de l'utilisateur |
| RD17. À la revue du chantier en TDD, le retrait finit sans commiter le code restant | corrigé (35a72d4) |
| RD18. En compagnon, l'annotation du plan vient après « la suite normale » | corrigé (35a72d4) |
| RD19. Sur un `RB` sans TDD, le commit à citer n'est pas défini | corrigé (35a72d4) |
| RD20. `--ai` reste réservé à un test ajouté dans la marche à suivre de la réouverture | corrigé (35a72d4) |
| RD21. En `full` sans TDD, rien n'annonce le retrait quand la question est posée | corrigé (35a72d4) |
| RD22. L'« Écart au plan » de `review` laisse inscrire une preuve sans l'utilisateur | corrigé (35a72d4) |
| RD23. Le plan nu d'un compagnon n'est pas « sans plan » là où l'on inscrit une preuve | corrigé (35a72d4) |
| RD24. Le rejeu ne restaure que le fichier de la preuve | corrigé (35a72d4) |
| RD25. Une trace déjà écrite pour une preuve toujours présente n'est pas prévue | corrigé (35a72d4) |
| RD26. Une preuve encore présente, écartée ou acceptée en exception, bloque la clôture sans issue | corrigé (35a72d4) : aucune exception, sur décision de l'utilisateur |
| RD27. Une preuve découverte en route semble pouvoir être décidée par l'IA en `light` | corrigé (c54a1a0) |
| RD28. Le commit d'un retrait sur un `RB` contredit la condition du commit sans question | corrigé (c54a1a0) |
| RD29. L'ordre du retrait ne couvre pas le cas du point `RB` | corrigé (c54a1a0) |
| RD30. « Seule exception » laisse croire que le hook laisse passer le retrait | corrigé (c54a1a0) |
| RD31. « Nommée mais jamais écrite » a perdu la condition décidée en RD16 | corrigé (c54a1a0) |
| RD32. Le site ne dit pas que le refus vient de `/atelier:close`, pas de la CLI | corrigé (c54a1a0) |
| RD33. Un lien relatif dans la checklist à copier dans la PR | corrigé (c54a1a0) |
| RD34. L'écriture de la preuve manque là où le site dit quels tests s'écrivent | corrigé (c54a1a0) |
| RD35. Phrase fautive : « la PR ajoute son lien au bilan » | corrigé (c54a1a0) |
| RD36. L'écriture de la preuve manque dans les deux skills qui font écrire les tests | corrigé (a136126) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
