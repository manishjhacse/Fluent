import Link from 'next/link';
import Navbar from './Navbar.js';
import Footer from './Footer.js';

export default function PolicyPage({ title, sections }) {
  return <div className="bg-linen min-h-screen flex flex-col">
    <Navbar/>
    <main className="legal flex-1 max-w-[800px] w-full mx-auto pt-28 pb-16 px-5">
      <h1 className="text-center font-display text-5xl text-navy">{title}</h1>
      <p className="text-center text-sm text-steel mt-3 mb-8">Fluent · Updated 24 December 2026</p>
      <article className="bg-white border border-bone rounded-3xl shadow-sm p-6 md:p-10 space-y-7">
        {sections.map(([heading, text]) => <section key={heading}>
          <h2 className="font-semibold text-lg text-navy mb-2">{heading}</h2>
          <p className="text-[15px] text-navy-60 leading-relaxed">{text}</p>
        </section>)}
        <section className="border-t border-bone pt-6">
          <h2 className="font-semibold text-lg text-navy mb-2">Contact Fluent</h2>
          <p className="text-navy-60">For support, complaints or privacy requests, email <a className="text-cobalt underline break-all" href="mailto:jhamanish.cse25@gmail.com">jhamanish.cse25@gmail.com</a>. Never send a password, OTP, card number or UPI PIN.</p>
        </section>
        <nav className="flex flex-wrap gap-5 text-sm text-cobalt">
          <Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refund">Refunds</Link><Link href="/#pricing">Pricing</Link>
        </nav>
      </article>
    </main>
    <Footer/>
  </div>;
}
