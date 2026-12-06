import { describe, it, expect } from 'vitest'
import { buildPrivacySummary } from '../utils/summaryUtils'
import type { Detection, PiiType } from '../types'

function det(type: PiiType, enabled = true): Detection {
  return {
    id: Math.random().toString(),
    type,
    text: 'x',
    token: `[${type}_001]`,
    pageIndex: 0,
    boundingBox: { x: 0, y: 0, width: 10, height: 10 },
    confidence: 0.9,
    source: 'REGEX',
    enabled,
  }
}

describe('buildPrivacySummary wording', () => {
  it('does not call a document clean or safe when nothing was detected, and names what is not read', () => {
    const s = buildPrivacySummary([])
    expect(s).toBe("Bounds' detectors found no personal data. They do not read filled form fields, and pages without detections are exported unchanged, including annotations and attachments. Check the document yourself before sharing.")
    expect(s).not.toMatch(/clean|safe to share/i)
  })

  it('states what export covers and what remains, without claiming permanence', () => {
    const s = buildPrivacySummary([det('EMAIL'), det('PHONE')])
    expect(s).toContain('Bounds covered the selected items it could locate with solid boxes and flattened those pages to images.')
    expect(s).toContain('Items you did not select, and anything Bounds did not detect or locate, remain.')
    expect(s).not.toMatch(/permanently|destroyed|recovered|\.key file/i)
  })

  it('says only "selected for redaction" on the review screen, before export', () => {
    const s = buildPrivacySummary([det('EMAIL'), det('PHONE')], undefined, 'review')
    expect(s).toContain('2 items selected for redaction.')
    expect(s).not.toMatch(/permanently|flattened|redacted\./i)
  })

  it('does not cite a legal article for health data', () => {
    const s = buildPrivacySummary([det('HEALTH_DATA')])
    expect(s).toContain('health information')
    expect(s).not.toMatch(/GDPR|Art\./)
  })

  it('has a lead sentence when only types outside the named tiers were selected', () => {
    const s = buildPrivacySummary([det('URL')])
    expect(s.startsWith('This document contained other identifiers. ')).toBe(true)
    expect(s).not.toContain('undefined')
  })

  it('does not say "redacted" for the outcome when residual risk is above low', () => {
    const s = buildPrivacySummary([det('EMAIL'), det('PHONE')], 'high')
    expect(s).toContain('2 items covered on redacted pages. Review any unselected detections before sharing.')
  })
})
