import PolicyPage from '../../components/PolicyPage.js';

const sections = [
  ["Using Fluent","By registering or using Fluent, you agree to these terms. Use an email address you control, keep your account secure and report unauthorized activity promptly. You must be legally able to enter into this agreement."],
  ["Practice and AI feedback","Fluent provides simulated interviews, resume analysis and practice reports. AI questions, scores, transcription and code reviews may contain errors. Submitted code is reviewed by AI without being executed. A score does not guarantee employment or predict a hiring decision."],
  ["Your credits","Each new verified account receives 5 free credits once. Credits do not expire. They are tied to your account, cannot be transferred or exchanged for cash and can only be used for Fluent services."],
  ["When credits are used","Resume parsing costs 1 credit per upload. Easy and medium interviews of up to 30 minutes cost 2 credits. A hard interview or any interview longer than 30 minutes costs 3 credits in total. We charge when the session is created, before the camera check. The timer runs continuously from first join. Leaving, ending early or running out of time does not return credits. Rejoining before the deadline and viewing its report cost no additional credits."],
  ["Demo checkout","Fluent is a personal project. One verified Razorpay test checkout adds 5 extra credits per account. The displayed ₹50 is simulated. Use only test details. No money is collected and no further purchases are available."],
  ["Your content and conduct","Only upload material you have permission to use. You retain your rights to it and allow us to process it to deliver the service. Do not submit confidential employer data, interfere with other accounts, manipulate billing or create accounts to abuse free credits. We may restrict access for abuse or security risks."],
  ["Changes and disputes","We publish changes here with a revised date. Contact us about a dispute using the email below. These terms preserve applicable consumer rights and any remedies available under Indian law."],
];

export default function Page() {
  return <PolicyPage title="Terms of Service" sections={sections}/>;
}
