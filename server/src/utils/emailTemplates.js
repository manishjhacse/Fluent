import { UNIT_PAISE } from '../services/credits.js';

const support = 'jhamanish.cse25@gmail.com';
const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const money = amount => '₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const greet = user => user.name?.trim() ? 'Hi ' + user.name.trim() + ', ' : '';
const site = () => (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

function details(rows) {
  return `<table ${table} bgcolor="#f3f6fd" style="border-radius:14px;border:1px solid #e1e8f6">
    ${rows.map(([key, value], i) => {
      const cell = 'padding:15px 18px;font-size:14px;line-height:21px;' + (i ? 'border-top:1px solid #dce5f5;' : '');
      const long = String(value).length > 14;
      return `<tr><td class="field${long ? ' stacked-key' : ''}" style="${cell}color:#475d7b">${escape(key)}</td>
        <td class="field${long ? ' stacked-value' : ''}" align="right" style="${cell}color:#11284d;font-weight:bold;${long ? 'overflow-wrap:anywhere;word-break:break-word' : 'white-space:nowrap'}">${escape(value)}</td></tr>`;
    }).join('')}
  </table>`;
}

function render({ tag, subject, preview, label, title, intro, rows, code, note, action }) {
  const href = action && site() + action[1];
  const text = [
    'Fluent', title, intro, code && code + ' (valid for 10 minutes)',
    rows?.map(([key, value]) => key + '  ' + value).join('\n'), note,
    action && action[0] + '  ' + href, 'Contact Fluent  ' + support,
  ].filter(Boolean).join('\n\n');
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${escape(subject)}</title>
<style>
  table{border-spacing:0} a{color:#234fd0}
  @media screen and (max-width:540px){
    .outer{padding:14px 8px!important}.card{padding:26px 20px!important}
    h1{font-size:34px!important;line-height:39px!important}
    .digits{font-size:32px!important;letter-spacing:5px!important}
    .brand{width:106px!important;height:auto!important}
    .field{padding:12px!important}
    .stacked-key,.stacked-value{display:block!important;text-align:left!important}
    .stacked-key{padding-bottom:2px!important}
    .stacked-value{padding-top:0!important;border-top:0!important}
    .label{font-size:10px!important;letter-spacing:1px!important}
  }
</style></head>
<body style="margin:0;background:#edf2fa;color:#11284d;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escape(preview)}${'&#847;&nbsp;'.repeat(70)}</div>
<table ${table} bgcolor="#edf2fa"><tr><td class="outer" align="center" style="padding:40px 12px">
<!--[if mso]><table role="presentation" width="584"><tr><td><![endif]-->
<table ${table} bgcolor="#ffffff" style="max-width:584px;border:1px solid #dbe4f3;border-radius:22px">
<tr><td class="card" style="padding:36px 42px 32px">
  <table ${table}><tr>
    <td><img class="brand" src="cid:fluent-logo" width="130" height="39" alt="Fluent" style="display:block;font-size:26px;font-weight:bold;color:#102345"></td>
    <td align="right" class="label" style="font-size:11px;letter-spacing:1.6px;color:#3957a4;font-weight:bold">${escape(label)}</td>
  </tr></table>
  <div style="margin-top:26px;border-top:1px solid #e1e8f6;font-size:1px;line-height:1px">&nbsp;</div>
  <h1 style="margin:30px 0 14px;color:#102345;font:normal 42px/48px Georgia,'Times New Roman',serif;letter-spacing:-1px">${escape(title)}</h1>
  <p style="margin:0 0 24px;color:#425674;font-size:16px;line-height:26px;overflow-wrap:anywhere">${escape(intro)}</p>
  ${code ? `<table ${table} bgcolor="#122950" style="border-radius:16px"><tr><td align="center" style="padding:26px 6px">
    <div style="color:#b9d9ff;font-size:11px;font-weight:bold;letter-spacing:2px">ONE-TIME CODE</div>
    <div class="digits" dir="ltr" style="color:#ffffff;font:bold 44px/64px 'Courier New',monospace;letter-spacing:9px;padding-left:9px">${escape(code)}</div>
    <div style="color:#d4e5ff;font-size:14px;line-height:20px">Expires in 10 minutes</div>
  </td></tr></table>` : details(rows)}
  <p style="margin:22px 0 0;color:#465b78;font-size:15px;line-height:24px">${escape(note)}</p>
  ${action ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px"><tr>
    <td bgcolor="#2453dd" style="border-radius:10px;mso-padding-alt:15px 24px">
      <a href="${escape(href)}" style="display:inline-block;padding:15px 24px;font-size:15px;line-height:20px;font-weight:bold;text-decoration:none;color:#ffffff">${escape(action[0])} &nbsp;→</a>
    </td></tr></table>` : ''}
  <p style="margin:30px 0 0;padding-top:21px;border-top:1px solid #e1e8f6;font-size:13px;line-height:21px;color:#526582">
    Need help? <a href="mailto:${support}" style="color:#234fd0;text-decoration:underline">Contact Fluent support</a>
  </p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
<p style="margin:20px 0 0;color:#536989;font-size:12px;line-height:18px">© ${new Date().getFullYear()} Fluent &nbsp; · &nbsp; Interview practice</p>
</td></tr></table></body></html>`;
  return { tag, subject, html, text };
}

export function welcome(user) {
  return render({
    tag: 'welcome', subject: 'Welcome to Fluent — your 5 free credits are ready',
    preview: 'Use your credits for resume analysis and practice interviews.',
    label: 'GETTING STARTED', title: 'Welcome to Fluent.',
    intro: greet(user) + 'your account is ready. You have 5 free credits to practice for your next interview.',
    rows: [['Resume analysis', '1 credit'], ['Easy or medium interview, up to 20 minutes', '2 credits'], ['Hard interview or any session over 20 minutes', '3 credits']],
    note: 'You can use all five credits for a resume analysis and two 20-minute interviews on medium difficulty. Try the demo checkout once for 5 extra credits. No money is charged.',
    action: ['Open dashboard', '/dashboard'],
  });
}

export function otpEmail(otp, type = 'verification') {
  const reset = type === 'reset';
  return render({
    tag: reset ? 'reset' : 'verification',
    subject: reset ? 'Your Fluent password reset code' : 'Your Fluent email verification code',
    preview: 'Your one-time code expires in 10 minutes. Keep it private.',
    label: 'ACCOUNT SECURITY', title: reset ? 'Reset your password' : 'Verify your email',
    intro: reset ? 'Enter this code on the Fluent password reset screen to choose a new password.' : 'Enter this code on the Fluent verification screen to activate your account.',
    code: String(otp),
    note: 'Never share this code. Fluent support will never ask for it. ' + (reset ? 'If you didn’t request a reset, ignore this email. Your password hasn’t changed.' : 'If you didn’t create a Fluent account, you can ignore this email.'),
  });
}

export function passwordChanged(user) {
  const date = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  return render({
    tag: 'security', subject: 'Your Fluent password was changed',
    preview: 'Review this change and reset your password if you don’t recognise it.',
    label: 'ACCOUNT SECURITY', title: 'Password changed',
    intro: 'Your Fluent password has been updated. If you made this change, you’re all set.',
    rows: [['Account', user.email], ['Changed on', date + ' IST']],
    note: 'If you didn’t make this change, reset your password immediately and contact Fluent support.',
    action: ['Reset password', '/forgot-password'],
  });
}

export function receipt(user, credits, amount, paymentId) {
  return render({
    tag: 'payment', subject: 'Your Fluent demo credits',
    preview: 'Your test payment is complete. No money was charged.',
    label: 'TEST MODE', title: 'Demo credits added',
    intro: greet(user) + 'we’ve added ' + credits + (credits === 1 ? ' credit' : ' credits') + ' to your Fluent account.',
    rows: [['Credits added', credits], ['Demo unit price', money(UNIT_PAISE / 100)], ...(paymentId ? [['Payment ID', paymentId]] : []), ['Simulated total', money(amount)]],
    note: 'No money was charged. This completes your one-time demo top-up. Fluent is a personal project and does not sell credits.',
    action: ['View billing history', '/dashboard/billing'],
  });
}
