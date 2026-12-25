# Fluent demo checkout

Fluent is a personal project. Each verified account starts with 5 practice credits and can receive 5 additional credits once through Razorpay test mode. There are no real purchases, charges or invoices. Past balances and records are retained. Resolve outstanding legacy paid orders before switching to this version.

## Deployment

1. On the backend set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to a matching Razorpay test pair. Keep NODE_ENV=production on the deployed server. Live keys are rejected.
2. For recovery, enable automatic capture and create a test-mode webhook for payment.captured and order.paid at /api/payments/webhook. Use a dedicated matching RAZORPAY_WEBHOOK_SECRET. Without this, use the signed checkout callback or Check payment in Billing.
3. Verify the unique userId index on subscriptions and the partial unique indexes for Razorpay IDs and per-user demo orders on payments. Preserve the demoOrderId field when updating wallets.
4. Recreate the API container after changes. Try closing and reopening checkout, completing one test payment, and replaying the callback. Check that only 5 credits were added and no further checkout is available.

The test order amount is 5,000 paise. The server verifies the captured amount, currency, order and payment IDs and atomically sets the wallet marker with the increment. A pending order is reused. Finish pending checkouts before rotating keys.

If a service stops during a resume parse or session creation, check the affected user balance and activity before issuing an adjustment. The ordinary failure handlers restore deductions, but a process interruption can require manual reconciliation.

Review historical ImageKit files separately. Private upload settings apply only to new files. Confirm the storage endpoint matches IMAGEKIT_URL_ENDPOINT before testing downloads.

