---
id: FEAT-127
type: FEAT
title: Stock de numéros réservés d'avance pour travailler hors ligne
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-127-stock-numeros-hors-ligne
created_at: 2026-12-22
signed_by:
signed_at:
rel_depends_on: FEAT-125
---

# FEAT-127 Stock de numéros réservés d'avance pour travailler hors ligne

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
FEAT-125 réserve les numéros de chantier et d'ADR dans un registre, une branche `atelier` du remote, par un push atomique. Hors ligne, il donne un numéro **non réservé**, noté en attente dans le clone et rattrapé à la poussée suivante : réservé s'il est encore libre, sinon collision signalée, et renumérotation à la main.

Ce chantier supprime ce dernier cas pour les chantiers : chaque clone garde d'avance quelques numéros réservés, qu'il prend quand il est hors ligne. Il n'y a alors ni collision ni renommage. Conçu pendant le cadrage de FEAT-125 et sorti de son périmètre le 2026-12-22, parce que le hors-ligne est rare et le registre urgent (voir le `decisions.md` de FEAT-125, entrées du 2026-12-22, et les points de sa troisième relecture repris ici).


## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Stock.** Chaque clone garde d'avance des numéros de chantier réservés au registre, pour ouvrir un chantier sans réseau :
- **Taille** : l'option du plugin `reserve_stock` (réglage de l'utilisateur, ADR 0032), entier positif ou nul, 2 par défaut ; 0 arrête le renouvellement, et le stock existant sert jusqu'à épuisement. Claude Code ne transmet pas les options du plugin aux commandes lancées par Bash (ADR 0032) : les skills passent la taille en argument (`--stock '${user_config.reserve_stock}'`, le texte non substitué valant absence, comme pour `agent-settings`) ; sans argument, la taille vaut 2. Une valeur invalide est signalée en nommant l'option, et le stock n'est pas renouvelé ; la réservation a lieu quand même.
- **Où** : au registre, un commit `reserve <n> · spare` (nom fixe anglais, ADR 0015) par numéro mis en stock, qui le rend pris pour tout le monde ; dans le fichier local du clone de FEAT-125 (dossier git commun du dépôt qui porte le registre : le compagnon s'il y en a un), la liste des numéros de ce stock.
- **Renouvellement** : seul `atelier reserve <TYPE>` renouvelle ; après chaque réservation réussie, il complète le stock jusqu'à sa taille, dans le même push. Partant d'un compteur à 130 et d'un stock vide, `reserve FEAT` rend FEAT-131 et met 132 et 133 en stock ; tant que le stock est plein, la réservation suivante prend 134.
- **Confrontation au registre** : à chaque réservation réussie, le stock local ne garde que les numéros qui ont au registre un `spare` non consommé, au plus égal au compteur ; ceux qu'il retire sont signalés (branche `atelier` recréée, `.git` copié, numéro consommé ailleurs).
- **En ligne, le stock ne sert jamais** pour un nouveau chantier : il reçoit un numéro neuf. Le stock sert aussi pour un identifiant que l'utilisateur fournit.
- **Hors ligne**, la réservation impossible prend le plus petit numéro du stock au lieu d'un numéro non réservé, avec le code 0 et la mention qu'il vient du stock. Il est noté en attente de **confirmation** : la poussée réussie suivante (toute poussée sur le registre) écrit `confirm <ID> · <titre>`, sujet distinct de `reserve`, sans changer le compteur. Une confirmation est refusée et signalée pour un numéro jamais réservé, au-dessus du compteur, ou déjà confirmé sous un autre identifiant ; elle ne réécrit rien pour un numéro déjà confirmé à l'identique. Stock vide : comportement de FEAT-125 (numéro non réservé, rattrapage).
- **Session cloud** (`CLAUDE_CODE_REMOTE` vaut `true`) : pas de renouvellement, puisqu'un conteneur éphémère perdrait son stock et laisserait autant de trous ; une session cloud est toujours en ligne.
- **Réserver d'avance** : `atelier reserve --ahead <n>` (1 à 10) met `n` numéros de plus en stock (hors cloud) ; en cloud, il les réserve et les affiche seulement, pour servir ailleurs d'identifiants fournis (depuis un téléphone, par exemple).
- **Reprendre un stock perdu** : `atelier reserve --reclaim` liste les numéros `spare` non confirmés, que ne porte aucun dossier de chantier sur aucune branche, absents du stock et des numéros en attente du clone, avec l'auteur et la date de leur réservation ; `atelier reserve --reclaim <n>…` les ajoute au stock du clone. Jamais sans que l'utilisateur nomme les numéros : seul lui sait si l'ancien clone existe encore.
- **Identifiant fourni** : `--check` de FEAT-125 dit en plus si le numéro est dans le stock de ce clone (accepté sans confirmation) ; tout autre numéro réservé sans dossier reste à confirmer, puisqu'aucun commit ne dit quel clone l'a réservé. Un type différent de la réservation (FIX-130 pour `reserve FEAT-130`) reste à confirmer. `atelier reserve --take <ID> '<titre>'` prend un identifiant fourni : il refait le contrôle, exige `--confirm` hors du stock du clone, retire le numéro du stock, et écrit sa confirmation (aussitôt en ligne, à la poussée suivante sinon).

Limites :
- un clone perdu laisse au plus `reserve_stock` trous, sauf reprise par `--reclaim` ;
- deux worktrees du même clone qui modifient le stock au même moment peuvent écraser le fichier ;
- les numéros du stock sont plus petits que ceux réservés ensuite : l'ordre des identifiants n'est pas une chronologie (le site le dit) ;
- en cloud, un numéro réservé d'avance passe toujours par la confirmation, faute de stock local.

Hors périmètre :
- un stock de numéros d'ADR (un ADR hors ligne garde le rattrapage de FEAT-125).


## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/registry.mjs` ou `lib/registry-stock.mjs` (au-delà de 400 lignes) : état du stock, renouvellement, confrontation au registre, prise hors ligne, confirmations et leurs refus, liste de `--reclaim`, cas supplémentaires de `--check`.
- `lib/cli/registry.mjs` : `--stock`, `--ahead`, `--reclaim`, `--take`, `--confirm`.
- `.claude-plugin/plugin.json` : option `reserve_stock` (nombre, 2 par défaut) ; skills qui passent `--stock`.
- `FIXED_NAMES` : `spare`, `confirm`.
- Nouvel ADR proposé « stock de numéros par clone », avec ses alternatives (stock par utilisateur, stock à 0 par défaut, filet, identifiant provisoire).
- Site : travail hors ligne, option, `--ahead`, `--reclaim`, réservation depuis un téléphone.


## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- TDD : à demander.
- Verrou du fichier local entre worktrees, ou limite documentée seulement.
- Contrat complet de sortie (codes, `--json`) de `--ahead`, `--reclaim`, `--take`.


## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
Premiers critères repris de la conception de FEAT-125, à compléter au cadrage (dont : retrait d'un numéro confirmé ailleurs, `--ahead` hors cloud, `--take` hors ligne, `--check` sur un numéro en attente, refus d'une confirmation, confrontation après recréation de la branche, sortie des sous-commandes).
- [ ] AC-1 : Étant donné `--stock 2`, un stock vide et une branche `atelier` distante dont `last-work-item-id` vaut 130, quand `atelier reserve FEAT 'Titre'` s'exécute, alors un seul push ajoute `reserve FEAT-131 · Titre`, `reserve 132 · spare` et `reserve 133 · spare`, le compteur vaut 133, le stock du clone contient 132 et 133, et la commande rend FEAT-131 ; une seconde réservation rend FEAT-134 sans rien ajouter au stock.
- [ ] AC-2 : Étant donné un stock {132, 133} et un remote injoignable, quand `atelier reserve FIX 'Titre'` s'exécute, alors elle rend FIX-132 avec le code 0 en disant qu'il vient du stock, le stock ne contient plus que 133, et FIX-132 attend sa confirmation ; quand, de nouveau en ligne avec un compteur à 133, `atelier reserve FEAT 'Autre'` s'exécute, alors un seul push ajoute `confirm FIX-132 · Titre` sans changer le compteur, puis `reserve FEAT-134 · Autre` et `reserve 135 · spare`.
- [ ] AC-3 : Étant donné `CLAUDE_CODE_REMOTE` à `true` et `--stock 2`, quand `atelier reserve FEAT 'Titre'` s'exécute, alors aucun numéro n'est mis en stock ; quand `atelier reserve --ahead 2` s'exécute, alors deux commits `reserve <n> · spare` sont poussés, les numéros sont affichés, et aucun fichier n'est écrit.
- [ ] AC-4 : Étant donné `--stock` négatif ou non entier, quand `atelier reserve FEAT 'Titre'` s'exécute, alors elle signale l'option invalide en la nommant, réserve le chantier et ne renouvelle pas le stock.
- [ ] AC-5 : Étant donné au registre des numéros `spare` non confirmés, dont l'un est porté par un dossier, un autre dans le stock du clone et un autre en attente, quand `atelier reserve --reclaim` s'exécute, alors elle ne liste que les autres, avec l'auteur et la date, sans rien changer ; `--reclaim <n>` n'ajoute `<n>` au stock que s'il figure dans cette liste.
- [ ] AC-6 : Étant donné la skill `/atelier:new` livrée, quand on la relit, alors elle passe `--stock '${user_config.reserve_stock}'` à `atelier reserve` (vérifié par test sur le texte de la skill, comme pour `agent-settings`).


## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : les pushs de FEAT-125 (sans force, `--no-verify`), avec des commits `spare` et `confirm` en plus ; le fichier du stock reste dans le dossier git du clone, jamais commité.
- Performance : le renouvellement et les confirmations partent dans le push de la réservation, sans aller-retour de plus ; `--reclaim` récupère toutes les branches.
- Accessibilité : N/A, sortie texte de la CLI.
- Données personnelles : l'auteur des commits de stock, comme pour toute réservation ; rien de nouveau.
- Compatibilité : nouveaux sujets (`spare`, `confirm`) et nouveau contenu du fichier local, lus strictement (ADR 0037) ; option ajoutée : version mineure. Linux et Windows, Node 22 et 24.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
