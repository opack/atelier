---
id: FEAT-158
type: FEAT
title: Documents de chantier en tableaux
status: draft
branch: feat/FEAT-158-documents-en-tableaux
created_at: 2026-12-31
signed_by:
signed_at:
rel_depends_on: FEAT-134, FEAT-147
rel_origin: FEAT-143/F1
spec_reviewed_at: 2027-01-02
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

`decisions.md`, `review.md` et les amendements ont le même défaut ; FEAT-159 les réunit dans un journal et leur applique les règles d'écriture fixées ici. Ce qui suit déjà une structure (clé et valeur, risque et parade, fichier et rôle) se lit mieux en tableau.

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

**Tableau clé / valeur** (règle fixée ici, employée surtout par FEAT-159). Sans en-tête « Champ / Valeur » : Markdown exige une première ligne, la première donnée l'occupe. Elle est rendue en gras : sa valeur est donc toujours courte, et sa clé ne porte pas d'astérisques (double gras sinon). Les autres clés sont en gras. Sans valeur courte à mettre en tête, le tableau a un vrai en-tête.

```markdown
| Commit revu | 5dfe6ff |
|---|---|
| **Base** | 43cfdd2 |
| **Corrections depuis la revue 6** | • 76e2594 (RD42 à RD46)<br>• e532cd2 (RD48 à RD53) |
```

**Par document.**

| Document | Partie | Forme |
|---|---|---|
| `spec.md` | critères d'acceptation, tous types | AC, Étant donné, Quand, Alors, Vérifié par ; plus de case à cocher |
| `spec.md` | non-fonctionnel ; problème d'un `FIX` | Exigence, Réponse ; Aspect, Constat |
| `plan.md` | fichiers et couches touchés | Couche, Fichier, Changement |
| `plan.md` | preuves ponctuelles | Ce qu'elle prouve, Test, Écrite en, Retirée en |
| `plan.md`, EPIC compris | risques | Risque, Parade |
| `report.md` | choix, code principal, documents trop longs | Choix, Renvoi ; Élément, Rôle ; Document, Mots, Seuil, Raison |
| ADR (template) | alternatives rejetées | Option, Raison |

**Rupture de format** (ADR 0037). L'ancienne forme n'est ni lue ni convertie : une commande qui en a besoin la refuse en nommant le fichier, la section et la forme attendue. Les chantiers clos restent tels quels.

**Hors périmètre** :
- `decisions.md`, `review.md`, les amendements, le verdict du bilan et les points qu'il cite, la colonne Auteur et le « dossier de décisions » (`atelier decisions`) : FEAT-159 les remplace par le journal, pour ne pas changer deux fois leur format ;
- les tranches du plan : FEAT-134 les met déjà en tableau ;
- les suites du bilan : FEAT-153, signé, fixe leur forme, et leur lecture porte sur tous les bilans clos ;
- l'en-tête des ADR : court, et relu dans tous les ADR ;
- la dette du bilan, qui reste une liste : la plupart des limites n'ont pas de raison distincte ;
- une limite de longueur des cellules vérifiée par la CLI ;
- la réécriture des documents des chantiers clos.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Dépendances** : FEAT-134 apporte la lecture de tableau partagée (`lib/common-tables.mjs`) et FEAT-147 change les templates de spec et de plan. Partir avant eux ferait écrire deux fois les mêmes lectures.
- **Lectures touchées** : `criteria.mjs`, `slices.mjs`, `decisions-proofs.mjs`.
- **Seuils de mots** : `countWords` compte chaque `|` comme un mot ; sans correction, un tableau dépasserait le seuil à contenu égal.
- **Critères** : lus dans leur seule section, ce qui règle la suite FEAT-143/F1.
- **Vocabulaire** : colonnes et clés dans `VOCABULARIES`, en `fr` et `en` (ADR 0056).
- **ADR à proposer à la conception** : la règle de présentation et l'écriture des cellules s'imposent aux chantiers suivants.
- Ce chantier se mène à l'ancien format : le plugin actif est celui de `main` (ADR 0008).
- Skills et agents qui dictent ces formes : à aligner, ainsi que le site et `mises-a-jour.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Reprise des chantiers signés et ouverts au moment de la fusion : la garde interdit de modifier une spec signée. Proposition : les reprendre un par un quand on y revient, garde débrayée par l'utilisateur, comme le décrit l'annonce de mise à jour.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné les templates `fr` et `en`, quand on les lit, alors chaque partie du tableau « Par document » a la forme prévue, avec un exemple, et les deux langues ont la même structure (test de parité, et revue).
- [ ] AC-2 : Étant donné une spec de chaque type qui a des critères, quand la CLI les lit, alors elle rend ceux de la colonne AC de leur section, et ignore ceux cités ailleurs, amendements compris (test).
- [ ] AC-3 : Étant donné une spec dont un critère a une cellule vide, un identifiant en double, ou une section sans tableau valide (ancienne liste comprise), quand `atelier check-spec` est lancé, alors il nomme la section et le défaut (test).
- [ ] AC-4 : Étant donné des preuves ponctuelles en tableau, quand `atelier decisions` et la clôture les lisent, alors ils les retrouvent toutes, comme avec la liste actuelle (test).
- [ ] AC-5 : Étant donné une cellule qui contient `\|`, `<br>`, du code ou une valeur reçue avec un saut de ligne, quand la CLI l'écrit puis la relit, alors le contenu est le même et le tableau garde ses colonnes (test).
- [ ] AC-6 : Étant donné un même contenu en liste et en tableau, quand `atelier commit-docs` compte ses mots, alors les barres, les lignes de séparation, les `<br>` et les espaces insécables ne comptent pas (test).
- [ ] AC-7 : Étant donné la spec, le plan et le bilan de FEAT-151 réécrits au nouveau format, quand on les affiche dans Chromium à 900 et 1200 px, alors aucun identifiant d'AC ni aucune date seuls dans leur cellule ne sont coupés (vérifié dans un navigateur, à la revue).
- [ ] AC-8 : Étant donné un document ouvert à l'ancien format, quand une commande doit y lire critères ou preuves, alors elle le refuse ou le signale en nommant le fichier et la forme attendue, jamais en silence ; `atelier list` et `atelier overview` lisent toujours les chantiers clos (test).
- [ ] AC-9 : Étant donné les skills, les agents et le site, quand on les lit, alors aucun ne dicte plus une ancienne forme, et la page des mises à jour annonce la rupture et la correction à la main (revue).
- [ ] AC-10 : Étant donné un exemple rempli de chaque document, quand on l'affiche sur GitHub, alors tableaux et listes en cellule sont rendus et l'utilisateur le juge lisible (vérifié par l'utilisateur, dans la PR).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le contenu d'une cellule reste du texte : seul `<br>` est du HTML attendu, et la vue d'ensemble continue d'échapper ce qu'elle affiche.
- Performance : N/A, mêmes fichiers lus une fois.
- Accessibilité : clés en gras dans la première colonne, faute d'en-tête de ligne en Markdown ; aucun sens porté par la seule mise en forme.
- Données personnelles : N/A, aucune donnée de plus que les documents actuels.
- Compatibilité : rupture de format, version mineure au moins ; rendu visé : GitHub, VS Code et le site.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Documents réels de chantiers clos (FEAT-140, FEAT-143, FEAT-150, FEAT-151), réécrits au nouveau format.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
