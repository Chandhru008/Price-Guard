const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

/**
 * Search Croma for a product using Puppeteer Stealth
 * @param {string} query 
 * @returns {Promise<Array>}
 */
async function searchCroma(query) {
  let browser = null;
  try {
    const searchUrl = `https://www.croma.com/searchB?q=${encodeURIComponent(query)}`;
    
    // Launch headless browser
    browser = await puppeteer.launch({ 
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled']
    });

    const page = await browser.newPage();
    
    // Set realistic viewport
    await page.setViewport({ width: 1280, height: 800 });

    // Navigate and wait for network to be idle
    await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 20000 });

    // Wait for product grid to render
    await page.waitForSelector('.product-item', { timeout: 10000 }).catch(() => {});

    // Scrape data from the page context
    const products = await page.evaluate(() => {
      const items = [];
      const cards = document.querySelectorAll('.product-item, .plp-prod-obj, .search-product-grid div[data-testid="product-card"]');
      
      let count = 0;
      for (const card of cards) {
        if (count >= 5) break;

        const titleEl = card.querySelector('h3.product-title, a[pid] h3');
        const title = titleEl ? titleEl.innerText.trim() : null;
        if (!title) continue;

        const linkEl = card.querySelector('a');
        let href = linkEl ? linkEl.getAttribute('href') : '';
        const url = href.startsWith('http') ? href : `https://www.croma.com${href}`;

        const priceEl = card.querySelector('.amount, span.amount');
        let currentPrice = null;
        if (priceEl) {
           const priceText = priceEl.innerText.replace(/[₹,\s]/g, '');
           currentPrice = parseInt(priceText);
        }

        const originalPriceEl = card.querySelector('.old-price .amount');
        let originalPrice = currentPrice;
        if (originalPriceEl) {
           const origText = originalPriceEl.innerText.replace(/[₹,\s]/g, '');
           originalPrice = parseInt(origText) || currentPrice;
        }

        const imgEl = card.querySelector('img[src]');
        const image = imgEl ? imgEl.getAttribute('src') : '';

        if (currentPrice) {
          items.push({
            platform: 'Croma',
            platformSlug: 'croma',
            title: title.substring(0, 200),
            url: url,
            currentPrice,
            originalPrice,
            discount: originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0,
            image,
            rating: null,
            ratingCount: null,
            delivery: 'Standard Delivery',
            seller: 'Croma',
            availability: 'in-stock',
          });
          count++;
        }
      }
      return items;
    });

    await browser.close();
    return products || [];

  } catch (error) {
    console.error('Croma scrape error (Puppeteer):', error.message);
    if (browser) await browser.close();
    return [];
  }
}

module.exports = { searchCroma };
