'use client';

import { useEffect, useState } from 'react';
import { Download, Linkedin } from 'lucide-react';
import { certificateFile, certificatePost, publicReportUrl } from './certificate';
import toast from '../../../components/Toaster';

const button = 'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50';
const outline = button + ' bg-white text-navy border border-bone-dark hover:bg-alabaster';
const linkedin = button + ' bg-[#0a66c2] text-white hover:bg-[#004182]';

function download(url, file) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export default function CertificateActions({ report }) {
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url);
  }, [image]);

  // A completion certificate documents participation at any score.
  if (!report.userId?.name?.trim() || !report.role || !report._id ||
      !Number.isFinite(report.overallScore) || !Number.isFinite(Date.parse(report.createdAt))) return null;

  async function downloadCertificate() {
    if (busy) return;
    setBusy(true);
    try {
      let asset = image;
      if (!asset) {
        const file = await certificateFile(report);
        asset = { file, url: URL.createObjectURL(file) };
        setImage(asset);
      }
      download(asset.url, asset.file);
    } catch {
      toast.error('Could not prepare the certificate', 'Refresh the page and try again.');
    } finally {
      setBusy(false);
    }
  }

  function shareOnLinkedIn() {
    const link = publicReportUrl(report.shareToken);
    const post = certificatePost(report, link);
    const composer = 'https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(post);
    // Open during the click so the browser preserves the user gesture.
    window.open(composer, '_blank', 'noopener,noreferrer');
    // Some LinkedIn clients discard the draft during sign-in.
    navigator.clipboard?.writeText(post).then(() => {
      toast.info('Post copied', 'If LinkedIn opens a blank post, paste the copied text.');
    }).catch(() => {});
  }

  return (
    <>
      <button type="button" className={outline} disabled={busy} onClick={downloadCertificate}>
        <Download size={15}/> {busy ? 'Preparing PNG…' : 'Download certificate'}
      </button>
      {report.shareToken && (
        <button type="button" className={linkedin} onClick={shareOnLinkedIn}>
          <Linkedin size={15}/> Share on LinkedIn
        </button>
      )}
    </>
  );
}
