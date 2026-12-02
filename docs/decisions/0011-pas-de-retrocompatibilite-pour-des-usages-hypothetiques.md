# 0011. Pas de rétrocompatibilité ni de repli pour des usages hypothétiques, tant qu'atelier ne sert à aucun projet réel

- Date :
- Décision prise le : 2026-12-01
- Statut : proposée
- Chantiers d'origine : TEC-33, TEC-37, TEC-39, FEAT-46

## Contexte
Chaque changement de format ou de prérequis pose la même question : garder une lecture de l'ancien format, un repli pour un vieil outil, une compatibilité pour un usage passé ? Les réponses ont été les mêmes, chantier après chantier :
- TEC-33 : retrait du repli pour git antérieur à 2.36 ; la version requise est documentée, rien n'est vérifié à l'exécution ;
- TEC-37 : critères renommés de `CA-n` en `AC-n` sans double lecture, aucune commande ne relisant un chantier clos ;
- TEC-39 : noms de fichiers changés sans lecture de repli des anciens noms ;
- FEAT-46 : un chantier ouvert sans `branch:` cesse d'être actif, rupture voulue.

À chaque fois, l'argument était le même : aucun projet tiers n'utilise atelier, le seul projet est ce dépôt, et l'utilisateur ne veut ni pollution par l'historique ni correction de cas hypothétiques. EPIC-14 (atelier sur n'importe quel dépôt) va rendre cette condition fausse. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Tant qu'atelier ne sert à aucun projet réel autre que ce dépôt, un chantier ne doit ajouter ni lecture d'un ancien format, ni repli pour une ancienne version d'un outil, ni compatibilité pour un usage qui n'a pas de cas réel ; il doit documenter la version requise d'un outil plutôt que d'en gérer les anciennes.
- Un cas réel constaté dans ce dépôt (un chantier ouvert, un document existant que le code relit encore) justifie un traitement ; un cas imaginé, jamais.
- Cette décision doit être réexaminée, et remplacée par un nouvel ADR si la réponse change, au plus tard quand atelier commence à servir sur un vrai projet (au plus tard à la livraison du dépôt compagnon d'EPIC-14). Ce n'est pas un principe permanent : c'est une règle de période d'amorçage.

## Alternatives rejetées
- Le statu quo implicite, décider au cas par cas sans règle : le même débat se rejoue à chaque chantier, avec des réponses qui peuvent diverger.
- La rétrocompatibilité systématique (lire les anciens formats, gérer les vieux outils) : du code et des tests pour des projets qui n'existent pas, et un modèle qui ne se simplifie jamais.
- Une politique de versions semver avec dépréciation annoncée : utile avec des utilisateurs, coûteuse sans eux.

## Conséquences
- Le code reste à une seule lecture par format, et les ruptures sont annoncées dans le bilan au lieu d'être amorties.
- Coût : un projet tiers qui adopterait atelier avant le réexamen ne serait pas protégé d'une rupture.
- Coût : les chantiers clos avant une rupture ne se relisent plus tous (chemins, identifiants `CA-n`) ; on l'accepte, ils ne sont plus rejoués.
- Exceptions existantes, parce qu'elles servent des documents réels de ce dépôt : la lecture des `review.md` antérieurs à FEAT-7 (sections « Tour ») et le modèle `legacy` des chantiers sans tranches.
