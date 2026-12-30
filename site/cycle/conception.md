# 3. Conception

Objectif : choisir une approche et découper le travail en tranches livrables, avant d’écrire du code.

Obligatoire pour `FEAT` et `REF`, recommandée pour les gros `TEC`, inutile pour un `FIX` simple.

## Avec atelier

```text
/atelier:plan
```

La commande confie la conception au sous-agent `planner` (lecture seule ; modèle et effort réglables, voir [Les sous-agents](../agent/modes)), qui lit la spec, le journal de décisions, les ADR en vigueur (`atelier adr list`) et le code concerné. En `full` et `light`, la session présente sa proposition et dialogue avec l’utilisateur (en `minimal`, voir [plus bas](#conception-en-supervision-minimal)). La proposition contient :

- **l’approche** recommandée, et s’il existe un vrai choix, deux ou trois options avec leurs compromis ;
- **les fichiers et couches touchés** ;
- **les tranches**, chacune livrable seule, avec les critères qu’elle couvre et leur décision TDD (oui ou non, avec une recommandation) ;
- **les choix de [modèle et d’effort](#modele-et-effort-dans-le-plan)**, quand la valeur recommandée ne convient pas ;
- **les preuves ponctuelles** éventuelles ([voir plus bas](#preuves-ponctuelles)) ;
- **les risques** et les zones critiques à relire ligne à ligne ;
- **ce qui manque dans la spec**, si la conception révèle un trou (on l’amende plutôt que de le combler en silence) ;
- **les décisions candidates à un ADR** : un choix de la conception qui s’imposera aux chantiers suivants. Sur accord de l’utilisateur, `/atelier:plan` crée l’ADR proposé (`atelier adr new <slug> '<titre>'`, qui réserve son numéro) et ajoute la ligne `- Portée : projet, ADR NNNN` à l’entrée de `decisions.md`. L’utilisateur l’accepte ensuite avec `/atelier:adr`, avant la clôture (voir [Les ADR](../projet/pret-pour-ia#les-adr)).

## Conception en supervision `minimal`

L’IA valide elle-même la proposition du `planner` (approche, découpage, TDD de chaque tranche, preuves ponctuelles, choix de modèle et d’effort), en le relançant au besoin, puis écrit, commite et annonce le plan, sans question ([La supervision](../fondations/supervision)).

- Ses choix vont dans `decisions.md` sous le marqueur `(Claude)`, avec l’option écartée et la raison. Chaque preuve ponctuelle nommée y est citée en code en ligne, sous la forme exacte `fichier › nom` du plan.
- Une tranche sans TDD d’un chantier `tdd: yes` porte sa raison au plan, en « Détail » de la ligne « TDD ».
- Pour un choix de modèle ou d’effort, l’entrée du journal renvoie au « Détail » de sa ligne sans le recopier.
- Un ADR candidat est créé sans arrêt ; son acceptation reste à l’utilisateur.
- Un manque de la spec qui demande de l’amender, ou le TDD du chantier à changer, arrête l’étape.

## Mettre la proposition à l’épreuve

Une remise en cause de l’approche ou du découpage relance le `planner` avec la remarque de l’utilisateur, la proposition précédente du `planner` et les choix déjà tranchés ; une simple retouche de forme se fait sans relance.

C’est l’étape où l’on évite le plus d’erreurs. En `full` et `light`, il revient à l’utilisateur de mettre la proposition à l’épreuve. Questions utiles :

- « Qu’est-ce qui peut casser ? »
- « Existe-t-il une solution plus simple ? »
- « Qu’est-ce qui existe déjà dans le code et qu’on devrait réutiliser ? »
- « Cette tranche peut-elle vraiment être livrée seule ? »

## La tranche

Une tranche est un morceau de chantier :

- **livrable seul** ;
- **relisible en moins de 15 minutes** (environ 300 lignes hors code généré) ;
- **testée, implémentée et revue à part** : le cycle tests → implémentation → revue se fait tranche par tranche.

Une tranche plus grosse se redécoupe. Les petites tranches gardent les revues lisibles et les retours en arrière simples.

### La forme dans `plan.md`

Dans la section « Tranches », chaque tranche est une sous-section : un titre `### N. <titre>`, un tableau de configuration juste dessous, puis un texte libre. Une sous-section facultative `### Revue du chantier` règle la revue finale.

```markdown
## Tranches

### 1. Export CSV

| Champ               | Valeur           | Détail         |
|---------------------|------------------|----------------|
| AC couverts         | AC-3, AC-4       |                |
| TDD                 | oui              |                |
| Agent `implementer` | `fable` / `high` | format délicat |

- Colonnes reprises de l’écran de liste.

### 2. Aide en ligne

| Champ | Valeur | Détail        |
|-------|--------|---------------|
| TDD   | non    | rien à tester |

### Revue du chantier

| Champ            | Valeur  | Détail           |
|------------------|---------|------------------|
| Agent `reviewer` | `fable` | vue transversale |
```

| Champ | Valeur | Présence |
|---|---|---|
| AC couverts | identifiants séparés par des virgules | si la tranche en couvre |
| TDD | `oui` ou `non` | toujours |
| Livrable | `sans code` | tranche qui ne livre que des documents du chantier |
| Agent `<nom>` | `<modèle>` / `<effort>`, ou l’un des deux | facultatif, une ligne par sous-agent |

- « Revue du chantier » n’admet que des champs « Agent ».
- « Détail » est un texte libre, qu’atelier n’interprète pas. Seule exception : sous « TDD : non », il donne la raison, que le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions) recopie telle quelle.
- Les accents graves, la casse et l’alignement des colonnes ne comptent pas. Un `|` dans une cellule en ajoute une : la ligne est refusée.
- En [anglais](../reference/configuration#langue-des-documents), la section, les colonnes, les champs et leurs valeurs se traduisent : `atelier template plan` les donne.

atelier y lit le nombre de tranches. Une tranche garde son numéro : on peut ajouter ou redécouper des tranches à venir, pas retirer une tranche déjà revue. Un plan mal formé est [illisible](../reference/configuration#plan-illisible).

La ligne « TDD » remplace, pour la tranche, le champ `tdd` de la spec, qui n’est que la valeur proposée par défaut. Une tranche qui n’a rien à tester (doc, site, version) se déclare `TDD : non` ; `TDD : oui` exige au moins un critère. Avant de commiter le plan, `/atelier:plan` lance [`atelier check-plan`](../reference/commandes#ligne-de-commande-atelier) (sortie 2 : on corrige le plan, avec l’utilisateur en `full` et `light`, et on relance), qui recopie le TDD de la tranche 1 dans la spec (`slice_tdd`) : la spec est commitée avec le plan. Pour un EPIC, la commande contrôle le tableau « Lots » du plan (voir ci-dessous).

Une tranche qui ne livre que des documents du dossier du chantier (journal, ADR proposé…) porte « Livrable : sans code » ; elle est forcément `TDD : non`. `atelier set-reviewed` ne la refuse alors pas comme « tranche vide » dès qu’un document du dossier du chantier autre que `spec.md` et `review.md` a été commité depuis son début dans un commit qui ne touche ni `spec.md` ni `review.md` (le commit de revue de la tranche précédente ne compte donc pas), et `atelier status` propose la revue à ce moment. Un commit de `plan.md` compte comme un document livré : c’est la revue qui juge que le livrable attendu est bien là. Une tranche non déclarée garde le refus. En compagnon, la déclaration est ignorée (la tranche y reste refusée comme vide par `atelier set-reviewed` : limite connue, voir [le mode compagnon](../projet/compagnon)).

### Modèle et effort dans le plan

La conception est le moment où la difficulté de chaque tranche se voit. Le plan peut y régler le modèle et l’effort de cinq sous-agents : `implementer`, `overfit-checker`, `reviewer`, `test-writer` et `test-reviewer`. Un choix vaut pour sa seule tranche, ou pour la revue du chantier, et l’emporte sur les options de l’utilisateur ([ordre de résolution](../agent/modes)).

- **Proposition** : le `planner` propose un choix seulement quand la valeur recommandée ne convient pas, avec sa raison en « Détail ». Il ne compare pas aux options de l’utilisateur, car le plan est commité et vaut pour tous.
- **Validation** : avec le plan, par l’utilisateur en `full` et `light`, par l’IA en `minimal`.
- **Changement en cours de chantier** : modifier la ligne du plan et ajouter une entrée à `decisions.md`. L’IA n’ajoute, ne change et ne retire un choix qu’avec l’accord de l’utilisateur, à tous les niveaux ; ce n’est pas un écart au plan. Le changement vaut au lancement suivant de la commande.
- **Dérogation ponctuelle** : sans toucher au plan, l’argument de `/atelier:build` règle `implementer` et celui de `/atelier:review` règle `reviewer`. Les trois autres sous-agents n’ont pas d’argument.
- **Refus** : `atelier check-plan` refuse une « Revue du chantier » dans un plan à une seule tranche, et tout champ « Agent » dans le plan d’un `SPIKE` sans TDD.

### Le plan d’un EPIC

Le plan d’un EPIC découpe en lots, pas en tranches. Son tableau « Lots » a une colonne « Chantier » (identifiants des chantiers qui réalisent le lot), que seule la CLI écrit après le premier commit du plan, comme les lots qu’elle ajoute en fin de tableau. Si des chantiers déclarent déjà l’EPIC pour parent, `/atelier:plan` propose pour chacun le lot dont l’objectif concorde, ou l’ajout d’un lot, et inscrit les réponses de l’utilisateur par `atelier epic-lot` ; `atelier check-plan` contrôle le tableau (section « Lots », un seul tableau non vide, autant de cellules que l’en-tête, un `|` dans le texte d’un lot comptant comme séparateur, ordres entiers positifs et uniques, cellules vides ou listes d’identifiants bien formés, aucun identifiant cité deux fois) avant le commit du plan. Ensuite, sa branche est fusionnée dans la branche par défaut avant l’ouverture des lots ; celle d’un [EPIC à branche d’intégration](../fondations/types#epic-a-branche-d-integration) est seulement poussée (`/atelier:plan` y lance `atelier move` si `branch:` ne la porte pas) : elle est la branche d’intégration dont partent les lots, et ne rejoint la branche par défaut qu’à la clôture de l’EPIC.

## Preuves ponctuelles

Une migration, un renommage, une forme retirée ou les valeurs d’avant un `REF` se prouvent d’abord par un invariant positif durable ; à défaut, par une [preuve ponctuelle](./tests#tests-du-projet-et-tests-de-chantier), que le `planner` propose et qui est validée avec le plan.

Le plan les nomme dans sa section « Preuves ponctuelles » (`## One-off proofs` en [anglais](../reference/configuration#langue-des-documents)), une puce par preuve : ce qu’elle prouve, `fichier › nom`, la tranche qui l’écrit et la tranche qui la retire, toujours la dernière qui livre du code (une tranche « Livrable : sans code » ne compte pas). Sans preuve, la section porte « Aucune. ». Les commandes et les agents la suivent ; la CLI ne la lit que pour le [dossier de décisions](../fondations/supervision#le-dossier-de-decisions). Une preuve nomme un test, jamais un groupe de tests (`describe`), qui serait exempté en entier. Sans plan, la spec nomme la preuve ; les modèles de spec de `REF` et de `TEC` le rappellent.

Si une reconception change la dernière tranche de code, le retrait des preuves encore présentes se déplace sur la nouvelle. Une preuve découverte en route relève de l’utilisateur en `full` et `light`, de l’IA en `minimal` (entrée `(Claude)` qui la cite) : elle est inscrite au plan (ou à la spec, par [amendement](./amendement), sans plan) et commitée avant d’être écrite.

## Sortie

- `plan.md` dans le dossier du chantier.
- Une entrée dans `decisions.md` pour chaque choix tranché (option écartée, raison), marquée `(Claude)` quand l’IA l’a tranché seule.

::: tip Repartir d’un contexte propre
Une fois le plan écrit, commencer l’étape suivante dans une nouvelle session : le plan porte la mémoire, pas la conversation.
:::
