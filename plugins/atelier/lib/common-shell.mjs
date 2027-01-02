// Arguments of the commands shown to the user, as a shell reads them. Pure functions, without any import.

// `argument` as written in a command the user copies into a shell: bare when the shell takes it as is, else
// between apostrophes (`l'x` gives `'l'\''x'`).
export function shellArgument(argument) {
  return /^[\p{L}\p{M}\p{N}_./+:@-]+$/u.test(argument) ? argument : `'${argument.replaceAll("'", "'\\''")}'`
}
