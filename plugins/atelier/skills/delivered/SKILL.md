---
description: Compagnon seulement. Déclare un ou plusieurs chantiers clos livrés chez le client (delivered_at), sans chercher de preuve, puis commite et pousse leurs specs dans le compagnon.
argument-hint: "<ID>…"
disable-model-invocation: true
---

# Déclarer des chantiers livrés

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Arguments reçus : `$ARGUMENTS`

La déclaration fait foi sans que rien la vérifie, et aucune commande ne l'annule : elle ne porte que sur les chantiers que l'utilisateur désigne. Rien n'est écrit chez le client.

1. Sans identifiant dans les arguments, demande lesquels.
2. Lance une seule fois `atelier record-delivery <ID>…` avec tous les identifiants, chacun une seule fois. En cas de refus (code non nul), rien n'est écrit : relaie le message tel quel et arrête-toi.
3. La commande affiche le chemin de chaque spec écrite, une ligne par identifiant, dans leur ordre. Pour chaque chantier, lance :

   ```
   atelier commit-docs <ID> 'record delivery' "<chemin de sa spec>"
   ```

   Elle commite et pousse le compagnon. Relaie ses avertissements et ses erreurs (push refusé : le commit reste local) ; une erreur sur un chantier n'arrête pas les autres. Pour une spec écrite mais pas commitée, donne la commande à relancer : `record-delivery` refuserait désormais ce chantier.
4. Dis quels chantiers sont enregistrés comme livrés. N'ajoute rien d'autre.
