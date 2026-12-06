import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/config/site";

const affiliations = [
  { name: "Carnegie Mellon University", image: "cmu.svg", width: 246, height: 22, className: "footer-cmu" },
  { name: "Lossfunk", image: "lossfunk-white.png", width: 126, height: 55, className: "footer-lossfunk" },
  { name: "IIT Bombay", image: "iit-bombay-white.png", width: 44, height: 44, className: "footer-iit-bombay", label: true },
  { name: "IIT Kanpur", image: "iit-kanpur-white.png", width: 284, height: 45, className: "footer-iit-kanpur" },
  { name: "Massachusetts Institute of Technology", image: "mit.svg", width: 188, height: 44, className: "footer-mit" },
  { name: "Stanford", image: "stanford.png", width: 145, height: 31, className: "footer-stanford" },
  { name: "NVIDIA", image: "nvidia.svg", width: 147, height: 28, className: "footer-nvidia" },
  { name: "OpenAI", image: "openai.svg", width: 1212, height: 542, className: "footer-openai" },
];

export function LaunchFooter() {
  return (
    <footer className="launch-footer">
      <div className="footer-inner">
        <div className="footer-support">
          <section aria-labelledby="backers-title">
            <h2 id="backers-title">Backed by</h2>
            <div className="footer-backers">
              <Image src="/brands/entrepreneur-first.svg" alt="Entrepreneurs First" width={190} height={14} unoptimized />
              <Image src="/brands/transpose-platform.svg" alt="Transpose Platform" width={194} height={25} unoptimized />
            </div>
          </section>
          <section className="footer-program" aria-labelledby="program-title">
            <h2 id="program-title">Member of</h2>
            <Image src="/brands/nvidia-inception-light.png" alt="NVIDIA Inception program" width={180} height={64} unoptimized />
          </section>
        </div>
        <section className="footer-trust" aria-labelledby="trust-title">
          <div className="footer-trust-label">
            <h2 id="trust-title">Built &amp; trusted by</h2>
            <p>Team &amp; advisor affiliations</p>
          </div>
          <ul className="footer-affiliations">
            {affiliations.map(brand => (
              <li key={brand.name} className={brand.className}>
                <Image src={`/brands/${brand.image}`} alt={brand.label ? "" : brand.name} width={brand.width} height={brand.height} unoptimized />
                {brand.label && <span>{brand.name}</span>}
              </li>
            ))}
          </ul>
        </section>
        <div className="footer-bottom">
          <Link href="/">Dirac Robotics <span>© {new Date().getFullYear()}</span></Link>
          <nav aria-label="Footer navigation">
            <Link href="/privacy">Privacy</Link>
            <a href={SITE.bookingUrl}>Schedule a demo</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
