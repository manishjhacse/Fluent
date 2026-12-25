import PolicyPage from '../../components/PolicyPage.js';

const sections = [
  ["Account and practice data","Fluent processes your name, email, login and verification information, profile, uploaded resumes, extracted text, interview answers, submitted code, speech metrics, reports and usage history to provide practice sessions and protect accounts."],
  ["Camera and speech","The interview camera preview stays on your device. Fluent does not record or upload video. Your microphone starts muted. When you choose Speak, your browser may send audio to its speech recognition provider. Voice playback may also use an online browser service. You can type answers and review transcripts before submission."],
  ["AI and file processing","We use ImageKit for resume storage and DeepSeek for resume analysis, question generation, feedback, coding estimates and reports. We save a private summary of skills, projects and experience with your parsed resume. DeepSeek receives relevant resume and profile information to tailor questions, along with answers and code for evaluation. The summary is excluded from shared reports. We use email services for verification and receipts. Providers may process data outside India. Remove unnecessary sensitive details before uploading."],
  ["Payments","Razorpay processes simulated payments in test mode. Use only test details. Fluent stores your account ID, order and payment references, transaction status, amount, credit quantity and billing records to verify demo credits, prevent duplicate crediting and handle disputes."],
  ["Sessions and sharing","We use browser storage and cookies to maintain login sessions. Anyone with a report link can see your name, interview details, scores, grade, answered count, hiring signal, AI summary, strengths and improvement suggestions. Feedback may describe topics you discussed. The shared page excludes the transcript, questions, submitted answers, code and grammar score. The practice leaderboard can display your name, role and performance to other signed-in users. Authorized administrators can access relevant records for support, security and service operations."],
  ["Retention and requests","You can remove uploaded resumes in your dashboard. Removing a file does not automatically erase profile details, past answers or reports. We keep account and practice records to provide your history and retain billing and security records as needed for legal obligations and disputes. Contact us to request access, correction, deletion or withdrawal of consent. We may verify your identity first."],
];

export default function Page() {
  return <PolicyPage title="Privacy Policy" sections={sections}/>;
}
