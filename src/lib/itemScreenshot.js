/** URL для превью скриншота позиции заказа (с сервера или data URL из localStorage). */
export function getItemScreenshotSrc(item) {
  if (!item) return null
  if (item.screenshot_path) {
    const p = item.screenshot_path
    return p.startsWith('/') ? p : `/uploads/${p}`
  }
  if (item.screenshotDataUrl && String(item.screenshotDataUrl).startsWith('data:')) {
    return item.screenshotDataUrl
  }
  return null
}
