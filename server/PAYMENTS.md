# Fluent credit checkout

The API uses Razorpay Orders and Standard Checkout. Production checkout stays disabled with test keys, missing credentials or a missing or reused webhook secret. Never put the secret values in client code or a public environment variable.

## Deployment

1. Use separate databases and credentials for testing and production. Test payments can add credits to the database used by the test server. Use test keys only in an isolated non-production environment.
2. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the backend. Use a live pair for production. Set FRONTEND_URL to the exact HTTPS frontend origin. Set TRUST_PROXY_HOPS only when the reverse proxy topology is known and direct connections to the server are restricted.
3. Enable automatic capture in Razorpay. Configure an HTTPS webhook at the backend path `/api/payments/webhook` for `payment.captured` and `order.paid`. Set the same dedicated secret in the dashboard and RAZORPAY_WEBHOOK_SECRET. Forward the original body and X-Razorpay-Signature unchanged.
4. Verify that MongoDB has the unique userId index on subscriptions and the partial unique order and payment indexes on payments. Retain the existing subscriptions collection. Existing balances carry over, and only newly verified accounts get the new 5-credit grant.
5. Before rollout, reconcile any old paid orders that remain pending. Old plan orders cannot be fulfilled by the new checkout. Review existing test credits and orders before switching environments. Do not mix test and live data.
6. Restart the API after setting secrets. Confirm checkout in an isolated test environment, including closing the browser after successful checkout and using Check payment. Compare the captured amount with the credited quantity, invoice and payment history. Repeated notifications must leave the balance unchanged. Verify email delivery separately.

## Operations

Each order accepts 1 to 10,000 credits at 1,000 paise per credit. Both checkout verification and authenticated order recovery check Razorpay directly. Fulfillment uses the order ID as the wallet deduplication key. Keep that history intact. An interrupted invoice or status write can be retried using the same order. Retain access to pending orders when rotating API keys.

Refunds and disputes require manual review. Verify the original order, payment, user and credits used before approving any refund. Process monetary refunds through Razorpay and reconcile the corresponding credits, invoice and reporting records manually. No automatic refund or chargeback reversal runs in this version. Never ask for OTPs, card details or UPI PINs.

If a service stops during a resume parse or session creation, check the affected user balance and activity before issuing an adjustment. The ordinary failure handlers restore deductions, but a process interruption can require manual reconciliation.

Review historical ImageKit files separately. Private upload settings apply only to new files. Confirm the storage endpoint matches IMAGEKIT_URL_ENDPOINT before testing downloads.

