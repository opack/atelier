// The name of the person who decides (ADR 0065): the value of ATELIER_USER, never taken from git.

export const USER_NAME_VARIABLE = 'ATELIER_USER'

export const MISSING_USER_NAME = `Aucun nom n’est réglé pour la personne qui décide (${USER_NAME_VARIABLE}) : rien n’a été écrit. Lance /atelier:set-user, puis relance la commande.`

// The name `atelier set-user` records, trimmed, or the reason to refuse its arguments. A name of several words
// is never cut: it comes as one argument.
export function nameToSet(argumentList) {
  if (argumentList.length > 1) {
    return { refusal: 'Un seul nom est attendu : rien n’a été écrit. Un nom en plusieurs mots se met entre guillemets : atelier set-user "Prénom Nom".' }
  }
  const name = argumentList[0]?.trim()
  if (!name) return { refusal: 'Nom manquant ou vide : rien n’a été écrit. Relance avec le nom : atelier set-user <nom>.' }
  // An option such as --help, tried to discover the command, would otherwise become the name that signs.
  if (name.startsWith('-')) {
    return { refusal: 'Un nom ne peut pas commencer par un tiret (la commande n’a aucune option) : rien n’a été écrit. Usage : atelier set-user <nom>.' }
  }
  return { name }
}

// The text of the user's settings (null without a file) with `env.ATELIER_USER` set to `name`, the rest kept;
// null when the text is not JSON, so that it is never overwritten.
export function settingsWithUserName(settingsText, name) {
  let settings
  try {
    settings = JSON.parse(settingsText ?? '{}')
  } catch {
    return null
  }
  return `${JSON.stringify({ ...settings, env: { ...settings.env, [USER_NAME_VARIABLE]: name } }, null, 2)}\n`
}

// The settings are not quoted, nor the message of the JSON parser, which quotes them: they may hold secrets.
export function invalidSettingsMessage(path) {
  return `Le fichier de réglages ${path} n’est pas un JSON valide : il n’a pas été modifié. Corrige-le, puis relance la commande.`
}

// What `atelier set-user` prints. In a cloud session, the settings are lost with the container: the line to add
// to the variables of the cloud environment is printed on its own.
export function userNameSetMessage(name, path, { cloud }) {
  const lines = [`Nom réglé : ${name} (env.${USER_NAME_VARIABLE} dans ${path}).`]
  if (cloud) {
    lines.push('Session cloud : ce réglage disparaît avec le conteneur. Pour le garder, ajoute cette ligne aux variables de l’environnement cloud :', `${USER_NAME_VARIABLE}=${name}`)
  }
  return lines.join('\n')
}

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
