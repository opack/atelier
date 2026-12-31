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

Le dossier de décisions (sortie d'`atelier decisions`, sans fichier) a le même défaut. Ce qui suit déjà une structure (clé et valeur, risque et parade, fichier et rôle) se lit mieux en tableau.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Règle.** Une information qui se répète avec les mêmes champs s'écrit en tableau. Un raisonnement reste en prose.

**Écriture d'une cellule.**
- Une cellule porte une idée courte. Plusieurs éléments s'y écrivent en liste : `• un<br>• deux`. Un `- ` n'y est pas rendu en puce (vérifié avec deux moteurs, micromark GFM et markdown-it).
- Un `|` s'y écrit `\|`, même dans du code.
- Un détail long va en prose sous le tableau : un pavé déplacé dans une cellule reste un pavé.

**Tableau clé / valeur.** Sans en-tête « Champ / Valeur » : Markdown exige une première ligne, la première donnée l'occupe. Les clés sont en gras.

```markdown
## Une référence est une copie figée

| **Date** | 2026-12-24 |
|---|---|
| **Auteur** | Claude |
| **Contexte** | Un agent qui renomme partout modifierait les copies. |
| **Écarté** | • dossier libre : la consigne ne suffit pas<br>• création seule : l'utilisateur pose les copies |
| **Conséquence** | La garde refuse l'écriture. |
```

**Par document.**

| Document | Partie | Forme |
|---|---|---|
| `decisions.md` | chaque décision | titre = la décision ; tableau clé / valeur : Date, Auteur, puis Contexte, Écarté, Conséquence, Portée ou Raison s'il y a lieu |
| `decisions.md` | points `OB` traités | Point, Traitement |
| `review.md` | cartouche de chaque revue | clé / valeur : Commit revu, Base, Corrections depuis la revue N |
| `review.md` | fin de chaque revue, validation finale comprise | clé / valeur : Informations, Bilan de la revue, Validée par |
| `spec.md` | critères d'acceptation, tous types | AC, Étant donné, Quand, Alors, Vérifié par ; plus de case à cocher |
| `spec.md` | non-fonctionnel ; problème d'un `FIX` | clé / valeur |
| `spec.md` | amendements | Date, Auteur, Modification, Raison |
| `plan.md` | fichiers et couches touchés | Couche, Fichier, Changement |
| `plan.md` | preuves ponctuelles | Ce qu'elle prouve, Test, Écrite en, Retirée en |
| `plan.md`, EPIC compris | risques | Risque, Parade |
| `report.md` | choix, code principal, dette, points cités au verdict | Choix et Renvoi ; Élément et Rôle ; Limite et Raison ; Point et Décision |
| ADR (template) | alternatives rejetées | Option, Raison |
| `atelier decisions` | chaque catégorie | Référence, Commit, Décision, Défauts, Contestée par ; Markdown valide, présenté tel quel |

**Auteur.** Il vaut `Claude` ou `utilisateur` et remplace le marqueur `(Claude)` des titres de décision et des amendements. Un auteur absent devient un défaut signalé, au lieu d'un accord humain présumé. Aucun nom de personne n'y figure.

**Rupture de format** (ADR 0037). L'ancienne forme n'est ni lue ni convertie : une commande qui en a besoin la refuse en nommant le fichier, la section et la forme attendue. Les chantiers clos restent tels quels.

**Hors périmètre** :
- les tranches du plan : FEAT-134 les met déjà en tableau ;
- les suites du bilan : FEAT-153, signé, fixe leur forme, et leur lecture porte sur tous les bilans clos ;
- les trois lignes du verdict du bilan et l'en-tête des ADR : courts, et relus dans les documents clos ;
- une limite de longueur des cellules vérifiée par la CLI ;
- la réécriture des documents des chantiers clos.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **Dépendances** : FEAT-134 apporte la lecture de tableau partagée (`lib/common-tables.mjs`) et FEAT-147 change les templates de spec et de plan, et les entrées de `decisions.md`. Partir avant eux ferait écrire deux fois les mêmes lectures.
- **Lectures touchées** : `criteria.mjs`, `slices.mjs`, `spec.mjs` (amendements), `write-guard.mjs`, `decisions-entries.mjs`, `decisions-proofs.mjs`, `decisions-frozen-tests.mjs`, `review-points.mjs` (commit revu), `review-points-validation.mjs`, `adr.mjs` (portée, trace). Écritures : `tdd.mjs`, `pointer-move.mjs`, `adr.mjs`, `decisions.mjs`.
- **Seuils de mots** : `countWords` compte chaque `|` comme un mot ; sans correction, un tableau dépasserait le seuil à contenu égal.
- **Critères** : lus dans leur seule section, ce qui règle la suite FEAT-143/F1.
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
- [ ] AC-6 : Étant donné un `decisions.md`, quand la CLI le lit, alors chaque entrée rend son titre, sa date, son auteur et ses clés ; une date invalide, un auteur absent ou inconnu, ou une entrée sans tableau est signalé avec le titre de l'entrée (test).
- [ ] AC-7 : Étant donné une décision écrite par la CLI (`atelier move`, trace d'un ADR), quand elle est relue, alors elle a la même forme que les autres (test).
- [ ] AC-8 : Étant donné un `review.md` au nouveau format, quand la CLI le lit, alors elle trouve le commit revu dans le cartouche, sans prendre ce tableau ni celui de fin pour un tableau de points ; sans commit lisible, la revue n'est pas enregistrée et le message nomme la clé attendue (test).
- [ ] AC-9 : Étant donné des preuves ponctuelles en tableau, quand `atelier decisions` et la clôture les lisent, alors ils les retrouvent toutes, comme avec la liste actuelle (test).
- [ ] AC-10 : Étant donné un chantier avec des décisions de plusieurs catégories, quand `atelier decisions` est lancé, alors il affiche un tableau par catégorie, sans perdre ni référence, ni raison, ni défaut, ni contestation ; un dossier vide le dit en une ligne ; les clés de `--json` ne changent pas (test).
- [ ] AC-11 : Étant donné une cellule qui contient `\|`, `<br>`, du code ou une valeur reçue avec un saut de ligne, quand la CLI l'écrit puis la relit, alors le contenu est le même et le tableau garde ses colonnes (test).
- [ ] AC-12 : Étant donné un même contenu en liste et en tableau, quand `atelier commit-docs` compte ses mots, alors les barres, les lignes de séparation et les `<br>` ne comptent pas (test).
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
