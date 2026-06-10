/* ============================================
   PriceGuard — Additional Platform Scrapers
   Snapdeal, JioMart, and generic Google Shopping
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
 * Search Snapdeal
 */
async function searchSnapdeal(query) {
  try {
    const searchUrl = `https://www.snapdeal.com/search?keyword=${encodeURIComponent(query)}&sort=rlvncy`;

    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': getRandomUA(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9',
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
      timeout: 12000,
    });

    const $ = cheerio.load(response.data);
    const products = [];

    $('.product-tuple-listing, .product-tuple-image, div[data-npi]').each((index, element) => {
      if (index >= 6) return false;
      const $el = $(element).closest('.product-tuple-listing').length ? $(element).closest('.product-tuple-listing') : $(element);

      const title = $el.find('.product-title, p.product-title').text().trim();
      if (!title) return;

      const href = $el.find('a').first().attr('href') || '';
      const productUrl = href.startsWith('http') ? href : (href ? `https://www.snapdeal.com${href}` : '');

      const priceText = $el.find('.product-price, span.lfloat.product-price').text().replace(/[₹,\sRs.]/g, '');
      const currentPrice = priceText ? parseInt(priceText) : null;

      const mrpText = $el.find('.product-desc-price, .product-Price-old').text().replace(/[₹,\sRs.]/g, '');
      const originalPrice = mrpText ? parseInt(mrpText) : null;

      const image = $el.find('img').first().attr('src') || $el.find('img').first().attr('data-src') || '';

      if (currentPrice) {
        products.push({
          platform: 'Snapdeal',
          platformSlug: 'snapdeal',
          title: title.substring(0, 200),
          url: productUrl,
          currentPrice,
          originalPrice: originalPrice || currentPrice,
          discount: originalPrice && originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0,
          image,
          rating: null,
          ratingCount: null,
          delivery: 'Free Delivery',
          seller: 'Snapdeal',
          availability: 'in-stock',
        });
      }
    });

    return products;
  } catch (error) {
    console.error('Snapdeal scrape error:', error.message);
    return [];
  }
}

/**
 * Search JioMart
 */
async function searchJioMart(query) {
  try {
    // JioMart uses an API-like endpoint for search
    const searchUrl = `https://www.jiomart.com/search/${encodeURIComponent(query)}`;

    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': getRandomUA(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9',
        'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 12000,
    });

    const $ = cheerio.load(response.data);
    const products = [];

    // Try to parse JioMart product listing
    $('li.ais-InfiniteHits-item, div.plp-card-container, div[data-oos]').each((index, element) => {
      if (index >= 6) return false;
      const $el = $(element);

      const title = $el.find('.plp-card-details-name, .clsgetname, span[class*="name"]').text().trim();
      if (!title) return;

      const href = $el.find('a').first().attr('href') || '';
      const productUrl = href.startsWith('http') ? href : (href ? `https://www.jiomart.com${href}` : '');

      const priceText = $el.find('.plp-card-details-price, .final-price, span[class*="price"]').first().text().replace(/[₹,\s]/g, '');
      const currentPrice = priceText ? parseInt(priceText) : null;

      const image = $el.find('img').first().attr('src') || $el.find('img').first().attr('data-src') || '';

      if (currentPrice) {
        products.push({
          platform: 'JioMart',
          platformSlug: 'jiomart',
          title: title.substring(0, 200),
          url: productUrl,
          currentPrice,
          originalPrice: currentPrice,
          discount: 0,
          image,
          rating: null,
          ratingCount: null,
          delivery: 'Standard Delivery',
          seller: 'JioMart',
          availability: 'in-stock',
        });
      }
    });

    return products;
  } catch (error) {
    console.error('JioMart scrape error:', error.message);
    return [];
  }
}

module.exports = { searchSnapdeal, searchJioMart };
