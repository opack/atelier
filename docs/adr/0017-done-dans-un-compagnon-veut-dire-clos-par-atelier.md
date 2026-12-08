# 0017. Dans un compagnon, `done` veut dire « clos par atelier », jamais « fusionné chez le client »

- Date : 2026-12-08
- Chantiers d'origine : FEAT-52

## Contexte
L'ADR 0001 fait juger le statut d'un chantier dans l'arbre courant : un chantier ne compte comme clos que si son statut clos est présent dans la branche où l'on est, ce qui, dans un projet atelier, veut dire fusionné avec son code. Cela suppose que la spec et le code voyagent ensemble. Dans un compagnon (ADR 0016), la spec et le bilan vivent dans un dépôt à part, d'une seule branche, et le code est dans le dépôt du client, où atelier ne suit ni la PR, ni la fusion, ni la branche cible.

## Décision
- Dans un compagnon, un chantier doit compter comme clos dès que son statut `done`, posé par la clôture d'atelier (contrôles de clôture passés, verdict de l'utilisateur), est dans l'arbre courant du compagnon, selon l'ADR 0001 appliqué tel quel. atelier ne doit jamais attendre ni vérifier la fusion du code chez le client pour compter un chantier clos.

## Alternatives rejetées
- Le statu quo, l'ADR 0001 lu à la lettre (« fusionné ») : attendre la fusion chez le client, qu'atelier ne voit pas ; un chantier resterait ouvert indéfiniment selon le rythme d'une équipe tierce.
- Un statut supplémentaire (« livré », « fusionné ») : un deuxième état à maintenir à la main, sans source de vérité dans le compagnon.
- Forcer la fusion dans le compagnon : il n'a qu'une branche, et il n'y a rien à y fusionner.

## Conséquences
- Un chantier `done` dans un compagnon peut ne jamais être fusionné chez le client : seul un lien de PR, facultatif, dans le bilan en garde la trace.
- Les dépendances et les enfants d'un EPIC se lisent dans le compagnon.
- Coût : une dépendance `done` est levée même si son code n'est pas dans la branche cible du client ; c'est à l'utilisateur de vérifier l'ordre des fusions chez le client.
