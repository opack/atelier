---
description: Compagnon seulement. Déclare un ou plusieurs chantiers clos livrés chez le client (delivered_at), sans chercher de preuve, puis commite et pousse leurs specs dans le compagnon. À utiliser aussi quand l'utilisateur affirme qu'un chantier est livré ou fusionné chez le client (« ça y est, FEAT-12 est livré ») : la skill lui propose alors de l'enregistrer. Pas pour une question, une hypothèse ou une demande de livrer.
argument-hint: "<ID>…"
---

# Déclarer des chantiers livrés

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Arguments reçus : `$ARGUMENTS`

La déclaration fait foi sans que rien la vérifie, et aucune commande ne l'annule : elle ne porte que sur les chantiers que l'utilisateur désigne. Rien n'est écrit chez le client.

1. **Si l'utilisateur n'a pas tapé la commande lui-même** (tu l'invoques d'après une phrase), n'écris rien sans son oui. Lis la clé `delivered_at` dans l'en-tête de la spec (`atelier path <ID>` en donne le dossier) : si elle est remplie, dis que la livraison est déjà enregistrée et arrête-toi. Sinon, propose en une ligne de l'enregistrer et arrête-toi ; ne passe à l'étape 3 que sur un oui explicite à cette question.
2. Sans identifiant dans les arguments, demande lesquels.
3. Lance une seule fois `atelier record-delivery <ID>…` avec tous les identifiants, chacun une seule fois. En cas de refus (code non nul), rien n'est écrit : relaie le message tel quel et arrête-toi.
4. La commande affiche le chemin de chaque spec écrite, une ligne par identifiant, dans leur ordre. Pour chaque chantier, lance :

   ```
   atelier commit-docs <ID> 'record delivery' "<chemin de sa spec>"
   ```

   Elle commite et pousse le compagnon. Relaie ses avertissements et ses erreurs (push refusé : le commit reste local) ; une erreur sur un chantier n'arrête pas les autres. Pour une spec écrite mais pas commitée, donne la commande à relancer : `record-delivery` refuserait désormais ce chantier.
5. Dis quels chantiers sont enregistrés comme livrés. N'ajoute rien d'autre.
