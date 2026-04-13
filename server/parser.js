import * as cheerio from 'cheerio'

const FETCH_TIMEOUT = 8000

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
}

/**
 * Загружает HTML и пытается извлечь название, цену и изображение товара.
 * Стратегия: JSON-LD → Open Graph meta → <title>.
 */
export async function parseProductPage(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT)

  let html
  try {
    const resp = await fetch(url, {
      headers: HEADERS,
      signal: controller.signal,
      redirect: 'follow',
    })
    html = await resp.text()
  } finally {
    clearTimeout(timer)
  }

  const $ = cheerio.load(html)

  // --- JSON-LD ---
  const jsonLd = extractJsonLd($)
  if (jsonLd) {
    return {
      title: jsonLd.title || extractMetaTitle($),
      price: jsonLd.price,
      currency: jsonLd.currency,
      image: jsonLd.image || extractMetaImage($),
      source: 'jsonld',
    }
  }

  // --- Open Graph / meta ---
  const metaTitle = extractMetaTitle($)
  const metaPrice = extractMetaPrice($)
  const metaImage = extractMetaImage($)

  return {
    title: metaTitle,
    price: metaPrice.price,
    currency: metaPrice.currency,
    image: metaImage,
    source: metaTitle || metaPrice.price ? 'meta' : 'none',
  }
}

// ---- helpers ----

function extractJsonLd($) {
  const scripts = $('script[type="application/ld+json"]')
  for (let i = 0; i < scripts.length; i++) {
    try {
      const raw = $(scripts[i]).html()
      if (!raw) continue
      const data = JSON.parse(raw)
      const products = flattenJsonLd(data).filter(
        (item) => item['@type'] === 'Product'
      )
      for (const product of products) {
        const offer = Array.isArray(product.offers)
          ? product.offers[0]
          : product.offers
        const price = offer?.price ?? offer?.lowPrice ?? null
        return {
          title: product.name || null,
          price: price != null ? parseFloat(price) : null,
          currency: offer?.priceCurrency || null,
          image: firstString(product.image) || null,
        }
      }
    } catch {
      // невалидный JSON — пропускаем
    }
  }
  return null
}

function flattenJsonLd(data) {
  if (Array.isArray(data)) return data.flatMap(flattenJsonLd)
  if (data && typeof data === 'object') {
    if (data['@graph']) return flattenJsonLd(data['@graph'])
    return [data]
  }
  return []
}

function extractMetaTitle($) {
  return (
    $('meta[property="og:title"]').attr('content') ||
    $('meta[name="twitter:title"]').attr('content') ||
    $('title').first().text().trim() ||
    null
  )
}

function extractMetaPrice($) {
  const amount =
    $('meta[property="product:price:amount"]').attr('content') ||
    $('meta[property="og:price:amount"]').attr('content') ||
    null
  const currency =
    $('meta[property="product:price:currency"]').attr('content') ||
    $('meta[property="og:price:currency"]').attr('content') ||
    null
  return {
    price: amount != null ? parseFloat(amount) : null,
    currency,
  }
}

function extractMetaImage($) {
  return (
    $('meta[property="og:image"]').attr('content') ||
    $('meta[name="twitter:image"]').attr('content') ||
    null
  )
}

function firstString(val) {
  if (typeof val === 'string') return val
  if (Array.isArray(val)) return val.find((v) => typeof v === 'string') || null
  if (val && typeof val === 'object' && val.url) return val.url
  return null
}
