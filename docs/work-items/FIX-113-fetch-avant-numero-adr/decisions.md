# Décisions : FIX-113 Réserver le numéro d'un ADR dès sa création

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : TDD non
- Contexte : le correctif ne touche que la prose des skills, un template et le site.
- Écarté : TDD oui, parce qu'il faudrait des tests de consignes, du type qu'EPIC-55 a retirés.
- Conséquence : les AC se vérifient en revue et par le build du site.

## 2026-12-10 : réserver le numéro par un push immédiat, en plus du fetch
- Contexte : relecture SD1, la chronologie (89e2340 à 22:22, 3b5ce9a à 22:36) montre que les deux ADR 0032 ont été numérotés pendant la discussion des plans, encore locaux.
- Écarté : le fetch seul, parce qu'il ne voit pas un ADR pas encore poussé.
- Conséquence : la recette commite seul et pousse l'ADR aussitôt créé.

## 2026-12-10 : la règle de numérotation devient un ADR qui remplace l'ADR 0023
- Contexte : relecture SD13, la réservation s'impose à tout chantier qui ajoute un chemin de création d'ADR ; un ADR ne peut pas en compléter un autre (ADR 0014).
- Écarté : une simple entrée de journal, parce qu'un chantier futur pourrait regrouper à nouveau les commits sans le savoir.
- Conséquence : ADR 0047 proposé, à accepter par `/atelier:adr 0047` avant la clôture.
- Portée : projet, ADR 0047

## 2026-12-11 (Claude) : la recette vit dans `/atelier:plan` §5 étape 4, citée ainsi par les autres skills
- Contexte : la spec situait la recette au §5 étape 3 ; la création d'un ADR est en fait l'étape 4 de ce paragraphe.
- Écarté : une section ou un fichier dédié, parce qu'il décalerait les renvois « §5 » existants.
- Conséquence : `review`, `new`, `sign`, `close`, `adr` et `templates/decisions.md` renvoient à « `/atelier:plan` §5 étape 4 ».

## 2026-12-11 (Claude) : le rejet d'un ADR réservé devient l'étape 5 de la recette
- Contexte : la spec liste quatre points, le quatrième (rejeter, jamais supprimer) est une règle plus qu'une étape.
- Écarté : le fondre dans l'étape 4 (rédaction), parce qu'il s'applique à un autre moment.
- Conséquence : la recette compte cinq étapes ; le contenu de la spec est inchangé.

## 2026-12-11 (Claude) : à la renumérotation, le commit `renumber` de `close` tient lieu de commit `ADR NNNN draft`
- Contexte : `close` applique les étapes 1 à 3 au nouveau fichier, puis garde son commit `renumber`.
- Écarté : un commit `ADR NNNN draft` en plus, parce qu'il doublerait le `renumber` sans rien apporter.
- Conséquence : la renumérotation fait un commit `propose ADR NNNN` (réservation) puis son `renumber`.

## 2026-12-11 (Claude) : le fetch de `/atelier:adr` ouvre le §3 « Contrôle de forme »
- Contexte : AC-5 demande un seul fetch avant le premier `--check`.
- Écarté : un fetch avant chaque `--check`, parce que la spec en veut un seul pour toute la commande.
- Conséquence : la consigne dit explicitement qu'aucune relance ni l'acceptation finale ne refait de fetch.

## 2026-12-11 (Claude) : le site cite « plusieurs remotes sans choix » parmi les cas sans fetch
- Contexte : la règle du remote rend `project.remote` à `null` dans ce cas, comme sans remote choisi.
- Écarté : s'en tenir à la liste de la spec, parce que ce cas en découle et que le lecteur le rencontre.
- Conséquence : `site/reference/limites.md` le nomme.

## 2026-12-13 : RD6, compléter `conception.md` et `commandes.md`, hors liste de fichiers de la spec
- Contexte : revue 1, ces deux pages décrivaient la création d'un ADR par `/atelier:plan` sans fetch ni réservation.
- Écarté : une suite au bilan, parce que deux fragments de phrase suffisent à rendre le site cohérent avec l'ADR 0047.
- Conséquence : deux fichiers du site touchés en plus de ceux du §4 de la spec.

## 2026-12-13 : RD5 reporté en suite du bilan
- Contexte : revue 1, le message de `close-check` conseille `atelier adr new` sans la recette.
- Écarté : corriger ici, parce qu'il faudrait amender la spec pour une ligne de code, sur un cas rare (collision déjà survenue) et détecté.
- Conséquence : une suite `Fn` au bilan.

## 2026-12-13 : relecture de l'ADR 0047, AD1 à AD5 retenus
- Contexte : relecture critique avant acceptation (`/atelier:adr 0047`).
- AD1 : coût porté à « un ou deux commits et pushs de plus par ADR ».
- AD2 : la récupération à l'acceptation se fait une fois, avant le premier contrôle du numéro (conforme à `/atelier:adr`) ; écarté : un second fetch avant l'acceptation finale, qui demanderait d'amender AC-5.
- AD3 : nouvelle règle : ni la récupération ni le push ne bloquent ; leur absence ou leur échec se signale.
- AD4 : raison de l'option « par `atelier adr new` » réécrite (l'ADR 0026 a écarté cette option, il ne l'interdit pas).
- AD5 : Contexte nuancé (« très probablement ») et Conséquence 1 bornée au cas où récupération et push ont lieu.
- Conséquence : l'ADR 0047 est retouché avant acceptation.

## 2026-12-13 : ADR 0047 acceptée par Claude
