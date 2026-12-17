import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

for (const [variant, verdicts, camera] of [
  ['normal', ['Pass', 'Pass', 'Pass'], 'Pass'],
  ['persistent', ['Fail', 'Fail', 'Fail'], 'Pass'],
  ['truncated', ['Pass', 'Unknown', 'Unknown'], 'Unknown'],
  ['plain', ['Pass', 'Pass', 'Pass'], 'Unknown'],
] as const) {
  test(`compares manual and imported rules on the offline Tide Court ${variant} archive`, async ({ page }) => {
    const folder = resolve(process.env.TIDE_ARCHIVES ?? '../docs/validation/tide-dusk', `${process.env.TIDE_LAYOUT ?? 'desktop'}-${variant}`)
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Validation', exact: true })).toBeVisible()
    await page.context().setOffline(true)
    await page.getByLabel('Open recording').setInputFiles(readdirSync(folder).filter(name => /\.(json|jpg)$/.test(name)).map(name => resolve(folder, name)))
    await expect(page.getByText('Local archive opened')).toBeVisible()
    const validation = page.getByRole('region', { name: 'Return validation' })
    await validation.getByRole('button', { name: 'Validation', exact: true }).click()
    await validation.getByLabel('Section', { exact: true }).fill('Dusk')
    await validation.getByLabel('Direction revision', { exact: true }).fill('tide-court-v2')
    await validation.getByLabel('Control', { exact: true }).fill('Arrange a visit')
    await validation.getByLabel('Visible at or above (CSS px)').fill('5800')
    await validation.getByRole('button', { name: 'Apply rule' }).click()
    const outcomes = validation.locator('tbody tr td:last-child')
    await expect(outcomes).toHaveText([...verdicts])
    await expect(validation.getByText(`Dusk camera lock · ${camera}`, { exact: true })).toBeVisible()

    await validation.getByLabel('Acceptance checklist').setInputFiles(resolve('../docs/examples/tide-court/dusk-checklist.json'))
    await expect(validation.getByText('Imported checklist', { exact: true })).toBeVisible()
    await expect(outcomes).toHaveText([...verdicts])

    const light = variant === 'plain' ? 'Unknown' : variant === 'persistent' ? 'Fail' : 'Pass'
    await expect(validation.getByText(`Measured light at the return landing · ${light}`, { exact: true })).toBeVisible()

    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export offline report' }).click()
    const html = readFileSync((await (await pending).path())!, 'utf8')
    const report = await page.context().newPage()
    await report.setContent(html)
    const result = report.getByRole('table').filter({ hasText: 'Verdict' })
    await expect(result.locator('tbody tr td:last-child')).toHaveText(verdicts.map(v => v.toLowerCase()))
    await expect(report.getByText(`Dusk camera lock · ${camera}`, { exact: true })).toBeVisible()
    await expect(report.locator('p').filter({ hasText: 'Imported checklist' })).toContainText('tide-court-v2')
  })
}

