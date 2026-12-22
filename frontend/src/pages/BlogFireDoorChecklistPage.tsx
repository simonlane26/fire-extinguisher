import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestComplianceChecklist } from '../lib/api';
import './LandingPage.css';
import './ComparePage.css';

const FAQ_DATA = [
  {
    q: 'How often should fire doors be inspected?',
    a: 'Flat entrance doors should be checked regularly as part of routine fire safety management. Communal fire doors — stairways, corridors and lobbies — need checking more often, typically every 3 months, because they take more wear and are more likely to be propped open.',
  },
  {
    q: 'What gap is acceptable between a fire door and its frame?',
    a: 'Generally 4mm or less around the door and frame (a £1 coin is a commonly used rough gauge). A gap wider than this can let smoke and fire past the door before it has a chance to do its job.',
  },
  {
    q: 'Who can inspect a fire door?',
    a: 'Routine visual checks can be done by anyone trained to recognise the basics — a nominated fire warden or facilities person. More detailed periodic inspections are best carried out by someone with fire door inspection training, especially where doors show signs of wear or have been recently worked on.',
  },
];

export default function BlogFireDoorChecklistPage() {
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
      await requestComplianceChecklist(email, 'fire_door', 'blog-fire-door-checklist');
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
        <h1>Fire Door Inspection Checklist (Free Template)</h1>
        <p className="lede">
          The core checks every fire door needs, plus the extra checks that apply to communal doors —
          laid out as a checklist you can use today. No sign-up required to read it.
        </p>
        <div className="compare-cta-actions" style={{ justifyContent: 'flex-start' }}>
          <a className="btn-primary magnetic" href="#get-checklist">Get the Checklist Emailed to Me</a>
          <button type="button" className="btn-outline magnetic" onClick={goToSignup}>Try FireXCheck Free</button>
        </div>
      </div>

      <div className="wrap compare-section">
        <h2>What a fire door check actually covers</h2>
        <p>
          A fire door only works if every part of it — the leaf, the frame, the seals, the closer — is
          in the condition it was fitted in. Here&apos;s the full list of core checks.
        </p>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Door closes completely into the frame without being forced</li>
          <li>Door closes properly from any angle, not just fully open</li>
          <li>Door opens freely in the direction of escape travel</li>
          <li>Gaps between door and frame are 4mm or less</li>
          <li>Hinges are secure, undamaged, and not missing screws</li>
          <li>Self-closing device closes the door fully every time, unassisted</li>
          <li>Intumescent strip and smoke seal are intact and undamaged (where fitted)</li>
          <li>Glazing, vents and letterbox are intact and unobstructed (where fitted)</li>
          <li>Fire door signage is present and clearly visible</li>
          <li>No unauthorised holes, damage, or modifications to the door leaf</li>
        </ul>
        <p>
          If a door fails on any of these, log the defect and get it fixed — a fire door that doesn&apos;t
          close properly offers very little protection no matter how good its fire rating is on paper.
        </p>
      </div>

      <div className="wrap compare-section">
        <h2>Communal doors need checking more often</h2>
        <p>
          Stairway, corridor and lobby doors in communal areas take far more use and abuse than a flat
          entrance door — they get wedged open, knocked with trolleys, and propped by residents. Most
          fire risk assessments call for these to be checked on a shorter cycle, commonly every 3
          months, on top of the core checks above.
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
          A printed checklist still has to be filed somewhere an auditor can find it later — and it
          doesn&apos;t tell you which doors are overdue. FireXCheck logs each door individually, tracks
          its own inspection cycle, and flags anything overdue on a dashboard instead of in a filing
          cabinet.
        </p>
      </div>

      <div className="compare-cta-band">
        <div className="wrap">
          <h2>Try the digital version</h2>
          <p>No sales call required. Start a free trial and log your first door check in minutes.</p>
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
            headline: 'Fire Door Inspection Checklist (Free Template)',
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
