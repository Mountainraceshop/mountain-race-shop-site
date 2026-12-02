/* Booking requests use the rider's own SMS/email app. No backend submission or automatic booking. */
(() => {
  'use strict';
  const form = document.getElementById('enquiry-form');
  const review = document.getElementById('message-review');
  const symptom = document.getElementById('symptom');
  const preview = document.getElementById('message-preview');
  const query = new URLSearchParams(location.search);
  // Campaign labels only; never include fbclid or rider details in analytics events.
  const attribution = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].reduce((result, key) => {
    const value = query.get(key);
    if (value) result[key] = value.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80);
    return result;
  }, {});
  const angles = {
    forks: 'Harsh forks or front-end deflection',
    shock: 'Rear end kicking, packing down or poor traction',
    setup: 'Diving, bottoming or spring/setup concerns',
    service: 'Fork or shock servicing / leaking seals'
  };
  if (angles[query.get('issue')]) symptom.value = angles[query.get('issue')];
  let message = '';
  function trackIntent(channel) {
    // An app opening is an intent, NOT a delivered lead or confirmed booking.
    // No Meta Pixel is installed; an approved analytics integration can consume this event later.
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event: 'workshop_contact_intent', channel, ...attribution});
  }
  document.querySelectorAll('[data-symptom]').forEach(link => {
    link.addEventListener('click', () => {
      symptom.value = link.dataset.symptom;
      form.hidden = false;
      review.hidden = true;
    });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const bike = String(values.get('bike')).trim();
    if (!bike) {
      document.getElementById('bike').setCustomValidity('Please enter your bike make, model and year.');
      form.reportValidity();
      return;
    }
    const lines = [
      'Hi Craig, I’d like to request a workshop booking.', '',
      `Bike: ${bike}`,
      `Riding: ${values.get('riding')}`,
      `Help needed: ${values.get('symptom')}`
    ];
    if (values.get('weight')) lines.push(`Rider weight without gear: ${values.get('weight')} kg`);
    const notes = String(values.get('notes') || '').trim();
    if (notes) lines.push(`Notes: ${notes}`);
    lines.push('', 'Please let me know the next step, quote and available dates.');
    if (attribution.utm_campaign || attribution.utm_content) {
      lines.push('', `Ad reference: ${[attribution.utm_campaign, attribution.utm_content].filter(Boolean).join(' / ')}`);
    }
    message = lines.join('\n');
    preview.textContent = message;
    const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    document.getElementById('send-sms').href = `sms:+61420947505${isApple ? '&' : '?'}body=${encodeURIComponent(message)}`;
    document.getElementById('send-email').href = `mailto:craig@mountainraceshop.com.au?subject=${encodeURIComponent('Workshop booking request — ' + bike)}&body=${encodeURIComponent(message.replace(/\n/g, '\r\n'))}`;
    document.getElementById('copy-status').textContent = '';
    form.hidden = true;
    review.hidden = false;
    review.focus();
  });
  document.getElementById('bike').addEventListener('input', event => event.target.setCustomValidity(''));
  document.getElementById('edit-message').addEventListener('click', () => {
    review.hidden = true;
    form.hidden = false;
    document.getElementById('bike').focus();
  });
  document.getElementById('send-sms').addEventListener('click', () => trackIntent('sms'));
  document.getElementById('send-email').addEventListener('click', () => trackIntent('email'));
  document.querySelectorAll('a[href^="tel:"]').forEach(link => link.addEventListener('click', () => trackIntent('call')));
  document.getElementById('copy-message').addEventListener('click', async () => {
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Copied. Paste into a text to 0420 947 505 or an email to Craig.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(preview);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Message selected. Use your device’s Copy command, then paste it into your text or email.';
    }
  });
})();
