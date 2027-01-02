---
id: FEAT-65
type: FEAT
title: Statut du chantier en fin de réponse
status: done
branch: feat/FEAT-65-statut-en-fin-de-reponse
created_at: 2026-12-03
signed_by: Opack
signed_at: 2026-12-03
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 549676152867c635cbc1f25e90038b161f0fa888
last_slice: 3
reviewed_commit: 19221dc14a4c14633bc4487a8644ae2ab6510bca
done_at: 2026-12-04
---

# FEAT-65 Statut du chantier en fin de réponse

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le bandeau d'état (FEAT-44) n'est dessiné que par le CLI de Claude Code et l'app desktop en session locale, au-dessus du prompt. Ailleurs, rien ne s'affiche : dans Orca, sur claude.ai/code, sous un hôte du SDK, l'utilisateur ne voit ni le chantier actif, ni la tranche, ni la phase, ni la prochaine étape. Il doit lancer `/atelier:status` pour savoir où il en est. C'est pourtant dans ces clients que se fait une bonne part du travail sur ce dépôt (Orca, sessions cloud).

Ces clients affichent tous le texte des réponses de Claude. Les hooks des mods y tournent même sans surface de dessin : la référence des mods le dit pour `-p`, le SDK et le desktop. L'état du bandeau y est donc tenu dans `$.state` comme dans le CLI.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Une option du plugin, `status_footer` (booléen, désactivée par défaut), ajoute à la fin de chaque réponse finale de Claude un pied de message qui reprend le bandeau d'état :

- une ligne de séparation horizontale, rendue sur toute la largeur de l'affichage (un séparateur Markdown, pas une suite de tirets de longueur fixe) ;
- puis les deux lignes du bandeau, telles que `atelier status --band` les rend : la ligne d'état (`atelier · <ID> <titre> · <tranche> · <phase> · <branche>`, avec les avertissements éventuels) et la prochaine étape, l'une sous l'autre sans ligne vide entre elles, pour former un bloc de pied de page.

Les tons du bandeau passent en Markdown, pour distinguer le pied du reste de la réponse : un segment `strong` ou `warning` en gras, un segment `dim` (la prochaine étape) en italique, un segment `normal` tel quel.

Là où le client n'interprète pas le Markdown (constaté dans le CLI pour le séparateur, qui y reste `---`), le séparateur s'affiche en texte brut : accepté. Le gras et l'italique sont rendus dans le CLI comme dans Orca.

L'option, comme les autres options d'atelier, vaut pour tous les projets et tous les clients de l'utilisateur : l'activer pour Orca l'active aussi dans le CLI et l'app desktop en session locale, où le pied double le bandeau. Accepté : une détection du bandeau affiché a été essayée et écartée (voir `decisions.md`). Le pied fait aussi partie de la réponse finale rendue par `claude -p` et par un hôte du SDK : un usage scripté qui lit cette réponse doit désactiver l'option. On ne peut pas l'exclure d'office sans terminal : les sessions cloud, visées, n'en ont pas non plus.

Le pied est ajouté par le mod, dans le flux de la réponse, pas par le modèle : Claude n'a rien à écrire, et le contenu ne dépend d'aucune consigne. Il reprend l'état déjà tenu par le mod (`$.state`, clé `atelier.band`), rafraîchi aux moments que FEAT-44 a fixés ; il ne relance aucun calcul. L'état est lu à la fin de la réponse (morceau `stop`) : le pied montre l'état du dernier rafraîchissement terminé, comme le bandeau à cet instant. Un rafraîchissement encore en cours (par exemple après un commit lancé juste avant la réponse) n'y figure pas ; le bandeau se redessine ensuite, le pied reste tel qu'il a été écrit.

Reçoit le pied toute réponse du fil principal terminée par `end_turn` qui contient du texte : pas les étapes intermédiaires qui appellent des outils, pas les réponses des sous-agents, pas une réponse sans texte, pas une réponse terminée autrement (`max_tokens`, `refusal`, interruption). Quand le hook de fin d'atelier (`hook-gate`) bloque la fin du tour et le relance, la réponse bloquée garde son pied et la suivante reçoit le sien : deux pieds dans le même tour, accepté. Sans chantier actif, le pied affiche ce qu'affiche le bandeau (« aucun chantier actif »). Plugin non installé dans le projet (bandeau vide) : aucun pied.

Le pied fait partie de la réponse enregistrée : il reste dans l'historique de la session, et le modèle le relit aux tours suivants. C'est accepté (environ 300 caractères par réponse finale). L'autre voie de l'API des mods, un texte rendu par `turn.complete`, est affichée sous la réponse sans être enregistrée, mais l'essai l'a écartée : Orca ne l'affiche pas, et le CLI la montre comme une note sur une seule ligne, sans Markdown (voir `decisions.md`). Le risque que le modèle se mette à écrire lui-même un pied, avec un état inventé, est contrôlé par AC-14.

