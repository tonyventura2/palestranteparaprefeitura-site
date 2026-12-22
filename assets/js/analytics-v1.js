(() => {
  if (location.origin !== 'https://palestranteparaprefeitura.com.br') return;
  const id = 'G-8VDRJKNW2V';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', id, {page_location: location.origin + location.pathname, allow_google_signals: false, allow_ad_personalization_signals: false});
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(tag);
})();
