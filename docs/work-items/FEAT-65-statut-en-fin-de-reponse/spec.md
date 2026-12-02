---
id: FEAT-65
type: FEAT
title: Statut du chantier en fin de réponse
status: draft
tdd: yes
branch: feat/FEAT-65-statut-en-fin-de-reponse
created_at: 2026-12-03
signed_by:
signed_at:
---

# FEAT-65 Statut du chantier en fin de réponse

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Le bandeau d'état (FEAT-44) n'est dessiné que par le CLI de Claude Code, au-dessus du prompt. Ailleurs, rien ne s'affiche : dans Orca, sur claude.ai/code, dans l'app desktop, sous un hôte du SDK, l'utilisateur ne voit ni le chantier actif, ni la tranche, ni la phase, ni la prochaine étape. Il doit lancer `/atelier:status` pour savoir où il en est. C'est pourtant dans ces clients que se fait une bonne part du travail sur ce dépôt (Orca, sessions cloud).

Ces clients affichent tous le texte des réponses de Claude. Les hooks des mods y tournent même sans surface de dessin : la référence des mods le dit pour `-p`, le SDK et le desktop. L'état du bandeau y est donc tenu dans `$.state` comme dans le CLI.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Une option du plugin, désactivée par défaut, ajoute à la fin de chaque réponse finale de Claude un pied de message qui reprend le bandeau d'état :

- une ligne de séparation horizontale, rendue sur toute la largeur de l'affichage (un séparateur Markdown, pas une suite de tirets de longueur fixe) ;
- puis les deux lignes du bandeau, telles que `atelier status --band` les rend : la ligne d'état (`atelier · <ID> <titre> · <tranche> · <phase> · <branche>`, avec les avertissements éventuels) et la prochaine étape, l'une sous l'autre sans ligne vide entre elles, pour former un bloc de pied de page.

Les tons du bandeau passent en Markdown, pour distinguer le pied du reste de la réponse : un segment `strong` ou `warning` en gras, un segment `dim` (la prochaine étape) en italique, un segment `normal` tel quel.

Là où le client n'interprète pas le Markdown (constaté dans le CLI pour le séparateur), le pied s'affiche en texte brut : accepté, le CLI a déjà le bandeau et l'option est désactivée par défaut.

Le pied est ajouté par le mod, dans le flux de la réponse, pas par le modèle : Claude n'a rien à écrire, et le contenu est exact même s'il ne suit pas une consigne. Il reprend l'état déjà tenu par le mod (`$.state`, clé `atelier.band`), rafraîchi aux moments que FEAT-44 a fixés ; il ne relance aucun calcul.

Seule la réponse qui termine le tour reçoit le pied : pas les étapes intermédiaires qui appellent des outils, pas les réponses des sous-agents, pas une réponse sans texte. Sans chantier actif, le pied affiche ce qu'affiche le bandeau (« aucun chantier actif »). Plugin non installé dans le projet (bandeau vide) : aucun pied.

Le pied fait partie de la réponse enregistrée : il reste dans l'historique de la session, et le modèle le relit aux tours suivants. C'est accepté (une centaine de caractères par réponse) ; l'API des mods ne permet pas d'afficher sans enregistrer.

