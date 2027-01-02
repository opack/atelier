---
id: FEAT-145
type: FEAT
title: Documents de chantier courts
status: done
branch: feat/FEAT-145-documents-courts
created_at: 2026-12-25
signed_by: Opack
signed_at: 2026-12-27
rel_parent: EPIC-131
spec_reviewed_at: 2026-12-26
slice_tdd: 
adrs_reviewed: 0070
tests_reviewed_at: 
tests_commit: 
slice: work-item
overfit_checked_at: 
slice_base: 006b9a202bd2e3e4c70ff4b9374d9d7fd18d0d3a
last_slice: 4
reviewed_commit: b7d1052713c1eff9a6dd0391356fa90cbf809238
done_at: 2026-12-27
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

**Objectif en ratio** : chaque seuil vaut 30 % de moins que la médiane du document, arrondi à la cinquantaine. La médiane se mesure dès que la fonction de comptage du code existe, avec elle, sur les chantiers clos (`done` ou `abandoned`) d'un commit de `main`, hors plans d'EPIC. La mesure est consignée dans `decisions.md` avec ce commit et la commande (SD15) ; signer cette règle vaut l'accord sur les seuils que demande le §4 de l'EPIC (SD7). À titre indicatif, au 2026-12-25 :

| Document | Médiane | Seuil qui en découle |
|---|---|---|
| `spec.md` | 1 903 | 1 350 |
| `plan.md` | 738 | 500 |
| `decisions.md` | 1 465 | 1 050 |
| `review.md` | 1 181 | 850 |
| `report.md` | 1 169 | 800 |

- Le seuil est ensuite un nombre fixe dans le code : il juge un document seul, que les autres chantiers ne font pas grossir.
- Le compte exclut l'en-tête et les commentaires. Les seuils sont les mêmes pour tous les types de chantier et toutes les langues, sans réglage.
- Tout document nommé dans la commande et présent sur le disque est mesuré, même s'il n'a pas changé (SD5).
- Pas d'avertissement pour le `plan.md` d'un EPIC, écrit une fois (ADR 0030, SB3), ni pour un chantier `done` ou `abandoned` (SD6).
- L'avertissement donne le document, sa longueur, son seuil et la conduite à tenir. L'agent qui a lancé la commande réagit aussitôt : il ne retire que des recopies, jamais une décision, un point de relecture, une preuve ou un amendement ; sinon, le dépassement se justifie au bilan. Une spec signée ne se raccourcit pas : elle se justifie (ADR 0012, SD2).
- Un dépassement se justifie à un seul endroit : une ligne par document au bilan, bilan compris. Pour connaître les dépassements à temps, `/atelier:close` commite le bilan avec les autres documents du chantier **avant** de demander le verdict, lit les avertissements, puis raccourcit ou justifie (SB2). Ce commit se fait avec les lignes `Verdict`, `Validé par` et `Date` vides ; la skill les vide si une clôture précédente les a remplies (ADR 0060, SD13).

**Une information n'est écrite qu'à un endroit.** Les autres documents y renvoient, et **un renvoi se comprend seul** : l'identifiant, ce dont il s'agit et ce qui a été décidé, en une ligne (« SDn accepté : le seuil avertit sans bloquer », jamais « SDn accepté »). Dans les templates de spec et de `decisions.md`, un exemple s'écrit `SDn`, jamais un vrai numéro, que `atelier review-ids` compterait (SD10, SD16). Ce rappel n'est pas une recopie ; le raisonnement, les preuves et les tableaux, eux, restent à leur endroit. Les templates et les consignes des skills et des agents qui les remplissent suivent cette répartition :

| Information | Document |
|---|---|
| Besoin, périmètre, critères, amendements | `spec.md` |
| Approche retenue (2 à 5 lignes), fichiers, tranches, risques | `plan.md` |
| Choix et options écartées | `decisions.md` |
| Points de revue (`RB`, `RD`) et leur traitement | `review.md` |
| Points retenus des autres relectures (spec, ADR, tests, surapprentissage) | `spec.md` ou `decisions.md`, comme aujourd'hui |
| Résumé, résultat par critère, écarts, éléments de code principaux, dette, suites, verdict ; cause réelle d'un `FIX`, réponse d'un `SPIKE` | `report.md` |

Le bilan se comprend seul, sans porter le détail :

- **Verdict de revue** : il renvoie à `review.md` et ne cite, en une ligne chacun, que les points acceptés en exception, écartés ou qui ont amendé la spec. Un point reporté n'est cité que dans « Suites » ; les points corrigés restent dans `review.md` (SD9).
- **Choix techniques** : un renvoi d'une ligne vers `decisions.md` ou un ADR, pour les seuls choix utiles au lecteur suivant. La section « Pistes écartées » disparaît : `decisions.md` les porte (SD3).
- **Preuve ponctuelle** : une ligne, avec tout ce qu'exige l'ADR 0058 (commit où elle figurait, résultat de son dernier lancement, PR) (SD4).

