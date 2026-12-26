# Bilan : TEC-71 Ton de documentation pour le site

## 1. Résumé
Les 35 pages du site sont réécrites dans le registre d'une documentation technique : présent descriptif, aucune adresse au lecteur, consignes à l'infinitif, titres jamais interrogatifs. L'ADR 0049 fixe ce style pour les pages futures, et un test refuse le retour des marqueurs les plus visibles. Les six sections « Mise à jour vers 0.xx » ont disparu, sans perte d'une règle encore actuelle.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | tenu, par relecture | revue de chaque tranche, page par page, puis revue du chantier |
| AC-2 | tenu, par relecture | comparaison avant / après de chaque page (code en ligne, liens, nombres) ; règles des sections retirées retrouvées ailleurs, deux ont été déplacées (`cloture.md`, `configuration.md`) |
| AC-3 | tenu | `npm run build` vert ; ancres : `[TEC-76 AC-2]` de `docs-contracts.test.mjs` |
| AC-4 | tenu | `docs-style.test.mjs`, tests `[TEC-71 AC-4]` |
| AC-5 | tenu | ADR 0049 accepté le 2026-12-22, entrée datée dans `decisions.md`, renvoi dans `CLAUDE.md` ; numéro libre sur `main` au 2026-12-22 |
| AC-6 | tenu | `npm test` vert ; aucun test existant modifié : les phrases qu'ils citent sont restées mot pour mot |

Écarts par rapport à la spec d'origine, tous passés par un amendement :
- 35 pages au lieu de 31 : `main` en a ajouté quatre pendant le chantier.
- Retrait des sections « Mise à jour vers 0.xx », demandé en cours de route : atelier n'a pas d'autre utilisateur que son auteur.
- Le contrôle des ancres est celui de TEC-76, livré entre-temps.
- Le détail du style est dans l'ADR 0049, auquel la spec renvoie.

## 3. Choix techniques
- ADR 0049 : style d'écriture du site.
- Détecteurs dans le fichier de test, et non dans `lib/` ou `scripts/` : ils ne servent qu'au test.
- Liste temporaire de pages exemptées, vidée tranche par tranche et supprimée en tranche 9 : le garde-fou a servi dès la tranche 2 sans laisser `npm test` rouge.
- Masquage des blocs de code et des commentaires par `visibleLines` et `unclosedBlockProblems` (`lib/common.mjs`), déjà utilisés ailleurs.

## 4. Éléments de code principaux
- `docs/adr/0049-style-d-ecriture-du-site.md` : la règle, ses exceptions et les limites du garde-fou. À lire avant d'écrire une page.
- `plugins/atelier/test/docs-style.test.mjs` : `styleMarkers` rend les marqueurs d'un texte, avec leur ligne.
- `site/` : les 35 pages, et deux libellés de la barre latérale dans `.vitepress/config.mjs`.

## 5. Pistes écartées
- Neutre avec impératif, ou vouvoiement sobre : voir l'ADR 0049.
- Une seule tranche de réécriture : la perte d'une règle serait passée inaperçue. Les revues en ont trouvé une (RD35).
- Renommer les titres « Avec atelier », répétés d'une page à l'autre : l'ADR les admet comme repères.

## 6. Dette assumée
- Le garde-fou ne voit que « vous » et ses dérivés, les mots en « ez » et les titres en « ? ». La barre latérale, le gras, les questions rhétoriques et les phrases en équation relèvent de la revue.
- Les liens externes vers l'ancre d'un titre renommé arrivent en haut de la page.
- Les dernières corrections (RD38 à RD42) n'ont pas eu de seconde revue dans leur portée ; la revue du chantier a relu RD38, RD39 et RD40, mais pas RD41 ni RD42.
- Quelques phrases antérieures au chantier restent perfectibles : doubles deux-points (`limites.md:46` et `:156`), « tous les clients de l'utilisateur » (`configuration.md:100`), pronom ambigu (`tests.md:136`).

## 7. Suites
- F1 : faire détecter le tutoiement par `docs-style.test.mjs` (« tu », « ton », « tes »…). L'ADR 0049 l'interdit, seule la revue le voit, et les skills, qui tutoient, sont une source probable de recopie.
- F2 : `site/reference/templates.md` dit que `/atelier:new` remplit les templates, ce qui ne vaut que pour la spec.

## 8. Verdict de revue
17 revues : une ou deux par tranche, puis une revue du chantier au commit 36c2716. Aucun bloquant, 42 points à discuter, tous corrigés ou réglés par amendement. Revue enregistrée au commit e3dd917.