Hors périmètre :
- les couleurs du bandeau : Markdown n'en a pas, `warning` passe en gras ;
- l'échappement des caractères Markdown dans les titres de chantier et les noms de branche (un `*` dans un titre peut fausser le gras) ;
- la détection automatique du bandeau déjà affiché (CLI) pour éviter le doublon : l'option suffit ;
- un pied sur les réponses des sous-agents.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `plugins/atelier/hooks/band.mjs` : un hook `turn.step` (générateur asynchrone, événement en flux) qui transmet les morceaux de la réponse et, sur une réponse finale, ajoute un morceau de texte au dernier bloc de texte avant le morceau `stop`. Réponse finale : `stopReason` `end_turn`, sans `agentId`. Les morceaux `engine` qui suivent le dernier texte (fin de bloc) sont retenus puis transmis après le pied, pour que le pied rejoigne ce bloc : forme éprouvée par l'essai (voir `decisions.md`).
- ADR 0002 : le mod ne contient ni logique d'état ni texte affiché autre que le séparateur des segments. Le texte du pied (séparateur horizontal, lignes, sauts de ligne, gras et italique) est donc mis en forme par la CLI, dans `lib/band.mjs` (fonction pure testée), et rendu par `atelier status --band` avec les lignes ; le mod le range dans `$.state` au rafraîchissement et le recopie tel quel. Le contrat d'état `types/index.d.ts` change en conséquence.
- `plugins/atelier/.claude-plugin/plugin.json` : nouvelle option `userConfig`, désactivée par défaut ; le module la lit dans `options` de `register`. Une modification de l'option recharge le module.
- `site/reference/configuration.md` : documenter l'option.
- Tests : `test/band.test.mjs` (texte du pied), `test/band-mod.test.mjs` (hook `turn.step` sur le moteur simulé).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune : l'essai avec un texte fixe (2026-12-03, dans Orca et le CLI) a tranché la forme du pied et l'ajout au dernier bloc de texte ; voir `decisions.md`.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un projet avec un chantier actif, quand `atelier status --band` est lancé, alors sa sortie donne, en plus des lignes du bandeau, le texte du pied : deux sauts de ligne, `---`, une ligne vide, la ligne d'état suivie de deux espaces et d'un saut de ligne, puis la prochaine étape ; dans chaque ligne, les segments sont joints par ` · `, un segment `strong` ou `warning` est entouré de `**`, un segment `dim` de `*`, un segment `normal` est repris tel quel.
- [ ] AC-2 : Étant donné un projet sans chantier actif, quand `atelier status --band` est lancé, alors le texte du pied reprend la ligne « aucun chantier actif » du bandeau et sa prochaine étape.
- [ ] AC-3 : Étant donné un projet où atelier n'est pas installé, quand `atelier status --band` est lancé, alors le bandeau est vide et le texte du pied aussi.
- [ ] AC-4 : Étant donné l'option activée et un état du bandeau rangé dans `$.state`, quand une réponse du fil principal se termine par `end_turn` et contient au moins un bloc de texte, alors le mod ajoute le texte du pied après le dernier texte de la réponse, avant le morceau `stop`, et transmet tous les autres morceaux inchangés et dans l'ordre.
- [ ] AC-5 : Étant donné l'option activée, quand une réponse se termine par un autre motif que `end_turn` (`tool_use`, `max_tokens`, `refusal`, etc.), alors elle passe inchangée.
- [ ] AC-6 : Étant donné l'option activée, quand une réponse porte un `agentId` (sous-agent), alors elle passe inchangée.
- [ ] AC-7 : Étant donné l'option activée, quand une réponse finale ne contient aucun bloc de texte, alors elle passe inchangée.
- [ ] AC-8 : Étant donné l'option désactivée (valeur par défaut), quand une réponse finale passe, alors elle est inchangée, et le bandeau continue d'être rafraîchi et dessiné comme avant.
- [ ] AC-9 : Étant donné l'option activée et aucun pied valide dans `$.state` (vide, jamais rafraîchi, ou de forme inattendue), quand une réponse finale passe, alors elle est inchangée.
- [ ] AC-10 : Étant donné l'option activée, quand le hook ajoute le pied, alors il ne lance aucune commande : il lit seulement `$.state`.
- [ ] AC-11 : Étant donné l'option activée et une erreur pendant la lecture de l'état, quand une réponse finale passe, alors elle est transmise inchangée et complète.
- [ ] AC-12 : Étant donné le manifeste du plugin, quand on lit son `userConfig`, alors il déclare l'option du pied, désactivée par défaut, et `site/reference/configuration.md` la décrit.
- [ ] AC-13 : Étant donné l'option activée dans Orca, quand Claude termine un tour sur un chantier actif, alors la réponse finale se termine par une ligne horizontale suivie des deux lignes du bandeau en bloc, la ligne d'état avec ses segments en gras et la prochaine étape en italique, et les réponses des étapes intermédiaires n'en ont pas ; dans le CLI, le même pied apparaît en fin de réponse finale. Vérifié hors test, par un essai avec le plugin de la branche dans Orca et dans le CLI, consigné dans le bilan. claude.ai/code et l'app desktop ne sont pas éprouvés : le bilan le note.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, le pied reprend l'état local du projet déjà affiché par le bandeau ; aucune donnée nouvelle n'est lue ni envoyée.
- Performance : aucun calcul ni processus ajouté par réponse (AC-10) ; le pied ajoute une centaine de caractères à l'historique par réponse finale.
- Accessibilité : le pied est du texte brut et un séparateur Markdown standard, lus par un lecteur d'écran comme le reste de la réponse.
- Données personnelles : N/A, aucune donnée personnelle (identifiant, titre et branche du chantier seulement).
- Compatibilité : version de Claude Code qui expose `turn.step` aux mods (à documenter avec la version éprouvée, ADR 0011) ; sans elle, l'option reste sans effet.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
- Les résumés de `test/band.test.mjs` (chantier actif en tranches, sans chantier, non installé).
- Flux `turn.step` simulés : réponse finale avec un bloc de texte, avec deux blocs de texte, avec un appel d'outil, sans texte, d'un sous-agent, terminée par `max_tokens`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
