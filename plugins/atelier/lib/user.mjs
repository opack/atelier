// The name of the person who decides (ADR 0065): the value of ATELIER_USER, never taken from git.

export const USER_NAME_VARIABLE = 'ATELIER_USER'

export const MISSING_USER_NAME = `Aucun nom n’est réglé pour la personne qui décide (${USER_NAME_VARIABLE}) : rien n’a été écrit. Lance /atelier:set-user, puis relance la commande.`

// `env.ATELIER_USER` of the text of the user's Claude settings; a text that is not JSON names nobody.
function settingsUserName(settingsText) {
  try {
    return JSON.parse(settingsText)?.env?.[USER_NAME_VARIABLE]
  } catch {
    return undefined
  }
}

// The trimmed name from the settings (their text, or null without a file), else from the variable, else
// null: an empty or blank value counts as absent.
export function chooseUserName(settingsText, variable) {
  const names = [settingsUserName(settingsText), variable].map((name) => (typeof name === 'string' ? name.trim() : ''))
  return names.find((name) => name !== '') ?? null
}
