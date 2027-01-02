---
id: FEAT-150
type: FEAT
title: Savoir s'arrêter : relectures bornées et objectifs en ratio
status: done
branch: feat/FEAT-150-savoir-s-arreter
created_at: 2026-12-28
signed_by: Opack
signed_at: 2026-12-28
spec_reviewed_at: 2026-12-28
slice_tdd: no
reviewed_commit: 79b6ed7dcabc4a890c3ce45dd9f6af250fd79c4c
slice: 1
done_at: 2026-12-28
---

# FEAT-150 Savoir s'arrêter : relectures bornées et objectifs en ratio

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Atelier ne dit pas toujours quand un travail est assez bon, et l'agent continue alors qu'il ne rapporte plus rien.

- **Relectures sans fin.** Un relecteur trouve toujours un cas de plus : la tranche 1 de TEC-95 a demandé trois passages d'`overfit-checker` et quatre réouvertures des tests. Seul `/atelier:review` a une limite (deux revues par portée), écrite en dur ; `/atelier:build`, `/atelier:sign` et `/atelier:adr` n'en ont pas.
- **Corrections sans valeur.** Un point sur un cas qui n'arrive pas en usage réel (une date de commit forgée, sur FEAT-90) peut finir en code et en test à maintenir, parce que rien ne dit au relecteur de le déconseiller.
- **Objectifs trop précis.** Une cible comme « 32 400 mots » pousse à grappiller les derniers mots, au détriment du contenu.

Sans ce chantier, c'est l'utilisateur qui doit dire stop à chaque fois. Et comme atelier servira à d'autres projets, chacun doit pouvoir régler l'effort de relecture qu'il accepte de payer (SD3).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Limite de passages.** Un relecteur passe au plus deux fois d'affilée sur une même portée : un premier passage, puis une relance.

- La limite vaut pour `reviewer`, `overfit-checker` et `spec-critic` (spec et ADR).
- Elle se règle par la clé `maxReviewPasses` de `.claude/atelier.json`, un entier d'au moins 1, `2` par défaut. Une valeur invalide est signalée, jamais remplacée en silence par le défaut.
- `atelier review-ids --json`, que ces skills appellent déjà avant chaque passage, rend la limite.
- `reviewer` : le compte reste celui de `review.md` (`reviewCount`), avec ses exceptions actuelles.
- `overfit-checker` et `spec-critic` : la skill compte les passages qu'elle a lancés depuis le début de la commande. Rien n'est écrit : relancer la commande remet le compte à zéro, ce qui est accepté.
- À la limite, la skill ne relance pas d'elle-même. En `full` et `light`, et toujours pour une spec ou un ADR, elle présente ce qui reste (points sans traitement, corrections de bloquants ou de décisions non relues) (SD1) et l'utilisateur choisit : un passage de plus, ou traiter ce qui reste sans relecture. Dans `build` en `minimal`, l'IA traite ce qui reste et le consigne dans `decisions.md`, comme le fait déjà `/atelier:review`.
- L'utilisateur peut demander un passage de plus à tout moment, quelle que soit la limite.

**Cas improbable.** Quand le scénario d'un point n'arrive pas dans l'usage réel du projet, le relecteur en fait un point à discuter ordinaire, avec son identifiant et son bilan, tracé comme les autres. Son verdict est « ne pas corriger » : il ne recommande ni code, ni test, ni chantier. L'utilisateur, ou l'IA en `minimal`, garde le choix.

- Exceptions, où le point garde le verdict et la gravité que son bilan justifie (SB1) :
  - un tel cas qui touche la sécurité ou fait perdre des données ;
  - ce qu'exigent la spec, un critère d'acceptation et ses cas limites, ou un ADR en vigueur ;
  - un point qui se juge sans scénario d'usage : clarté, code supprimable prouvé, preuve ponctuelle encore présente.
- Chaque consigne donne la raison de la règle en une phrase : un besoin supposé ne justifie pas un ajout (ADR 0061).
- La règle vaut pour `reviewer`, `overfit-checker`, `spec-critic` et `test-reviewer` ; ce dernier ne numérote pas ses points (ADR 0064) et classe celui-ci en décision.
- Ce que les relecteurs cherchent ne change pas ; seul change leur verdict.

