/**
 * Rasterises public/icons/icon.svg to the PNG sizes the manifest and iOS need.
 * Run: node scripts/render-icons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8')
const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const page = await browser.newPage()

for (const [name, size] of targets) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>html,body{margin:0;padding:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  )
  const buf = await page.screenshot({ omitBackground: true })
  writeFileSync(new URL(`../public/icons/${name}`, import.meta.url), buf)
  console.log(`${name} @ ${size}px`)
}

await browser.close()
