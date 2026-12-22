import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestComplianceChecklist } from '../lib/api';
import './LandingPage.css';
import './ComparePage.css';

const FAQ_DATA = [
  {
    q: 'How often does a fire alarm call point need testing?',
    a: 'Weekly, under BS 5839-1 — but not the same call point every time. A different call point should be tested each week on a rotating basis, so that every call point in the building gets tested at least once over the course of a year.',
  },
  {
    q: 'Who can carry out the weekly fire alarm test?',
    a: 'A nominated, trained person on site — it doesn’t need to be an engineer. The weekly test is a simple activate-and-reset check, not a service visit.',
  },
  {
    q: 'What should be recorded in the weekly test log?',
    a: 'The date, which call point was tested, whether the alarm activated and showed the correct zone, whether the panel reset cleanly, and any faults found. Keeping a rolling log also makes it easy to see which call point is due next.',
  },
];

export default function BlogFireAlarmTestLogPage() {
  const navigate = useNavigate();
  const goToSignup = () => navigate('/signup');

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setError('');
    try {
      await requestComplianceChecklist(email, 'fire_alarm', 'blog-fire-alarm-test-log');
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setError(err?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="fxc-landing">
      <header>
        <div className="wrap header-inner">
          <Link className="logo" to="/">
            <img src="/images/landing/firexcheck-logo.png" alt="FireXCheck" />
          </Link>
          <nav>
            <a className="nav-link" href="/#modules2">Features</a>
            <a className="nav-link" href="/#pricing">Pricing</a>
            <Link className="nav-link" to="/compare">Compare</Link>
            <Link className="nav-link" to="/blog">Blog</Link>
            <Link className="nav-link" to="/faq">FAQ</Link>
            <Link className="nav-link" to="/resources/what-is-fire-extinguisher-inspection-software">Resources</Link>
            <button type="button" className="signin" onClick={goToSignup}>Sign In</button>
            <button type="button" className="btn-primary magnetic" onClick={goToSignup}>Start Free Trial</button>
          </nav>
        </div>
      </header>

      <div className="wrap compare-hero">
        <Link className="compare-back" to="/blog">← Back to Blog</Link>
        <div className="eyebrow">Free Template</div>
        <h1>Fire Alarm Weekly Test Log Template (Free)</h1>
        <p className="lede">
          The rolling log BS 5839-1 expects you to keep, laid out as a ready-to-use template — no
          sign-up required to read it.
        </p>
        <div className="compare-cta-actions" style={{ justifyContent: 'flex-start' }}>
          <a className="btn-primary magnetic" href="#get-checklist">Get the Template Emailed to Me</a>
          <button type="button" className="btn-outline magnetic" onClick={goToSignup}>Try FireXCheck Free</button>
        </div>
      </div>

      <div className="wrap compare-section">
        <h2>What the weekly test covers</h2>
        <p>
          The weekly test is simple in principle — activate one call point, confirm the system
          responds correctly, reset it, and log the result. The part people get wrong is rotation: it
          has to be a different call point each week.
        </p>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>A different manual call point tested each week on a rotating basis</li>
          <li>Alarm activates correctly and sounders are audible throughout the building</li>
          <li>Panel indicates the correct zone for the call point tested</li>
          <li>System resets cleanly back to normal after the test</li>
          <li>Any faults shown on the panel are recorded and reported immediately</li>
        </ul>
      </div>

      <div className="wrap compare-section">
        <h2>Also worth checking each week</h2>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Panel is in normal mode with no outstanding faults showing</li>
          <li>Battery/charger indicator on the panel reads correctly</li>
          <li>Log entry made with the date, call point tested, and result</li>
        </ul>
        <p>
          The point of rotating call points is coverage — over a year, every call point in the building
          gets its turn. A log that just says &quot;tested OK&quot; every week without recording which
          call point was used doesn&apos;t demonstrate that.
        </p>
      </div>

      <div className="wrap compare-section" id="get-checklist">
        <h2>Want this as a printable log template, emailed to you?</h2>
        {status === 'success' ? (
          <div className="checklist-success">Check your inbox — your template is on its way.</div>
        ) : (
          <form className="checklist-capture" onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
            <input
              type="email"
              className="checklist-capture-input"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email address"
              required
              disabled={status === 'submitting'}
            />
            <button type="submit" className="btn-primary checklist-capture-btn" disabled={status === 'submitting'}>
              {status === 'submitting' ? 'Sending…' : 'Send Me the Template'}
            </button>
          </form>
        )}
        {status === 'error' && <div className="checklist-error">{error}</div>}
      </div>

      <div className="wrap compare-section">
        <h2>Or skip the paper entirely</h2>
        <p>
          A paper log makes it easy to lose track of which call point is due next, or to forget to
          rotate at all. FireXCheck tracks the rotation for you, flags the next call point due, and
          keeps a full history ready for an audit.
        </p>
      </div>

      <div className="compare-cta-band">
        <div className="wrap">
          <h2>Try the digital version</h2>
          <p>No sales call required. Start a free trial and log your first weekly test in minutes.</p>
          <div className="compare-cta-actions">
            <button type="button" className="btn-primary magnetic" onClick={goToSignup}>Start Free Trial</button>
            <Link className="btn-outline magnetic" to="/fire-extinguisher-inspection-software">See Inspection Software</Link>
          </div>
        </div>
      </div>

      <div className="wrap compare-section">
        <h2>FAQ</h2>
        <div className="compare-faq">
          {FAQ_DATA.map((item) => (
            <div className="faq-item" key={item.q}>
              <h3 className="faq-q">{item.q}</h3>
              <div className="faq-a">{item.a}</div>
            </div>
          ))}
        </div>
      </div>

      <footer id="about">
        <div className="wrap">
          <div className="footer-inner reveal is-visible">
            <div>
              <div className="footer-title">Get the register set up</div>
              <div className="footer-sub">Talk to us about your sites, asset counts, and which modules you need — we&apos;ll set up your first register together.</div>
            </div>
            <div className="footer-actions">
              <button type="button" className="btn-primary magnetic" onClick={goToSignup}>Start Free Trial</button>
              <button type="button" className="footer-cta" onClick={goToSignup}>Book a demo →</button>
            </div>
          </div>
          <div className="also-included">
            <Link to="/blog/fire-extinguisher-inspection-checklist">Blog · Fire Extinguisher Inspection Checklist</Link>
            <Link to="/blog/emergency-lighting-test-checklist">Blog · Emergency Lighting Test Checklist</Link>
            <Link to="/blog/fire-safety-compliance-monitoring">Blog · Fire Safety Compliance Monitoring</Link>
            <Link to="/resources/what-is-fire-extinguisher-inspection-software">Resources · What Is Fire Extinguisher Inspection Software?</Link>
          </div>
          <div className="rev">
            <span>© {new Date().getFullYear()} FirexCheck — a product of IgnisTech Ltd.</span>
            <span>Rev {new Date().getFullYear()}.{String(new Date().getMonth() + 1).padStart(2, '0')} · Cheshire, UK</span>
          </div>
        </div>
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: 'Fire Alarm Weekly Test Log Template (Free)',
            datePublished: '2026-12-22',
            author: { '@type': 'Organization', name: 'FireXCheck' },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ_DATA.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          }),
        }}
      />
    </div>
  );
}
