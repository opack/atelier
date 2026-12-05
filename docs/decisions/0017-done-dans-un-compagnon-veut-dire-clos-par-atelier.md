# 0017. Dans un compagnon, `done` veut dire « clos par atelier », jamais « fusionné chez le client »

- Date : 2026-12-05
- Statut : proposée
- Chantiers d'origine : FEAT-52

## Contexte
L'ADR 0001 fait juger le statut d'un chantier dans l'arbre courant : un chantier ne compte comme clos que si son statut clos est présent dans la branche où l'on est, c'est-à-dire fusionné. Cela suppose que la spec et le code voyagent ensemble. Dans un compagnon, la spec et le bilan vivent dans un dépôt à part, d'une seule branche, et le code est dans le dépôt du client, où atelier ne suit ni la PR, ni la fusion, ni la branche cible.

## Décision
- Dans un compagnon, `done` veut dire **clos par atelier** : revue faite, bilan écrit, verdict donné. Il ne dit rien de la fusion chez le client.
- L'ADR 0001 reste en vigueur : le statut se juge dans l'arbre courant, qui est ici celui du compagnon (sa branche unique), et les liens dans toutes les branches. Seule la lecture de « fusionné » change : un chantier du compagnon est clos dès que `done` est commité dans le compagnon.
- La clôture demande le lien de la PR du client, s'il y en a une, et l'écrit dans le bilan. La PR proposée au client est neutre : elle ne cite ni atelier, ni les documents du compagnon, ni l'identifiant du chantier (sauf si le `commitFormat` du client le porte).
- Un EPIC sans branche d'intégration (sans code) se clôt sans branche ni PR dans le projet ; un SPIKE se clôt sur sa propre branche du projet, sans PR, et `close-check` juge son code sur le seul dépôt du projet.

## Alternatives rejetées
- Attendre la fusion chez le client pour passer à `done` : atelier ne la voit pas, et un chantier resterait ouvert indéfiniment selon le rythme d'une équipe tierce.
- Un statut supplémentaire (« livré », « fusionné ») : un deuxième état à maintenir à la main, sans source de vérité dans le compagnon.
- Forcer la fusion dans le compagnon : il n'a qu'une branche, et il n'y a rien à y fusionner.

## Conséquences
- Un chantier `done` dans un compagnon peut ne jamais être fusionné chez le client : le lien de PR dans le bilan est la seule trace, facultative.
- Les dépendances et les enfants d'un EPIC se lisent dans le compagnon : `done` d'un chantier suffit à lever une dépendance, quelle que soit la PR.
- Limite : un EPIC à branche d'intégration, nommée `epic/<ID>-<slug>`, laisserait l'identifiant chez le client ; c'est une suite du bilan, à traiter avant le premier EPIC d'intégration chez un client.
