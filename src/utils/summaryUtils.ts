import type { Detection } from '../types'

/**
 * Builds a privacy summary from what was actually detected: specific types
 * named, most sensitive first, ending with an outcome statement.
 */
export function buildPrivacySummary(
  detections: Detection[],
  residualRisk?: 'clean' | 'low' | 'medium' | 'high' | 'critical',
  stage: 'review' | 'export' = 'export',
): string {
  const enabled = detections.filter((d) => d.enabled)

  if (enabled.length === 0) {
    return "Bounds' detectors found no personal data. They do not read filled form fields, and pages without detections are exported unchanged, including annotations and attachments. Check the document yourself before sharing."
  }

  const types = new Set(enabled.map((d) => d.type))

  // ── Tier 1: special-category / high-sensitivity ──
  const hasHealth      = types.has('HEALTH_DATA')
  const hasSSN         = types.has('SSN')
  const hasPassport    = types.has('PASSPORT')
  const hasIBAN        = types.has('IBAN')
  const hasCreditCard  = types.has('CREDIT_CARD')
  const hasID          = types.has('ID_NUMBER')

  // ── Tier 2: personal identifiers ──
  const hasPerson  = types.has('PERSON')
  const hasDOB     = types.has('DATE_OF_BIRTH')
  const hasAddress = types.has('ADDRESS')

  // ── Tier 3: contact ──
  const hasEmail = types.has('EMAIL')
  const hasPhone = types.has('PHONE')

  // Build an ordered label list: most sensitive first
  const parts: string[] = []

  if (hasHealth)     parts.push('health information')
  if (hasSSN)        parts.push('government-issued identification numbers')
  if (hasPassport)   parts.push('passport numbers')
  if (hasIBAN)       parts.push('financial account and IBAN details')
  if (hasCreditCard && !hasIBAN) parts.push('payment card data')
  if (hasID && !hasSSN && !hasPassport) parts.push('national identification numbers')
  if (hasPerson)     parts.push('full names')
  if (hasDOB)        parts.push('dates of birth')
  if (hasAddress)    parts.push('home addresses')
  if (hasEmail && hasPhone) parts.push('contact details')
  else if (hasEmail) parts.push('email addresses')
  else if (hasPhone) parts.push('phone numbers')

  // Compose the lead sentence
  let lead: string
  if (parts.length === 0) {
    // Detected types outside the named tiers (for example a URL or a face).
    lead = 'This document contained other identifiers'
  } else if (parts.length === 1) {
    lead = `This document contained ${parts[0]}`
  } else if (parts.length === 2) {
    lead = `This document contained ${parts[0]} and ${parts[1]}`
  } else {
    lead = `This document contained ${parts[0]}, alongside ${parts.slice(1, -1).join(', ')} and ${parts[parts.length - 1]}`
  }

  const count = enabled.length
  const isClean = !residualRisk || residualRisk === 'clean' || residualRisk === 'low'

  // Before export nothing has been redacted yet, so the review screen only
  // says what is selected.
  const outcome = stage === 'review'
    ? `${count} item${count !== 1 ? 's' : ''} selected for redaction.`
    : isClean
      ? 'Bounds covered the selected items it could locate with solid boxes and flattened those pages to images. Items you did not select, and anything Bounds did not detect or locate, remain.'
      : `${count} item${count !== 1 ? 's' : ''} covered on redacted pages. Review any unselected detections before sharing.`

  return `${lead}. ${outcome}`
}
