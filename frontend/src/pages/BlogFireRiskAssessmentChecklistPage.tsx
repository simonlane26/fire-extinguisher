import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestComplianceChecklist } from '../lib/api';
import './LandingPage.css';
import './ComparePage.css';

const FAQ_DATA = [
  {
    q: 'Is a fire risk assessment a legal requirement?',
    a: 'Yes — under the Regulatory Reform (Fire Safety) Order 2005 (England and Wales) and equivalent legislation elsewhere in the UK and Ireland, the "responsible person" for non-domestic premises must carry out and maintain a fire risk assessment.',
  },
  {
    q: 'Does the assessment have to be written down?',
    a: 'A written record is mandatory where the premises employs 5 or more people, where a licence is in place, or where an alterations notice requires it. In practice, almost every business keeps one in writing regardless, since it’s the evidence an inspecting officer or insurer will ask to see.',
  },
  {
    q: 'How often should a fire risk assessment be reviewed?',
    a: 'There’s no fixed legal interval — it should be reviewed regularly and whenever there’s a material change to the premises, occupancy, or use (a refit, a change of layout, a new tenant). Many businesses review annually as a baseline.',
  },
];

export default function BlogFireRiskAssessmentChecklistPage() {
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
      await requestComplianceChecklist(email, 'fire_risk_assessment', 'blog-fire-risk-assessment-checklist');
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
        <h1>Fire Risk Assessment Checklist (Free Template)</h1>
        <p className="lede">
          The areas a fire risk assessment needs to cover, laid out as a checklist you can work through
          today — a starting point, not a substitute for a competent assessor. No sign-up required to
          read it.
        </p>
        <div className="compare-cta-actions" style={{ justifyContent: 'flex-start' }}>
          <a className="btn-primary magnetic" href="#get-checklist">Get the Checklist Emailed to Me</a>
          <button type="button" className="btn-outline magnetic" onClick={goToSignup}>Try FireXCheck Free</button>
        </div>
      </div>

      <div className="wrap compare-section">
        <h2>Means of escape</h2>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Escape routes are unobstructed and lead to a place of safety</li>
          <li>Fire doors along escape routes close properly and aren&apos;t wedged open</li>
          <li>Escape route and exit signage is visible and illuminated</li>
          <li>Travel distances to the nearest exit are within recommended limits</li>
        </ul>
      </div>

      <div className="wrap compare-section">
        <h2>Detection, warning and fire fighting equipment</h2>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Fire alarm system is adequate for the size and use of the premises</li>
          <li>Detection covers all relevant areas and is tested and maintained on schedule</li>
          <li>Extinguishers are suitable for the risks present and correctly located</li>
          <li>Extinguishers are inspected monthly and serviced annually</li>
        </ul>
      </div>

      <div className="wrap compare-section">
        <h2>People at risk, and management</h2>
        <ul className="price-list" style={{ maxWidth: 680 }}>
          <li>Vulnerable people have a personal emergency evacuation plan (PEEP) where needed</li>
          <li>Staff are trained in fire procedures and evacuation roles</li>
          <li>A written record of the assessment is kept (mandatory for 5+ employees)</li>
          <li>Action plan dates and owners assigned for any significant findings</li>
          <li>Assessment reviewed regularly and after any material change to the premises</li>
        </ul>
        <p>
          A fire risk assessment is only as good as the actions that come out of it — the checklist
          above covers what to look at, but the real test is whether findings get fixed and the fix
          gets recorded. See our{' '}
          <Link to="/blog/fire-safety-compliance-monitoring">guide to fire safety compliance monitoring</Link>{' '}
          for how that tracking is meant to work day to day.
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
          The assessment itself still needs a competent person&apos;s judgement — but the actions it
          produces (extinguisher counts, fire door checks, emergency lighting tests) are exactly what
          FireXCheck tracks day to day, so the next assessment starts from a system that already has
          the records, not a cabinet of old paperwork.
        </p>
      </div>

      <div className="compare-cta-band">
        <div className="wrap">
          <h2>Try the digital version</h2>
          <p>No sales call required. Start a free trial and set up your first site in minutes.</p>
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
            headline: 'Fire Risk Assessment Checklist (Free Template)',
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
