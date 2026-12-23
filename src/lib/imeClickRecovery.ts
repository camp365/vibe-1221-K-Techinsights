export function isStartButtonHit(hit: Element | null, button: Element | null) {
  if (!hit || !button) return false
  return hit === button || button.contains(hit)
}

export function shouldRecoverImeSubmit(opts: {
  alreadySubmitted: boolean
  pointerModality: boolean
  hitStartButton: boolean
}) {
  return !opts.alreadySubmitted && opts.pointerModality && opts.hitStartButton
}
