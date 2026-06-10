/* ============================================
   PriceGuard — Price Analysis Engine
   Trend detection, deal scoring, recommendations
   ============================================ */

export const PriceAnalyzer = {

  /**
   * Analyze price trend using moving averages
   */
  analyzeTrend(history, period = 30) {
    if (!history || history.length < 14) return { direction: 'stable', percentage: 0 };

    const recent = history.slice(-period);
    const shortPeriod = Math.min(7, recent.length);
    const longPeriod = Math.min(21, recent.length);

    const shortMA = recent.slice(-shortPeriod).reduce((s, d) => s + d.price, 0) / shortPeriod;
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
   */
  calculateDealScore(platform) {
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

    if (range > 0) {
      const percentile = ((maxPrice - currentPrice) / range) * 30;
      score += percentile;
      if (percentile > 20) factors.push('Near historical low');
      else if (percentile > 10) factors.push('Below average price');
    }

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

    const trend = this.analyzeTrend(history, 14);
    if (trend.direction === 'down') {
      score += 10;
      factors.push('Price trending down');
    } else if (trend.direction === 'up') {
      score -= 8;
      factors.push('Price trending up');
    }

    if (platform.discount > 20) {
      score += 10;
      factors.push(`${platform.discount}% discount applied`);
    }

    const fromMin = ((currentPrice - minPrice) / minPrice) * 100;
    if (fromMin < 5) {
      score += 10;
      factors.push('Near all-time low!');
    }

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
   */
  getBuyRecommendation(bestPlatform) {
    const deal = this.calculateDealScore(bestPlatform);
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
    } else {
      recommendation = 'WAIT';
      reason = "Price is around average or trending up. Wait for a sale event.";
      confidence = 'medium';
    }

    return { recommendation, reason, confidence, dealScore: deal };
  },

  /**
   * Simple linear regression price prediction
   */
  predictPrice(history, daysAhead = 14) {
    const recent = history.slice(-60);
    const n = recent.length;
    if (n < 7) return { predictedPrice: recent[n - 1]?.price || 0, trend: 'stable', confidence: 50 };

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

    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();
    
    let saleFactor = 1.0;
    let confidence = 75;

    if (month === 9 || month === 10) {
      saleFactor = 0.88;
      confidence = 85;
    } else if (day > 25) {
      saleFactor = 0.95; 
      confidence = 65;
    }

    predicted = predicted * saleFactor;
    const predictedPrice = Math.max(0, Math.round(predicted));
    const currentPrice = recent[n - 1].price;
    const diff = ((predictedPrice - currentPrice) / currentPrice) * 100;

    return {
      predictedPrice,
      diff: diff.toFixed(1),
      trend: diff > 1.5 ? 'up' : diff < -1.5 ? 'down' : 'stable',
      confidence,
      reason: saleFactor < 1 ? 'Upcoming Seasonal Sale detected' : 'Standard market trend'
    };
  }
};
