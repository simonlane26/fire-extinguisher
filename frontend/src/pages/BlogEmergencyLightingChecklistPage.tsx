import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestComplianceChecklist } from '../lib/api';
import './LandingPage.css';
import './ComparePage.css';

const FAQ_DATA = [
  {
    q: 'How long should an emergency light last in a test?',
    a: 'It depends on the rated duration of the luminaire — most commercial installations are rated for either 1 hour or 3 hours. The annual test needs to run for the full rated duration, not just long enough to see the light come on.',
  },
  {
    q: 'What is the monthly emergency lighting test?',
    a: 'A brief functional test — usually around 30 seconds, using a test key or switch — that simulates a mains failure and confirms every luminaire illuminates and then returns to charge mode. It does not test the full battery duration.',
  },
  {
    q: 'Who can carry out emergency lighting tests?',
    a: 'The monthly functional test can be done by a nominated person on site. The annual full-duration discharge test is more involved — many sites use a trained engineer or electrician, particularly for larger installations with a central battery system.',
  },
];

export default function BlogEmergencyLightingChecklistPage() {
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
      await requestComplianceChecklist(email, 'emergency_lighting', 'blog-emergency-lighting-checklist');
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
        <h1>Emergency Lighting Test Checklist (Free Template)</h1>
        <p className="lede">
          The monthly functional test and the annual full-duration test, laid out as a checklist you
          can use today. No sign-up required to read it.
        </p>
        <div className="compare-cta-actions" style={{ justifyContent: 'flex-start' }}>
          <a className="btn-primary magnetic" href="#get-checklist">Get the Checklist Emailed to Me</a>
          <button type="button" className="btn-outline magnetic" onClick={goToSignup}>Try FireXCheck Free</button>
        </div>
      </div>

      <div className="wrap compare-section">
        <h2>The monthly test (30 seconds)</h2>
        <p>
          Under BS 5266-1, every emergency luminaire needs a brief functional test each month. It&apos;s
          quick, and anyone on site can be trained to run it.
        </p>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Simulate a mains failure (test key switch or isolate supply) and confirm every luminaire illuminates</li>
          <li>Each luminaire switches back to charge mode once mains power is restored</li>
          <li>Charge indicator LED is lit on each luminaire after the test</li>
          <li>No luminaires are damaged, missing, or obstructed from view</li>
          <li>Every escape route and exit sign luminaire is included in the test</li>
        </ul>
      </div>

      <div className="wrap compare-section">
        <h2>The annual test (full rated duration)</h2>
        <p>
          Once a year, the system needs a full discharge test — run for the luminaire&apos;s complete
          rated duration, typically 3 hours, not just a quick flash test.
        </p>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Full discharge test run for the luminaire&apos;s rated duration (typically 3 hours)</li>
          <li>Every luminaire still provides adequate illumination at the end of the full duration</li>
          <li>Any luminaire that failed early is flagged for replacement</li>
          <li>System allowed to recharge fully (usually 24 hours) before being left back in service</li>
        </ul>
        <p>
          A luminaire that passes the 30-second monthly test can still fail the annual duration test if
          its battery is degrading — that&apos;s exactly why both tests exist separately.
        </p>
      </div>

      <div className="wrap compare-section" id="get-checklist">
        <h2>Want this as a printable checklist, emailed to you?</h2>
        {status === 'success' ? (
          <div className="checklist-success">Check your inbox — your checklist is on its way.</div>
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
              {status === 'submitting' ? 'Sending…' : 'Send Me the Checklist'}
            </button>
          </form>
        )}
        {status === 'error' && <div className="checklist-error">{error}</div>}
      </div>

      <div className="wrap compare-section">
        <h2>Or skip the paper entirely</h2>
        <p>
          A wall chart or spreadsheet can&apos;t tell you which luminaire is overdue for its annual
          test, or flag the one that failed early last time. FireXCheck logs every luminaire
          individually, schedules both test types on their own cycle, and keeps the history ready for
          an audit.
        </p>
      </div>

      <div className="compare-cta-band">
        <div className="wrap">
          <h2>Try the digital version</h2>
          <p>No sales call required. Start a free trial and log your first test in minutes.</p>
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
            <Link to="/blog/fire-door-inspection-checklist">Blog · Fire Door Inspection Checklist</Link>
            <Link to="/blog/fire-alarm-weekly-test-log-template">Blog · Fire Alarm Weekly Test Log Template</Link>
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
            headline: 'Emergency Lighting Test Checklist (Free Template)',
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