for (const missing of ['world', 'projection', 'sample', 'scroll and pose', 'sparse crossing', 'excursion', 'duplicate target', 'wrong route', 'wrong range', 'changed light during the return hold'] as const) {
  test(`validates Tide Court evidence with ${missing}`, async ({ page }) => {
    const folder = resolve('../docs/validation/tide-dusk/desktop-normal')
    const manifest = JSON.parse(readFileSync(resolve(folder, 'recording.json'), 'utf8'))
    const run = manifest.runs[0]
    const poses = run.poses
    const index = poses.findIndex((pose: { progress: number }) => pose.progress > 90 && pose.progress < 95)
    expect(index).toBeGreaterThan(0)
    if (missing === 'sample' || missing === 'scroll and pose') {
      poses.splice(index, 1)
      if (missing === 'scroll and pose') run.scroll.splice(index, 1)
    } else if (missing === 'sparse crossing') {
      run.scroll = run.scroll.filter((sample: { ms: number }, index: number) =>
        index === 0 || run.travel.some((leg: { observedMs: number }) => sample.ms === leg.observedMs))
      run.poses = run.scroll.map((sample: { px: number, ms: number }) => poses.find(
        (pose: { progress: number, ms: number }) => pose.ms >= sample.ms && pose.progress === 32 + sample.px / 100))
    } else if (missing === 'excursion') {
      const ms = run.frames.find((frame: { id: string }) => frame.id === 'return-1000').window[1] + 100
      run.scroll.push({ ms, px: 5300 }, { ms: ms + 100, px: 5000 })
    } else if (missing === 'duplicate target') {
      const frame = run.frames.find((frame: { id: string }) => frame.id === 'return-1000')
      run.frames.push({ ...frame, id: 'return-copy' })
    } else if (missing === 'wrong route') {
      run.travel[1].toPx = run.travel[2].fromPx = 5400
      const turn = run.frames.find((frame: { id: string }) => frame.id === 'turn-0')
      Object.assign(turn, { nativePx: 5400, endPx: 5400, invitation: false })
    } else if (missing === 'wrong range') {
      run.nativeRangePx = 7000
    } else if (missing === 'changed light during the return hold') {
      const ms = run.frames.find((frame: { id: string }) => frame.id === 'return-1000').window[0]
      poses.push({ ...poses.at(-1), ms, lampIntensity: 4 })
    } else delete poses[index][missing]
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Validation', exact: true })).toBeVisible()
    await page.context().setOffline(true)
    await page.getByLabel('Open recording').setInputFiles([
      { name: 'recording.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(manifest)) },
      ...readdirSync(folder).filter(name => name.endsWith('.jpg')).map(name => ({
        name, mimeType: 'image/jpeg', buffer: readFileSync(resolve(folder, name)),
      })),
    ])
    await expect(page.getByText('Local archive opened')).toBeVisible()
    const validation = page.getByRole('region', { name: 'Return validation' })
    await validation.getByRole('button', { name: 'Validation', exact: true }).click()
    await validation.getByLabel('Acceptance checklist').setInputFiles(resolve('../docs/examples/tide-court/dusk-checklist.json'))
    const expectedCamera = missing === 'changed light during the return hold' ? 'Pass' : 'Unknown'
    await expect(validation.getByText(`Dusk camera lock · ${expectedCamera}`, { exact: true })).toBeVisible()
    if (missing === 'changed light during the return hold') {
      await expect(validation.getByText('Measured light at the return landing · Pass', { exact: true })).toBeVisible()
      await expect(validation.getByText('Measured light during holds · Fail', { exact: true })).toBeVisible()
      await expect(validation.getByText(/Return hold.*lamp 4/)).toBeVisible()
      const pending = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Export offline report' }).click()
      const report = await page.context().newPage()
      await report.setContent(readFileSync((await (await pending).path())!, 'utf8'))
      await expect(report.getByText('Measured light at the return landing · Pass', { exact: true })).toBeVisible()
      await expect(report.getByText('Measured light during holds · Fail', { exact: true })).toBeVisible()
      await expect(report.getByText(/Return hold.*lamp 4/)).toBeVisible()
    }
    const mismatched = missing === 'wrong route' || missing === 'wrong range'
    if (mismatched) await expect(validation.getByText('Measured light at the return landing · Unknown')).toBeVisible()
    await expect(validation.locator('tbody tr td:last-child')).toHaveText(mismatched
      ? ['Unknown', 'Unknown', 'Unknown']
      : missing === 'excursion' ? ['Pass', 'Pass', 'Unknown']
      : missing === 'duplicate target' ? ['Pass', 'Unknown', 'Pass'] : ['Pass', 'Pass', 'Pass'])
  })
}

test('offers return validation for the selected run and clears its review on a run switch', async ({ page }) => {
  const folder = resolve('../docs/validation/tide-dusk/desktop-normal')
  const manifest = JSON.parse(readFileSync(resolve(folder, 'recording.json'), 'utf8'))
  const tide = manifest.runs[0]
  manifest.runs.push({
    ...tide, id: 'alternate', title: 'Alternate run', revision: 'alternate',
    clock: { ...tide.clock, id: 'alternate' },
    frames: [{ ...tide.frames[0], id: 'alternate-frame' }],
  })
  await page.goto('/')
  await page.getByLabel('Open recording').setInputFiles([
    { name: 'recording.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(manifest)) },
    ...readdirSync(folder).filter(name => name.endsWith('.jpg')).map(name => ({
      name, mimeType: 'image/jpeg', buffer: readFileSync(resolve(folder, name)),
    })),
  ])
  await expect(page.getByText('Local archive opened')).toBeVisible()
  const checkLink = page.getByRole('link', { name: 'Check a return' })
  const validation = page.getByRole('region', { name: 'Return validation' })
  await checkLink.click()
  await validation.getByRole('button', { name: 'Validation', exact: true }).click()
  await validation.getByLabel('Acceptance checklist').setInputFiles(resolve('../docs/examples/tide-court/dusk-checklist.json'))
  await expect(validation.getByText('Imported checklist', { exact: true })).toBeVisible()
  const select = page.getByRole('combobox', { name: 'Run', exact: true })
  await select.selectOption('alternate')
  await expect(checkLink).toHaveCount(0)
  await expect(validation).toHaveCount(0)
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export offline report' }).click()
  const html = readFileSync((await (await pending).path())!, 'utf8')
  expect(html).toContain('No active return validation review was exported.')
  await select.selectOption(tide.id)
  await expect(checkLink).toBeVisible()
  await expect(validation.getByText('Imported checklist', { exact: true })).toHaveCount(0)
})
