---
id: FEAT-158
type: FEAT
title: Documents de chantier en tableaux
status: draft
tdd: yes
supervision: full
branch: feat/FEAT-158-documents-en-tableaux
created_at: 2026-12-31
signed_by:
signed_at:
rel_depends_on: FEAT-134, FEAT-147
rel_origin: FEAT-143/F1
---

# FEAT-158 Documents de chantier en tableaux

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Les documents de chantier sont écrits pour être relus et validés par un humain, mais se présentent surtout comme des listes de blocs de texte. Mesure du 2026-12-31 sur les documents de ce dépôt, hors commentaires :

| Document | Puces | Longueur médiane | Plus de 200 caractères |
|---|---|---|---|
| `spec.md` | 4 889 | 205 | 51 % |
| `decisions.md` | 5 822 | 158 | 33 % |
| `plan.md` | 1 569 | 143 | 25 % |
| `report.md` | 3 091 | 115 | 12 % |
| `review.md` | 4 550 | 64 | 6 % |

Le dossier de décisions (sortie d'`atelier decisions`, sans fichier) a le même défaut, et son nom trompe. Ce qui suit déjà une structure (clé et valeur, risque et parade, fichier et rôle) se lit mieux en tableau.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Règle.** Une information qui se répète avec les mêmes champs s'écrit en tableau. Un raisonnement reste en prose.

**Écriture d'une cellule.**
- Une cellule porte une idée courte. Plusieurs éléments s'y écrivent en liste : `• un<br>• deux`. Un `- ` n'y est pas rendu en puce (vérifié avec deux moteurs, micromark GFM et markdown-it).
- Un `|` s'y écrit `\|`, même dans du code.
- Un détail long va en prose sous le tableau : un pavé déplacé dans une cellule reste un pavé.
- Un commit s'écrit en 7 caractères.
- Une colonne d'identifiants ou de dates ne se coupe pas au tiret : son en-tête porte des espaces insécables (`Date&numsp;…`), que la CLI ignore à la lecture.

**Style.** Un style a un seul sens, sinon il ne guide plus l'œil :
- `code` : ce qui se tape ou se cherche tel quel (fichier, commande, clé, fonction, plage de commits à passer à `git diff`). Un commit simplement cité reste en texte simple ;
- gras : les clés d'un tableau clé / valeur, rien d'autre dans une cellule ;
- italique : aucun usage.

**Tableau clé / valeur.** Sans en-tête « Champ / Valeur » : Markdown exige une première ligne, la première donnée l'occupe. Elle est rendue en gras : sa valeur est donc toujours courte, et sa clé ne porte pas d'astérisques (double gras sinon). Les autres clés sont en gras. Sans valeur courte à mettre en tête, le tableau a un vrai en-tête.

```markdown
## Une référence est une copie figée

| Date | 2026-12-24 |
|---|---|
| **Auteur** | IA |
| **Contexte** | Un agent qui renomme partout modifierait les copies. |
| **Écarté** | • dossier libre : la consigne ne suffit pas<br>• création seule : l'utilisateur pose les copies |
| **Conséquence** | La garde refuse l'écriture. |
```

**Par document.**

| Document | Partie | Forme |
|---|---|---|
| `decisions.md` | chaque décision | titre = la décision ; tableau clé / valeur : Date, Auteur, puis des clés libres (Contexte, Retenu, Écarté, Conséquence, Portée, « RD67 »…) |
| `decisions.md` | points `OB` traités | Point, Traitement |
| `review.md` | cartouche de chaque revue | clé / valeur : Commit revu, Base, Corrections depuis la revue N (une puce par correction : commit, points) |
| `review.md` | points | colonne Auteur ajoutée : qui a décidé du traitement ; vide pour une simple correction ou un test ajouté, sans amendement de la spec |
| `review.md` | fin de chaque revue, validation finale comprise | clé / valeur : Validée par (« — » tant qu'elle ne l'est pas), Bilan de la revue, Informations |
| `spec.md` | critères d'acceptation, tous types | AC, Étant donné, Quand, Alors, Vérifié par ; plus de case à cocher |
| `spec.md` | non-fonctionnel ; problème d'un `FIX` | Exigence, Réponse ; Aspect, Constat |
| `spec.md` | amendements | Date, Auteur, Modification, Raison |
| `plan.md` | fichiers et couches touchés | Couche, Fichier, Changement |
| `plan.md` | preuves ponctuelles | Ce qu'elle prouve, Test, Écrite en, Retirée en |
| `plan.md`, EPIC compris | risques | Risque, Parade |
| `report.md` | choix, code principal, documents trop longs, points cités au verdict | Choix, Renvoi ; Élément, Rôle ; Document, Mots, Seuil, Raison ; Point, Décision, Objet |
| `report.md` | verdict | clé / valeur : Verdict, Validé par, Date |
| ADR (template) | alternatives rejetées | Option, Raison |
| `atelier ai-choices` | choix autonomes de l'IA | voir ci-dessous |

**Choix autonomes de l'IA.** C'est le nouveau nom du « dossier de décisions » : ce n'est pas un ensemble de fichiers, et il ne montre que ce que l'IA a tranché sans soumettre le choix à l'utilisateur. La commande change donc aussi de nom : `atelier decisions` devient `atelier ai-choices` (ADR 0037).

Il sert à contrôler ces choix avant de valider la revue du chantier. La trace de toutes les décisions, quel qu'en soit l'auteur, reste dans les documents : `decisions.md`, `review.md` et les amendements de la spec. La commande affiche du Markdown valide, une ligne par choix, triée par date quand elle en a une ; raisons et options écartées de `decisions.md` y sont en renvoi, pas recopiées.

| Section | Colonnes |
|---|---|
| Points bloquants non corrigés, puis autres points de revue | Point, Objet, Traitement, Commit |
| Assertions figées modifiées ou retirées | Date, Raison, Fichiers (nombre), Diff des tests (`<gel quitté>..<regel>`) |
| Tranches sans TDD | Tranche, Raison, Commit |
| Autres choix | Date, Choix, Commit |
| À vérifier | Référence, Défaut, Contestée par ; absente quand elle est vide |

- Un choix fait par l'utilisateur n'y figure pas, y compris une tranche sans TDD ou une preuve ponctuelle dans un plan qu'il a validé.
- Une entrée sans auteur lisible va dans « À vérifier », jamais omise (ADR 0064).
- Les sections restent séparées : les trois premières affaiblissent une garantie, et se perdraient parmi les autres choix.
- « Commit » est celui qui a écrit la décision, pas celui qui a changé le code ; le diff des tests donne les fichiers.
- L'avertissement d'un clone superficiel reste en tête, la phrase sur les entrées sans marqueur disparaît avec le marqueur.

**Auteur.** Il vaut `IA` (`AI` en anglais), `utilisateur`, ou `atelier` pour une ligne que la CLI écrit seule (« Tests regelés »). Il remplace le marqueur `(Claude)` des titres de décision, des amendements et des traitements de revue. Un auteur absent devient un défaut signalé, au lieu d'un accord humain présumé. Aucun nom de personne n'y figure, ni celui d'un modèle ou d'un outil : atelier doit pouvoir servir avec d'autres IA que Claude.

**Rupture de format** (ADR 0037). L'ancienne forme n'est ni lue ni convertie : une commande qui en a besoin la refuse en nommant le fichier, la section et la forme attendue. Les chantiers clos restent tels quels.

**Hors périmètre** :
- les tranches du plan : FEAT-134 les met déjà en tableau ;
- les suites du bilan : FEAT-153, signé, fixe leur forme, et leur lecture porte sur tous les bilans clos ;
- l'en-tête des ADR : court, et relu dans tous les ADR ;
- la dette du bilan, qui reste une liste : la plupart des limites n'ont pas de raison distincte ;
- une limite de longueur des cellules vérifiée par la CLI ;
- la réécriture des documents des chantiers clos.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Dépendances** : FEAT-134 apporte la lecture de tableau partagée (`lib/common-tables.mjs`) et FEAT-147 change les templates de spec et de plan, et les entrées de `decisions.md`. Partir avant eux ferait écrire deux fois les mêmes lectures.
- **Lectures touchées** : `criteria.mjs`, `slices.mjs`, `spec.mjs` (amendements), `write-guard.mjs`, `decisions-entries.mjs`, `decisions-proofs.mjs`, `decisions-frozen-tests.mjs`, `review-points.mjs` (commit revu), `review-points-validation.mjs`, `adr.mjs` (portée, trace). Écritures : `tdd.mjs`, `pointer-move.mjs`, `adr.mjs`, `decisions.mjs`.
- **Seuils de mots** : `countWords` compte chaque `|` comme un mot ; sans correction, un tableau dépasserait le seuil à contenu égal.
- **Verdict** : l'historique de la vue d'ensemble le relit dans les bilans clos ; ceux d'avant la mise à jour n'y paraissent plus (90 jours au plus), leur fusion si.
- **Critères** : lus dans leur seule section, ce qui règle la suite FEAT-143/F1.
- **Présentation** : FEAT-147 présente le dossier dès qu'il contient une décision de l'IA ou une entrée illisible ; avec ce filtre, dès qu'il n'est pas vide.
- **Nom** : les ADR 0058, 0063 et 0064 gardent « dossier de décisions » ; le glossaire du site dit que c'est l'ancien nom.
- **Vocabulaire** : colonnes et clés dans `VOCABULARIES`, en `fr` et `en` (ADR 0056).
- **ADR à proposer à la conception** : la règle de présentation et l'écriture des cellules s'imposent aux chantiers suivants.
- Ce chantier se mène à l'ancien format : le plugin actif est celui de `main` (ADR 0008).
- Skills et agents qui dictent ces formes : à aligner, ainsi que le site et `mises-a-jour.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Reprise des chantiers signés et ouverts au moment de la fusion : la garde interdit de modifier un amendement existant. Proposition : les reprendre un par un quand on y revient, garde débrayée par l'utilisateur, comme le décrit l'annonce de mise à jour.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné les templates `fr` et `en`, quand on les lit, alors chaque partie du tableau « Par document » a la forme prévue, avec un exemple, et les deux langues ont la même structure (test de parité, et revue).
- [ ] AC-2 : Étant donné une spec de chaque type qui a des critères, quand la CLI les lit, alors elle rend ceux de la colonne AC de leur section, et ignore ceux cités ailleurs, amendements compris (test).
- [ ] AC-3 : Étant donné une spec dont un critère a une cellule vide, un identifiant en double, ou une section sans tableau valide (ancienne liste comprise), quand `atelier check-spec` est lancé, alors il nomme la section et le défaut (test).
- [ ] AC-4 : Étant donné une spec signée, quand on ajoute une ligne en fin de tableau des amendements, alors la garde l'accepte et permet la modification du corps ; quand on modifie ou retire une ligne existante, elle refuse (test).
- [ ] AC-5 : Étant donné une réouverture ou un regel des tests, quand la CLI l'inscrit, alors elle ajoute une ligne bien formée au tableau, qu'elle crée s'il manque, et relit l'état des tests à partir d'elle (test).
- [ ] AC-6 : Étant donné un `decisions.md`, quand la CLI le lit, alors chaque entrée rend son titre, sa date, son auteur et ses clés ; une date invalide, un auteur absent ou inconnu, ou une entrée sans tableau est signalé avec le titre de l'entrée ; toute autre clé est acceptée (test).
- [ ] AC-7 : Étant donné une décision écrite par la CLI (`atelier move`, trace d'un ADR), quand elle est relue, alors elle a la même forme que les autres (test).
- [ ] AC-8 : Étant donné un `review.md` au nouveau format, quand la CLI le lit, alors elle trouve le commit revu dans le cartouche, sans prendre ce tableau ni celui de fin pour un tableau de points ; sans commit lisible, la revue n'est pas enregistrée et le message nomme la clé attendue (test).
- [ ] AC-9 : Étant donné des preuves ponctuelles en tableau, quand `atelier ai-choices` et la clôture les lisent, alors ils les retrouvent toutes, comme avec la liste actuelle (test).
- [ ] AC-10 : Étant donné un chantier avec des choix de l'IA de plusieurs catégories, quand `atelier ai-choices` est lancé, alors il affiche les sections prévues, chaque choix sur une ligne avec sa référence, les défauts et contestations dans « À vérifier », et l'avertissement d'un clone superficiel en tête ; un résultat vide le dit en une ligne ; `atelier decisions` n'existe plus (test).
- [ ] AC-11 : Étant donné une cellule qui contient `\|`, `<br>`, du code ou une valeur reçue avec un saut de ligne, quand la CLI l'écrit puis la relit, alors le contenu est le même et le tableau garde ses colonnes (test).
- [ ] AC-12 : Étant donné un même contenu en liste et en tableau, quand `atelier commit-docs` compte ses mots, alors les barres, les lignes de séparation, les `<br>` et les espaces insécables ne comptent pas (test).
- [ ] AC-16 : Étant donné un point de revue exempté, écarté, reporté ou qui amende la spec, quand sa cellule Auteur est vide ou inconnue, alors `atelier set-reviewed` refuse en nommant le point (test).
- [ ] AC-17 : Étant donné un bilan dont le verdict est en tableau, quand la clôture et l'historique le lisent, alors ils y trouvent verdict, validateur et date (test).
- [ ] AC-18 : Étant donné les exemples de FEAT-151, quand on les affiche dans Chromium à 900 et 1200 px, alors aucun identifiant d'AC, aucune date et aucun commit seul dans sa cellule n'est coupé (vérifié dans un navigateur, à la revue).
- [ ] AC-19 : Étant donné des décisions de l'utilisateur, de l'IA et sans auteur lisible dans la spec, `decisions.md` et `review.md`, quand `atelier ai-choices` est lancé, alors il montre celles de l'IA, met les dernières dans « À vérifier » et omet celles de l'utilisateur (test).
- [ ] AC-13 : Étant donné un document ouvert à l'ancien format, quand une commande doit y lire critères, amendements, décisions, commit revu ou preuves, alors elle le refuse ou le signale en nommant le fichier et la forme attendue, jamais en silence ; `atelier list` et `atelier overview` lisent toujours les chantiers clos (test).
- [ ] AC-14 : Étant donné les skills, les agents et le site, quand on les lit, alors aucun ne dicte plus une ancienne forme, et la page des mises à jour annonce la rupture et la correction à la main (revue).
- [ ] AC-15 : Étant donné un exemple rempli de chaque document, quand on l'affiche sur GitHub, alors tableaux et listes en cellule sont rendus et l'utilisateur le juge lisible (vérifié par l'utilisateur, dans la PR).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le contenu d'une cellule reste du texte : seul `<br>` est du HTML attendu, et la vue d'ensemble continue d'échapper ce qu'elle affiche.
- Performance : N/A, mêmes fichiers lus une fois.
- Accessibilité : clés en gras dans la première colonne, faute d'en-tête de ligne en Markdown ; aucun sens porté par la seule mise en forme.
- Données personnelles : « Auteur » ne porte jamais de nom de personne.
- Compatibilité : rupture de format, version mineure au moins ; rendu visé : GitHub, VS Code et le site.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Documents réels de chantiers clos (FEAT-140, FEAT-143, FEAT-150), réécrits au nouveau format.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
