/* EVRON capture · sends website forms to HubSpot (portal 248238676)
   Every submission carries the HubSpot tracking cookie (hutk) + page URL,
   so the form answer lands on the same contact record as their page views. */

window.EVRON_HS = {
  portalId: '248238676',
  endpoint: 'https://api.hsforms.com/submissions/v3/integration/submit/',
  // Paste each form's ID from HubSpot (Marketing > Forms > form > Share / embed code)
  forms: {
    strategyCall: '609079cc-bc39-435c-94e2-09f83a127a23',
    newsletter:   '2c6e3cba-086a-49f8-878e-3844f6847018',
    quiz:         '5e737572-8b2b-4884-af55-6f85c1be848e'
  },
  // HubSpot Meetings link shown after someone requests a strategy call
  meetingsUrl: 'https://calendly.com/sales-evron/strategy',
  // Optional: subscription type ID for the newsletter (Settings > Marketing > Email > Subscriptions)
  newsletterSubscriptionTypeId: null
};

(function () {
  const C = window.EVRON_HS;

  function hutk() {
    const m = document.cookie.match(/(?:^|;\s*)hubspotutk=([^;]+)/);
    return m ? m[1] : undefined;
  }

  // fields: { name: value } for contacts; prefix "company." for company properties
  window.evronSubmit = function (formKey, fields, opts) {
    opts = opts || {};
    const guid = C.forms[formKey];
    if (!guid || guid.indexOf('REPLACE_') === 0) {
      return Promise.reject(new Error('Form not configured: ' + formKey));
    }
    const body = {
      fields: Object.keys(fields)
        .filter(k => fields[k] !== undefined && fields[k] !== '')
        .map(k => k.indexOf('company.') === 0
          ? { objectTypeId: '0-2', name: k.slice(8), value: fields[k] }
          : { objectTypeId: '0-1', name: k, value: fields[k] }),
      context: { hutk: hutk(), pageUri: location.href, pageName: document.title }
    };
    if (opts.subscribe && C.newsletterSubscriptionTypeId) {
      body.legalConsentOptions = { consent: {
        consentToProcess: true,
        text: 'I agree to receive emails from Evron.',
        communications: [{ value: true, subscriptionTypeId: C.newsletterSubscriptionTypeId,
          text: 'Send me the Evron newsletter.' }]
      } };
    }
    return fetch(C.endpoint + C.portalId + '/' + guid, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(r => { if (!r.ok) throw new Error('HubSpot returned ' + r.status); return r; });
  };

  /* ---------- Newsletter signup, added to every page footer ---------- */
  function injectNewsletter() {
    const tag = document.querySelector('.footer-tag');
    if (!tag || document.getElementById('nlForm')) return;
    const css = document.createElement('style');
    css.textContent =
      '.nl{margin-top:22px;max-width:300px}' +
      '.nl h5{font-size:9px;letter-spacing:.25em;text-transform:uppercase;color:var(--accent);margin-bottom:10px;font-weight:400}' +
      '.nl p{font-size:11px;color:var(--muted-2);line-height:1.7;margin-bottom:10px}' +
      '.nl form{display:flex;border:1px solid var(--border-2)}' +
      '.nl input{flex:1;min-width:0;background:var(--bg-2);border:0;color:var(--white);padding:11px 12px;font-family:"DM Mono",monospace;font-size:12px}' +
      '.nl input:focus{outline:none}' +
      '.nl button{background:var(--accent);color:var(--bg);font-family:Syne,sans-serif;font-weight:700;font-size:10px;letter-spacing:.1em;text-transform:uppercase;padding:0 14px;border:0;cursor:pointer}' +
      '.nl .nl-legal{font-size:9px;color:var(--muted);margin-top:8px;letter-spacing:.03em}.nl .nl-legal a{color:var(--muted-2);text-decoration:underline}' +
      '.nl .nl-msg{font-size:11px;color:var(--muted-2);margin-top:8px;display:none}';
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.className = 'nl';
    wrap.innerHTML =
      '<h5>The Evron newsletter</h5>' +
      '<p>One sharp idea on revenue systems, every other week.</p>' +
      '<form id="nlForm"><input type="email" name="email" placeholder="you@company.com" required aria-label="Work email">' +
      '<button type="submit">Join</button></form>' +
      '<div class="nl-msg" id="nlMsg"></div>' +
      '<div class="nl-legal">See our <a href="privacy.html">Privacy Policy</a>. Unsubscribe anytime.</div>';
    tag.insertAdjacentElement('afterend', wrap);
    const form = wrap.querySelector('form');
    const msg = wrap.querySelector('#nlMsg');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const source = /blog|resources|revenue-bytes/.test(location.pathname) ? 'resources_blog' : 'website_footer';
      evronSubmit('newsletter', { email: form.email.value, newsletter_source: source }, { subscribe: true })
        .then(() => { form.style.display = 'none'; msg.textContent = "You're in. First issue lands soon."; msg.style.display = 'block'; })
        .catch(() => { msg.textContent = 'That didn\'t go through. Email hello@evron.marketing and we\'ll add you.'; msg.style.display = 'block'; });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectNewsletter);
  else injectNewsletter();
})();
