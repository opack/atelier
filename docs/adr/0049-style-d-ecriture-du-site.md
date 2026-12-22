# 0049. Style d'écriture du site

- Date : 2026-12-22
- Chantiers d'origine : TEC-71
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du projet. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Le site de la méthode (`site/`) se lisait comme une conversation avec un assistant : plus de 300 occurrences de `vous`, `votre` et `vos` au 2026-12-14, 13 titres en question (« Pourquoi signer ? », « Et ensuite ? », « TDD ou pas ? »), des questions rhétoriques et des accroches en début de paragraphe. Ce ton nuit au sérieux de la méthode et ralentit la recherche d'une règle.

Aucune règle écrite ne fixe le registre du site. Chaque chantier qui touche au site, c'est-à-dire la plupart des chantiers de fonctionnalité, reprend donc le ton des pages voisines, et le ton d'assistant se reproduit.

Ce registre est distinct de celui des échanges, des skills, des agents, des templates et des messages de la CLI, qui tutoient l'utilisateur. Ces textes restent hors de cette règle, tout comme le `README.md`.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Le texte du site doit être écrit dans le registre d'une documentation technique : « neutre + infinitif ». Cette décision unique porte sur le style du site ; le garde-fou décrit plus bas n'est que le moyen de la faire respecter.

Règles :

- Le texte explicatif doit être au présent descriptif. Il ne doit jamais s'adresser au lecteur : ni `vous`, `votre`, `vos`, `vôtre(s)`, ni tutoiement, ni impératif, ni question rhétorique, ni accroche de conversation (« Concrètement : », « Perdu en route ? », « atelier part d'un principe simple »).
- La personne qui signe, tranche ou rend le verdict doit être nommée « l'utilisateur ». « L'humain » ne s'emploie que lorsque la phrase l'oppose à l'agent.
- Les consignes doivent être à l'infinitif (« Lancer `/atelier:init` à la racine du projet »).
- Un titre ne doit jamais être interrogatif, même sans point d'interrogation. Il est à l'infinitif pour une action (« Écrire les tests avant le code ») et un groupe nominal pour un concept (« Étapes suivantes »). La règle vaut aussi pour le libellé en tête d'un élément de liste ou de ligne de tableau : il n'est jamais interrogatif (« Quels fichiers » devient « Fichiers listés »). Seule exception à l'infinitif et au groupe nominal : un titre repère, répété à l'identique d'une page à l'autre, peut être un complément (« Avec atelier »).
- Le gras est réservé à quatre emplacements : l'endroit où un terme est défini, une mise en garde, le libellé en tête d'une étape numérotée, le libellé en tête d'un élément de liste, d'une ligne de tableau ou d'un groupe à l'intérieur d'une cellule, qui nomme cet élément ; ce dernier libellé peut être une phrase entière quand elle nomme la règle ou le risque que l'élément développe. Hors de ces quatre emplacements, le gras ne doit jamais apparaître, en particulier dans le corps d'une phrase. Une mise en garde est un avertissement présenté comme tel (encadré d'alerte, ou phrase qui avertit d'un risque) ; une insistance dans le corps d'une phrase n'en est pas une. L'endroit où un terme est défini comprend la première apparition, dans une page, d'un terme clé de la méthode, même sans définition formelle : ce gras est admis, jamais exigé, et les termes clés sont ceux du glossaire du site.
- Une question réellement posée par l'outil ou par l'utilisateur (« ce chantier se fait-il en TDD ? ») est une citation, de même qu'un message de l'outil ou une consigne donnée à l'agent, reproduits tels quels. Une citation s'écrit entre guillemets « » ou en bloc de citation, sans gras ; les règles sur l'adresse au lecteur et sur les libellés ne s'y appliquent pas. Une citation qui contient `vous` se met en code en ligne.
- Le parcours d'apprentissage doit passer par la structure : ordre des pages, liens précédent / suivant de VitePress, liens vers l'étape suivante. Il ne passe jamais par l'adresse au lecteur. La règle vaut aussi pour les pages futures.