**Hors périmètre** :
- réécrire les documents existants ;
- un seuil pour les ADR, qui ont déjà le leur, ou pour les pages du site ;
- réduire les skills et les agents au-delà des lignes touchées (lot 3) ;
- un seuil réglable par projet.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/cli/commit-docs.mjs` : l'avertissement. Seuils et comptage en fonctions pures dans `lib/` ; le comptage est partagé avec `checkAdrForm` (`lib/adr.mjs`), qui compte déjà hors commentaires.
- Templates `plan.md`, `plan-epic.md`, `decisions.md`, `review.md`, `report.md` et les specs, avec leurs équivalents `en/` (parité testée).
- Skills : `close` §2 et §3 d'abord (contenu du bilan, commit avant le verdict) ; les autres consignes de recopie au plan. Hors `close`, aucune skill ne change pour l'avertissement : le message porte seul la conduite à tenir (SD14).
- Le retrait de « Pistes écartées » décale les numéros des sections du bilan : vérifier au plan ce qui les cite.
- Tout ce que lit la CLI reste inchangé (ADR 0037), notamment : dans `review.md`, les titres de revue, `Commit revu`, les tableaux et les mots-clés de traitement ; dans `decisions.md`, les titres d'entrée, le marqueur `(Claude)`, les lignes `- Portée` et `- OB<n> : <traitement>`, la trace des preuves ponctuelles ; dans le plan, les tranches et la section « Preuves ponctuelles » ; dans le bilan, les lignes `Verdict` et `Date` et la section « Suites » (SB1).
- Site : `cycle/cloture.md` décrit le contenu du bilan, `fondations/trace.md` le rôle de chaque document ; `reference/commandes.md` décrit `commit-docs`. Autres pages au plan.
- AC-6 de l'EPIC : noter au bilan les mots ajoutés aux skills et aux agents.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

À trancher au plan :
- La règle « une information n'est écrite qu'à un endroit, un renvoi se comprend seul » mérite-t-elle un ADR (cadre d'EPIC-131, §4) ? Proposé : oui, elle s'impose aux chantiers suivants (ADR 0014).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un document du chantier (`spec.md`, `plan.md`, `decisions.md`, `review.md`, `report.md`) plus long que son seuil, quand `atelier commit-docs` le commite, alors le commit est fait, la commande sort avec le code 0 et la sortie d'erreur donne le document, sa longueur, son seuil et la conduite à tenir, dont : une spec signée se justifie, ne se coupe pas (vérifié par test).
- [ ] AC-2 : Étant donné un document dont la longueur est égale ou inférieure à son seuil, quand `atelier commit-docs` le commite, alors elle n'avertit pas ; les mots de l'en-tête et des commentaires ne comptent pas (vérifié par test).
- [ ] AC-3 : Étant donné plusieurs documents commités ensemble, quand certains dépassent leur seuil, alors seuls ceux-là sont signalés, un avertissement chacun, y compris un document nommé qui n'a pas changé ; un document non nommé, un document supprimé, un ADR, le `plan.md` d'un EPIC et les documents d'un chantier `done` ou `abandoned` ne sont jamais signalés (vérifié par test).
- [ ] AC-4 : Étant donné un chantier en compagnon, quand un document trop long y est commité, alors l'avertissement est le même et le push a lieu (vérifié par test).
- [ ] AC-5 : Étant donné les templates français et anglais, les skills et les agents, quand on les lit, alors aucun ne demande de recopier une information dont un autre document est l'endroit d'après le tableau du §2 : il demande d'y renvoyer par un rappel d'une ligne qui se comprend seul ; le template du bilan suit la forme décrite au §2 (vérifié par revue, tableau « information, document, consigne modifiée » à l'appui).
- [ ] AC-6 : Étant donné la mesure des médianes, consignée dans `decisions.md` avec le commit de `main` mesuré et la commande, quand on lit les seuils du code, alors chacun vaut 30 % de moins que la médiane définie au §2, à l'arrondi près (vérifié par revue, en relançant la commande sur ce commit).
- [ ] AC-7 : Étant donné un document au-dessus de son seuil à la clôture, quand `/atelier:close` se déroule, alors elle commite le bilan avec les autres documents du chantier avant de demander le verdict, lignes `Verdict`, `Validé par` et `Date` vides, et la skill comme le template du bilan demandent, pour chaque dépassement signalé, de raccourcir ou d'écrire une ligne qui le justifie (vérifié par revue).
- [ ] AC-8 : Étant donné les éléments que la CLI lit dans les documents, quand les templates sont modifiés, alors ces éléments ne changent pas et la suite de tests reste verte (vérifié par `npm test` et par revue).
- [ ] AC-9 : Étant donné les pages du site que ce lot rend fausses, quand il est livré, alors elles décrivent l'avertissement et la répartition des informations, les seuils ne figurent que dans `reference/commandes.md`, où les autres pages renvoient (SD11), et `npm run build` passe dans `site/` (vérifié par revue et par la CI).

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
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
