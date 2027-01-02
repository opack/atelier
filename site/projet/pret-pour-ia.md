# Projet prêt pour l’IA

Pour qu’un agent et atelier l’exploitent, un projet doit contenir quelques éléments : un `CLAUDE.md` court, des règles rangées par portée, au besoin des fichiers de code à imiter, une mémoire d’entretien léger et des décisions d’architecture consignées. Cette page indique leur contenu et leur emplacement.

## Le CLAUDE.md

Le `CLAUDE.md` est lu par Claude au début de chaque session. C’est le seul contexte qu’il a toujours. Chaque ligne coûte de l’attention : elle doit servir.

### La règle : le test de suppression

Chaque ligne est soumise à la question « si je l’enlève, Claude se trompe-t-il ? ». Si la réponse est non, supprimer la ligne.

N’écrire que ce qui n’est ni devinable, ni lisible dans le code, ni connu de Claude.

| À éviter | À préférer |
|---|---|
| « Écris du code propre » | Rien : Claude le sait déjà |
| « Formate bien le code » | « Indentation 2 espaces, Prettier » |
| « Respecte le lint » | « `npm run lint` doit passer » |
| « Fais attention à la sécurité » | « Toute écriture Firestore passe par une règle testée dans `tests/rules/` » |

### Les sections

```markdown
# <Projet>
<1–2 phrases : ce que fait l’app, pour qui.>

## Commandes
- Dev : `…` · Types : `…` · Lint : `…` · Tests : `…` · Test unique : `…`

## Architecture (uniquement ce qui n’est pas évident)
- <Couches imposées et leur ordre>
- <Où vit quoi quand le nom ne le dit pas>

## Conventions non évidentes
- <Règle précise et vérifiable>
- <Vocabulaire métier : terme canonique, termes interdits>

## Interdits
- Ne jamais <action>.
- Aucune dépendance ajoutée sans validation.

## Process (atelier)
- <Ajouté par /atelier:init>
```

### Taille et entretien