### Garde-fou

Un test du plugin, `plugins/atelier/test/docs-style.test.mjs`, échoue si une page `site/**/*.md` contient, hors blocs de code et code en ligne et sans tenir compte de la casse :

- `vous`, `votre`, `vos`, `vôtre` ou `vôtres` ;
- un mot terminé par `ez` (marque de l'impératif), hors les exceptions `chez`, `assez`, `nez` et `rez` ;
- un titre Markdown terminé par un point d'interrogation.

Le test échoue aussi sur une page dont un bloc de code ou un commentaire HTML n'est pas refermé, car il masquerait la fin de la page.

Ces contrôles vérifient des formes interdites par cette règle, non une formulation : ils ne figent aucune phrase du site, et le garde-fou doit rester dans la suite de tests tant que cet ADR est en vigueur.

La liste d'exceptions ci-dessus et les limites ci-dessous décrivent le test à l'acceptation de cet ADR. Le test peut recevoir une exception justifiée ou un contrôle de plus sans remplacer l'ADR ; il ne doit jamais cesser de refuser les formes ci-dessus.

Limites du garde-fou, à connaître de quiconque écrit ou relit une page :

- Le test ne lit pas `site/.vitepress/config.mjs` : barre latérale, navigation et tous ses libellés (description, pied de page, recherche, page 404) échappent à tout contrôle.
- Le contrôle des titres ne porte que sur les titres en `#` : il ne voit ni les titres soulignés ou HTML, ni les titres du front matter (hero, features, boutons de `index.md`), ni les titres des encadrés `:::`, ni un titre dont le point d'interrogation est suivi d'un autre signe (guillemet, parenthèse), ni un titre placé dans une liste ou une citation. Tous ces textes restent contrôlés pour les mots interdits et les mots en `ez`.
- Un commentaire HTML qui commence en début de ligne n'est pas contrôlé, jusqu'à la ligne qui porte `-->` comprise : un texte écrit après `-->` sur cette ligne y échappe aussi. Un commentaire ouvert en milieu de ligne reste contrôlé.
- Il ne détecte pas le tutoiement (`tu`, `te`, `toi`, `tes`), un titre interrogatif sans point d'interrogation, l'impératif hors des mots en `ez` (deuxième personne du singulier, verbes irréguliers), une question rhétorique hors d'un titre, une accroche, ni un usage du gras hors des emplacements admis.
- Ces écarts sont vérifiés à la revue, page par page.

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Statu quo (ton d'assistant, vouvoiement, questions en titre, accroches) : nuit au sérieux de la méthode et se propage à chaque chantier qui touche au site, faute de règle écrite à opposer.
- Neutre + impératif (`Lancez…`, `Écrivez…`) : l'impératif réintroduit l'adresse au lecteur et le ton de conversation. Les consignes à l'infinitif disent la même chose sans s'adresser à quelqu'un.
- Vouvoiement sobre : l'adresse au lecteur subsiste, avec un ton de mode d'emploi commercial. Le registre resterait celui d'une conversation avec le lecteur.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Chaque chantier qui touche au site écrit dans ce style, et le test `docs-style.test.mjs` refuse les marqueurs visibles : `vous`, `votre`, `vos`, `vôtre(s)`, les mots en `ez` et les titres terminés par un point d'interrogation.
- `CLAUDE.md` renvoie à cet ADR pour tout texte du site.
- Négatif accepté : un titre renommé change son ancre, et un lien externe qui vise l'ancienne ancre retombe en haut de la page. atelier n'a qu'un utilisateur, son auteur (ADR 0037).
- Négatif accepté : une part des règles ne s'applique que par la revue (impératif irrégulier, question rhétorique, accroche, gras, titre interrogatif sans point d'interrogation) et les écarts restent possibles entre deux relectures.
- Négatif accepté : un texte qui cite légitimement `vous` doit passer cette citation en code en ligne pour franchir le garde-fou.