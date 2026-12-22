(() => {
  const form = document.querySelector('[data-lead-form]');
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  const button = form.querySelector('button[type="submit"]');
  function tell(message) { status.textContent = message; status.hidden = false; }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const values = Object.fromEntries([...new FormData(form)].filter(([, v]) => String(v).trim()));
    // campo armadilha: o Formspree descarta em silencio quando _gotcha vem preenchido
    const trap = values.company_url;
    delete values.company_url;
    if (trap) values._gotcha = trap;
    values.subject = 'Pedido de palestra (prefeitura): ' + values.city_state + ', ' + values.event_date_text;
    button.disabled = true;
    try {
      const result = await fetch(form.action, {method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'}, body: JSON.stringify(values)});
      const data = await result.json();
      if (!result.ok || data.ok === false || data.errors || data.error) throw new Error('Lead not confirmed');
      form.reset();
      tell('Pedido recebido. A equipe retornará pelos dados de contato informados.');
      if (!trap && typeof window.gtag === 'function') window.gtag('event', 'generate_lead');
    } catch {
      tell('Não foi possível confirmar o envio. Seus dados continuam no formulário. Tente de novo ou fale pelo WhatsApp: (61) 99669-9997.');
    } finally { button.disabled = false; }
  });
})();
