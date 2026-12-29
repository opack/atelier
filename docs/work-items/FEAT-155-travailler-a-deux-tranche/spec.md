---
id: FEAT-155
type: FEAT
title: Travailler à deux sur une tranche, humain et IA
status: draft
tdd: yes
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-155-travailler-a-deux-tranche
created_at: 2026-12-29
signed_by:
signed_at:
rel_depends_on: FEAT-147
---

# FEAT-155 Travailler à deux sur une tranche, humain et IA

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Un développeur peut vouloir écrire lui-même une partie d'un chantier : par goût, pour apprendre, parce que l'IA bute, ou parce qu'un coéquipier n'utilise pas atelier. La méthode le permet déjà en principe : atelier juge un résultat (tests figés, contrôles, revue), pas son auteur. En pratique, trois choses manquent :

- `/atelier:write-tests` ne dit pas quoi faire de tests déjà écrits, et peut les corriger sans demander en `light` ;
- `/atelier:build` ne dit pas s'il peut réécrire le code déjà présent dans la tranche ;
- le site ne décrit le travail à la main que pour l'urgence (débrayage).

Sans ce chantier, qui code à la main contourne atelier, ou voit l'IA réécrire son travail.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Principe : un passage de relais.** L'humain ou l'IA commence une tranche, l'autre la complète. Celui qui arrive en second complète et propose ; il ne réécrit pas le travail de l'autre sans accord. Rien ne déclare au plan qui code : l'auteur change en cours de route, et atelier n'a pas à le connaître.

**Travail existant.** Ce sont les tests et le code de la tranche en cours présents au lancement de la commande, commités ou non. Atelier ne cherche pas leur auteur : le travail d'une session d'IA coupée est traité comme celui d'un humain, au prix d'une question de trop.

**Travail non commité.** Quand une commande trouve un tel travail non commité, elle propose deux options avant d'y toucher : commiter l'état actuel, recommandé parce que le diff sépare alors les deux apports, ou reprendre l'état tel quel, comme on passe la main à un collègue.

**`/atelier:write-tests`.** Si la tranche a déjà des tests, ils sont relus avant toute écriture. La commande présente les ajouts et modifications utiles en points numérotés, ou dit qu'il n'y en a pas ; l'utilisateur retient ceux qu'il veut, et seuls ceux-là sont appliqués. Des tests complets se figent sans que l'IA en écrive un seul.

**`/atelier:build`.** La commande complète ce qui manque. Modifier ou supprimer du code existant se propose, avec la raison ; la passe de refactorisation suit la même règle. Un code déjà complet et vert passe directement aux vérifications.

**Supervision.** En `full` et `light`, toucher au travail existant demande l'accord de l'utilisateur. En `minimal`, l'IA reprend l'état tel quel, tranche et consigne ses choix dans `decisions.md` : une tranche `minimal` ne permet pas de garder la main sur son code, et c'est voulu. Corriger un point de relecture ou de revue déjà tranché n'est pas concerné : il suit les règles de son niveau.

**Site.** Une page du cycle décrit le travail à la main ou partagé :

- chantier ouvert avant le code, avec et sans TDD ;
- code déjà écrit autour duquel on ouvre un chantier : plan à tranche unique, « TDD : non » avec sa raison, puisque personne n'a vu les tests échouer avant le code ;
- équipe dont une partie n'utilise pas atelier : une personne équipée porte le chantier ; les autres mettent l'identifiant dans leurs commits, ne touchent pas aux tests figés, ne réécrivent pas l'historique et ne poussent plus de code après la revue ;
- ce qui reste obligatoire à la main : spec signée, plan, relectures, revue, clôture ;
- la différence avec le débrayage, réservé à l'urgence.