**Objectif en ratio.** Un objectif de réduction (taille, durée, nombre de tests…) s'écrit en ratio par rapport à une mesure de départ (« 30 % de moins »), jamais en valeur précise. `/atelier:new` le formule ainsi, et `spec-critic` signale une cible précise comme point à discuter.

- Un écart avec le ratio se justifie au bilan ; il ne se comble pas à tout prix (SD6).
- Ne sont des objectifs de réduction ni une limite imposée de l'extérieur (un quota, un délai contractuel), ni un plafond qui garde un résultat déjà obtenu.

**Hors périmètre** :
- compter les passages d'`overfit-checker` et de `spec-critic` d'une session à l'autre ;
- une limite différente par relecteur ;
- borner `test-reviewer`, qui ne passe déjà qu'une fois (ADR 0064) ;
- réduire ce que les relecteurs cherchent.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- La clé est un réglage du projet : `.claude/atelier.json`, pas une option du plugin (ADR 0032), parce qu'elle change ce que le dépôt reçoit : les revues consignées dans `review.md` et les corrections relues ou non (SD4).
- La CLI lit et valide la clé (ADR 0026) ; les skills n'ont plus de limite en dur.
- Le compte des passages tenu par la skill relève du déroulé, que l'ADR 0026 laisse aux skills : il n'est tiré ni de git ni d'un document, et n'est pas un état du chantier (SD5).
- Le défaut `2` garde le comportement actuel de `/atelier:review` : aucune rupture.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné une configuration sans `maxReviewPasses`, quand `atelier review-ids --json` est lancé, alors il rend une limite de 2.
- [ ] AC-2 : Étant donné `maxReviewPasses` à un entier d'au moins 1, quand `atelier review-ids --json` est lancé, alors il rend cette valeur.
- [ ] AC-3 : Étant donné `maxReviewPasses` invalide (0, négatif, décimal, texte, `null`), quand `atelier review-ids --json` est lancé, alors il rend une limite `null` et un problème qui nomme la clé, le fichier et les valeurs admises ; les skills s'arrêtent sur ce problème (arrêt vérifié en revue, à la lecture des skills) (SD8).
- [ ] AC-4 : Étant donné la limite atteinte, quand `/atelier:review`, `/atelier:build`, `/atelier:sign` ou `/atelier:adr` a encore des points sans traitement ou des corrections de bloquants ou de décisions non relues, alors la skill suit la règle « à la limite » du §2 et ne relance que si l'utilisateur le demande (vérifié en revue, à la lecture des skills).
- [ ] AC-5 : Étant donné un point dont le scénario n'arrive pas dans l'usage réel du projet, quand un des quatre relecteurs le rapporte, alors sa consigne lui fait rendre un point à discuter (une décision pour `test-reviewer`) au verdict « ne pas corriger », hors exceptions du §2 (vérifié en revue, à la lecture des agents).
- [ ] AC-6 : Étant donné un objectif de réduction, quand la spec est rédigée ou relue, alors les consignes de `/atelier:new` et de `spec-critic` demandent un ratio et une mesure de départ, et disent qu'un écart se justifie au bilan (vérifié en revue).
- [ ] AC-7 : Étant donné le site, quand on lit les pages de la configuration, des commandes, de l'intention, de la signature, de l'implémentation, de la revue et de la supervision, alors les trois règles, la clé et son défaut sont décrits dans celles qu'ils concernent (SD7), sans limite de deux revues présentée comme fixe (vérifié en revue ; `npm run build` dans `site/` passe).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, la clé ne donne aucun droit et la garde refuse déjà à l'agent de modifier la configuration.
- Performance : N/A, une clé lue dans une configuration déjà chargée.
- Accessibilité : N/A, aucune interface.
- Données personnelles : N/A, aucune donnée.
- Compatibilité : clé facultative ; sans elle, `/atelier:review` se comporte comme aujourd'hui.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
- 2027-01-01 : `tdd: no` et `supervision: minimal` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
