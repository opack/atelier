---
id: FEAT-145
type: FEAT
title: Documents de chantier courts
status: draft
tdd: yes
supervision: full     # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-145-documents-courts
created_at: 2026-12-25
signed_by:
signed_at:
rel_parent: EPIC-131
spec_reviewed_at: 2026-12-25
---

# FEAT-145 Documents de chantier courts

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 2 d'EPIC-131. Les documents de chantier sont trop longs pour être vraiment relus (mesures au §2 de l'EPIC). La recopie n'en est qu'une partie : la recopie mot pour mot représente 13 % d'un bilan médian, mais de 36 à 65 % dans les six pires, surtout par la reprise des points de `review.md`. À l'inverse, un quart des points repris au bilan ne disent rien (« RD1, corrigé (0ebd2f4) ») : ni résumé, ni détail.

Sans ce lot, l'utilisateur signe et valide des textes qu'il survole.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Un seuil de mots par document.** Quand `atelier commit-docs` commite un document plus long que son seuil, elle avertit. Elle ne bloque rien : ni commit, ni signature, ni clôture.

**Objectif en ratio** : chaque seuil vaut 30 % de moins que la médiane du document, mesurée sur `main` au début de l'implémentation et arrondie à la cinquantaine. La mesure est consignée dans `decisions.md`. À titre indicatif, au 2026-12-25 :

| Document | Médiane | Seuil qui en découle |
|---|---|---|
| `spec.md` | 1 948 | 1 350 |
| `plan.md` | 742 | 500 |
| `decisions.md` | 1 283 | 900 |
| `review.md` | 1 181 | 850 |
| `report.md` | 1 169 | 800 |

- Le seuil est ensuite un nombre fixe dans le code : il juge un document seul, que les autres chantiers ne font pas grossir.
- Le compte exclut l'en-tête et les commentaires. Les seuils sont les mêmes pour tous les types de chantier et toutes les langues, sans réglage.
- L'avertissement donne le document, sa longueur, son seuil et la conduite à tenir : retirer ce qui est écrit ailleurs, ou justifier le dépassement au bilan.
- Un dépassement se justifie à un seul endroit : une ligne par document au bilan, bilan compris.

**Une information n'est écrite qu'à un endroit.** Les autres documents y renvoient, et **un renvoi se comprend seul** : l'identifiant, ce dont il s'agit et ce qui a été décidé, en une ligne (« SD1 accepté : le seuil avertit sans bloquer », jamais « SD1 accepté »). Ce rappel n'est pas une recopie ; le raisonnement, les preuves et les tableaux, eux, restent à leur endroit. Les templates et les consignes des skills et des agents qui les remplissent suivent cette répartition :

| Information | Document |
|---|---|
| Besoin, périmètre, critères, amendements | `spec.md` |
| Approche, fichiers, tranches, risques | `plan.md` |
| Choix et options écartées | `decisions.md` |
| Points de relecture et leur traitement | `review.md` |
| Résultat par critère, écarts, dette, suites, verdict | `report.md` |

Le bilan se comprend seul, sans porter le détail. Son verdict de revue donne le nombre de points par traitement et ne cite, en une ligne chacun, que ceux qui comptent encore : exceptions acceptées, points écartés, reportés ou qui ont amendé la spec. Les points corrigés restent dans `review.md`.

