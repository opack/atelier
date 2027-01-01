---
id: FEAT-67
type: FEAT
title: Fermer une suite depuis /atelier:follow-ups
status: done
branch: feat/FEAT-67-fermer-suites
created_at: 2026-12-03
signed_by: Opack
signed_at: 2026-12-03
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: e4a76214c2926e5898c1d3ba3548b32ed344ba69
last_slice: 3
reviewed_commit: be6f60b85f6ce1f0568f6fd6de90284da10ed19a
done_at: 2026-12-04
---

# FEAT-67 Fermer une suite depuis /atelier:follow-ups

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
La liste des suites (`/atelier:follow-ups`) ne fait que grossir : 56 suites au tri du 2026-12-02, dont une bonne part étaient devenues obsolètes ou n'étaient que du ménage. Le format de fermeture existe déjà (sous-élément `faite le AAAA-MM-JJ : …` ou `écartée le AAAA-MM-JJ : …` dans la section « Suites » du bilan d'origine, commit `close <ID>/Fn`), mais aucune commande ne l'écrit : il faut retrouver le bon `report.md`, placer le sous-élément au bon endroit (après les lignes de suite et les sous-éléments de la suite, jamais dans le commentaire du modèle), écrire la date et composer un commit par suite. Au tri du 2026-12-02, c'est un script ad hoc qui l'a fait, avec une erreur d'échappement en route. Sans commande, personne ne trie et la liste perd sa valeur de boîte de réception.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Depuis `/atelier:follow-ups`, l'utilisateur ferme une ou plusieurs suites en langage naturel : « écarte TEC-1/F2 : plus d'actualité », « FIX-25/F1 est faite par la CI du site ». Le skill reconnaît la référence `<ID>/Fn`, le genre de fermeture (faite ou écartée) et le texte (constat ou raison), récupère le remote comme pour lister, appelle une nouvelle commande CLI qui écrit le sous-élément daté dans le bilan d'origine, puis commite chaque fermeture à part, avec la description `close <ID>/Fn` construite par `atelier conventions commit`, sur la branche courante. Sans texte ou sans genre de fermeture, le skill le demande : c'est sa seule question. Une demande qui ne donne pas de référence `<ID>/Fn` explicite ne ferme rien : le skill montre les suites qui y correspondent. Plusieurs suites dans une demande sont traitées une à une ; un refus n'arrête pas les autres et est rapporté.

Après chaque commit, le skill montre la ligne écrite et le hash du commit, et indique `git revert <hash>` pour l'annuler. Il dit aussi que la fermeture ne compte, ailleurs que sur la branche courante, qu'une fois cette branche fusionnée. Sur la branche par défaut, la commande ne ferme rien et propose de créer une branche d'abord ; le skill relaie ce refus.

`/atelier:close` reçu avec un argument `<ID>/Fn` ne clôt rien : il renvoie vers `/atelier:follow-ups`.

