import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for(const [width,height,reducedMotion] of [[1366,768,'no-preference'],[400,751,'no-preference'],[360,740,'reduce'],[1280,800,'reduce']]){
  test(width+'px '+reducedMotion,async({page})=>{
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion})
    await page.goto('/')
    await page.keyboard.press('Tab')
    await expect(page.locator('.skip')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('main')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('.view-work')).toBeFocused()
    await page.keyboard.press('Enter')
    const preview=page.locator('#stemy .project-preview')
    await expect(preview).toBeInViewport({ratio:.95})
    const bounds=await preview.boundingBox()
    expect(bounds.y).toBeGreaterThanOrEqual((await page.locator('nav').boundingBox()).height-1)
    await preview.click()
    await expect(page.locator('dialog a')).toHaveAttribute('href',/^https:/)
    await page.keyboard.press('Escape')
    await expect(preview).toBeFocused()
    await page.goto('/#top')
    if(width<941)await page.locator('.menu-toggle').click()
    await page.locator('nav [href="#work"]').press('Enter')
    await expect(page).toHaveURL(/#work$/)
    await page.keyboard.press('Tab')
    await expect(page.locator('#work :is(button,a):focus')).toHaveCount(1)
    await page.locator('.open-album').click()
    await expect(preview).toBeInViewport({ratio:.95})
    expect(errors).toEqual([])
    if(width===1280){
      const {violations}=await new AxeBuilder({page}).include('#stemy').withTags(['wcag2a','wcag2aa']).analyze()
      expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
    }
  })
}

test('Direct links and deferred artwork',async({page})=>{
  await page.setViewportSize({width:400,height:751})
  await page.goto('/#stemy')
  await expect(page.locator('#stemy .project-preview')).toBeInViewport({ratio:.95})
  await expect(page.locator('#stemy')).toHaveJSProperty('inert',false)
  await expect(page.locator('.page-cue')).toBeVisible()
  await page.locator('#stemy .project-preview').click()
  await expect(page.locator('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#work')).toHaveClass(/nearby/)
  await page.goto('/#contact')
  await expect(page.locator('.contact-art .depth-front image')).toHaveAttribute('href',/astra/)
  await expect(page.locator('footer a[href^="mailto:"]')).toBeInViewport()
})

test('Hero keeps later artwork off the initial network path',async({page})=>{
  const paths=[]
  page.on('request',req=>paths.push(new URL(req.url()).pathname))
  await page.setViewportSize({width:400,height:751})
  await page.goto('/')
  await expect.poll(()=>page.locator('.garden img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0)
  expect(paths.filter(path=>/iris-binding|iris-city|iris-hall|astra-v3|temple-/.test(path))).toEqual([])
  await page.locator('.skip-intro').click()
  await expect(page.locator('#about h2')).toBeFocused()
})

test('Short desktop hero, Journey and complete Process steps',async({page})=>{
  await page.setViewportSize({width:1024,height:558})
  await page.goto('/')
  await page.waitForFunction(()=>document.body.classList.contains('moving'))
  const flower=await page.locator('.garden').boundingBox()
  expect(flower.x+flower.width).toBeLessThan(1024)
  expect(flower.y+flower.height).toBeLessThan(558)
  const rows=await page.locator('.hero-actions a').evaluateAll(links=>links.map(a=>a.offsetTop))
  expect(new Set(rows).size).toBe(1)
  const seek=(id,t)=>page.evaluate(([id,t])=>{
    const el=document.getElementById(id)
    scrollBy(0,el.getBoundingClientRect().top+t*(el.offsetHeight-innerHeight))
  },[id,t])
  await seek('journey',.35)
  await expect(page.locator('.sakura.ready canvas')).toBeVisible()
  await expect(page.locator('.memories li:visible')).toHaveCount(1)
  await expect(page.locator('.memories li:visible h3')).toHaveText('Freedom Cup')
  await seek('journey',.96)
  await expect(page.locator('.memories li:visible h3')).toHaveText('Tim STEMY')
  await seek('journey',.02)
  await expect(page.locator('.memories li:visible h3')).toHaveText('Jakarta')
  for(const [t,layer] of [[.16,'pencil'],[.34,'draft'],[.51,'finished'],[.69,'snippet'],[.94,'finished'],[.21,'pencil']]){
    await seek('process',t)
    await expect(page.locator('.layers .'+layer)).toBeVisible()
    await expect(page.locator('.steps li:visible')).toHaveCount(1)
    await expect(page.locator('.steps li:visible')).toHaveCSS('opacity','1')
    await expect(page.locator('.layers > :visible:not(.pigments)')).toHaveCount(1)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('.steps li:visible')).toHaveCount(5)
})