**Hors périmètre** :
- réécrire les documents existants ;
- un seuil pour les ADR, qui ont déjà le leur, ou pour les pages du site ;
- réduire les skills et les agents au-delà des lignes touchées (lot 3) ;
- un seuil réglable par projet.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/cli/commit-docs.mjs` : l'avertissement. Seuils et comptage en fonctions pures dans `lib/` ; le comptage est partagé avec `checkAdrForm` (`lib/adr.mjs`), qui compte déjà hors commentaires.
- Templates `plan.md`, `plan-epic.md`, `decisions.md`, `review.md`, `report.md` et les specs, avec leurs équivalents `en/` (parité testée).
- Skills qui demandent une recopie : `close` §2 d'abord ; les autres au plan.
- Lus par la CLI, donc inchangés (ADR 0037) : tableaux et mots-clés de `review.md`, lignes `Verdict` et `Date`, section « Suites » du bilan, titres de `decisions.md`, tranches du plan.
- Site : `cycle/cloture.md` décrit le contenu du bilan, `fondations/trace.md` le rôle de chaque document ; `reference/commandes.md` décrit `commit-docs`. Autres pages au plan.
- `plan.md` d'un EPIC, commité avec la spec d'un enfant (`atelier epic-lot`) : pas d'avertissement, il est écrit une fois (ADR 0030).
- AC-6 de l'EPIC : noter au bilan les mots ajoutés aux skills et aux agents.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

À trancher au plan :
- La règle « une information n'est écrite qu'à un endroit, un renvoi se comprend seul » mérite-t-elle un ADR (cadre d'EPIC-131, §4) ? Proposé : oui, elle s'impose aux chantiers suivants (ADR 0014).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un document du chantier (`spec.md`, `plan.md`, `decisions.md`, `review.md`, `report.md`) plus long que son seuil, quand `atelier commit-docs` le commite, alors le commit est fait, la commande sort avec le code 0 et la sortie d'erreur donne le document, sa longueur, son seuil et la conduite à tenir (vérifié par test).
- [ ] AC-2 : Étant donné un document dont la longueur est égale ou inférieure à son seuil, quand `atelier commit-docs` le commite, alors elle n'avertit pas ; les mots de l'en-tête et des commentaires ne comptent pas (vérifié par test).
- [ ] AC-3 : Étant donné plusieurs documents commités ensemble, quand certains dépassent leur seuil, alors seuls ceux-là sont signalés, un avertissement chacun ; un document trop long mais non commité, un document supprimé, un ADR et le plan de l'EPIC parent ne sont jamais signalés (vérifié par test).
- [ ] AC-4 : Étant donné un chantier en compagnon, quand un document trop long y est commité, alors l'avertissement est le même et le push a lieu (vérifié par test).
- [ ] AC-5 : Étant donné les templates français et anglais, les skills et les agents, quand on les lit, alors aucun ne demande de recopier une information dont un autre document est l'endroit d'après le tableau du §2 : il demande d'y renvoyer par un rappel d'une ligne qui se comprend seul (vérifié par revue, tableau « information, document, consigne modifiée » à l'appui).
- [ ] AC-6 : Étant donné la mesure des médianes prise sur `main` au début de l'implémentation et consignée dans `decisions.md`, quand on lit les seuils du code, alors chacun vaut 30 % de moins que la médiane, à l'arrondi près (vérifié par revue, commande de mesure à l'appui).
- [ ] AC-7 : Étant donné un document au-dessus de son seuil à la clôture, quand le bilan est écrit, alors la skill `close` et le template du bilan demandent une ligne qui justifie ce dépassement (vérifié par revue).
- [ ] AC-8 : Étant donné les éléments que la CLI lit dans les documents, quand les templates sont modifiés, alors ces éléments ne changent pas et la suite de tests reste verte (vérifié par `npm test` et par revue).
- [ ] AC-9 : Étant donné les pages du site que ce lot rend fausses, quand il est livré, alors elles donnent les seuils, l'avertissement et la répartition des informations, et `npm run build` passe dans `site/` (vérifié par revue et par la CI).

L'AC-5 d'EPIC-131 (un chantier réel sous les seuils) se constate après la fusion, sur un autre chantier.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, aucun accès nouveau.
- Performance : N/A, au plus cinq fichiers texte lus par commit.
- Accessibilité : N/A, texte en ligne de commande ; l'avertissement se comprend sans couleur.
- Données personnelles : N/A, aucune donnée lue hors des documents.
- Compatibilité : aucun format lu par atelier ne change ; les documents existants restent valides et peuvent déclencher un avertissement.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
