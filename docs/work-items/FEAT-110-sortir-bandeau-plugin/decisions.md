# Décisions : FEAT-110 Sortir le bandeau d'état du plugin principal

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-10 : le bandeau sort du plugin principal, dans un plugin à part de la même marketplace
- Contexte : le mod du bandeau fait couper tout le plugin dans les fils de Projet ; choix de l'utilisateur de faire le vrai correctif en plus du retrait de la clé par le script cloud.
- Écarté : la Remote Control (l'utilisateur ne veut pas faire tourner son poste) ; le retrait de la clé à l'installation comme seule solution (bricolage hors dépôt).
- Conséquence : deux plugins, `atelier` et `atelier-band`.
- Portée : projet, ADR 0038
