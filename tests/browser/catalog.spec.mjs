import {test, expect} from '@playwright/test'

test('Сетка разделов и пустая база', async ({page}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('https://firestore.googleapis.com/**', async route => {
    const {documents:[name]} = route.request().postDataJSON()
    const time = '2026-01-01T00:00:00Z'
    const fields = {format:{integerValue:'1'},published:{booleanValue:true},items:{arrayValue:{}},next:{nullValue:null}}
    await route.fulfill({ json:[{found:{name,fields,createTime:time,updateTime:time},readTime:time}] })
  })
  for (const width of [1440,390,768,1024,320]) {
    await page.setViewportSize({width,height:920})
    await page.goto('./')
    await expect(page.locator('.plate')).toHaveCount(12)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({path:'test-results/grid-'+width+'.png'})
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
  expect(errors).toEqual([])
})