**Hors périmètre** : le travail simultané dans les mêmes fichiers ; la détection de l'auteur d'un changement ; un champ « humain ou IA » au plan ; une dispense de relecture ou de revue.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- **À mener après FEAT-147**, qui rend le plan obligatoire, déplace TDD et supervision dans le plan et réécrit les mêmes skills. Avant la signature, retirer `tdd` et `supervision` de l'en-tête, qu'atelier refusera alors, et relire cette spec contre la version livrée.
- **TDD, décidé par l'utilisateur** : oui pour la tranche qui corrige le gel (AC-1, AC-2), non pour celles des skills et du site, qui sont des textes. À reporter au plan.
- **Gel refusé pour des tests déjà commités** : `atelier freeze-tests` exige un fichier de test dans le dernier commit. Or la trace de `test-reviewer` se commite juste avant le gel : si la relecture ne change aucun test, le dernier commit ne contient que la spec, et le gel est refusé.
- **Déjà en place** : `atelier new-tests` liste les tests écrits depuis le dernier gel, `test-reviewer` relit sans modifier, `build` passe directement à la vérification du surapprentissage quand le code est commité et vert, `atelier repo-state` donne les fichiers non commités.
- **ADR à respecter** : 0026 (la CLI calcule ce qui vient de git, la skill ne le déduit pas), 0035 (relectures exigées par la CLI), 0043 et 0046 (l'autopilot rend la question à l'utilisateur), 0049 (style du site), 0060 (l'auteur git ne prouve rien).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- `atelier new-tests` et `atelier status` suffisent-ils à désigner le travail existant de la tranche, commité ou non, ou faut-il une sortie de plus ? À trancher à la conception.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

**Gel** (tests automatiques)
- [ ] AC-1 : Étant donné des tests de la tranche commités, puis la seule trace de relecture commitée, quand on lance `atelier freeze-tests`, alors le gel réussit et `tests_commit` désigne un commit qui contient ces tests.
- [ ] AC-2 : Étant donné une tranche sans aucun test commité depuis son début, ou une réouverture sans test commité depuis, quand on lance `atelier freeze-tests`, alors la commande refuse, même si des tranches précédentes ont des tests.

**`/atelier:write-tests`** (revue des textes, et essai consigné au bilan)
- [ ] AC-3 : Étant donné une tranche en TDD, en `full` ou `light`, qui a déjà des tests, quand on lance la commande, alors ils sont relus avant toute écriture, les changements sont proposés en points numérotés, et seuls les points retenus par l'utilisateur sont appliqués, y compris les simples ajouts.
- [ ] AC-4 : Étant donné des tests existants auxquels la relecture ne trouve rien à changer, quand la commande se termine, alors ils sont figés sans qu'aucun ait été modifié.
- [ ] AC-5 : Étant donné des tests existants qui passent déjà parce que le code est écrit, quand la commande les lance, alors elle le signale et propose de passer la tranche sans TDD, au lieu de les figer comme des tests d'abord.

**`/atelier:build`** (revue des textes, et essai consigné au bilan)
- [ ] AC-6 : Étant donné une tranche partiellement codée, en `full` ou `light`, quand on lance la commande, alors elle ajoute ce qui manque, et toute modification ou suppression du code existant est proposée avant d'être faite, passe de refactorisation comprise.
- [ ] AC-7 : Étant donné une tranche entièrement codée, commitée et verte, avec ou sans TDD, quand on lance la commande, alors aucun code n'est écrit et elle passe à la vérification suivante.

**Règles communes** (revue des textes)
- [ ] AC-8 : Étant donné un travail existant non commité, en `full` ou `light`, quand on lance l'une des deux commandes, alors elle propose, avant toute écriture, de le commiter (recommandé) ou de le reprendre tel quel, et applique le choix.
- [ ] AC-9 : Étant donné une tranche en `minimal` avec un travail existant, quand on lance l'une des deux commandes, alors elle ne pose aucune question et consigne dans `decisions.md` ce qu'elle change au travail existant.
- [ ] AC-10 : Étant donné l'autopilot en `full` ou `light`, quand une étape rencontre un travail existant à commiter ou à modifier, alors il s'arrête et rend la question à l'utilisateur.
- [ ] AC-11 : Étant donné un point de relecture ou de revue déjà tranché, quand `build` ou `write-tests` est relancé pour le corriger, alors aucune question de plus n'est posée au titre du travail existant.

**Site** (revue, et `npm run build` dans `site/`)
- [ ] AC-12 : Étant donné la page du site, quand on la lit, alors elle couvre les cas du §2, chaque parcours a été rejoué dans un dépôt d'essai avant d'être décrit (résultat au bilan, pas sur le site), et les pages Implémentation, Débrayage et Collaborer y renvoient.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : signature, amendement et clôture restent réservés à l'utilisateur ; ne pas réécrire le travail existant est une consigne de skill, pas une barrière (ADR 0004).
- Performance : aucun appel git ajouté aux hooks ni au bandeau.
- Accessibilité : N/A, une page de texte au gabarit du site.
- Données personnelles : N/A, l'auteur d'un changement n'est ni lu ni consigné.
- Compatibilité : aucun changement de format ; mode compagnon compris ; Linux et Windows, Node ≥ 22, sans dépendance.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts git de fixture pour le gel (AC-1, AC-2). Dépôt d'essai pour les parcours : tests complets, tests incomplets, code partiel commité et non commité, code complet, commits d'un tiers sans atelier.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
