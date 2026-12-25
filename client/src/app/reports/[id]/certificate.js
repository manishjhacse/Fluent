export function publicReportUrl(token) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
  return new URL('/reports/share/' + encodeURIComponent(token), origin).href;
}

// Draw at export resolution so the PNG does not depend on the viewport or device scale.
export async function certificateFile(report) {
  const canvas = document.createElement('canvas');
  canvas.width = 1800;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const logo = new Image();
  logo.src = '/logo.png';
  await logo.decode();
  const fonts = getComputedStyle(document.documentElement);
  const sans = fonts.getPropertyValue('--font-body').trim() || 'Arial, sans-serif';
  const serif = fonts.getPropertyValue('--font-display').trim() || 'Georgia, serif';
  await Promise.allSettled([document.fonts.load('400 80px ' + serif), document.fonts.load('600 32px ' + sans)]);
  const navy = '#102647';
  const gold = '#ad8140';
  const slate = '#465b75';
  const fullTurn = Math.PI * 2;
  function text(value, y, size, color, {
    x = 900, font = sans, weight = 400, width = 1440, spacing = 0, align = 'center',
  } = {}) {
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.letterSpacing = spacing + 'px';
    ctx.font = weight + ' ' + size + 'px ' + font;
    const measured = ctx.measureText(value).width;
    if (measured > width) ctx.font = weight + ' ' + Math.max(28, Math.floor(size * width / measured)) + 'px ' + font;
    ctx.fillText(value, x, y, width);
  }
  function rule(x, y, width) {
    ctx.fillStyle = '#c4a56e';
    ctx.fillRect(x, y, width, 2);
  }
  function diamond(x, y, radius) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = gold;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, 1800, 1200);
  ctx.fillStyle = '#fffefa';
  ctx.fillRect(26, 26, 1748, 1148);
  // Mirror the engraved lines at the two upper corners.
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(side === 1 ? 26 : 1774, 26);
    ctx.scale(side, 1);
    ctx.strokeStyle = '#315d932e';
    for (let i = 0; i < 44; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 490 - i * 9);
      ctx.bezierCurveTo(140 + i * 6, 160, 45, 40 + i * 5, 620 - i * 12, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.strokeStyle = '#c4a56e';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, 1692, 1092);
  for (const x of [54, 1746]) {
    for (const y of [54, 1146]) diamond(x, y, 9);
  }

  ctx.drawImage(logo, 772, 96, 256, 256 * logo.height / logo.width);
  text('Certificate of Completion', 343, 134, navy, { font: serif });
  rule(595, 421, 127);
  rule(1078, 421, 127);
  text('PRESENTED TO', 430, 24, '#89632e', { weight: 600, spacing: 5 });
  text(report.userId.name.trim(), 567, 104, '#153c76', { weight: 600 });
  text('for completing a mock interview for the role of', 655, 35, slate);
  text(report.role, 740, 56, navy, { weight: 600 });
  const format = [report.interviewType || report.type, report.difficulty].filter(Boolean)
    .map(s => s.charAt(0).toUpperCase() + s.slice(1).replaceAll('_', ' ')).join(' · ');
  if (format) text(format, 802, 30, slate);

  rule(140, 864, 575);
  rule(1085, 864, 575);
  diamond(715, 865, 5);
  diamond(1085, 865, 5);
  const date = new Date(report.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
  const left = { x: 145, align: 'left', width: 550 };
  text('DATE OF COMPLETION', 969, 23, slate, { ...left, spacing: 3, weight: 600 });
  text(date, 1038, 43, navy, { ...left, weight: 600 });

  // Keep the score seal independent of the QR code and its white margin.
  ctx.save();
  ctx.translate(900, 974);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  for (let i = 0; i < 48; i++) {
    ctx.rotate(fullTurn / 48);
    ctx.beginPath();
    ctx.ellipse(0, -104, 29, 41, 0, 0, fullTurn);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 124, 0, fullTurn);
  ctx.fillStyle = navy;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 115, 0, fullTurn);
  ctx.strokeStyle = '#e4c991';
  ctx.stroke();
  ctx.restore();
  text('SCORE / 100', 920, 19, '#f5d89e', { spacing: 2, weight: 600 });
  text(String(report.overallScore), 994, 76, '#ffffff', { weight: 600 });
  if (report.grade) text('Grade ' + report.grade, 1045, 25, '#f5d89e', { width: 150 });

  if (report.shareToken) {
    const { default: QRCode } = await import('qrcode');
    const qr = await QRCode.toCanvas(publicReportUrl(report.shareToken), {
      width: 224, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#102647' },
    });
    ctx.drawImage(qr, 1456, 888);
    const right = { x: 1420, align: 'right', width: 340 };
    text('Scan to verify', 988, 34, navy, { ...right, weight: 600 });
    text('View the public report', 1033, 26, slate, right);
  } else {
    text('Issued by Fluent', 1014, 36, navy, { x: 1655, align: 'right' });
  }

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export unavailable');
  const role = report.role.replace(/[^a-z0-9]+/gi, '-').slice(0, 50);
  return new File([blob], 'Fluent-' + role + '-' + report._id.slice(-8) + '.png', { type: blob.type });
}

export function certificatePost(report, link) {
  const format = report.type || report.interviewType;
  const intro = 'I completed a ' + (format ? format.toLowerCase() + ' ' : '') +
    'mock interview for the ' + report.role + ' role on Fluent and scored ' + report.overallScore + '/100.';
  const skills = (report.skills || []).filter(skill => Number.isFinite(skill.score) && !/grammar/i.test(skill.name));
  const best = skills.reduce((a, b) => !a || b.score > a.score ? b : a, null);
  const highlight = best && best.score >= 70 && skills.some(s => s.score < best.score)
    ? '\n\nOne of my strongest areas was ' + best.name.toLowerCase() + ' (' + best.score + '/100).' : '';
  return intro + highlight + '\n\nMy interview scorecard\n' + link + '\n\n#InterviewPrep #Fluent';
}
