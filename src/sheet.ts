/** Focuses the dialog itself, so its first button doesn't open with a focus ring. Tab still reaches it. */
export function openSheet(sheet: HTMLDialogElement | null) {
  sheet?.showModal()
  sheet?.focus()
}
