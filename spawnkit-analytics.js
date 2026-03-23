#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Determine log path based on environment
const LOG_PATH = process.env.NODE_ENV === 'production' 
  ? path.join(process.env.HOME || '/home/apocyz_runner', 'spawnkit-analytics.log')
  : './spawnkit-analytics.log';

function readAnalyticsData() {
  if (!fs.existsSync(LOG_PATH)) {
    return [];
  }
  
  const logContent = fs.readFileSync(LOG_PATH, 'utf8');
  return logContent.trim().split('\n')
    .filter(line => line.trim())
    .map(line => {
      try {
        return JSON.parse(line);
      } catch (e) {
        return null;
      }
    })
    .filter(entry => entry);
}

function generateReport() {
  const data = readAnalyticsData();
  const today = new Date().toISOString().split('T')[0];
  const todayData = data.filter(entry => entry.timestamp.startsWith(today));
  
  // Count events
  const pageViews = todayData.filter(e => e.event === 'page_view').length;
  const ctaClicks = todayData.filter(e => e.event === 'cta_click').length;
  const checkoutStarts = todayData.filter(e => e.event === 'checkout_start').length;
  const signups = todayData.filter(e => e.event === 'signup_complete').length;
  
  // Calculate conversion rates
  const ctaRate = pageViews > 0 ? ((ctaClicks / pageViews) * 100).toFixed(1) : '0.0';
  const checkoutRate = pageViews > 0 ? ((checkoutStarts / pageViews) * 100).toFixed(1) : '0.0';
  const conversionRate = pageViews > 0 ? ((signups / pageViews) * 100).toFixed(2) : '0.00';
  
  console.log('📊 SpawnKit Conversion Report (Today)');
  console.log('────────────────────────────────────────');
  console.log(`Page Views:       ${pageViews}`);
  console.log(`CTA Clicks:       ${ctaClicks} (${ctaRate}%)`);
  console.log(`Checkout Starts:  ${checkoutStarts} (${checkoutRate}%)`);
  console.log(`Signups:         ${signups}`);
  console.log(`Conversion Rate: ${conversionRate}%`);
  console.log('────────────────────────────────────────');
  
  if (todayData.length === 0) {
    console.log('No analytics data found for today.');
  }
}

if (require.main === module) {
  const command = process.argv[2];
  
  if (command === 'report') {
    generateReport();
  } else {
    console.log('Usage: node spawnkit-analytics.js report');
  }
}

module.exports = { readAnalyticsData, generateReport };