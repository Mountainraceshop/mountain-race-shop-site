(() => {
  'use strict';
  const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isApple) return;
  document.querySelectorAll('a[href^="sms:"]').forEach((link) => {
    const href = link.getAttribute('href');
    if (href && href.includes('?body=')) {
      link.setAttribute('href', href.replace('?body=', '&body='));
    }
  });
})();
