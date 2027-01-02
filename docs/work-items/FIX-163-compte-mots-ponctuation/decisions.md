# Décisions : FIX-163 Le compte de mots des documents compte la ponctuation isolée

## 2027-01-02 : tranche unique en supervision `light`
- Contexte : le planner proposait `full`, défaut d'atelier faute de réglage du projet ; l'utilisateur a demandé pourquoi.
- Écarté : `full`, parce que le changement est réduit, sans zone critique et à résultats exacts.
- Conséquence : l'utilisateur garde les décisions de revue et la validation de la revue du chantier.

## 2027-01-02 (Claude) : seuils mesurés de nouveau, sans la ponctuation isolée
- Contexte : AC-4 ; mesure faite avec le `countWords` corrigé, sur le commit `fe03b95c491fc6da3814dee7c563a8bb59e754e4`. Commande : celle de `decisions.md` de FEAT-145, « seuils mesurés sur `main` », lancée telle quelle.
- Conséquence : aucun écart avec le tableau indicatif de la spec (§4).

| Document | Mesurés | Médiane | Moins 30 % | Seuil |
|---|---|---|---|---|
| `spec.md` | 102 | 1 715 | 1 200,5 | 1 200 |
| `plan.md` | 68 | 637,5 | 446,25 | 450 |
| `decisions.md` | 96 | 1 235,5 | 864,85 | 850 |
| `review.md` | 94 | 881,5 | 617,05 | 600 |
| `report.md` | 100 | 926,5 | 648,55 | 650 |