Hors périmètre :
- refuser à la clôture d'un chantier les suites qui ne sont que du ménage (chantier à part) ;
- rouvrir une suite fermée, modifier ou retirer une ligne de fermeture ;
- fermer une suite dont le bilan n'est pas dans l'arbre courant (chantier d'origine non fusionné ici) ;
- tout autre usage de `/atelier:follow-ups` : la liste et ses filtres ne changent pas.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/follow-ups.mjs` : fonction pure qui insère la ligne de fermeture dans le texte d'un bilan, à partir de `readFollowUpsSection` (lignes visibles seulement : une suite d'exemple dans un commentaire du modèle n'est jamais visée). Mots-clés et marqueur de date pris dans `VOCABULARY.followUps` (ADR 0009).
- `lib/cli/follow-ups.mjs` : la commande `atelier close-follow-up <ID>/Fn <done|dismissed>` (valeurs machine en anglais, clés de `VOCABULARY.followUps.closures`), le texte lu sur l'entrée standard, jamais en argument : aucun échappement du shell à réussir, quels que soient les backticks, `$` ou apostrophes du texte. Date du jour par `today()` (`lib/cli/common.mjs`), comme `done_at` et `signed_at`. Elle écrit le fichier sans commiter. `lib/cli.mjs` : entrée dans la table des commandes.
- `skills/follow-ups/SKILL.md` : la fermeture, la question unique, un commit par suite (`atelier conventions commit docs work-items <ID> 'close <ID>/Fn' | git commit -F - -- <bilan>`, avec la référence et le chemin affichés par la commande), sur la branche courante. Un commit par suite : `closesFollowUp` (`lib/conventions.mjs`) ne tolère sur la branche d'un autre chantier que le sujet `close <ID>/Fn` d'une seule suite, identifiant en majuscules. En-tête (`description`, `argument-hint`) et « ne lance rien » à reprendre ; `test/docs-follow-ups.test.mjs` contrôle ces lignes.
- `skills/close/SKILL.md` : le renvoi d'un argument `<ID>/Fn`, et la puce « Suites » du §2 qui décrit la fermeture à la main.
- `templates/report.md` (commentaire de la section « Suites »), `site/cycle/cloture.md`, `site/reference/commandes.md` (dont « Ne lance rien » de `/atelier:follow-ups`) : la commande et la fermeture depuis `/atelier:follow-ups`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune : voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un chantier `done` de l'arbre courant dont le bilan a une suite `F2` ouverte, quand on lance `atelier close-follow-up <ID>/F2 dismissed` avec la raison sur l'entrée standard, alors le bilan reçoit, sous `F2`, le sous-élément `écartée le <date du jour> : <raison>`, la commande sort avec 0 et affiche la référence normalisée (identifiant en majuscules) et le chemin du bilan relatif à la racine du projet, et `atelier follow-ups` ne liste plus `<ID>/F2`. Une raison qui contient des backticks, `$` ou des apostrophes est écrite telle quelle.
- [ ] AC-2 : Étant donné la même suite, quand le genre est `done`, alors le sous-élément est `faite le <date du jour> : <texte>`.
- [ ] AC-3 : Étant donné une suite qui a des lignes de continuation ou des sous-éléments, quand on la ferme, alors la ligne de fermeture se place après le dernier d'entre eux et avant la suite suivante, indentée comme les sous-éléments existants, sinon alignée sur le contenu de la puce (y compris sous une suite numérotée `1. F1 : …`) ; elle prend la fin de ligne du fichier (LF ou CRLF), une fin de ligne est ajoutée à la ligne précédente si le fichier n'en a pas, et aucune autre ligne du bilan ne change.
- [ ] AC-4 : Étant donné un bilan dont un commentaire (celui du modèle) contient aussi une ligne `- F2 : …`, quand on ferme `F2`, alors seule la suite visible reçoit la ligne de fermeture.
- [ ] AC-5 : Étant donné une suite déjà fermée par une ligne de fermeture (le message donne son genre et sa date), fermée par un chantier `done` qui la cite (le message nomme ce chantier et son `done_at`), ou en cours, citée par un chantier ni `done` ni `abandoned` après récupération des branches (le message nomme ces chantiers et leurs branches), quand on lance la commande, alors elle refuse avec ce message et sort avec 1, sans toucher au bilan.
- [ ] AC-6 : Étant donné une référence mal formée (sans `/Fn`, `F0`, identifiant inconnu), un chantier qui n'est pas `done` dans l'arbre courant, un bilan absent ou qui a des modifications non commitées, une suite `Fn` qui n'existe pas, un genre autre que `done` ou `dismissed`, un texte vide ou sur plusieurs lignes, ou la branche par défaut comme branche courante (le message propose de créer une branche), quand on lance la commande, alors elle refuse avec un message qui nomme le problème et sort avec 1, sans toucher à aucun fichier.
- [ ] AC-7 : Étant donné un texte inséré qui ne fermerait pas la suite à la relecture du bilan produit (un élément de liste parasite la détache, par exemple), quand on lance la commande, alors elle refuse et sort avec 1, sans écrire le bilan.
- [ ] AC-8 : Étant donné la demande « écarte <ID>/Fn : <raison> » à `/atelier:follow-ups`, quand le skill la traite, alors il récupère le remote (sans bloquer en cas d'échec), passe le texte à `atelier close-follow-up` par l'entrée standard, commite le seul bilan, au chemin affiché, avec le sujet que rend `atelier conventions commit docs work-items <ID> 'close <ID>/Fn'` pour la référence affichée, un commit par suite fermée, puis montre la ligne écrite, le hash et `git revert <hash>`, et dit que la fermeture ne vaut ailleurs qu'une fois la branche fusionnée. Si le commit échoue, il rapporte le message et indique `git restore <bilan>`. Vérifié par revue du skill.
- [ ] AC-9 : Étant donné une demande de fermeture à `/atelier:follow-ups`, quand il manque le texte ou le genre, alors le skill le demande et ne lance rien avant la réponse ; quand elle ne donne pas de référence `<ID>/Fn` explicite, il montre les suites qui y correspondent et ne ferme rien ; quand elle vise plusieurs suites, il les traite une à une et rapporte les refus sans s'arrêter ; sur la branche par défaut, il relaie le refus de la commande (AC-6) et propose de créer une branche. Vérifié par revue du skill.
- [ ] AC-10 : Étant donné `/atelier:close <ID>/Fn`, quand le skill le reçoit, alors il ne clôt rien et renvoie vers `/atelier:follow-ups`. Vérifié par revue du skill.
- [ ] AC-11 : Étant donné la documentation, quand on la lit, alors `site/reference/commandes.md` décrit `atelier close-follow-up` et la fermeture depuis `/atelier:follow-ups` (plus de « Ne lance rien »), et `site/cycle/cloture.md`, le commentaire de `templates/report.md`, la puce « Suites » de `skills/close/SKILL.md` et l'en-tête de `skills/follow-ups/SKILL.md` renvoient vers `/atelier:follow-ups` pour fermer une suite ; `npm test` reste vert. Vérifié par revue et par les tests existants.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, outil local qui n'écrit que dans le bilan d'un chantier du dépôt ; le texte de fermeture est écrit tel quel, sur une seule ligne (AC-6), lu sur l'entrée standard sans passer par le shell.
- Performance : N/A, un fichier lu et écrit par fermeture.
- Accessibilité : N/A, sortie texte en ligne de commande.
- Données personnelles : N/A.
- Compatibilité : Node ≥ 20, sans dépendance (ADR 0002) ; aucune lecture d'ancien format de bilan (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Bilan avec le commentaire du modèle qui contient `- F1 :` à `- F3 :` puis de vraies suites `F1` à `F4` (cas de `docs/work-items/FEAT-47-conventions-branche-commit/report.md`).
- Suite à sous-éléments (cas de `REF-34/F1`) ; bilan en fins de ligne CRLF.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-03 : le refus de fermer une suite sur la branche par défaut passe dans la commande (AC-6, sortie 1, message qui propose de créer une branche) ; le skill relaie ce refus (AC-9), parce que `bin/atelier` porte les règles d'atelier (ADR 0002) et qu'un skill ne détermine pas la branche par défaut de façon fiable (conception du plan).
- 2026-12-03 : commentaire du modèle du §5 rétabli et AC-1 remis en élément de liste, sans changer le texte d'aucun critère, parce qu'une retouche de la relecture avait collé AC-1 dans le commentaire, laissé non refermé, qui masquait la suite de la spec (vu par `atelier check-plan`).
- 2026-12-04 : tests rouverts (gel quitté : 2220f36) : retirer le cas AC-7 « <!-- » de la commande : un <!-- en milieu de ligne n'ouvre aucun commentaire, le cas est inatteignable ; AC-7 reste couvert par le test de la tranche 1
- 2026-12-04 : tests regelés : d87f7d9
- 2026-12-04 : tests rouverts (gel quitté : d87f7d9) : RD7 : tests des refus HEAD détachée et argument en trop, test pur de closeRefusal, assertRefused sans trace de pile, U+2028 et U+2029 en échappements
- 2026-12-04 : tests regelés : 20fb621
- 2026-12-04 : `README.md` retiré d'AC-11 et des points techniques, parce qu'il ne liste plus aucune commande depuis TEC-56 (résumé qui renvoie au site) ; le site porte le renvoi vers `/atelier:follow-ups` (constaté en tranche 3)
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
