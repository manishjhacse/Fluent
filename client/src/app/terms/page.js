import PolicyPage from '../../components/PolicyPage.js';

const sections = [
  ["Using Fluent","By registering or using Fluent, you agree to these terms. Use an email address you control, keep your account secure and report unauthorized activity promptly. You must be legally able to enter into this agreement and authorize any purchase you make."],
  ["Practice and AI feedback","Fluent provides simulated interviews, resume analysis and practice reports. AI questions, scores, transcription and code reviews may contain errors. Submitted code is reviewed by AI without being executed. A score does not guarantee employment or predict a hiring decision."],
  ["Your credits","Each new verified account receives 5 free credits once. Credits do not expire. They are tied to your account, cannot be transferred or exchanged for cash and can only be used for Fluent services."],
  ["When credits are used","Resume parsing costs 1 credit per upload. Easy and medium interviews of up to 20 minutes cost 2 credits. A hard interview or any interview longer than 20 minutes costs 3 credits in total. We charge when the session is created, before the camera check. Resuming the same session and viewing its report cost no additional credits."],
  ["One-time payments","Choose 1 to 10,000 whole credits per order at ₹10 each. Review the total in Indian rupees before authorizing payment through Razorpay. Credits are added after payment verification. There are no monthly or annual plans, recurring fees or automatic renewals. See the refund policy for failed payments and service issues."],
  ["Your content and conduct","Only upload material you have permission to use. You retain your rights to it and allow us to process it to deliver the service. Do not submit confidential employer data, interfere with other accounts, manipulate billing or create accounts to abuse free credits. We may restrict access for abuse or security risks."],
  ["Changes and disputes","Updated prices apply to future purchases. We publish changes here with a revised date. Contact us about a dispute using the email below. These terms preserve applicable consumer rights and any remedies available under Indian law."],
];

export default function Page() {
  return <PolicyPage title="Terms of Service" sections={sections}/>;
}
