# Relire du code généré

Le code généré se relit comme n’importe quel code, avec quelques pièges en plus. « L’IA l’a écrit » n’est jamais une explication : l’auteur de la PR répond de chaque ligne.

## La checklist

À copier dans la PR. Cocher, ou écrire « N/A ».

### Conformité à la spec
- [ ] Chaque AC est couvert par au moins un test qui le cite (en compagnon : le test que lui associe le `plan.md` du chantier), et ce test passe, ou par une preuve ponctuelle retirée et tracée dans `decisions.md`
- [ ] Les écarts par rapport à la spec sont justifiés dans le bilan
- [ ] Rien n’a été livré hors périmètre

### Honnêteté du code
- [ ] Toute API, méthode ou option appelée existe (vérifiée dans la doc ou le code, pas dans la mémoire de l’agent)
- [ ] Aucune dépendance ajoutée sans raison ; sinon : maintenue, licence et taille acceptables
- [ ] Les tests testent un comportement ; aucun test supprimé, assoupli ou désactivé (hors preuve ponctuelle nommée)
- [ ] Aucun test de chantier ne reste dans la suite après la dernière tranche de code
- [ ] Les contrôles ont été relancés par moi ou la CI

### Maintenabilité
- [ ] Chaque ajout sert une exigence nommable ; rien de sur-conçu (abstraction à un seul usage, option jamais utilisée)
- [ ] Pas de logique dupliquée alors qu’un utilitaire existe
- [ ] Cas limites traités : vide, null, doublon, grand volume, erreur réseau, double clic, concurrence
- [ ] Pas de `catch` muet ; messages d’erreur exploitables
- [ ] Conventions du projet respectées ; pas de code mort, de code réécrivable en plus court ni de test redondant ([code supprimable](../cycle/revue#code-supprimable))
- [ ] Je peux expliquer chaque ligne à voix haute

### Évolutivité
- [ ] Frontières entre couches respectées
- [ ] Pas de couplage nouveau qui bloquerait une évolution prévisible
- [ ] Choix difficiles à défaire consignés dans le journal
- [ ] Aucun ADR en vigueur contredit sans être remplacé
- [ ] Décision de portée projet consignée en ADR (pas seulement dans le journal)

### Sécurité
- [ ] **Autorisation** vérifiée côté serveur à chaque accès (pas seulement l’authentification)
- [ ] Entrées validées ; pas d’injection
- [ ] Aucun secret ni donnée personnelle dans le code ou les logs
- [ ] Règles de sécurité modifiées : tests de règles ajoutés

### Performance
- [ ] Pas de requête dans une boucle, pas de lecture de collection entière
- [ ] Abonnements et écouteurs nettoyés
- [ ] Listes longues paginées ; pas de calcul coûteux au rendu

### Accessibilité
- [ ] Utilisable au clavier, focus visible
- [ ] Rôles et libellés ARIA corrects
- [ ] Contraste suffisant ; information jamais portée par la seule couleur
- [ ] Textes localisés

## Nommer les points

Chaque remarque d’un sous-agent porte un identifiant stable : `RB1` / `RD1` pour la revue de code, `SB1` / `SD1` pour la relecture de spec, `AB1` / `AD1` pour la relecture d’un ADR, `OB1` / `OD1` pour le surapprentissage. Le citer plutôt que de paraphraser (« RB2 », pas « le truc du push ») : dans la conversation, les commits, la spec et le bilan, il désigne toujours le même point (pour `SB`/`SD`/`AB`/`AD`/`OB`/`OD`, tant qu’il est cité dans la spec ou `decisions.md` : sinon, son numéro peut être redonné à une session suivante). Dans un document, il s’accompagne de [ce dont il s’agit](../fondations/trace#une-information-a-un-seul-endroit). Voir [Revue](../cycle/revue#_3-traiter-chaque-point).

## Les pièges spécifiques au code généré

- **API inventées** : une méthode qui « devrait » exister mais n’existe pas.
- **Sur-ingénierie** : abstraction, configuration ou couche dont personne n’a besoin.
- **Tests complaisants** : assertions vagues, mocks de ce qu’on teste, tests affaiblis pour passer.
- **Surapprentissage** : code qui satisfait les tests sans résoudre le problème.
- **Duplication** : l’agent réécrit ce qui existe déjà ailleurs dans le code.
