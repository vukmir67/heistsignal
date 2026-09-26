import Link from 'next/link';
import { ArrowRight, ArrowUpRight, AudioLines, Bookmark, FileText, Radar } from 'lucide-react';
import { MarketingHeader, MarketingFooter } from '@/components/marketing-layout';
import { SignalSculpture } from '@/components/signal-sculpture';
import { Button } from '@/components/ui/button';
import { demoDataset } from '@/lib/demo';
import { Sparkline } from '@/components/charts';
import { PricingCards } from '@/components/pricing-cards';
export default function Home() {
  const topics = demoDataset().topics.slice(0, 3);
  return (
    <div className="marketing new-marketing">
      <MarketingHeader />
      <main id="main-content">
        <section className="editorial-hero">
          <div className="hero-copy">
            <div className="section-kicker">
              <span /> INDEPENDENT CREATOR INTELLIGENCE
            </div>
            <h1>
              Find your
              <br />
              next <em>signal.</em>
            </h1>
            <p>
              Creator intelligence for GTA VI. Track emerging topics, inspect the evidence, and find
              an angle worth making.
            </p>
            <div className="hero-ctas">
              <Button asChild>
                <Link href="/signup">
                  Find your first signal <ArrowUpRight size={18} />
                </Link>
              </Button>
              <a href="#signals" className="quiet-link">
                Explore the radar <ArrowRight size={16} />
              </a>
            </div>
            <span className="hero-footnote">
              Start free. No credit card. No channel connection.
            </span>
          </div>
          <div className="hero-instrument">
            <div className="instrument-heading">
              <span>
                <i /> THE SIGNAL ENGINE
              </span>
              <span>GTA VI / YOUTUBE</span>
            </div>
            <SignalSculpture />
            <Link href="/radar" className="hero-signal-card">
              <div className="hero-signal-label">
                <span>SIGNAL SPOTLIGHT</span>
                <span>DEMO · NOT LIVE</span>
              </div>
              <div className="hero-signal-body">
                <div>
                  <strong>{topics[0].name}</strong>
                  <small>Illustrative opportunity · synthetic data</small>
                </div>
                <Sparkline data={topics[0].history} />
                <span className="hero-signal-score">
                  {topics[0].score.total}
                  <small>/100</small>
                </span>
                <ArrowUpRight size={17} />
              </div>
            </Link>
          </div>
          <div className="hero-bottom">
            <span>RESEARCH FIRST. CREATE WITH CONVICTION.</span>
            <span>
              GTA VI <span className="small-cross">✳</span> YOUTUBE
            </span>
            <a href="#how-it-works" aria-label="Explore how HeistSignal works">
              Scroll to explore ↓
            </a>
          </div>
        </section>
        <section className="editorial-section workflow-section" id="how-it-works">
          <div className="section-intro" data-reveal>
            <span className="section-kicker">01 / A simpler workflow</span>
            <h2>
              Less searching.
              <br />
              <em>More creating.</em>
            </h2>
            <p>
              You have enough tabs open.
              <br />
              Bring the useful parts into one place.
            </p>
          </div>
          <div className="workflow-list">
            {[
              {
                n: '01',
                Icon: Radar,
                title: 'Find the movement.',
                text: 'Discover topics gaining views across GTA VI videos. See where creator interest is building.',
              },
              {
                n: '02',
                Icon: AudioLines,
                title: 'Understand the signal.',
                text: 'Compare momentum and competition. Check the source videos behind every score.',
              },
              {
                n: '03',
                Icon: FileText,
                title: 'Make it your own.',
                text: 'Save an idea, shape your angle, and build a content pack grounded in the research.',
              },
            ].map(({ n, Icon, title, text }) => (
              <article data-reveal key={n}>
                <span className="workflow-number">{n}</span>
                <div>
                  <Icon size={22} strokeWidth={1.5} />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
                <ArrowUpRight size={19} className="workflow-arrow" />
              </article>
            ))}
          </div>
        </section>
        <section className="product-section" id="signals">
          <div className="product-heading" data-reveal>
            <span className="section-kicker">02 / A clear picture</span>
            <h2>
              Your next idea.
              <br />
              <em>Hiding in plain sight.</em>
            </h2>
            <p>
              Start with a topic. Follow the evidence.
              <br />
              The numbers are just the beginning.
            </p>
          </div>
          <div className="product-preview" data-reveal>
            <div className="sample-sidebar">
              <span className="sample-monogram">h.</span>
              <Radar size={19} />
              <Bookmark size={19} />
              <FileText size={19} />
            </div>
            <div className="sample-main">
              <div className="sample-topline">
                <span>Trend radar</span>
                <span className="sample-label">DEMO DATA · NOT LIVE</span>
              </div>
              <div className="sample-heading">
                <h3>A few ideas worth exploring.</h3>
                <span>GTA VI /</span>
              </div>
              {topics.map((t) => (
                <Link className="sample-topic" href="/radar" key={t.id}>
                  <span>
                    <strong>{t.name}</strong>
                    <small>Illustrative opportunity · synthetic data</small>
                  </span>
                  <Sparkline data={t.history} />
                  <span className="sample-score">
                    {t.score.total}
                    <small>/100</small>
                  </span>
                  <ArrowUpRight size={18} />
                </Link>
              ))}
              <div className="sample-bottom">
                <span>Every score has a story. Open a topic to see it.</span>
                <Link href="/radar">
                  Explore radar <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
          <div className="product-footnotes">
            <span>
              <i /> Understand the score
            </span>
            <span>
              <i /> Inspect the source
            </span>
            <span>
              <i /> Keep your best ideas
            </span>
          </div>
        </section>
        <section className="editorial-section studio-section" data-reveal>
          <div className="studio-sheet">
            <div className="sheet-top">
              <span>CONTENT STUDIO</span>
              <FileText size={17} />
            </div>
            <span className="sheet-label">YOUR NEXT VIDEO</span>
            <h3>
              A better angle
              <br />
              starts with
              <br />
              <em>better questions.</em>
            </h3>
            <div className="sheet-line" />
            <div className="sheet-line short" />
            <div className="sheet-tags">
              <span>Title</span>
              <span>Hook</span>
              <span>Outline</span>
            </div>
            <span className="sheet-caption">Illustrative content pack</span>
          </div>
          <div className="studio-copy">
            <span className="section-kicker">03 / From research to recording</span>
            <h2>
              Find an angle.
              <br />
              <em>Then find your voice.</em>
            </h2>
            <p>
              Bring the topic and your creator profile. Content Studio helps shape titles, hooks,
              outlines, and short-form ideas around the evidence.
            </p>
            <p className="studio-note">
              AI drafts are a starting point. Your voice makes them yours.
            </p>
            <Button variant="outline" asChild>
              <Link href="/generate">
                Explore Content Studio <ArrowUpRight size={17} />
              </Link>
            </Button>
          </div>
        </section>
        <section className="editorial-section pricing-section" id="pricing">
          <div className="centered-intro" data-reveal>
            <span className="section-kicker">RESEARCH THAT GROWS WITH YOU</span>
            <h2>
              Start small.<em> Go deeper.</em>
            </h2>
            <p>Choose the research space that fits your channel.</p>
          </div>
          <PricingCards />
          <p className="pricing-footnote">
            Monthly prices in USD. Provider availability applies.{' '}
            <Link href="/pricing">
              Compare plans <ArrowRight size={14} />
            </Link>
          </p>
        </section>
        <section className="editorial-section faq-section" id="faq">
          <div data-reveal>
            <span className="section-kicker">The useful details</span>
            <h2>
              Good
              <br />
              <em>questions.</em>
            </h2>
          </div>
          <div className="clean-faq">
            {[
              [
                'Where does the data come from?',
                'Public YouTube video statistics, collected over time. The preview above is clearly labeled synthetic demo data. Your live workspace shows collected observations and their timestamps.',
              ],
              [
                'What does the score actually mean?',
                'It combines velocity, breakout strength, competition, freshness, and data confidence into an explainable research estimate. It does not guarantee views or verify a rumor.',
              ],
              [
                'Do I need to connect my channel?',
                'No. You can explore topics without connecting your YouTube account. Add competitors and a creator profile when you are ready.',
              ],
              [
                'Is this an official GTA product?',
                'No. HeistSignal is independent and is not affiliated with Rockstar Games or Take-Two Interactive.',
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <span>+</span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="closing-section" data-reveal>
          <span className="section-kicker">Less guesswork from here.</span>
          <h2>
            Make something
            <br />
            <em>worth watching.</em>
          </h2>
          <Button asChild>
            <Link href="/signup">
              Find your first signal <ArrowUpRight size={18} />
            </Link>
          </Button>
          <span className="closing-mark" aria-hidden="true">
            ✳
          </span>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
