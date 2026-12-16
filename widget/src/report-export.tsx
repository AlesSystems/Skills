import { useState } from 'react'
import type { OpenArchive, OpenRecording } from './local'
import type { AcceptedAstraResponse } from './astra-response'
import { renderReport } from './report'
import type { ValidationReview } from './return-validation'

export function ReportExport({ open, review, response }: {
  open: OpenRecording | OpenArchive
  review?: ValidationReview
  response?: AcceptedAstraResponse
}) {
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setExporting(true)
    setError('')
    try {
      const html = await renderReport(open, review, response)
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
      const download = document.createElement('a')
      download.href = url
      download.download = `${open.recording.id}-report.html`
      download.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not export the report.')
    } finally {
      setExporting(false)
    }
  }

  return <div className="report-action">
    <small id="full-report">Includes original unmasked images and recording details.</small>
    <button type="button" aria-describedby="full-report" className="secondary" disabled={exporting} onClick={() => void save()}>
      {exporting ? 'Exporting report…' : 'Export offline report'}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>
}
