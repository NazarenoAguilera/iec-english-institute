/**
 * Cada cuenta tiene un número de versión de sesión. Las sesiones guardan el que
 * había cuando se abrieron: si el número de la cuenta cambia (por ejemplo, al
 * cambiar la contraseña), las sesiones abiertas dejan de valer. Una cuenta que ya
 * no existe tampoco tiene sesión válida.
 *
 * Las sesiones abiertas antes de existir este control no traen número: se
 * consideran de la versión 0, así nadie queda afuera al activarlo.
 */
export function sessionStillValid(tokenVersion: number | undefined, accountVersion: number | undefined): boolean {
  if (accountVersion === undefined) return false;
  return (tokenVersion ?? 0) === accountVersion;
}
