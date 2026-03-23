#!/usr/bin/env node

/**
 * SpawnKit Analytics API
 * Handles event tracking from the landing page
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

// Use appropriate log location based on environment
const ANALYTICS_LOG = process.env.SPAWNKIT_ANALYTICS_LOG || 
    path.join(os.homedir(), 'spawnkit-analytics.log');

/**
 * Main analytics route handler
 */
module.exports = async function analyticsRoutes(req, res, ctx) {
    const { readBody } = ctx;
    
    // CORS headers are already handled at server level
    
    if (req.url === '/api/analytics/track' && req.method === 'POST') {
        // Track analytics event
        try {
            const body = await readBody(req);
            if (!body) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON body' }));
                return true;
            }
            
            const { event, timestamp, url, referrer, userAgent, ...data } = body;
        
            // Validate required fields
            if (!event || !timestamp) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Missing required fields' }));
                return true;
            }
            
            // Build log entry
            const logEntry = {
                timestamp,
                event,
                url: url || req.headers.referer || req.url,
                referrer: referrer || 'direct',
                ip: req.connection.remoteAddress || req.headers['x-forwarded-for'] || req.socket.remoteAddress,
                userAgent: userAgent || req.headers['user-agent'],
                ...data
            };
            
            // Write to log file
            fs.appendFileSync(ANALYTICS_LOG, JSON.stringify(logEntry) + '\n');
            
            console.log(`📊 Analytics: ${event}`, data);
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true }));
            return true;
            
        } catch (error) {
            console.error('Analytics tracking error:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Failed to track event' }));
            return true;
        }
    }
    
    if (req.url === '/api/analytics/report' && req.method === 'GET') {
        // Get analytics report
        try {
            const report = {
                pageViews: 0,
                ctaClicks: 0,
                checkoutStarts: 0,
                signups: 0,
                conversionRate: '0%'
            };
            
            if (fs.existsSync(ANALYTICS_LOG)) {
                const logs = fs.readFileSync(ANALYTICS_LOG, 'utf-8')
                    .split('\n')
                    .filter(line => line.trim())
                    .map(line => JSON.parse(line));
                
                const today = new Date().toISOString().split('T')[0];
                const todayLogs = logs.filter(log => log.timestamp.startsWith(today));
                
                report.pageViews = todayLogs.filter(log => log.event === 'page_view').length;
                report.ctaClicks = todayLogs.filter(log => log.event === 'cta_click').length;
                report.checkoutStarts = todayLogs.filter(log => log.event === 'checkout_start').length;
                report.signups = todayLogs.filter(log => log.event === 'signup_complete').length;
                
                const conversionRate = report.pageViews > 0 ? ((report.signups / report.pageViews) * 100).toFixed(2) : 0;
                const ctaConversion = report.pageViews > 0 ? ((report.ctaClicks / report.pageViews) * 100).toFixed(1) : 0;
                const checkoutConversion = report.ctaClicks > 0 ? ((report.checkoutStarts / report.ctaClicks) * 100).toFixed(1) : 0;
                
                report.conversionRate = `${conversionRate}%`;
                report.ctaConversion = `${ctaConversion}%`;
                report.checkoutConversion = `${checkoutConversion}%`;
                report.events = todayLogs.slice(-10); // Last 10 events
            }
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(report));
            return true;
            
        } catch (error) {
            console.error('Analytics report error:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Failed to generate report' }));
            return true;
        }
    }
    
    // Route not handled
    return false;
};