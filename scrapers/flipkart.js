/* ============================================
   PriceGuard — Flipkart Scraper
   Scrapes product search results from Flipkart
   ============================================ */

const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
];

function getRandomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * Search Flipkart for a product
 * @param {string} query - Product query
 * @returns {Promise<Array>}
 */
async function searchFlipkart(query) {
  try {
    const searchUrl = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;

    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': getRandomUA(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
        'Accept-Language': 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7',
        'Cache-Control': 'max-age=0',
        'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);
    const products = [];

    // Flipkart uses dynamic class names, so we try multiple selectors
    // Method 1: Grid layout product cards
    $('div[data-id], div._1AtVbE, div._75nlfW, div.tUxRFH, div.slAVV4').each((index, element) => {
      if (index >= 8) return false;
      const $el = $(element);

      // Title - try multiple selectors
      let title = $el.find('div._4rR01T, a.s1Q9rs, div.KzDlHZ, a.wjcEIp, div._2WkVRV, .cgIGo5, a.CGtC98').first().text().trim() ||
                    $el.find('a[title]').first().attr('title') ||
                    $el.find('a').first().text().trim();

      // Clean up common bad scraped strings
      title = title.replace(/Currently unavailable/ig, '').replace(/Add to Compare/ig, '').trim();

      // Link
      const linkEl = $el.find('a[href*="/p/"], a._1fQZEK, a.CGtC98, a.wjcEIp').first();
      let href = linkEl.attr('href') || $el.find('a').first().attr('href') || '';
      
      // If title is bad, extract from URL
      if (!title || title.length < 5) {
        if (href) {
          const path = href.split('?')[0];
          title = path.split('/')[1].replace(/-/g, ' ');
          title = title.charAt(0).toUpperCase() + title.slice(1);
        }
      }

      if (!title || title.length < 3) return;
      const productUrl = href.startsWith('http') ? href : (href ? `https://www.flipkart.com${href}` : '');

      // Price
      const priceText = $el.find('div._30jeq3, div._1_WHN1, div.Nx9bqj').first().text().replace(/[₹,\s]/g, '');
      const currentPrice = priceText ? parseInt(priceText) : null;

      // Original price
      const origText = $el.find('div._3I9_wc, div.yRaY8j').first().text().replace(/[₹,\s]/g, '');
      const originalPrice = origText ? parseInt(origText) : null;

      // Discount
      const discountText = $el.find('div._3Ay6Sb, div.UkUFwK span').first().text();
      const discountMatch = discountText.match(/(\d+)%/);
      const discount = discountMatch ? parseInt(discountMatch[1]) : (originalPrice && currentPrice && originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0);

      // Image
      const image = $el.find('img._396cs4, img.DByuf4, img._2r_T1I').first().attr('src') || '';

      // Rating
      const ratingEl = $el.find('div._3LWZlK, div.XQDdHH').first().text().trim();
      const rating = ratingEl ? parseFloat(ratingEl) : null;

      // Rating count
      const ratingCountText = $el.find('span._2_R_DZ, span.Wphh3N').first().text();
      const rcMatch = ratingCountText.match(/([\d,]+)\s*(Rating|Review)/i);
      const ratingCount = rcMatch ? parseInt(rcMatch[1].replace(/,/g, '')) : null;

      if (currentPrice) {
        products.push({
          platform: 'Flipkart',
          platformSlug: 'flipkart',
          title: title.substring(0, 200),
          url: productUrl,
          currentPrice,
          originalPrice: originalPrice || currentPrice,
          discount,
          image: image.replace(/\d+x\d+/, '416x416'), // Higher res image
          rating,
          ratingCount,
          delivery: 'Free Delivery',
          seller: 'Flipkart',
          availability: 'in-stock',
        });
      }
    });

    // Method 2: If Method 1 didn't find results, try alternative selectors
    if (products.length === 0) {
      // Try finding any product-like containers
      $('a[href*="/p/"]').each((index, element) => {
        if (index >= 8) return false;
        const $el = $(element);
        const $parent = $el.closest('div[class]');

        const title = $el.attr('title') || $el.find('div, span').first().text().trim();
        if (!title || title.length < 5) return;

        const href = $el.attr('href') || '';
        const productUrl = href.startsWith('http') ? href : `https://www.flipkart.com${href}`;

        // Look for price in parent/sibling elements
        const priceText = $parent.find('div:contains("₹")').first().text().match(/₹([\d,]+)/);
        const currentPrice = priceText ? parseInt(priceText[1].replace(/,/g, '')) : null;

        const image = $parent.find('img').first().attr('src') || '';

        if (currentPrice && title.length > 5) {
          products.push({
            platform: 'Flipkart',
            platformSlug: 'flipkart',
            title: title.substring(0, 200),
            url: productUrl,
            currentPrice,
            originalPrice: currentPrice,
            discount: 0,
            image,
            rating: null,
            ratingCount: null,
            delivery: 'Free Delivery',
            seller: 'Flipkart',
            availability: 'in-stock',
          });
        }
      });
    }

    return products;
  } catch (error) {
    console.error('Flipkart scrape error:', error.message);
    return [];
  }
}

module.exports = { searchFlipkart };
