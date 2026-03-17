#!/usr/bin/env node

/**
 * SpawnKit Webhook Handler - Lemon Squeezy Integration
 * Handles subscription_created and subscription_cancelled events
 * Triggers server provisioning and termination via shell scripts
 */

const crypto = require('crypto');
const { exec } = require('child_process');
const fs = require('fs');

// Webhook secret from Lemon Squeezy
const WEBHOOK_SECRET = 'spawnkit_webhook_secret_2026';

// Paths to provisioning scripts
const PROVISION_SCRIPT = '/Users/apocys/.openclaw/workspace/scripts/provision-spawnkit-customer.sh';
const TERMINATE_SCRIPT = '/Users/apocys/.openclaw/workspace/scripts/terminate-spawnkit-customer.sh';

/**
 * Verify webhook signature
 */
function verifySignature(payload, signature) {
    const expectedSignature = crypto
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(payload, 'utf8')
        .digest('hex');
    
    return crypto.timingSafeEqual(
        Buffer.from(`sha256=${expectedSignature}`, 'utf8'),
        Buffer.from(signature, 'utf8')
    );
}

/**
 * Execute shell script with logging
 */
function executeScript(script, customerId, customerData) {
    return new Promise((resolve, reject) => {
        const env = {
            ...process.env,
            CUSTOMER_ID: customerId,
            CUSTOMER_EMAIL: customerData.email || 'unknown@example.com',
            CUSTOMER_NAME: customerData.name || 'Unknown Customer'
        };
        
        console.log(`Executing: ${script} for customer ${customerId}`);
        
        exec(script, { env }, (error, stdout, stderr) => {
            if (error) {
                console.error(`Script execution failed:`, error);
                console.error(`stderr:`, stderr);
                reject(error);
            } else {
                console.log(`Script completed successfully:`, stdout);
                resolve(stdout);
            }
        });
    });
}

/**
 * Handle subscription_created event
 */
async function handleSubscriptionCreated(event) {
    const subscription = event.data;
    const customerId = subscription.attributes.customer_id;
    const customerEmail = subscription.meta?.custom_data?.email || subscription.attributes.customer_email;
    
    console.log(`New subscription created for customer ${customerId}`);
    
    try {
        await executeScript(PROVISION_SCRIPT, customerId, {
            email: customerEmail,
            name: subscription.meta?.custom_data?.name || 'Customer'
        });
        
        // Log successful provisioning
        const logEntry = {
            timestamp: new Date().toISOString(),
            event: 'subscription_created',
            customer_id: customerId,
            subscription_id: subscription.id,
            status: 'provisioned'
        };
        
        fs.appendFileSync('/tmp/spawnkit-provisioning.log', JSON.stringify(logEntry) + '\n');
        
    } catch (error) {
        console.error('Provisioning failed:', error);
        
        // Log failed provisioning
        const logEntry = {
            timestamp: new Date().toISOString(),
            event: 'subscription_created',
            customer_id: customerId,
            subscription_id: subscription.id,
            status: 'failed',
            error: error.message
        };
        
        fs.appendFileSync('/tmp/spawnkit-provisioning.log', JSON.stringify(logEntry) + '\n');
        throw error;
    }
}

/**
 * Handle subscription_cancelled event
 */
async function handleSubscriptionCancelled(event) {
    const subscription = event.data;
    const customerId = subscription.attributes.customer_id;
    
    console.log(`Subscription cancelled for customer ${customerId}`);
    
    try {
        await executeScript(TERMINATE_SCRIPT, customerId, {
            email: subscription.attributes.customer_email
        });
        
        // Log successful termination
        const logEntry = {
            timestamp: new Date().toISOString(),
            event: 'subscription_cancelled',
            customer_id: customerId,
            subscription_id: subscription.id,
            status: 'terminated'
        };
        
        fs.appendFileSync('/tmp/spawnkit-provisioning.log', JSON.stringify(logEntry) + '\n');
        
    } catch (error) {
        console.error('Termination failed:', error);
        
        // Log failed termination
        const logEntry = {
            timestamp: new Date().toISOString(),
            event: 'subscription_cancelled',
            customer_id: customerId,
            subscription_id: subscription.id,
            status: 'failed',
            error: error.message
        };
        
        fs.appendFileSync('/tmp/spawnkit-provisioning.log', JSON.stringify(logEntry) + '\n');
        throw error;
    }
}

/**
 * Main webhook handler
 */
function handleWebhook(payload, signature) {
    // Verify signature
    if (!verifySignature(payload, signature)) {
        throw new Error('Invalid webhook signature');
    }
    
    const event = JSON.parse(payload);
    console.log(`Received webhook: ${event.meta.event_name}`);
    
    switch (event.meta.event_name) {
        case 'subscription_created':
            return handleSubscriptionCreated(event);
            
        case 'subscription_cancelled':
            return handleSubscriptionCancelled(event);
            
        default:
            console.log(`Unhandled event: ${event.meta.event_name}`);
            return Promise.resolve();
    }
}

module.exports = { handleWebhook };

// CLI usage
if (require.main === module) {
    const payload = process.argv[2];
    const signature = process.argv[3];
    
    if (!payload || !signature) {
        console.error('Usage: node spawnkit-webhook-handler.js <payload> <signature>');
        process.exit(1);
    }
    
    handleWebhook(payload, signature)
        .then(() => {
            console.log('Webhook processed successfully');
            process.exit(0);
        })
        .catch(error => {
            console.error('Webhook processing failed:', error);
            process.exit(1);
        });
}