Hors périmètre :
- les couleurs du bandeau : Markdown n'en a pas, `warning` passe en gras ;
- l'échappement des caractères Markdown dans les segments (un `*` dans un titre peut fausser le gras) : `<ID>`, présent dans la prochaine étape sans chantier actif, s'affiche tel quel dans Orca et le CLI (constaté, voir `decisions.md`) ;
- la détection automatique du bandeau déjà affiché, et un réglage par projet ou par client : l'option est globale ;
- un pied sur les réponses des sous-agents.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/hooks/band.mjs` : un hook `turn.step` (générateur asynchrone, événement en flux) qui transmet les morceaux de la réponse et, sur une réponse finale, ajoute un morceau de texte au dernier bloc de texte avant le morceau `stop`. Réponse finale : `stopReason` `end_turn`, sans `agentId`. Le motif de fin n'étant connu qu'au morceau `stop`, les morceaux `engine` qui suivent un morceau de texte sont retenus, dans toute réponse, jusqu'au morceau suivant d'un autre type, au `stop` ou à la fin du flux, puis transmis dans l'ordre ; seul le pied s'insère avant eux, sur une réponse finale, pour rejoindre le dernier bloc de texte : forme éprouvée par l'essai (voir `decisions.md`). Effet accepté : un outil côté serveur qui suit un texte s'affiche au morceau suivant, avec un léger retard. Le hook `turn.step` n'est enregistré que si l'option est activée (`register` lit `options` ; le module se recharge quand l'option change) : option désactivée, les réponses ne passent par aucun code du pied.
- ADR 0002 : le mod ne contient ni logique d'état ni texte affiché autre que le séparateur des segments. Le texte du pied (séparateur horizontal, lignes, sauts de ligne, gras et italique) est donc mis en forme par la CLI, dans `lib/band.mjs` (fonction pure testée), et rendu par `atelier status --band` avec les lignes ; le mod le range dans `$.state` au rafraîchissement et le recopie tel quel. Écart accepté à ADR 0002 : le séparateur ` · ` est alors écrit à deux endroits, dans le mod pour le dessin du bandeau (grisé) et dans `lib/band.mjs` pour le pied ; le centraliser ferait perdre le grisé du séparateur au bandeau.
- Sortie de `atelier status --band` : un objet JSON `{ "lines": [...], "footer": "..." }` au lieu du tableau actuel ; hors atelier, `{ "lines": [], "footer": "" }`. Contrat d'état `types/index.d.ts` : `atelier.band: { lines: BandSegment[][]; footer: string }`. Les tests de FEAT-44 qui lisent le tableau (`test/band.test.mjs`, `test/band-mod.test.mjs`) sont adaptés à cette forme, sans changer ce qu'ils vérifient.
- `plugins/atelier/.claude-plugin/plugin.json` : option `userConfig` `status_footer`, `type: "boolean"`, `default: false`, titre et description en français ; le module la lit dans `options` de `register`. Une modification de l'option recharge le module.
- `site/reference/configuration.md` : documenter l'option, son activation par `/plugin configure atelier`, et la consigne de la désactiver pour un usage scripté. L'extrait `pluginConfigs` des réglages (utile au script d'installation d'une session cloud) n'est documenté que tel qu'il a été constaté pendant l'essai d'AC-13, clé du plugin comprise ; non constaté, il n'est pas documenté.
- `site/reference/limites.md` : la version minimale de Claude Code éprouvée pour le pied, sans repli pour une version plus ancienne (ADR 0011).
- `CLAUDE.md` : la description de `hooks/band.mjs` dit qu'il ajoute aussi le pied aux réponses.
- Tests : `test/band.test.mjs` (texte du pied), `test/band-mod.test.mjs` (hook `turn.step` sur le moteur simulé).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune : les essais du 2026-12-03 dans Orca et le CLI ont tranché la forme du pied, l'ajout au dernier bloc de texte, le rejet de `turn.complete` et celui d'une valeur `auto` ; voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un projet avec un chantier actif, quand `atelier status --band` est lancé, alors sa sortie donne, en plus des lignes du bandeau, le texte du pied : deux sauts de ligne, `---`, une ligne vide, la ligne d'état suivie de deux espaces et d'un saut de ligne, puis la prochaine étape ; dans chaque ligne, les segments sont joints par ` · `, un segment `strong` ou `warning` est entouré de `**`, un segment `dim` de `*`, un segment `normal` est repris tel quel.
- [ ] AC-2 : Étant donné un projet sans chantier actif, quand `atelier status --band` est lancé, alors le texte du pied reprend la ligne « aucun chantier actif » du bandeau et sa prochaine étape.
- [ ] AC-3 : Étant donné un projet où atelier n'est pas installé, quand `atelier status --band` est lancé, alors le bandeau est vide et le texte du pied aussi.
- [ ] AC-4 : Étant donné l'option activée et un état du bandeau rangé dans `$.state`, quand une réponse du fil principal se termine par `end_turn` et contient au moins un bloc de texte, alors le mod transmet, juste avant le morceau `stop`, un morceau `{ kind: 'text', index: <index du dernier bloc de texte>, text: <texte du pied> }` sans `ref`, suivi des morceaux `engine` reçus depuis le dernier texte, et transmet tous les autres morceaux inchangés et dans l'ordre.
- [ ] AC-5 : Étant donné l'option activée, quand une réponse se termine par un autre motif que `end_turn` (`tool_use`, `max_tokens`, `refusal`, etc.), alors elle passe inchangée.
- [ ] AC-6 : Étant donné l'option activée, quand une réponse porte un `agentId` (sous-agent), alors elle passe inchangée.
- [ ] AC-7 : Étant donné l'option activée, quand une réponse finale ne contient aucun bloc de texte, alors elle passe inchangée.
- [ ] AC-8 : Étant donné l'option désactivée (valeur par défaut), quand le module est chargé, alors il n'enregistre aucun hook `turn.step`, et le bandeau continue d'être rafraîchi et dessiné comme avant.
- [ ] AC-9 : Étant donné l'option activée et aucun pied valide dans `$.state` (vide, jamais rafraîchi, ou de forme inattendue), quand une réponse finale passe, alors elle est inchangée.
- [ ] AC-10 : Étant donné l'option activée, quand le hook ajoute le pied, alors il ne lance aucune commande : il lit seulement `$.state`.
- [ ] AC-11 : Étant donné l'option activée et une erreur pendant la lecture de l'état, quand une réponse finale passe, alors elle est transmise inchangée et complète.
- [ ] AC-12 : Étant donné le manifeste du plugin, quand on lit son `userConfig`, alors il déclare `status_footer` de type `boolean`, de valeur par défaut `false`, et `site/reference/configuration.md` la décrit avec son activation et la consigne pour un usage scripté, et `site/reference/limites.md` donne la version minimale éprouvée.
- [ ] AC-13 : Étant donné l'option activée dans Orca, quand Claude termine un tour sur un chantier actif, alors la réponse finale se termine par une ligne horizontale suivie des deux lignes du bandeau en bloc, la ligne d'état avec ses segments en gras et la prochaine étape en italique, et les réponses des étapes intermédiaires n'en ont pas ; dans le CLI, le pied apparaît aussi en fin de réponse finale, avec `---` en texte brut à la place de la ligne horizontale. Vérifié hors test, par un essai avec le plugin de la branche dans Orca et dans le CLI, consigné dans le bilan. Le rendu du pied sur claude.ai/code et dans l'app desktop n'est pas éprouvé : le bilan le note.
- [ ] AC-14 : Étant donné l'option activée dans Orca, quand Claude enchaîne au moins 5 tours sur un chantier actif, alors aucune réponse ne contient de pied écrit par le modèle lui-même (chaque réponse n'a que le pied ajouté par le mod), et le modèle n'enchaîne pas de lui-même, sans demande, sur la prochaine étape d'un pied précédent. Vérifié hors test, pendant l'essai d'AC-13, consigné dans le bilan.
- [ ] AC-15 : Étant donné l'option activée, quand le flux d'une réponse se termine sans morceau `stop` (interruption, erreur), alors tous les morceaux reçus sont transmis dans l'ordre, sans pied.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, le pied reprend l'état local du projet déjà affiché par le bandeau ; aucune donnée nouvelle n'est lue ni envoyée.
- Performance : aucun calcul ni processus ajouté par réponse (AC-10) ; le pied ajoute environ 300 caractères à l'historique par réponse finale.
- Accessibilité : le pied est du Markdown standard (séparateur, gras, italique), lu par un lecteur d'écran comme le reste de la réponse.
- Données personnelles : N/A, aucune donnée personnelle (identifiant, titre et branche du chantier seulement).
- Compatibilité : version minimale de Claude Code éprouvée (celle de l'essai d'AC-13), documentée dans `site/reference/limites.md`, sans repli ni promesse de comportement pour une version plus ancienne (ADR 0011).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Les résumés de `test/band.test.mjs` (chantier actif en tranches, sans chantier, non installé).
- Flux `turn.step` simulés : réponse finale avec un bloc de texte, avec deux blocs de texte, avec un appel d'outil, sans texte, d'un sous-agent, terminée par `max_tokens`, coupée sans morceau `stop`, avec des morceaux `engine` entre deux blocs de texte, avec des morceaux `engine` (outils côté serveur) après le dernier texte.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-03 : tests rouverts (gel quitté : 37453936833bf703d4bb8416cf63f9c1d0d91a8f) : moteur simulé déplacé dans helpers-mod.mjs et paramétré par les options (plan, tranche 2), sans changer ce que vérifient les tests de FEAT-44
- 2026-12-03 : tests regelés : 7ebf610
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
