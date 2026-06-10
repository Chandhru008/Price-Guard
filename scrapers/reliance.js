const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

/**
 * Search Reliance Digital for a product using Puppeteer
 * @param {string} query 
 * @returns {Promise<Array>}
 */
async function searchRelianceDigital(query) {
  let browser = null;
  try {
    const searchUrl = `https://www.reliancedigital.in/search?q=${encodeURIComponent(query)}`;
    
    // Launch headless browser
    browser = await puppeteer.launch({ 
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    
    // Set realistic viewport
    await page.setViewport({ width: 1280, height: 800 });

    // Navigate and wait for JS to build the DOM
    await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 20000 });

    // Wait for the product list to appear
    await page.waitForSelector('.sp__product', { timeout: 10000 }).catch(() => {});

    // Scrape data from the page context
    const products = await page.evaluate(() => {
      const items = [];
      const cards = document.querySelectorAll('.sp__product, .pl__container .product-card');
      
      let count = 0;
      for (const card of cards) {
        if (count >= 5) break;

        const titleEl = card.querySelector('.sp__name, .product-title');
        const title = titleEl ? titleEl.innerText.trim() : null;
        if (!title) continue;

        const linkEl = card.querySelector('a');
        let href = linkEl ? linkEl.getAttribute('href') : '';
        const url = href.startsWith('http') ? href : `https://www.reliancedigital.in${href}`;

        // Reliance might use multiple span classes for price, usually TextWeb__Text
        const priceEl = card.querySelector('.TextWeb__Text-sc-1cyx778-0.gimCrs, span[class*="price"], span[class*="gimCrs"]');
        let currentPrice = null;
        if (priceEl) {
           const priceText = priceEl.innerText.replace(/[₹,\s]/g, '');
           currentPrice = parseInt(priceText.split('.')[0]); // Sometimes price has .00
        }

        // Try extracting price from any text block that has Rs icon if the primary fails
        if (!currentPrice) {
          const allText = card.innerText;
          const match = allText.match(/₹\s*([\d,]+)/);
          if (match) currentPrice = parseInt(match[1].replace(/,/g, ''));
        }

        const imgEl = card.querySelector('img.img-responsive, img[src]');
        const image = imgEl ? (imgEl.getAttribute('data-srcset') || imgEl.getAttribute('src')) : '';

        if (currentPrice) {
          items.push({
            platform: 'Reliance Digital',
            platformSlug: 'reliance',
            title: title.substring(0, 200),
            url: url,
            currentPrice,
            originalPrice: currentPrice,
            discount: 0,
            image,
            rating: null,
            ratingCount: null,
            delivery: 'Standard Delivery',
            seller: 'Reliance Digital',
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
    console.error('Reliance Digital scrape error (Puppeteer):', error.message);
    if (browser) await browser.close();
    return [];
  }
}

module.exports = { searchRelianceDigital };