- Moins de 100 lignes à la racine. Au-delà, déplacer le surplus vers des [règles par dossier](#les-regles-par-dossier-claude-rules), un `CLAUDE.md` de sous-dossier, ou la mémoire.
- Aucun contenu qui change souvent (avancement, TODO).
- En cas d’erreur répétée de Claude, ajouter une seule ligne. Retirer toute ligne inutile. Relire le fichier chaque mois.

## Rangement du contexte

Le `CLAUDE.md` ne peut pas tout porter. Le reste du contexte se range selon sa portée et sa durée de vie.

| Contenu | Emplacement | Partagé | Exemple |
|---|---|---|---|
| Règles du projet | `CLAUDE.md` (racine), `.claude/rules/` | Oui (git) | Conventions, interdits, commandes |
| Spécificités locales | `CLAUDE.md` (sous-dossier), chargé quand Claude travaille là | Oui (git) | Build, pièges |
| Style de code à imiter | [`docs/code-references/`](#les-fichiers-de-reference) | Oui (git) | Un module de logique, un module d’entrées et sorties |
| Piège durable | `.claude/memory/` (versionné) | Oui | « Le warning AudioContext est connu, ne pas refactorer » |
| Historique d’un chantier | `docs/work-items/<ID>/` | Oui | Spec, décisions, bilan |
| Décision d’architecture | `docs/adr/NNNN-<slug>.md` (proposée, dans `adr/` du chantier) | Oui | Choix d’une bibliothèque |
| Préférences personnelles | `CLAUDE.local.md` (ignoré par git), mémoire utilisateur | Non | Shell préféré |
| Installation, vue d’ensemble | `README.md` | Oui | Pour les humains, pas de règles pour Claude |

Tout ce qui profite à un coéquipier va dans le dépôt, jamais dans une mémoire personnelle.

## Les règles par dossier : `.claude/rules/`

Un fichier court par sujet, chargé seulement quand Claude travaille sur les chemins concernés :

```markdown
---
paths:
  - "src/**/*.test.ts"
  - "tests/**"
---
# Tests
- Un test par critère d’acceptation, qui cite son identifiant.
- Pas de mock de la couche testée.
```

Exemples utiles : `testing.md`, `security.md`, `database.md`, `a11y-ui.md`. Cinq à quinze lignes, impératives et vérifiables. Une règle qu’un linter peut appliquer va dans la configuration du linter, pas ici.

Ces fichiers ne se créent qu’en cas de besoin.

## Les fichiers de référence

Un agent imite le code qui l’entoure, dérive comprise. Des fichiers de référence lui donnent un modèle qui ne se dégrade pas avec le code. Ils se rangent dans `docs/code-references/`, à la racine du projet ou du [compagnon](../projet/compagnon), et s’ajoutent aux [règles de lisibilité](../cycle/implementation#les-regles-de-lisibilite), qui valent sans eux.

- **Des copies**, pas des fichiers du code en service : la référence ne suit pas la dérive du code dont elle est tirée, et peut être retouchée pour devenir exemplaire.
- **Deux ou trois fichiers**, par exemple un de logique pure et un d’entrées et sorties : ils sont lus à chaque lancement des sous-agents concernés.
- **Un `README.md`** d’une ligne par fichier, qui dit ce qu’il faut y imiter. Une référence montre un style (découpage, noms, commentaires), jamais une règle métier ni une API à reprendre.
- **Écrit et commité par l’utilisateur seul** : la [garde](../reference/configuration#garde-d-ecriture) refuse à l’agent d’y écrire, et `atelier commit-docs` ne prend pas ce dossier. Un agent peut proposer des copies, l’utilisateur les pose.
- **Sans secret ni donnée réelle.**

Les outils du projet ne doivent ni tester, ni compiler, ni analyser ces copies : exclure le dossier du typage, du lint et de la publication de la documentation. Ne pas nommer une copie comme un test (`*.test.*`), sous peine qu’elle soit prise pour un test du projet. Avec les [chemins libres](../reference/configuration#claude-atelier-json) par défaut (`docs/**`), une retouche ne compte pas comme du code. Un projet atelier dont `freePaths` n’inclut plus ce dossier perd cet avantage : une retouche relance les contrôles, périme la revue et, hors chantier, est signalée en fin de tour.

Une règle mécanique, comme les accolades, va au linter du projet : il la vérifie à coup sûr, ce qu’un modèle à imiter ne garantit pas.

## La mémoire

Une note de mémoire contient un fait, son pourquoi et la façon de l’appliquer. Aucune note ne décrit l’état du code : elle se périmerait dès le prochain commit.

La mémoire se trie à la clôture d’un chantier : ce qui relevait du chantier va dans son bilan, pas dans la mémoire.

## Les ADR

Un ADR (Architecture Decision Record) consigne une règle qui s’impose aux chantiers suivants, avec son contexte, ses alternatives rejetées et ses conséquences. Il sert à ne pas défaire sans le savoir une décision dont on a oublié le pourquoi. Le [template](../reference/templates#adr) donne le format.

### Le critère

Une décision devient un ADR quand deux questions reçoivent un oui :

1. « Un autre chantier devra-t-il la respecter ? »
2. « La défaire coûterait-elle plus qu’un chantier, ou rouvrirait-elle un débat déjà tranché ? »

Ne deviennent jamais des ADR : un choix d’implémentation interne, le traitement d’un point de revue, l’ordonnancement d’un EPIC, une convention mécanique sans alternative débattue (elle va dans le `CLAUDE.md`), une règle qu’un test d’architecture garde déjà et dont le pourquoi est évident.

### Le moment

L’ADR s’écrit quand la décision se prend, en général pendant `/atelier:plan`, jamais à la clôture pour cocher une case. L’entrée de `decisions.md` qui prend la décision porte la ligne `- Portée : projet, ADR NNNN`. Le planner signale les décisions candidates ; sur accord de l’utilisateur (sans arrêt en supervision `minimal`, où seule l’acceptation lui revient), `/atelier:plan` crée l’ADR avec `atelier adr new <slug> '<titre>'`, qui en réserve le numéro.

Le numéro est réservé par `atelier adr new` dans les [compteurs de la branche `atelier`](../fondations/chantier#la-branche-atelier-et-ses-compteurs), avant la création du fichier : il n’y a ni commit ni push de l’ADR vide à faire, son contenu part avec le commit de l’étape. Hors ligne, l’ADR est créé sous un numéro en attente (code 3) ; une collision au rattrapage est signalée (code 5). Un numéro n’est jamais réutilisé et aucun trou n’est comblé. Un ADR réservé dont on ne veut plus se rejette, il ne se supprime pas. L’ADR se cite par son numéro (« ADR 0014 »), jamais par son chemin.

### Les états

L’emplacement du fichier dit si l’ADR s’applique ; aucun statut n’est écrit dans le fichier.

| État | Emplacement |
|---|---|
| Proposé | `adr/` du chantier qui le rédige |
| Rejeté | `adr/rejected/` du chantier |
| En vigueur | racine de `docs/adr/` |
| Remplacé | `docs/adr/superseded/`, avec la ligne « Remplacée par : NNNN » |

La racine de `docs/adr/` ne contient donc que des règles en vigueur.

### L’acceptation

Accepter un ADR est une décision de l’utilisateur, comme la signature d’une spec. `/atelier:adr` est réservée à l’utilisateur. Elle enchaîne :

1. un contrôle de forme (`atelier adr accept NNNN --check`) ;
2. la relecture du sous-agent `spec-critic` en mode ADR, avec la liste des ADR en vigueur ; ses points sont numérotés `AB1`… (bloquants) et `AD1`… (à discuter) ; chaque passage est enregistré par `atelier record-review spec-critic --adr NNNN`, sans quoi `atelier adr accept` refuse (`--check` ne l’exige pas : voir [Des relectures exigées par la CLI](../fondations/supervision#des-relectures-exigees-par-la-cli)) ;
3. le « oui » explicite de l’utilisateur à « J’accepte l’ADR NNNN ? » ;
4. le déplacement dans `docs/adr/`, la date d’acceptation, une entrée de trace dans `decisions.md`, puis le commit des chemins touchés.

Pour rejeter, il n’y a ni relecture ni contrôle de forme : le « oui » de l’utilisateur suffit, l’ADR va dans `adr/rejected/` et l’entrée de trace le consigne.

Un ADR en vigueur ne s’amende pas. Un changement, même partiel, est un nouvel ADR qui réénonce toute la règle et porte « Remplace : NNNN » : à son acceptation, l’ancien passe dans `superseded/`.

### Les règles de contenu

- **Une seule décision** : un « et » qui joint deux décisions qu’on pourrait défaire séparément en fait deux ADR.
- **Au moins deux options écartées**, dont le statu quo, chacune avec sa raison.
- **Au moins une conséquence négative** acceptée.
- La règle voulue s’écrit en « doit / ne doit jamais ».
- **Moins de 1 500 mots**.
- **Aucun contenu de chantier** : ni écart du code, ni plan d’action, ni liste de corrections. Ce qui n’est pas encore appliqué va dans les suites du bilan du chantier.

La CLI ne contrôle que la forme (en-têtes, sections, longueur, numéro). Le fond relève de la relecture du `spec-critic` et de la revue.

### Lecteurs des ADR

`atelier adr list` donne les ADR en vigueur (numéro, titre, chemin). La liste est passée au `spec-critic` (avant signature), au `planner` et au `reviewer`, qui ouvrent ceux qui touchent au chantier. Ils signalent en point bloquant une spec ou un code qui contredit un ADR en vigueur sans le remplacer, et en point à discuter une décision de portée projet non marquée.

### Les garde-fous

- L’ADR ne s’écrit pas à la clôture : `atelier close-check` refuse la clôture tant qu’un ADR du chantier reste proposé, qu’une ligne de portée projet ne cite pas un ADR accepté ou rejeté, ou que deux fichiers portent le même numéro.
- La garde d’écriture refuse à l’agent d’écrire, avec ses outils d’édition, un ADR en vigueur, remplacé ou rejeté ; le contrôle de fin de tour signale une telle modification faite par le shell.

Ces protections sont des garde-fous contre l’oubli, pas une barrière : voir [Garanties et limites](../reference/limites#les-adr).
