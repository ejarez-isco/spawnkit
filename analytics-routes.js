const fs = require('fs');
const path = require('path');

// Analytics routes for SpawnKit
function createAnalyticsRoutes(app) {
  const LOG_PATH = path.join(process.env.HOME || '/home/apocyz_runner', 'spawnkit-analytics.log');
  
  // Track analytics event
  app.post('/api/analytics/track', (req, res) => {
    try {
      const { event, data = {} } = req.body;
      
      if (!event) {
        return res.status(400).json({ error: 'Event type required' });
      }
      
      const logEntry = {
        timestamp: new Date().toISOString(),
        event,
        data,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent') || 'unknown'
      };
      
      fs.appendFileSync(LOG_PATH, JSON.stringify(logEntry) + '\n');
      res.json({ success: true });
    } catch (error) {
      console.error('Analytics track error:', error);
      res.status(500).json({ error: 'Failed to track event' });
    }
  });
  
  // Get analytics report
  app.get('/api/analytics/report', (req, res) => {
    try {
      if (!fs.existsSync(LOG_PATH)) {
        return res.json({
          pageViews: 0,
          ctaClicks: 0,
          checkoutStarts: 0,
          signups: 0,
          conversionRate: 0
        });
      }
      
      const logContent = fs.readFileSync(LOG_PATH, 'utf8');
      const entries = logContent.trim().split('\n')
        .filter(line => line.trim())
        .map(line => {
          try {
            return JSON.parse(line);
          } catch (e) {
            return null;
          }
        })
        .filter(entry => entry);
      
      const today = new Date().toISOString().split('T')[0];
      const todayData = entries.filter(entry => entry.timestamp.startsWith(today));
      
      const pageViews = todayData.filter(e => e.event === 'page_view').length;
      const ctaClicks = todayData.filter(e => e.event === 'cta_click').length;
      const checkoutStarts = todayData.filter(e => e.event === 'checkout_start').length;
      const signups = todayData.filter(e => e.event === 'signup_complete').length;
      
      const conversionRate = pageViews > 0 ? ((signups / pageViews) * 100).toFixed(2) : 0;
      
      res.json({
        pageViews,
        ctaClicks,
        checkoutStarts,
        signups,
        conversionRate: parseFloat(conversionRate)
      });
    } catch (error) {
      console.error('Analytics report error:', error);
      res.status(500).json({ error: 'Failed to generate report' });
    }
  });
}

module.exports = createAnalyticsRoutes;