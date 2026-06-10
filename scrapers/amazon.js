/* ============================================
   PriceGuard — Amazon Scraper
   Scrapes product search results from Amazon.in
   ============================================ */

const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
];

function getRandomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * Search Amazon.in for a product and return results
 * @param {string} query - Product search query
 * @returns {Promise<Array>} Array of product results
 */
async function searchAmazon(query) {
  try {
    const searchUrl = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;

    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': getRandomUA(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-IN,en-US;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Cache-Control': 'max-age=0',
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);
    const products = [];

    // Parse search result items
    $('[data-component-type="s-search-result"]').each((index, element) => {
      if (index >= 8) return false; // Limit to 8 results

      const $el = $(element);

      // Product title
      const titleEl = $el.find('h2 a span, h2 span.a-text-normal');
      const title = titleEl.text().trim();
      if (!title) return;

      // Product URL
      const linkEl = $el.find('h2 a');
      const href = linkEl.attr('href');
      const productUrl = href ? (href.startsWith('http') ? href : `https://www.amazon.in${href}`) : '';

      // Price
      const priceWhole = $el.find('.a-price .a-price-whole').first().text().replace(/[,.\s]/g, '');
      const currentPrice = priceWhole ? parseInt(priceWhole) : null;

      // Original price (MRP)
      const originalPriceText = $el.find('.a-price.a-text-price .a-offscreen').first().text().replace(/[₹,\s]/g, '');
      const originalPrice = originalPriceText ? parseInt(originalPriceText) : null;

      // Image
      const imageEl = $el.find('.s-image');
      const image = imageEl.attr('src') || '';

      // Rating
      const ratingText = $el.find('.a-icon-star-small .a-icon-alt, .a-icon-star-mini .a-icon-alt').first().text();
      const ratingMatch = ratingText.match(/([\d.]+)/);
      const rating = ratingMatch ? parseFloat(ratingMatch[1]) : null;

      // Rating count
      const ratingCountText = $el.find('.a-size-base.s-underline-text, span[aria-label*="rating"]').first().text().replace(/[,\s]/g, '');
      const ratingCountMatch = ratingCountText.match(/(\d+)/);
      const ratingCount = ratingCountMatch ? parseInt(ratingCountMatch[1]) : null;

      // Delivery info
      const deliveryEl = $el.find('.a-row.a-size-base.a-color-secondary .a-text-bold, [data-a-color="price"] + span');
      const delivery = deliveryEl.text().trim() || 'Check delivery options';

      // Discount
      let discount = null;
      if (currentPrice && originalPrice && originalPrice > currentPrice) {
        discount = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
      }

      if (currentPrice) {
        products.push({
          platform: 'Amazon',
          platformSlug: 'amazon',
          title,
          url: productUrl,
          currentPrice,
          originalPrice: originalPrice || currentPrice,
          discount: discount || 0,
          image,
          rating,
          ratingCount,
          delivery,
          seller: 'Amazon.in',
          availability: 'in-stock',
        });
      }
    });

    return products;
  } catch (error) {
    console.error('Amazon scrape error:', error.message);
    return [];
  }
}

/**
 * Get detailed product info from an Amazon product page
 * @param {string} url - Full Amazon product URL
 * @returns {Promise<Object|null>}
 */
async function getAmazonProductDetail(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': getRandomUA(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-IN,en-US;q=0.9,en;q=0.8',
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);

    const title = $('#productTitle').text().trim() || $('h1 span').first().text().trim();
    const priceText = $('.a-price .a-price-whole').first().text().replace(/[,.\s]/g, '');
    const currentPrice = priceText ? parseInt(priceText) : null;
    const mrpText = $('.a-price.a-text-price .a-offscreen, .basisPrice .a-offscreen').first().text().replace(/[₹,\s]/g, '');
    const originalPrice = mrpText ? parseInt(mrpText) : null;
    const image = $('#landingImage, #imgBlkFront').attr('src') || '';
    const ratingText = $('.a-icon-star .a-icon-alt, #acrPopover .a-icon-alt').first().text();
    const ratingMatch = ratingText.match(/([\d.]+)/);
    const rating = ratingMatch ? parseFloat(ratingMatch[1]) : null;
    const ratingCountText = $('#acrCustomerReviewText').text();
    const rcMatch = ratingCountText.match(/([\d,]+)/);
    const ratingCount = rcMatch ? parseInt(rcMatch[1].replace(/,/g, '')) : null;

    if (!title || !currentPrice) return null;

    return {
      platform: 'Amazon',
      platformSlug: 'amazon',
      title,
      url,
      currentPrice,
      originalPrice: originalPrice || currentPrice,
      discount: originalPrice && originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0,
      image,
      rating,
      ratingCount,
      delivery: 'Check on Amazon',
      seller: 'Amazon.in',
      availability: 'in-stock',
    };
  } catch (error) {
    console.error('Amazon detail error:', error.message);
    return null;
  }
}

module.exports = { searchAmazon, getAmazonProductDetail };
