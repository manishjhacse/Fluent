import Image from 'next/image';
import Link from 'next/link';
import Voiceprint from './Voiceprint';

export default function AccountLayout({ children }) {
  return (
    <main className="account">
      <div className="account-art">
        <Link href="/" className="account-logo">
          <Image src="/logo.png" width={960} height={288} alt="Fluent home" priority />
        </Link>
        <div className="account-caption">
          <p>Find your voice.<br /><em>Own the room.</em></p>
          <Voiceprint />
        </div>
      </div>
      <div className="account-form"><div>{children}</div></div>
    </main>
  );
}
