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
  it('does not call a document clean or safe when nothing was detected', () => {
    const s = buildPrivacySummary([])
    expect(s).toBe('Bounds found no personal data with its detectors. Check the document yourself before sharing.')
    expect(s).not.toMatch(/clean|safe to share/i)
  })

  it('states what export does and what remains, without claiming permanence', () => {
    const s = buildPrivacySummary([det('EMAIL'), det('PHONE')])
    expect(s).toContain('2 selected items are flattened into images on the redacted pages.')
    expect(s).toContain('Items you did not select, and anything Bounds did not detect, remain.')
    expect(s).not.toMatch(/permanently|destroyed|recovered|\.key file/i)
  })

  it('uses the singular for one selected item', () => {
    expect(buildPrivacySummary([det('EMAIL')])).toContain('1 selected item is flattened into images')
  })

  it('says only "selected for redaction" on the review screen, before export', () => {
    const s = buildPrivacySummary([det('EMAIL'), det('PHONE')], undefined, 'review')
    expect(s).toContain('2 items selected for redaction.')
    expect(s).not.toMatch(/permanently|flattened|redacted\./i)
  })
})
