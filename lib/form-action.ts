/**
 * Next.js `<form action>` is typed as void. Flash-returning server actions are
 * still valid — do not wrap them in a new function, or the client cannot
 * serialize the action and Fiche / other save forms crash in production.
 */
export function asFormAction(
  action: (formData: FormData) => unknown | Promise<unknown>,
): (formData: FormData) => Promise<void> {
  return action as (formData: FormData) => Promise<void>;
}
