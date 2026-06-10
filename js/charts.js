/* ============================================
   PriceGuard — Chart.js Configurations
   ============================================ */

const PriceCharts = {
  mainChart: null,
  currentTimeRange: '90D',

  platformColors: {
    amazon: { line: '#ff9900', bg: 'rgba(255, 153, 0, 0.08)' },
    flipkart: { line: '#2874f0', bg: 'rgba(40, 116, 240, 0.08)' },
    croma: { line: '#0db14b', bg: 'rgba(13, 177, 75, 0.08)' },
    reliance: { line: '#e42529', bg: 'rgba(228, 37, 41, 0.08)' },
    meesho: { line: '#e5548c', bg: 'rgba(229, 84, 140, 0.08)' },
    jiomart: { line: '#008ccf', bg: 'rgba(0, 140, 207, 0.08)' },
    vijaysales: { line: '#ef4444', bg: 'rgba(239, 68, 68, 0.08)' },
    official: { line: '#475569', bg: 'rgba(71, 85, 105, 0.08)' }
  },

  /**
   * Get filtered history based on time range
   */
  filterHistory(history, range) {
    const now = new Date();
    let days;
    switch (range) {
      case '7D': days = 7; break;
      case '30D': days = 30; break;
      case '90D': days = 90; break;
      case '1Y': days = 365; break;
      case 'ALL': default: days = history.length; break;
    }
    return history.slice(-days);
  },

  /**
   * Create the main price history chart
   */
  createMainChart(product, timeRange = '90D') {
    this.currentTimeRange = timeRange;
    const canvas = document.getElementById('priceHistoryChart');
    if (!canvas) return;

    if (this.mainChart) {
      this.mainChart.destroy();
    }

    const ctx = canvas.getContext('2d');
    const datasets = [];

    product.platforms.forEach((platform, index) => {
      const filtered = this.filterHistory(platform.history, timeRange);
      const colors = this.platformColors[platform.slug] || { line: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.08)' };

      // Create gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, 350);
      gradient.addColorStop(0, colors.bg.replace('0.08', '0.15'));
      gradient.addColorStop(1, colors.bg.replace('0.08', '0.0'));

      datasets.push({
        label: platform.name,
        data: filtered.map(h => h.price),
        borderColor: colors.line,
        backgroundColor: index === 0 ? gradient : 'transparent',
        borderWidth: index === 0 ? 2.5 : 1.5,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: colors.line,
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2,
        fill: index === 0,
        tension: 0.4,
        order: index
      });
    });

    // Use first platform's filtered dates as labels
    const filtered = this.filterHistory(product.platforms[0].history, timeRange);
    const labels = filtered.map(h => {
      const d = new Date(h.date);
      if (timeRange === '7D' || timeRange === '30D') {
        return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      }
      return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    });

    // Reduce label density
    const maxLabels = timeRange === '7D' ? 7 : timeRange === '30D' ? 10 : 12;
    const step = Math.max(1, Math.floor(labels.length / maxLabels));

    this.mainChart = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            display: false // Custom legend
          },
          tooltip: {
            backgroundColor: 'rgba(12, 16, 32, 0.95)',
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 1,
            cornerRadius: 12,
            padding: 14,
            titleFont: { family: "'Inter', sans-serif", size: 12, weight: '600' },
            bodyFont: { family: "'Inter', sans-serif", size: 12 },
            titleColor: '#94a3b8',
            bodyColor: '#f1f5f9',
            usePointStyle: true,
            callbacks: {
              title(items) {
                return items[0].label;
              },
              label(item) {
                return ` ${item.dataset.label}: ₹${item.raw.toLocaleString('en-IN')}`;
              }
            }
          }
        },
        scales: {
          x: {
            display: true,
            grid: {
              color: 'rgba(255, 255, 255, 0.03)',
              drawBorder: false
            },
            ticks: {
              color: '#64748b',
              font: { family: "'Inter', sans-serif", size: 11 },
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: maxLabels
            }
          },
          y: {
            display: true,
            grid: {
              color: 'rgba(255, 255, 255, 0.04)',
              drawBorder: false
            },
            ticks: {
              color: '#64748b',
              font: { family: "'Inter', sans-serif", size: 11 },
              callback(value) {
                if (value >= 100000) return '₹' + (value / 100000).toFixed(1) + 'L';
                if (value >= 1000) return '₹' + (value / 1000).toFixed(0) + 'K';
                return '₹' + value;
              }
            },
            beginAtZero: false
          }
        },
        animation: {
          duration: 800,
          easing: 'easeOutQuart'
        }
      }
    });

    // Build custom legend
    this.buildChartLegend(product);
  },

  /**
   * Build the custom chart legend
   */
  buildChartLegend(product) {
    const container = document.getElementById('chartLegend');
    if (!container) return;

    container.innerHTML = product.platforms.map(p => {
      const colors = this.platformColors[p.slug] || { line: '#8b5cf6' };
      return `
        <div class="legend-item" data-platform="${p.slug}">
          <span class="legend-dot" style="background: ${colors.line}"></span>
          <span>${p.name}</span>
        </div>
      `;
    }).join('');

    // Toggle dataset visibility
    container.querySelectorAll('.legend-item').forEach((item, index) => {
      item.addEventListener('click', () => {
        if (!this.mainChart) return;
        const meta = this.mainChart.getDatasetMeta(index);
        meta.hidden = !meta.hidden;
        item.style.opacity = meta.hidden ? '0.3' : '1';
        this.mainChart.update();
      });
    });
  },

  /**
   * Update chart time range
   */
  updateTimeRange(product, range) {
    this.createMainChart(product, range);
  },

  /**
   * Create mini sparkline charts for product cards
   */
  createSparkline(canvasId, history, color = '#3b82f6') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const last30 = history.slice(-30);

    const gradient = ctx.createLinearGradient(0, 0, 0, 30);
    gradient.addColorStop(0, color.replace(')', ', 0.3)').replace('rgb', 'rgba'));
    gradient.addColorStop(1, 'transparent');

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: last30.map(h => h.date),
        datasets: [{
          data: last30.map(h => h.price),
          borderColor: color,
          backgroundColor: gradient,
          borderWidth: 1.5,
          pointRadius: 0,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false } },
        animation: { duration: 600 }
      }
    });
  },

  /**
   * Draw the deal score gauge
   */
  drawDealGauge(score) {
    const container = document.getElementById('dealGauge');
    if (!container) return;

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    // Color based on score
    let color;
    if (score >= 75) color = '#10b981';
    else if (score >= 50) color = '#3b82f6';
    else if (score >= 30) color = '#f59e0b';
    else color = '#ef4444';

    container.innerHTML = `
      <svg viewBox="0 0 120 120">
        <circle class="gauge-bg" cx="60" cy="60" r="${radius}" />
        <circle class="gauge-fill" cx="60" cy="60" r="${radius}" 
          stroke="${color}"
          stroke-dasharray="${circumference}"
          stroke-dashoffset="${circumference}"
          style="transition: stroke-dashoffset 1.2s ease-out;" />
      </svg>
      <div class="gauge-text" style="color: ${color}">${score}</div>
    `;

    // Animate
    requestAnimationFrame(() => {
      setTimeout(() => {
        const fill = container.querySelector('.gauge-fill');
        if (fill) fill.style.strokeDashoffset = offset;
      }, 100);
    });
  }
};

window.PriceCharts = PriceCharts;
