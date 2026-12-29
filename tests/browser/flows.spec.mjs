import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const api = readFileSync(new URL('../../docs/API.md', import.meta.url), 'utf8')
const [catalog, article] = [...api.matchAll(/```json\s+([^`]+)```/g)].map(m => JSON.parse(m[1]))

function encode(v) {
  if (v === null) return {nullValue:null}
  if (Array.isArray(v)) return {arrayValue:{values:v.map(encode)}}
  if (typeof v === 'object') return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,item]) => [k,encode(item)]))}}
  return typeof v === 'number' ? {integerValue:String(v)} : {[typeof v + 'Value']:v}
}

async function setup(page, docs) {
  const calls = []
  await page.route('https://firestore.googleapis.com/**', async route => {
    const {documents:[name]} = route.request().postDataJSON()
    const path = name.split('/documents/')[1]
    calls.push(path)
    const time = '2026-01-01T00:00:00Z'
    const doc = docs[path]
    if (!doc) {
      return route.fulfill({ status:403, json:{error:{code:403,status:'PERMISSION_DENIED',message:'Denied'}} })
    }
    const {fields} = encode(doc).mapValue
    await route.fulfill({ json:[{found:{name,fields,createTime:time,updateTime:time},readTime:time}] })
  })
  return calls
}

test('Список, поиск рубрики, закладки, история и тема', async ({page}) => {
  const calls = await setup(page, {'catalog/first':catalog})
  await page.goto('./')
  await page.getByRole('button',{name:'Список'}).click()
  await expect(page.locator('.list .plate')).toHaveCount(12)
  await page.getByRole('button',{name:'Светлая тема'}).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await expect(page.locator('.list .plate')).toHaveCount(12)
  await page.screenshot({path:'test-results/list.png'})
  await page.keyboard.press('/')
  const search = page.getByRole('searchbox')
  await expect(search).toBeFocused()
  await search.fill('екаи')
  await expect(page.locator('.plate')).toHaveCount(1)
  await page.locator('.plate').click()
  await expect(page.locator('.topics [aria-current]')).toHaveText('Ёкаи')
  await page.locator('.topics').getByRole('link',{name:'Все рубрики'}).click()
  await page.locator('.section-title .save').click()
  await page.getByRole('link',{name:'Избранное'}).click()
  await expect(page.locator('.row')).toHaveCount(1)
  await page.getByRole('button',{name:'Удалить из избранного'}).click()
  await expect(page.getByText('В избранном пока ничего нет')).toBeVisible()
  await page.getByRole('link',{name:'История'}).click()
  await expect(page.locator('.row')).toHaveCount(1)
  page.on('dialog', dialog => dialog.accept())
  await page.getByText('Очистить историю').click()
  await expect(page.getByText('История пуста')).toBeVisible()
  expect(calls.filter(path => path.startsWith('entries'))).toHaveLength(0)
})

test('Каталог, фильтрация, статьи, переводы и источники', async ({page}) => {
  const calls = await setup(page, {
    'catalog/first':{...catalog,next:'page2'},
    'catalog/page2':{...catalog,items:[{...catalog.items[0], type:'place',id:'gate',titles:{ru:'Врата'}}]},
    'entries/guardian':{...article,texts:{...article.texts,ru:{...article.texts.ru, body:'<b>Текст</b>'}},
      sources:[{...article.sources[0],url:'javascript:alert(1)'}]}
  })
  await page.goto('./')
  await page.getByText('Все статьи').click()
  await page.getByText('Загрузить ещё').click()
  await expect(page.locator('.row')).toHaveCount(2)
  await page.getByLabel('Сортировка').selectOption('alpha')
  await expect(page.locator('.row h3').first()).toHaveText('Врата')
  await page.getByLabel('Тип',{exact:true}).selectOption('being')
  await expect(page.locator('.row')).toHaveCount(1)
  await page.getByText('Страж',{exact:true}).click()
  await expect(page.getByRole('heading', {name:'Страж'})).toBeVisible()
  await expect(page.locator('.body')).toHaveText('<b>Текст</b>')
  await expect(page.locator('.sources a')).toHaveCount(0)
  await page.screenshot({path:'test-results/article.png'})
  await page.getByText('EN',{exact:true}).click()
  await expect(page.locator('h1')).toHaveText('Guardian')
  await page.locator('.evidence a').click()
  await expect(page).toHaveURL(/#source-1$/)
  await expect(page.locator('#source-1')).toContainText('Учебный пример А')
  expect(calls).toEqual(['catalog/first','catalog/page2','entries/guardian'])
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Guardian')
  await expect(page.locator('.claim')).toContainText('Количество крыльев')
  expect(calls.at(-1)).toBe('entries/guardian')
})

test('Узкий экран, фильтры, переход назад и повтор после отказа', async ({page}) => {
  const docs = {'catalog/first':catalog}
  await setup(page,docs)
  await page.setViewportSize({width:360,height:800})
  await page.goto('./')
  await page.locator('.plate').filter({hasText:'Существа и сущности'}).click()
  await page.screenshot({path:'test-results/section.png'})
  await page.locator('.row h3').click()
  await expect(page.getByRole('alert')).toBeVisible()
  docs['entries/guardian'] = article
  await page.getByText('Повторить').click()
  await expect(page.locator('article h1')).toHaveText('Страж')
  await page.goBack()
  await expect(page.locator('h1')).toHaveText('Существа и сущности')
  await page.getByRole('searchbox').fill('Guardian')
  await expect(page.locator('.row h3')).toHaveText('Страж')
  await page.getByRole('searchbox').fill('неизвестное слово')
  await expect(page.locator('.empty')).toContainText('Ничего не найдено')
  await page.getByRole('searchbox').press('Escape')
  await expect(page.locator('.plate')).toHaveCount(12)
})

test('Живое чтение Firestore в браузере', async ({page}) => {
  test.skip(!process.env.LIVE_FIRESTORE, 'Только при явном включении')
  const response = page.waitForResponse(r => r.url().startsWith('https://firestore.googleapis.com/') && r.request().method() === 'POST')
  await page.goto('./')
  expect((await response).status()).toBe(200)
  await page.getByText('Все статьи').click()
  await expect(page.locator('.entries .empty,.entries .row').first()).toBeVisible()
  await expect(page.locator('.problem')).toHaveCount(0)
})
