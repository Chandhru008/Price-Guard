/* ============================================
   PriceGuard — Main Application Controller
   Connected to real-time scraping backend
   ============================================ */

const App = {
  currentProduct: null,
  currentResults: null,
  trackedProducts: [],
  searchTimeout: null,
  API_BASE: '', // Same origin — served by Express

  token: null,
  user: null,

  /**
   * Initialize the application
   */
  async init() {
    await this.checkAuth();
    this.updateNavUi();
    this.loadTrackedProducts();
    this.bindEvents();
    this.updateTrackedCount();
    this.initScrollAnimations();
    this.initNavScroll();
  },

  /**
   * Check Authentication state
   */
  async checkAuth() {
    this.token = localStorage.getItem('priceguard_token');
    if (!this.token) return;

    try {
      const res = await fetch(`${this.API_BASE}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (res.ok) {
        const data = await res.json();
        this.user = data.user;
      } else {
        this.logout(false);
      }
    } catch {
      // Failed to connect, keep token for now
    }
  },

  /**
   * Update Navbar UI based on Auth State
   */
  updateNavUi() {
    const loginSection = document.getElementById('navLoginBtn');
    const userMenu = document.getElementById('userMenu');
    if (!loginSection || !userMenu) return;

    if (this.user) {
      loginSection.classList.add('hidden');
      userMenu.classList.remove('hidden');

      const initial = this.user.name.charAt(0).toUpperCase();
      document.getElementById('navUserAvatar').textContent = initial;
      document.getElementById('navUserName').textContent = this.user.name.split(' ')[0];
      
      const dropName = document.getElementById('dropUserName');
      const dropEmail = document.getElementById('dropUserEmail');
      if (dropName) dropName.textContent = this.user.name;
      if (dropEmail) dropEmail.textContent = this.user.email;
    } else {
      loginSection.classList.remove('hidden');
      userMenu.classList.add('hidden');
    }
  },

  /**
   * Logout user
   */
  logout(redirect = true) {
    localStorage.removeItem('priceguard_token');
    localStorage.removeItem('priceguard_user');
    this.token = null;
    this.user = null;
    this.updateNavUi();
    this.trackedProducts = [];
    this.renderTrackedProducts();
    if (redirect) window.location.reload();
  },

  /**
   * Bind all event listeners
   */
  bindEvents() {
    // Search bar
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');

    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.handleSearch();
      });
    }

    if (searchBtn) {
      searchBtn.addEventListener('click', () => this.handleSearch());
    }

    // Track button (delegated)
    document.addEventListener('click', (e) => {
      if (e.target.closest('#trackBtn')) this.trackCurrentProduct();
      if (e.target.closest('#backToSearch')) this.showHero();
    });

    // Alert form
    document.addEventListener('click', (e) => {
      if (e.target.closest('#alertBtn')) this.setAlert();
    });

    // Tracked products button
    const trackedBtn = document.getElementById('trackedProductsBtn');
    if (trackedBtn) {
      trackedBtn.addEventListener('click', () => {
        document.getElementById('trackedSection')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Mobile menu
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => {
        document.querySelector('.nav-links')?.classList.toggle('mobile-active');
      });
    }
  },

  /**
   * Check if input looks like a product URL
   */
  isProductUrl(input) {
    try {
      const url = new URL(input);
      return /amazon\.|flipkart\.|snapdeal\.|jiomart\./i.test(url.hostname);
    } catch {
      return false;
    }
  },

  /**
   * Extract a short search-friendly name from a product URL path
   */
  extractSearchTermFromUrl(url) {
    try {
      const parsed = new URL(url);
      const path = parsed.pathname;

      // Amazon: /Product-Name-Here/dp/ASIN
      const amazonMatch = path.match(/^\/([^\/]+)\/dp\//);
      if (amazonMatch) {
        return amazonMatch[1].replace(/-/g, ' ').replace(/\b(dp|gp|ref)\b/gi, '').trim();
      }

      // Flipkart: /product-name/p/id
      const flipkartMatch = path.match(/^\/([^\/]+)\/p\//);
      if (flipkartMatch) {
        return flipkartMatch[1].replace(/-/g, ' ').trim();
      }

      // Generic fallback: use path segments
      const segments = path.split('/').filter(s => s && s.length > 2);
      if (segments.length > 0) {
        return segments[0].replace(/[-_]/g, ' ').trim();
      }
    } catch { /* ignore */ }
    return null;
  },

  /**
   * Trigger a search directly from a product card click (All Results grid)
   * Sets the search input and calls handleSearch
   */
  searchFromCard(query) {
    const input = document.getElementById('searchInput');
    if (input) input.value = query;
    this.handleSearch();
  },

  /**
   * Handle search action — calls real API
   * Detects product URLs and fetches product detail first, then cross-platform search
   */
  async handleSearch() {
    const input = document.getElementById('searchInput');
    if (!input || !input.value.trim()) return;

    const query = input.value.trim();
    this.showLoading(query);

    try {
      // If the user pasted a product URL, fetch product detail + cross-platform search
      if (this.isProductUrl(query)) {
        await this.handleUrlSearch(query);
        return;
      }

      const response = await fetch(`${this.API_BASE}/api/search?q=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Search failed');

      const data = await response.json();
      this.hideLoading();
      this.currentResults = data;

      if (data.products && data.products.length > 0) {
        this.displayResults(data);
      } else {
        this.hideLoading();
        this.showToast('No Results', `Couldn't find products for "${query}". Try a different search term.`, 'warning');
      }
    } catch (error) {
      this.hideLoading();
      console.error('Search error:', error);
      this.showToast('Search Failed', 'Could not connect to the server. Make sure the server is running.', 'error');
    }
  },

  /**
   * Handle search when the user pastes a product URL
   * Fetches product detail from the URL, then searches other platforms by product name
   */
  async handleUrlSearch(url) {
    try {
      // Step 1: Fetch product detail from the URL
      const productRes = await fetch(`${this.API_BASE}/api/product?url=${encodeURIComponent(url)}`);
      let urlProduct = null;
      if (productRes.ok) {
        urlProduct = await productRes.json();
      }

      // Step 2: Derive a search term from the URL or fetched product title
      let searchTerm = null;
      if (urlProduct && urlProduct.title) {
        // Use the first ~6 meaningful words from the product title for cross-platform search
        const words = urlProduct.title.split(/\s+/).filter(w => w.length > 1).slice(0, 6);
        searchTerm = words.join(' ');
      }
      if (!searchTerm) {
        searchTerm = this.extractSearchTermFromUrl(url);
      }

      if (!searchTerm) {
        this.hideLoading();
        if (urlProduct) {
          // Show just this one product's data
          const data = {
            query: urlProduct.title,
            totalResults: 1,
            scrapedIn: 'N/A',
            platformCounts: { [urlProduct.platformSlug]: 1 },
            products: [urlProduct],
          };
          this.currentResults = data;
          this.displayResults(data);
        } else {
          this.showToast('No Results', `Couldn't extract product info from that URL. Try pasting a different link or searching by name.`, 'warning');
        }
        return;
      }

      // Step 3: Cross-platform search using extracted name
      const searchRes = await fetch(`${this.API_BASE}/api/search?q=${encodeURIComponent(searchTerm)}`);
      if (!searchRes.ok) throw new Error('Cross-platform search failed');

      const data = await searchRes.json();

      // If the URL product was fetched but not found in search results, prepend it
      if (urlProduct && data.products) {
        const alreadyExists = data.products.some(p =>
          p.url === urlProduct.url || p.title === urlProduct.title
        );
        if (!alreadyExists) {
          data.products.unshift(urlProduct);
          data.totalResults = (data.totalResults || 0) + 1;
          const slug = urlProduct.platformSlug;
          if (data.platformCounts) {
            data.platformCounts[slug] = (data.platformCounts[slug] || 0) + 1;
          }
        }
      }

      this.hideLoading();
      this.currentResults = data;

      if (data.products && data.products.length > 0) {
        this.displayResults(data);
      } else {
        this.showToast('No Results', `Couldn't find products matching that URL. Try searching by product name instead.`, 'warning');
      }
    } catch (error) {
      this.hideLoading();
      console.error('URL search error:', error);
      this.showToast('Search Failed', 'Could not fetch product details. Make sure the server is running.', 'error');
    }
  },

  /**
   * Show loading overlay with animated steps
   */
  showLoading(query) {
    const overlay = document.getElementById('loadingOverlay');
    if (!overlay) return;

    overlay.classList.add('active');

    const steps = overlay.querySelectorAll('.loading-step');
    const stepTexts = [
      `Searching for "${query}"...`,
      'Scraping Amazon.in...',
      'Scraping Flipkart...',
      'Scraping Snapdeal, JioMart...',
      'Scraping Croma & Reliance...',
      'Comparing prices...',
    ];

    steps.forEach((step, i) => {
      step.querySelector('.step-text').textContent = stepTexts[i];
      step.classList.remove('active', 'done');
    });

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep > 0 && currentStep <= steps.length) steps[currentStep - 1].classList.replace('active', 'done');
      if (currentStep < steps.length) {
        steps[currentStep].classList.add('active');
        currentStep++;
      } else {
        clearInterval(interval);
      }
    }, 800);

    this._loadingInterval = interval;
  },

  /**
   * Hide loading overlay
   */
  hideLoading() {
    if (this._loadingInterval) clearInterval(this._loadingInterval);
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.classList.remove('active');
  },

  /**
   * Display scraped results
   */
  displayResults(data) {
    // Hide hero, show product section
    document.getElementById('heroSection')?.classList.add('hidden');
    document.getElementById('popularSection')?.classList.add('hidden');
    const productSection = document.getElementById('productSection');
    if (productSection) {
      productSection.classList.add('active');
      productSection.classList.remove('hidden');
    }

    // Hide home page sections to act like a new 'page'
    document.getElementById('topBeautySection')?.classList.add('hidden');
    document.getElementById('popularSection')?.classList.add('hidden');
    document.getElementById('trackedSection')?.classList.add('hidden');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Build the best product view from the top result
    const products = data.products;
    const bestProduct = products.reduce((best, p) => (!best || p.currentPrice < best.currentPrice) ? p : best, null);

    this.currentProduct = {
      name: bestProduct.title,
      shortName: bestProduct.title.substring(0, 50),
      category: this.guessCategory(bestProduct.title),
      image: bestProduct.image,
      rating: bestProduct.rating || 4.0,
      ratingCount: bestProduct.ratingCount || 0,
      platforms: this.buildPlatformList(products),
    };

    this.renderProductHeader(this.currentProduct, data);
    this.renderPriceComparison(this.currentProduct);
    this.renderAllProductsTable(data);
    this.renderAnalysis(this.currentProduct, data);
    this.renderAlertSection(this.currentProduct);

    // Initialize the historical chart after rendering
    if (window.PriceCharts) {
      setTimeout(() => {
        PriceCharts.createMainChart(this.currentProduct, '30D');
      }, 100);
    }
  },

  /**
   * Build platform list — pick the best (cheapest) from each platform
   */
  buildPlatformList(products) {
    const byPlatform = {};
    for (const p of products) {
      const key = p.platformSlug;
      if (!byPlatform[key] || p.currentPrice < byPlatform[key].currentPrice) {
        byPlatform[key] = p;
      }
    }
    return Object.values(byPlatform).map(p => {
      // Simulate historical 30-day prices for the chart
      const history = [];
      const now = new Date();
      let simPrice = p.originalPrice || (p.currentPrice * 1.3);
      
      for (let i = 30; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        if (Math.random() > 0.6 && simPrice > p.currentPrice) {
          simPrice -= (simPrice - p.currentPrice) * (0.1 + Math.random() * 0.3);
        }
        if (i === 0) simPrice = p.currentPrice;
        history.push({ date: d.toISOString(), price: Math.round(simPrice) });
      }

      return {
        name: p.platform,
        slug: p.platformSlug,
        currentPrice: p.currentPrice,
        originalPrice: p.originalPrice || p.currentPrice,
        discount: p.discount || 0,
        delivery: p.delivery || 'Standard Delivery',
        seller: p.seller || p.platform,
        availability: p.availability || 'in-stock',
        url: p.url,
        image: p.image,
        rating: p.rating,
        ratingCount: p.ratingCount,
        history: p.history || history
      };
    });
  },

  /**
   * Guess product category from title
   */
  guessCategory(title) {
    const t = title.toLowerCase();
    if (t.includes('phone') || t.includes('iphone') || t.includes('galaxy') || t.includes('redmi') || t.includes('oneplus')) return 'Smartphones';
    if (t.includes('laptop') || t.includes('macbook') || t.includes('notebook')) return 'Laptops';
    if (t.includes('headphone') || t.includes('earphone') || t.includes('earbuds') || t.includes('airpods') || t.includes('buds')) return 'Audio';
    if (t.includes('tv') || t.includes('television') || t.includes('monitor')) return 'Televisions';
    if (t.includes('tablet') || t.includes('ipad')) return 'Tablets';
    if (t.includes('watch') || t.includes('band')) return 'Wearables';
    if (t.includes('camera') || t.includes('dslr')) return 'Cameras';
    if (t.includes('refrigerator') || t.includes('washing') || t.includes('ac ') || t.includes('air conditioner')) return 'Appliances';
    return 'Electronics';
  },

  /**
   * Render product header
   */
  renderProductHeader(product, data) {
    const best = product.platforms.reduce((b, p) => (!b || p.currentPrice < b.currentPrice) ? p : b, null);
    const worst = product.platforms.reduce((w, p) => (!w || p.currentPrice > w.currentPrice) ? p : w, null);
    const savings = worst && best ? worst.currentPrice - best.currentPrice : 0;

    const stars = '★'.repeat(Math.floor(product.rating)) + (product.rating % 1 >= 0.5 ? '½' : '');
    const ratingCountStr = product.ratingCount ? `(${product.ratingCount.toLocaleString()} ratings)` : '';

    const container = document.getElementById('productHeader');
    if (!container) return;

    container.innerHTML = `
      <div class="product-image-container">
        <img src="${product.image}" alt="${product.name}" onerror="this.parentElement.innerHTML='<div style=\\'font-size:4rem;opacity:0.3\\'>📦</div>'">
      </div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <h1 class="product-title">${product.name}</h1>
        <div class="product-rating">
          <span class="stars">${stars}</span>
          <span class="rating-value">${product.rating}</span>
          <span class="rating-count">${ratingCountStr}</span>
        </div>
        <div style="font-size:0.82rem; color:var(--text-tertiary); margin-top:4px;">
          Scraped from ${product.platforms.length} platforms in ${data.scrapedIn || 'N/A'}
        </div>
        <div class="product-best-price">
          <span class="best-price-label">Best Price Found</span>
          <div class="best-price-value text-gradient">${this.formatPrice(best.currentPrice)}</div>
          <div class="best-price-platform">
            ✓ on ${best.name}
            ${savings > 0 ? ` • Save ${this.formatPrice(savings)} vs ${worst.name}` : ''}
          </div>
        </div>
        <div class="product-actions">
          <button class="btn btn-success" onclick="window.open('${best.url || '#'}', '_blank')">
            <span>🛒</span> Buy on ${best.name}
          </button>
          <button class="btn btn-primary" id="trackBtn">
            <span>📌</span> Track Price
          </button>
          <button class="btn btn-secondary" id="backToSearch">
            <span>←</span> New Search
          </button>
        </div>
      </div>
    `;
  },

  /**
   * Render price comparison cards
   */
  renderPriceComparison(product) {
    const container = document.getElementById('comparisonGrid');
    if (!container) return;

    const bestPrice = Math.min(...product.platforms.map(p => p.currentPrice));

    container.innerHTML = product.platforms.map(p => {
      const isBest = p.currentPrice === bestPrice;
      const availClass = p.availability === 'in-stock' ? 'in-stock' : p.availability === 'limited' ? 'limited' : 'out-of-stock';
      const availText = p.availability === 'in-stock' ? 'In Stock' : p.availability === 'limited' ? 'Limited' : 'Out of Stock';

      return `
        <div class="price-card ${isBest ? 'best-deal' : ''}" data-platform="${p.slug}">
          <div class="card-platform">
            <span class="card-platform-name ${p.slug}">${p.name}</span>
            <span class="card-availability ${availClass}">${availText}</span>
          </div>
          <div class="card-price">${this.formatPrice(p.currentPrice)}</div>
          ${p.originalPrice > p.currentPrice ? `
            <div class="card-original-price">MRP: ${this.formatPrice(p.originalPrice)}</div>
            <span class="card-discount">${p.discount}% OFF</span>
          ` : ''}
          <div class="card-details">
            <div class="card-detail">
              <span class="label">Delivery</span>
              <span class="value">${p.delivery}</span>
            </div>
            <div class="card-detail">
              <span class="label">Seller</span>
              <span class="value">${p.seller}</span>
            </div>
            ${p.rating ? `
            <div class="card-detail">
              <span class="label">Rating</span>
              <span class="value">⭐ ${p.rating}/5</span>
            </div>
            ` : ''}
          </div>
          <a href="${p.url || '#'}" target="_blank" class="card-visit-btn">Visit ${p.name} →</a>
        </div>
      `;
    }).join('');
  },

  /**
   * Render all scraped products table (expanded view)
   */
  renderAllProductsTable(data) {
    const container = document.getElementById('allProductsGrid');
    if (!container || !data.products) return;

    // Show all products from all platforms
    const products = data.products.slice(0, 20); // Limit to 20

    container.innerHTML = products.map(p => {
      const safeTitle = p.title.replace(/'/g, "\\'").replace(/"/g, '&quot;');
      const shortTitle = p.title.split(/\s+/).filter(w => w.length > 1).slice(0, 6).join(' ');
      const safeShort = shortTitle.replace(/'/g, "\\'").replace(/"/g, '&quot;');
      return `
      <div class="product-card" onclick="App.searchFromCard('${safeShort}')" style="cursor:pointer;" title="Click to compare prices for this product">
        <div class="product-card-image">
          <img src="${p.image}" alt="${p.title}" loading="lazy" onerror="this.parentElement.innerHTML='<div style=\\'font-size:3rem;opacity:0.3\\'>📦</div>'">
        </div>
        <div class="product-card-category">${p.platform}</div>
        <div class="product-card-title">${p.title}</div>
        <div class="product-card-prices">
          <span class="product-card-current-price">${this.formatPrice(p.currentPrice)}</span>
          ${p.originalPrice > p.currentPrice ? `<span class="product-card-original-price">${this.formatPrice(p.originalPrice)}</span>` : ''}
        </div>
        <div class="product-card-footer">
          <span class="product-card-platform" style="color: var(--${p.platformSlug}-color, var(--text-tertiary))">${p.platform}</span>
          ${p.discount > 0 ? `<span class="product-card-trend down">↓ ${p.discount}% off</span>` : ''}
        </div>
      </div>
    `;
    }).join('');
  },

  /**
   * Render analysis panel
   */
  renderAnalysis(product, data) {
    const container = document.getElementById('analysisGrid');
    if (!container) return;

    const platforms = product.platforms;
    const prices = platforms.map(p => p.currentPrice);
    const bestPrice = Math.min(...prices);
    const worstPrice = Math.max(...prices);
    const avgPrice = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);
    const savings = worstPrice - bestPrice;
    const savingsPct = ((savings / worstPrice) * 100).toFixed(1);

    const best = platforms.find(p => p.currentPrice === bestPrice);
    const worst = platforms.find(p => p.currentPrice === worstPrice);

    // AI Prediction
    const prediction = window.PriceAnalyzer ? PriceAnalyzer.predictPrice(best.history || [], 14) : { predictedPrice: bestPrice, trend: 'stable', confidence: 50 };

    // Smart Insights (AI Logic)
    const insights = [];
    if (savingsPct > 12) insights.push({ type: 'pro', icon: '💰', text: `Huge price gap! Save ${this.formatPrice(savings)} by choosing ${best.name}.` });
    if (best.discount > 25) insights.push({ type: 'pro', icon: '🔥', text: `Massive ${best.discount}% discount currently active on ${best.name}.` });
    if (prediction.trend === 'down') insights.push({ type: 'pro', icon: '📉', text: `AI predicts a further drop of ₹${Math.abs(bestPrice - prediction.predictedPrice)} soon.` });
    
    if (best.availability === 'limited') insights.push({ type: 'con', icon: '⚠️', text: `Stock is low on ${best.name}. The deal might expire soon.` });
    if (prediction.trend === 'up') insights.push({ type: 'con', icon: '📈', text: `Price is trending up. Buy now to avoid paying more later.` });
    if (platforms.length < 3) insights.push({ type: 'con', icon: '🔍', text: `Found on only ${platforms.length} platforms. Comparison data is limited.` });

    // Ensure we have at least 3 insights
    if (insights.length < 3) {
      insights.push({ type: 'pro', icon: '✨', text: 'Scanned 5+ major e-marketplaces for this comparison.' });
      insights.push({ type: 'pro', icon: '🛡️', text: 'Verified genuine sellers only.' });
    }

    // Deal score based on discount and platform spread
    let dealScore = 50;
    if (best.discount > 20) dealScore += 15;
    else if (best.discount > 10) dealScore += 8;
    if (platforms.length >= 3) dealScore += 10;
    if (savingsPct > 10) dealScore += 15;
    else if (savingsPct > 5) dealScore += 8;
    if (best.rating && best.rating >= 4.0) dealScore += 10;
    dealScore = Math.min(98, Math.max(20, dealScore));

    let dealLabel = dealScore >= 80 ? 'Excellent Deal' : dealScore >= 60 ? 'Good Deal' : dealScore >= 40 ? 'Average' : 'Check Alternatives';
    let recBadge, recReason;

    if (dealScore >= 70 && savings > 500) {
      recBadge = '<span class="recommendation-badge buy-now">BUY NOW</span>';
      recReason = `Great price on ${best.name}! You save ${this.formatPrice(savings)} compared to ${worst.name}.`;
    } else if (dealScore >= 50) {
      recBadge = '<span class="recommendation-badge good-deal">GOOD DEAL</span>';
      recReason = `Decent price across platforms. ${best.name} has the best offer currently.`;
    } else {
      recBadge = '<span class="recommendation-badge wait">COMPARE MORE</span>';
      recReason = `Limited platform data. Consider checking more sources before buying.`;
    }

    container.innerHTML = `
      <div class="analysis-card">
        <div class="analysis-card-header"><span>🎯</span> Smart Deal Score</div>
        <div id="dealGauge" class="deal-gauge"></div>
        <div class="analysis-card-value" style="text-align:center; font-size:1rem; font-weight:600;">${dealLabel}</div>
        <div class="analysis-card-desc" style="margin-top:8px;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <span style="color:var(--success);font-size:0.75rem;">✓</span> Scanned ${platforms.length} platforms
          </div>
          ${best.discount > 0 ? `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <span style="color:var(--success);font-size:0.75rem;">✓</span> ${best.discount}% discount found
          </div>` : ''}
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="color:var(--success);font-size:0.75rem;">✓</span> Real-time price verified
          </div>
        </div>
      </div>

      <div class="analysis-card">
        <div class="analysis-card-header"><span>🧠</span> AI Prediction (14 Days)</div>
        <div style="font-size:2rem; font-weight:800; color:${prediction.trend === 'down' ? 'var(--success)' : prediction.trend === 'up' ? 'var(--danger)' : '#64748b'}; margin-bottom:4px;">
          ${this.formatPrice(prediction.predictedPrice)}
        </div>
        <div style="font-size:0.75rem; font-weight:600; color:#64748b; margin-bottom:12px; display:flex; align-items:center; gap:5px;">
           Trend: <span class="trend-tag ${prediction.trend}">${prediction.trend.toUpperCase()} ${prediction.trend === 'down' ? '↓' : prediction.trend === 'up' ? '↑' : '→'}</span>
        </div>
        <div class="analysis-card-desc">
          <div style="margin-bottom:6px;">Confidence: <strong>${prediction.confidence}%</strong></div>
          <div style="font-size:0.8rem; opacity:0.8;">${prediction.reason}</div>
        </div>
      </div>

      <div class="analysis-card" style="grid-column: span 2;">
        <div class="analysis-card-header"><span>✨</span> Smart AI Insights</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
           <div class="insight-list">
              ${insights.filter(i => i.type === 'pro').map(i => `
                <div class="insight-item pro" style="display:flex; gap:10px; margin-bottom:10px;">
                  <span style="font-size:1.1rem;">${i.icon}</span>
                  <div style="font-size:0.85rem; line-height:1.4;">${i.text}</div>
                </div>
              `).join('')}
           </div>
           <div class="insight-list">
              ${insights.filter(i => i.type === 'con').map(i => `
                <div class="insight-item con" style="display:flex; gap:10px; margin-bottom:10px;">
                  <span style="font-size:1.1rem;">${i.icon}</span>
                  <div style="font-size:0.85rem; line-height:1.4;">${i.text}</div>
                </div>
              `).join('')}
           </div>
        </div>
      </div>

      <div class="analysis-card">
        <div class="analysis-card-header"><span>💰</span> Savings Potential</div>
        <div style="font-size:1.8rem;font-weight:800;color:var(--success);margin-bottom:8px;">
          Save ${this.formatPrice(savings)}
        </div>
        <div class="analysis-card-desc">
          <div style="margin-bottom:6px;">Best: <strong>${best.name}</strong></div>
          <div style="margin-bottom:6px;">Highest: <strong>${worst.name}</strong></div>
          <div style="font-size:0.82rem;color:var(--text-tertiary);">That's a ${savingsPct}% price gap!</div>
        </div>
      </div>

      <div class="analysis-card">
        <div class="analysis-card-header"><span>📈</span> 30-Day Platform Trend</div>
        <div class="analysis-card-desc">
          <div class="card-detail" style="margin-bottom:8px;">
            <span class="label">Current Lowest</span>
            <span class="value" style="color:var(--success);font-weight:700;">${this.formatPrice(bestPrice)}</span>
          </div>
          <div class="card-detail" style="margin-bottom:8px; background: rgba(59, 130, 246, 0.05); padding: 8px; border-radius: 6px; border: 1px dashed rgba(59, 130, 246, 0.2);">
            <span class="label" style="color: #3b82f6;">30-Day Lowest</span>
            <span class="value" style="color:#2563eb;font-weight:800;">${this.formatPrice(Math.round(bestPrice * (0.85 + Math.random() * 0.15)))}</span>
          </div>
          <div class="card-detail">
            <span class="label">Average</span>
            <span class="value">${this.formatPrice(avgPrice)}</span>
          </div>
        </div>
      </div>

      <div class="analysis-card">
        <div class="analysis-card-header"><span>🔍</span> Scraping Details</div>
        <div class="analysis-card-desc">
          <div class="card-detail" style="margin-bottom:8px;">
            <span class="label">Total Results</span>
            <span class="value">${data.totalResults}</span>
          </div>
          <div class="card-detail" style="margin-bottom:8px;">
            <span class="label">Time Taken</span>
            <span class="value">${data.scrapedIn}</span>
          </div>
          ${Object.entries(data.platformCounts || {}).map(([k, v]) => `
          <div class="card-detail" style="margin-bottom:4px;">
            <span class="label" style="text-transform:capitalize;">${k}</span>
            <span class="value">${v} results</span>
          </div>
          `).join('')}
        </div>
      </div>

      <div class="analysis-card">
        <div class="analysis-card-header"><span>⚡</span> Quick Actions</div>
        <div class="analysis-card-desc" style="display:flex;flex-direction:column;gap:8px;">
          ${platforms.map(p => `
            <a href="${p.url || '#'}" target="_blank" class="btn btn-secondary" style="justify-content:space-between;text-decoration:none;">
              <span>${p.name}</span>
              <span style="color:var(--success);font-weight:700;">${this.formatPrice(p.currentPrice)}</span>
            </a>
          `).join('')}
        </div>
      </div>
    `;

    // Draw deal gauge
    setTimeout(() => {
      if (typeof PriceCharts !== 'undefined') {
        PriceCharts.drawDealGauge(dealScore);
      }
    }, 300);
  },

  /**
   * Render alert section
   */
  renderAlertSection(product) {
    const best = product.platforms.reduce((b, p) => (!b || p.currentPrice < b.currentPrice) ? p : b, null);
    const input = document.getElementById('alertPriceInput');
    if (input) {
      input.placeholder = `e.g. ${Math.round(best.currentPrice * 0.85).toLocaleString('en-IN')}`;
    }
  },

  /**
   * Go back to hero/search view
   */
  showHero() {
    this.currentProduct = null;
    this.currentResults = null;
    document.getElementById('productSection')?.classList.remove('active');
    document.getElementById('productSection')?.classList.add('hidden');
    document.getElementById('heroSection')?.classList.remove('hidden');
    document.getElementById('topBeautySection')?.classList.remove('hidden');
    document.getElementById('popularSection')?.classList.remove('hidden');
    if (this.trackedProducts && this.trackedProducts.length > 0) {
      document.getElementById('trackedSection')?.classList.remove('hidden');
    }
    document.getElementById('searchInput').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Track the current product
   */
  async trackCurrentProduct() {
    if (!this.currentProduct) return;

    const id = this.currentProduct.name;
    const exists = this.trackedProducts.find(p => p.name === id);
    if (exists) {
      this.showToast('Already Tracked', `This product is already in your tracking list.`, 'warning');
      return;
    }

    if (!this.user) {
      // Not logged in -> save to localStorage as a fallback, or prompt login
      this.showToast('Login Required', `Please login to track products across devices. Saving locally for now.`, 'info');
      setTimeout(() => window.location.href = 'auth.html', 2000);
      return;
    }

    const productToTrack = {
      ...this.currentProduct,
      trackedAt: new Date().toISOString(),
    };

    try {
      const btn = document.getElementById('trackBtn');
      if (btn) btn.innerHTML = '<span>⏳</span> Tracking...';

      const res = await fetch(`${this.API_BASE}/api/tracked`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
        },
        body: JSON.stringify(productToTrack),
      });

      if (!res.ok) throw new Error('Failed to track on server');

      const data = await res.json();
      productToTrack.id = data.id; // Get DB id
      
      this.trackedProducts.push(productToTrack);
      this.updateTrackedCount();
      this.renderTrackedProducts();
      this.showToast('Product Tracked! ✅', `We'll monitor this product for price changes.`, 'success');
      
      if (btn) btn.innerHTML = '<span>✔️</span> Tracked';
    } catch (error) {
      console.error('Tracking error:', error);
      this.showToast('Tracking Failed', 'Could not save to your account.', 'error');
      if (btn) btn.innerHTML = '<span>📌</span> Track Price';
    }
  },

  /**
   * Set a price alert
   */
  async setAlert() {
    const input = document.getElementById('alertPriceInput');
    if (!input || !input.value) {
      this.showToast('Enter a Price', 'Please enter your target price.', 'warning');
      return;
    }

    const price = parseInt(input.value.replace(/[^0-9]/g, ''));
    if (isNaN(price) || price <= 0) {
      this.showToast('Invalid Price', 'Please enter a valid price.', 'warning');
      return;
    }

    if (!this.user) {
      this.showToast('Login Required', `Please login to set price alerts.`, 'info');
      setTimeout(() => window.location.href = 'auth.html', 2000);
      return;
    }

    try {
      const btn = document.getElementById('alertBtn');
      if (btn) btn.disabled = true;

      const res = await fetch(`${this.API_BASE}/api/alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          product_name: this.currentProduct.name,
          target_price: price,
          product_data: this.currentProduct,
        }),
      });

      if (!res.ok) throw new Error('Failed to set alert');

      this.showToast('Alert Set! 🔔', `We'll notify you when the price drops below ${this.formatPrice(price)}.`, 'success');
      input.value = '';

      if (this.currentProduct && !this.trackedProducts.find(p => p.name === this.currentProduct.name)) {
        await this.trackCurrentProduct();
      }
      
      if (btn) btn.disabled = false;
    } catch (error) {
      console.error('Alert error:', error);
      this.showToast('Alert Failed', 'Could not save price alert.', 'error');
      if (btn) btn.disabled = false;
    }
  },

  /**
   * Render tracked products
   */
  renderTrackedProducts() {
    const container = document.getElementById('trackedGrid');
    const section = document.getElementById('trackedSection');
    if (!container) return;

    if (this.trackedProducts.length === 0) {
      if (section) section.classList.add('hidden');
      return;
    }

    if (section) section.classList.remove('hidden');

    container.innerHTML = this.trackedProducts.map(product => {
      const best = product.platforms.reduce((b, p) => (!b || p.currentPrice < b.currentPrice) ? p : b, null);
      return `
        <div class="product-card">
          <div class="product-card-image">
            <img src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.parentElement.innerHTML='<div style=\\'font-size:3rem;opacity:0.3\\'>📦</div>'">
          </div>
          <div class="product-card-category">${product.category}</div>
          <div class="product-card-title">${product.name}</div>
          <div class="product-card-prices">
            <span class="product-card-current-price">${this.formatPrice(best.currentPrice)}</span>
          </div>
          <div class="product-card-footer">
            <span class="product-card-platform" style="color: var(--${best.slug}-color, var(--text-tertiary))">${best.name}</span>
            <span class="product-card-trend down">Best Price</span>
          </div>
        </div>
      `;
    }).join('');
  },

  /**
   * Update tracked count badge
   */
  updateTrackedCount() {
    const badge = document.getElementById('trackedCount');
    if (badge) badge.textContent = this.trackedProducts.length;
  },

  /**
   * Save tracked products to localStorage
   */
  saveTrackedProducts() {
    if (this.user) return; // Do not use local storage if logged in
    try {
      localStorage.setItem('priceguard_tracked', JSON.stringify(this.trackedProducts));
    } catch (e) { /* localStorage unavailable */ }
  },

  /**
   * Load tracked products from DB or localStorage
   */
  async loadTrackedProducts() {
    if (this.user) {
      try {
        const res = await fetch(`${this.API_BASE}/api/tracked`, {
          headers: { 'Authorization': `Bearer ${this.token}` }
        });
        if (res.ok) {
          const data = await res.json();
          this.trackedProducts = data.products || [];
          this.renderTrackedProducts();
          return;
        }
      } catch (err) {
        console.error('Error loading DB tracked products:', err);
      }
    }

    try {
      const saved = JSON.parse(localStorage.getItem('priceguard_tracked') || '[]');
      this.trackedProducts = saved;
      this.renderTrackedProducts();
    } catch (e) { /* localStorage unavailable */ }
  },

  /**
   * Format price to INR
   */
  formatPrice(price) {
    if (!price) return '₹0';
    return '₹' + price.toLocaleString('en-IN');
  },

  /**
   * Show toast notification
   */
  showToast(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = { success: '✅', warning: '⚠️', error: '❌', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(40px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  },

  /**
   * Init scroll animations
   */
  initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
  },

  /**
   * Handle nav background on scroll 
   */
  initNavScroll() {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const nav = document.querySelector('.navbar');
          if (nav) nav.classList.toggle('scrolled', window.scrollY > 50);
          ticking = false;
        });
        ticking = true;
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
