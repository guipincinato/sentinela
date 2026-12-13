// A entrada do portal fica oculta na primeira página e é revelada pelo S de SENTINELA.
// Este é apenas o mecanismo narrativo de acesso do site; fichas A.R.C.A. usam seus próprios IDs.
(() => {
  const trigger = document.getElementById('sentinela');
  const box = document.getElementById('login-box');
  const form = document.getElementById('login-box');
  if (!trigger || !box || !form) return;

  const toggleSecretAccess = () => {
    const opening = box.classList.contains('oculto');
    box.classList.toggle('oculto', !opening);
    trigger.setAttribute('aria-expanded', String(opening));
    if (opening) document.getElementById('user')?.focus({ preventScroll: true });
  };

  trigger.addEventListener('click', toggleSecretAccess);
  trigger.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleSecretAccess();
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const user = document.getElementById('user').value.trim();
    const pass = document.getElementById('pass').value;
    const error = document.getElementById('erro');

    // Mantém o acesso legado do portal. Isto não cria conta nem autentica fichas no Firebase.
    if (user === 'AgenteX' && pass === 'sen1939') {
      error.textContent = '';
      window.location.assign('home.html');
      return;
    }

    error.textContent = 'CREDENCIAL INVÁLIDA';
    document.getElementById('pass').select();
  });
})();
