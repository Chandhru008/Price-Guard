/* ============================================
   PriceGuard — Price Analysis Engine
   Trend detection, deal scoring, recommendations
   ============================================ */

const PriceAnalyzer = {

  /**
   * Analyze price trend using moving averages
   * @param {Array} history - Price history array [{date, price}, ...]
   * @param {number} period - Number of recent days to analyze
   * @returns {Object} {direction, percentage, shortMA, longMA}
   */
  analyzeTrend(history, period = 30) {
    if (!history || history.length < 14) return { direction: 'stable', percentage: 0 };

    const recent = history.slice(-period);
    const shortPeriod = Math.min(7, recent.length);
    const longPeriod = Math.min(21, recent.length);

    // Short-term moving average (7 days)
    const shortMA = recent.slice(-shortPeriod).reduce((s, d) => s + d.price, 0) / shortPeriod;
    // Long-term moving average (21 days)
    const longMA = recent.slice(-longPeriod).reduce((s, d) => s + d.price, 0) / longPeriod;

    const diff = ((shortMA - longMA) / longMA) * 100;

    let direction;
    if (diff > 2) direction = 'up';
    else if (diff < -2) direction = 'down';
    else direction = 'stable';

    return {
      direction,
      percentage: Math.abs(diff).toFixed(1),
      shortMA: Math.round(shortMA),
      longMA: Math.round(longMA),
      currentPrice: recent[recent.length - 1].price,
      startPrice: recent[0].price
    };
  },

  /**
   * Calculate deal score (0-100) based on historical context
   * @param {Object} product - Product object
   * @param {Object} platform - Platform price data
   * @returns {Object} {score, label, factors}
   */
  calculateDealScore(product, platform) {
    const history = platform.history;
    if (!history || history.length < 30) return { score: 50, label: 'Insufficient Data', factors: [] };

    const currentPrice = platform.currentPrice;
    const prices = history.map(h => h.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const avgPrice = prices.reduce((s, p) => s + p, 0) / prices.length;
    const range = maxPrice - minPrice;

    const factors = [];
    let score = 50;

    // Factor 1: Position relative to min/max (0-30 points)
    if (range > 0) {
      const percentile = ((maxPrice - currentPrice) / range) * 30;
      score += percentile;
      if (percentile > 20) factors.push('Near historical low');
      else if (percentile > 10) factors.push('Below average price');
    }

    // Factor 2: Position relative to average (0-20 points)
    if (currentPrice < avgPrice) {
      const belowAvg = ((avgPrice - currentPrice) / avgPrice) * 100;
      const points = Math.min(20, belowAvg * 2);
      score += points;
      factors.push(`${belowAvg.toFixed(0)}% below average`);
    } else {
      const aboveAvg = ((currentPrice - avgPrice) / avgPrice) * 100;
      const points = Math.min(15, aboveAvg);
      score -= points;
      if (aboveAvg > 5) factors.push(`${aboveAvg.toFixed(0)}% above average`);
    }

    // Factor 3: Recent trend (0-15 points)
    const trend = this.analyzeTrend(history, 14);
    if (trend.direction === 'down') {
      score += 10;
      factors.push('Price trending down');
    } else if (trend.direction === 'up') {
      score -= 8;
      factors.push('Price trending up');
    }

    // Factor 4: Discount percentage (0-15 points)
    if (platform.discount > 20) {
      score += 10;
      factors.push(`${platform.discount}% discount applied`);
    } else if (platform.discount > 10) {
      score += 5;
    }

    // Factor 5: Distance from all-time low (0-10 points)
    const fromMin = ((currentPrice - minPrice) / minPrice) * 100;
    if (fromMin < 5) {
      score += 10;
      factors.push('Near all-time low!');
    } else if (fromMin < 10) {
      score += 5;
      factors.push(`Only ${fromMin.toFixed(0)}% above all-time low`);
    }

    // Clamp score
    score = Math.max(0, Math.min(100, Math.round(score)));

    let label;
    if (score >= 80) label = 'Excellent Deal';
    else if (score >= 65) label = 'Good Deal';
    else if (score >= 45) label = 'Average Price';
    else if (score >= 30) label = 'Above Average';
    else label = 'Overpriced';

    return { score, label, factors };
  },

  /**
   * Get buy/wait recommendation
   * @param {Object} product
   * @param {Object} bestPlatform
   * @returns {Object} {recommendation, reason, confidence}
   */
  getBuyRecommendation(product, bestPlatform) {
    const deal = this.calculateDealScore(product, bestPlatform);
    const trend = this.analyzeTrend(bestPlatform.history, 14);

    let recommendation, reason, confidence;

    if (deal.score >= 75 && trend.direction !== 'up') {
      recommendation = 'BUY NOW';
      reason = "Price is at a great point — close to historical low with a favorable trend.";
      confidence = 'high';
    } else if (deal.score >= 60 || (deal.score >= 50 && trend.direction === 'down')) {
      recommendation = 'GOOD DEAL';
      reason = "Decent price point. You can buy now or wait for a slightly better deal.";
      confidence = 'medium';
    } else if (deal.score >= 40) {
      recommendation = 'WAIT';
      reason = "Price is around average. Wait for a sale event for better savings.";
      confidence = 'medium';
    } else {
      recommendation = 'WAIT';
      reason = "Price is above average. A price drop is likely in the coming weeks.";
      confidence = 'high';
    }

    return { recommendation, reason, confidence, dealScore: deal };
  },

  /**
   * Simple linear regression price prediction
   * @param {Array} history
   * @param {number} daysAhead
   * @returns {Object} {predictedPrice, trend}
   */
  predictPrice(history, daysAhead = 14) {
    const recent = history.slice(-60);
    const n = recent.length;
    if (n < 7) return { predictedPrice: recent[n - 1].price, trend: 'stable', confidence: 50 };

    // Linear regression for base trend
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += recent[i].price;
      sumXY += i * recent[i].price;
      sumX2 += i * i;
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    let predicted = intercept + slope * (n + daysAhead);

    // AI Enhancement: Seasonality / Sale Detection
    const now = new Date();
    const month = now.getMonth(); // 0-11
    const day = now.getDate();
    
    let saleFactor = 1.0;
    let confidence = 75;

    // Simulate upcoming sale detection (e.g., Oct/Nov for Diwali, or generic month-end drops)
    if (month === 9 || month === 10) { // Oct/Nov
      saleFactor = 0.88; // Expect 12% drop due to Festive Sales
      confidence = 85;
    } else if (day > 25) { // Month-end clearance
      saleFactor = 0.95; 
      confidence = 65;
    }

    predicted = predicted * saleFactor;

    // Add slight variance for realism
    const noise = (Math.random() - 0.5) * recent[n - 1].price * 0.015;
    const predictedPrice = Math.max(0, Math.round(predicted + noise));

    const currentPrice = recent[n - 1].price;
    const diff = ((predictedPrice - currentPrice) / currentPrice) * 100;

    return {
      predictedPrice,
      diff: diff.toFixed(1),
      trend: diff > 1.5 ? 'up' : diff < -1.5 ? 'down' : 'stable',
      confidence,
      reason: saleFactor < 1 ? 'Upcoming Seasonal Sale detected' : 'Standard market trend'
    };
  },

  /**
   * Find the best platform to buy from
   * @param {Object} product
   * @returns {Object} {platform, reasons}
   */
  findBestPlatform(product) {
    let best = null;
    let bestScore = -1;
    const reasons = [];

    for (const platform of product.platforms) {
      if (platform.availability === 'out-of-stock') continue;

      let score = 0;
      // Price is primary factor (0-50)
      const prices = product.platforms.map(p => p.currentPrice);
      const minPrice = Math.min(...prices);
      if (platform.currentPrice === minPrice) {
        score += 50;
      } else {
        const diff = ((platform.currentPrice - minPrice) / minPrice) * 100;
        score += Math.max(0, 50 - diff * 5);
      }

      // Delivery speed (0-20)
      if (platform.delivery.toLowerCase().includes('tomorrow')) score += 20;
      else if (platform.delivery.includes('2')) score += 15;
      else if (platform.delivery.includes('3')) score += 10;
      else score += 5;

      // Availability (0-15)
      if (platform.availability === 'in-stock') score += 15;
      else if (platform.availability === 'limited') score += 8;

      // Discount (0-15)
      score += Math.min(15, platform.discount * 0.5);

      if (score > bestScore) {
        bestScore = score;
        best = platform;
      }
    }

    if (best) {
      reasons.push(`Lowest price at ${MockData.formatPrice(best.currentPrice)}`);
      if (best.delivery.toLowerCase().includes('tomorrow')) reasons.push('Fastest delivery');
      if (best.discount > 15) reasons.push(`${best.discount}% off`);
    }

    return { platform: best, reasons };
  },

  /**
   * Calculate savings vs highest price
   * @param {Object} product
   * @returns {Object} {savings, percentage, highestPlatform, lowestPlatform}
   */
  calculateSavings(product) {
    let highest = product.platforms[0], lowest = product.platforms[0];

    for (const p of product.platforms) {
      if (p.currentPrice > highest.currentPrice) highest = p;
      if (p.currentPrice < lowest.currentPrice) lowest = p;
    }

    const savings = highest.currentPrice - lowest.currentPrice;
    const percentage = ((savings / highest.currentPrice) * 100).toFixed(1);

    return {
      savings,
      percentage,
      highestPlatform: highest,
      lowestPlatform: lowest
    };
  },

  /**
   * Get price statistics for a history
   * @param {Array} history
   * @returns {Object}
   */
  getStats(history) {
    const prices = history.map(h => h.price);
    const sorted = [...prices].sort((a, b) => a - b);

    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: Math.round(prices.reduce((s, p) => s + p, 0) / prices.length),
      median: sorted[Math.floor(sorted.length / 2)],
      current: prices[prices.length - 1],
      stdDev: Math.round(Math.sqrt(prices.reduce((s, p) => s + Math.pow(p - (prices.reduce((a, b) => a + b, 0) / prices.length), 2), 0) / prices.length))
    };
  }
};

window.PriceAnalyzer = PriceAnalyzer;
