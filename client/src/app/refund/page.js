import PolicyPage from '../../components/PolicyPage.js';

const sections = [
  ["Test payments only","Fluent is a personal project. Checkout simulates a ₹50 order for 5 credits once per account. Use only test details. No real money changes hands, so there is no payment to refund or subscription to cancel."],
  ["Missing credits","Open Billing and choose Check payment for your pending demo order. If the balance still looks wrong, contact us with the order ID. Never send payment credentials."],
  ["Failed sessions and parsing","A failed resume analysis returns the reserved credit. Leaving early or running out of time does not return interview credits. You can rejoin before the deadline at no extra charge. If a technical issue interrupts an interview, contact us with the session ID for review."],
];

export default function Page() {
  return <PolicyPage title="Refund & Cancellation Policy" sections={sections}/>;
}
