import PolicyPage from '../../components/PolicyPage.js';

const sections = [
  ["Before you pay","Each purchase is a one-time top-up at ₹10 per credit. Review the quantity and total before paying. You can close checkout before authorizing payment. Closing the window after authorization may leave a payment in progress. There is no recurring plan to cancel."],
  ["If you were charged but credits are missing","Go to Dashboard → Billing → Recent orders and select Check payment. If the order is still pending, contact us before paying again. We check your Razorpay reference and account balance and will deliver missing credits or arrange a refund for a verified charge that cannot be fulfilled."],
  ["Duplicate charges and unauthorized payments","Report duplicate or unrecognized charges promptly. Contact your bank or payment provider immediately if you suspect fraud. We investigate payment records and refund verified duplicate charges to the original payment method."],
  ["Failed sessions and parsing","We return the reserved credit when a resume upload or analysis fails. If a technical issue prevents you from using a paid session, email us within 7 days if possible. We restore credits for verified service failures. Choosing to leave a working session early or deleting a parsed resume does not automatically restore credits."],
  ["How to request a review","Email us from your account address with the transaction date, amount, order or payment ID and a description of the issue. For an interview issue include the session ID. We review requests for unused purchases individually. Used credits are generally non-refundable unless the service was defective or a refund is required by law. Free credits have no cash value."],
  ["Refund processing","We confirm the outcome by email. Approved monetary refunds go back through the original payment method. Posting time depends on Razorpay and your bank. Credits associated with a refunded purchase are subject to reversal. Nothing in this policy limits your statutory rights."],
];

export default function Page() {
  return <PolicyPage title="Refund & Cancellation Policy" sections={sections}/>;
}
