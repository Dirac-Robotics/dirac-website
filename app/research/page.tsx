import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { papers } from "@/lib/diracsim/papers";

export const metadata: Metadata = { title: "Research" };

export default function ResearchPage() {
  const artwork = { scene: "compression", joints: "articulation", cloth: "fold" };
  return (
    <main id="content" className="research-page research-index">
      <header className="research-heading">
        <div><h1>Research</h1><p>Learning from the physical world.</p></div>
        <Image className="research-artwork" src="/media/dirac-material-fold-light-v3.webp" alt="" width={420} height={420} sizes="(max-width: 620px) 220px, 420px" quality={95} />
      </header>
      <div className="research-list-heading"><span>Papers &amp; notes</span><span>Sample drafts</span></div>
      <div className="paper-list">
        {papers.map(paper => (
          <Link href={`/research/${paper.slug}`} key={paper.slug} className="paper-row">
            <div className="paper-thumbnail"><Image src={`/media/dirac-material-${artwork[paper.kind]}-light-v3.webp`} alt="" width={160} height={160} sizes="(max-width: 620px) 72px, 130px" quality={95} /></div>
            <div className="paper-row-copy"><span className="eyebrow">{paper.type}</span><h2>{paper.shortTitle.replace(/\.$/, "")}</h2></div>
            <ArrowUpRight size={22} aria-hidden />
          </Link>
        ))}
      </div>
    </main>
  );
}