| Point | Traitement |
|---|---|
| RD1. Ligne de portée projet absente de l'entrée de l'ADR 0049 | corrigé (9a5b841) |
| RD2. Le statu quo prête au site un tutoiement qu'il n'a pas | corrigé (9a5b841) |
| RD3. Chiffre du Contexte périmé (125 « vous », plus de 300 au 2026-12-14) | corrigé (9a5b841) |
| RD4. Conséquence négative qui relève du chantier (conflits de fusion) | corrigé (9a5b841) |
| RD5. Limites du garde-fou encore inexactes pour `config.mjs` et les titres hors `#` | corrigé (a5d6817), reporté de la tranche 1 |
| RD6. Garde-fou justifié par la « catégorie C » d'EPIC-55, repère éphémère | corrigé (9a5b841) : règle durable, le garde-fou reste tant que l'ADR est en vigueur ; option (a) choisie par Didier |
| RD7. Masquage des blocs de code recopié alors que `visibleLines` existe dans `lib/common.mjs` | corrigé (c95e2ee) : import de `visibleLines`, bloc ou commentaire non refermé refusé ; option (a) choisie par Didier |
| RD8. Titre dont le « ? » est suivi de balisage non détecté | corrigé (c95e2ee) : titre jugé sur son texte affiché ; option (a) choisie par Didier |
| RD9. Limites de l'ADR 0049 inexactes sur les commentaires HTML ; refus d'un bloc non refermé non documenté | corrigé (a3ab1c5) : correction de forme, sans nouvelle relance |
| RD10. Libellé « Destinataires » suivi d'une phrase qui ne s'accorde plus | corrigé (c7e3f10) |
| RD11. Ligne de portée projet absente de l'entrée d'étalonnage | corrigé (43432ea) |
| RD12. Gras de première apparition : termes clés et caractère obligatoire non fixés | corrigé (43432ea) : admis, jamais exigé, termes du glossaire ; option (a) choisie par l'utilisateur |
| RD13. Règles de l'ADR 0049 plus larges que le §1 de la spec (première apparition, libellés) | spec amendée (7323749), reporté de la tranche 3 à la tranche 9 : un seul amendement, avec l'écart sur les commentaires HTML (revue 2 de la tranche 2) ; option (b) choisie par l'utilisateur |
| RD14. « Challenge, valide » ambigu à la troisième personne | corrigé (c7e3f10) : information du reviewer, traitée avec l'accord de l'utilisateur |
| RD15. Tournure orale « quand c'est oui » laissée | corrigé (9d9eae2) |
| RD16. Double deux-points après le retrait du gras de « Migration » | corrigé (9d9eae2) : étiquette retirée |
| RD17. Possessifs ambigus après le passage de « vous » à « l'utilisateur » | corrigé (9d9eae2) |
| RD18. Possessif ambigu : « porte son accord » | corrigé (94f07fd) |
| RD19. Puces « Ce n'est pas… » sans sujet sous « Portée de la signature » | corrigé (94f07fd) |
| RD20. Gras laissé hors de la tête d'un élément de liste | corrigé (94f07fd) |
| RD21. Quatre tournures orales laissées | corrigé (94f07fd) |
| RD22. « Avec atelier » et « Sans le plugin » hors de la règle des titres | corrigé (92d84c7) : titres gardés, exception écrite dans l'ADR ; option (a) choisie par l'utilisateur |
| RD23. L'exception des titres repères cite « Sans le plugin », présent sur une seule page | corrigé (0779909, 1a83ebb) : exemple retiré, titre renommé ; option (a) choisie par l'utilisateur, sans troisième revue |
| RD24. « Aujourd'hui lancées une à une », ajout inexact qui contredit l'autopilot | corrigé (f7a653a, c4f407b) : ajout retiré |
| RD25. « Correction de la cause ou du symptôme » ne pose plus l'alternative | corrigé (f7a653a) |
| RD26. Possessif et pronom ambigus après le passage de « vous » à « l'utilisateur » | corrigé (f7a653a) |
| RD27. « Sinon, il faut revenir à la revue » renvoie à la mauvaise condition | corrigé (f7a653a) |
| RD28. « Le seul ajout prévu à un bilan clos » est inexact en compagnon | corrigé (be668b0, e89a1a2) : portée limitée à la section « Suites » |
| RD29. Le plan décrit encore les sections retirées | corrigé (e89a1a2) |
| RD30. Pronom ambigu, « Si la réponse est non, la supprimer » | corrigé (be668b0) |
| RD31. Les deux questions du critère d'ADR ne sont pas citées | corrigé (be668b0) |
| RD32. « Une seule ligne » perdu avec le gras | corrigé (be668b0) |
| RD33. « Interdiction de l'IA », la condition a disparu | corrigé (be668b0) |
| RD34. Titre « Une session = un chantier », ni infinitif ni groupe nominal | corrigé (be668b0) |
| RD35. Règle perdue avec la section 0.11, `/atelier:init` ajoute sans retirer | corrigé (db8a8da, f3d407b) : phrase ajoutée |
| RD36. Quatre pronoms ou possessifs ambigus après le passage de « vous » à « l'utilisateur » | corrigé (db8a8da) |
| RD37. Double deux-points, « atelier ne fusionne rien : la fusion se fait avec git » | corrigé (db8a8da) |
| RD38. L'exemple `workItemsDir` est faux, `/atelier:init` remplace cette ligne | corrigé (357fbf4, d0d0807) : exemple retiré, option (a) choisie par l'utilisateur, sans troisième revue |
| RD39. « Fusionner le remote dans la branche », l'infinitif nomme le mauvais objet | corrigé (d505f34) |
| RD40. « Un chantier = un identifiant… », dernière phrase en équation du site | corrigé (d505f34) : information du reviewer, traitée avec l'accord de l'utilisateur |
| RD41. Une phrase en équation reste sur le site (« 1 worktree = 1 branche… ») | corrigé (ddf58b0) |
| RD42. Propriété `path` inutilisée dans le garde-fou | corrigé (ddf58b0) : aucune assertion modifiée |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-22
