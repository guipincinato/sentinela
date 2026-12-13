document.addEventListener('DOMContentLoaded', () => {
  const outerSvg = document.getElementById('world-map');
  const mapSvg = document.getElementById('map');
  const countryPaths = mapSvg ? [...mapSvg.querySelectorAll(':scope > path[id]')] : [];
  const info = {
    brazil: { slug: 'brasil', name: 'BRASIL', description: 'Tecnoestrutura industrial centralizada. A Revolução de 1922 transformou profundamente o Estado e a sociedade.', status: 'DOSSIÊ COMPLETO' },
    united_states: { slug: 'eua', name: 'ESTADOS UNIDOS', description: 'Potência industrial de escala continental, sob a presidência de Franklin D. Roosevelt. Sua capacidade produtiva é um fator central do equilíbrio internacional.', status: 'DOSSIÊ DISPONÍVEL' },
    mexico: { slug: 'mexico', name: 'MÉXICO', description: 'Estado pós-revolucionário sob Lázaro Cárdenas. A nacionalização do petróleo em 1938 reforçou o papel econômico do governo.', status: 'DOSSIÊ DISPONÍVEL' },
    germany: { slug: 'reich', name: 'REICH', description: 'Regime nacional-socialista e potência militar-industrial. Relatórios brasileiros descrevem uma anomalia tecnológica sem paralelo conhecido.', status: 'DOSSIÊ PRIORITÁRIO' },
    ussr: { slug: 'urss', name: 'UNIÃO SOVIÉTICA', description: 'Estado de partido único, marcado pela industrialização acelerada e pela consolidação do poder de Josef Stalin.', status: 'DOSSIÊ DISPONÍVEL' },
    argentina: { slug: 'argentina', name: 'ARGENTINA', description: 'República sob Roberto M. Ortiz, com economia exportadora e uma estrutura política conservadora em transição.', status: 'DOSSIÊ DISPONÍVEL' },
    france: { slug: 'franca', name: 'FRANÇA', description: 'Terceira República, com instituições parlamentares pressionadas pela instabilidade política europeia e pelo rearmamento alemão.', status: 'DOSSIÊ DISPONÍVEL' },
    united_kingdom: { slug: 'reino-unido', name: 'REINO UNIDO', description: 'Monarquia parlamentar sob Jorge VI e governo de Neville Chamberlain. O Império Britânico permanece um dos principais atores estratégicos globais.', status: 'DOSSIÊ DISPONÍVEL' }
  };
  const niceName = id => id.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

  countryPaths.forEach(path => {
    const key = path.id.toLowerCase();
    path.classList.add('country');
    path.dataset.countryKey = key;
    path.setAttribute('tabindex', '0');
    path.setAttribute('role', 'button');
    path.setAttribute('aria-label', niceName(path.id));
    if (info[key]) path.classList.add('has-dossier');
  });

  const placeholder = document.querySelector('.detail-placeholder');
  const detail = document.querySelector('.detail-content');
  const selectedName = document.getElementById('selected-country');
  const selectedDescription = document.getElementById('selected-description');
  const selectedStatus = document.getElementById('selected-status');
  let selectedPath = null;

  function showCountry(path) {
    const key = path.dataset.countryKey;
    const record = info[key];
    if (selectedPath) selectedPath.classList.remove('focused');
    selectedPath = path;
    path.classList.add('focused');
    placeholder.hidden = true;
    detail.hidden = false;
    selectedName.textContent = record ? record.name : niceName(path.id).toUpperCase();
    selectedDescription.textContent = record ? record.description : 'Nenhum dossiê foi indexado para este território. A região permanece acessível no mapa, mas não possui uma ficha documental neste arquivo.';
    selectedStatus.textContent = record ? record.status : 'SEM REGISTRO DISPONÍVEL';
    selectedStatus.classList.toggle('unavailable', !record);
  }

  countryPaths.forEach(path => {
    path.addEventListener('mouseenter', () => {
      countryPaths.forEach(other => { if (other !== path && other !== selectedPath) other.classList.add('dimmed'); });
    });
    path.addEventListener('mouseleave', () => countryPaths.forEach(other => other.classList.remove('dimmed')));
    const activate = () => {
      const key = path.dataset.countryKey;
      showCountry(path);
      const record = info[key];
      if (record) window.location.href = `paises/${record.slug}.html`;
    };
    path.addEventListener('click', activate);
    path.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
    });
  });

  // Pointer panning: a short click remains a country selection; dragging moves the map.
  if (outerSvg && mapSvg) {
    const vb = mapSvg.viewBox.baseVal;
    const home = { x: vb.x, y: vb.y, width: vb.width, height: vb.height };
    let pointerStart = null;
    let lastClientPoint = null;
    let didDrag = false;
    let suppressClickUntil = 0;
    const minZoom = 1, maxZoom = 5;
    const point = event => {
      const pt = mapSvg.createSVGPoint(); pt.x = event.clientX; pt.y = event.clientY;
      return pt.matrixTransform(mapSvg.getScreenCTM().inverse());
    };
    const clamp = () => {
      const scale = Math.max(minZoom, Math.min(maxZoom, home.width / vb.width));
      vb.width = home.width / scale;
      vb.height = home.height / scale;
      vb.x = Math.max(home.x, Math.min(home.x + home.width - vb.width, vb.x));
      vb.y = Math.max(home.y, Math.min(home.y + home.height - vb.height, vb.y));
    };
    const zoomAt = (factor, anchor) => {
      const nextWidth = Math.max(home.width / maxZoom, Math.min(home.width / minZoom, vb.width * factor));
      const ratio = nextWidth / vb.width;
      vb.x = anchor.x - (anchor.x - vb.x) * ratio;
      vb.y = anchor.y - (anchor.y - vb.y) * ratio;
      vb.width = nextWidth;
      vb.height = home.height * (nextWidth / home.width);
      clamp();
    };
    outerSvg.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      pointerStart = { x: event.clientX, y: event.clientY };
      lastClientPoint = pointerStart;
      didDrag = false;
    });
    window.addEventListener('pointermove', event => {
      if (!pointerStart) return;
      const dxClient = event.clientX - pointerStart.x;
      const dyClient = event.clientY - pointerStart.y;
      if (!didDrag && Math.hypot(dxClient, dyClient) > 3) { didDrag = true; outerSvg.classList.add('is-panning'); }
      if (didDrag) {
        const inverse = mapSvg.getScreenCTM().inverse();
        const moveX = event.clientX - lastClientPoint.x;
        const moveY = event.clientY - lastClientPoint.y;
        vb.x -= moveX * inverse.a + moveY * inverse.c;
        vb.y -= moveX * inverse.b + moveY * inverse.d;
        clamp();
      }
      lastClientPoint = { x: event.clientX, y: event.clientY };
    });
    const stopPan = () => {
      if (didDrag) suppressClickUntil = Date.now() + 180;
      pointerStart = null; lastClientPoint = null; didDrag = false;
      outerSvg.classList.remove('is-panning');
    };
    window.addEventListener('pointerup', stopPan);
    window.addEventListener('pointercancel', stopPan);
    outerSvg.addEventListener('click', event => {
      if (Date.now() < suppressClickUntil) { event.preventDefault(); event.stopPropagation(); }
    }, true);
    outerSvg.addEventListener('wheel', event => {
      event.preventDefault();
      zoomAt(event.deltaY > 0 ? 1.16 : 0.86, point(event));
    }, { passive: false });
    document.getElementById('zoom-in').addEventListener('click', () => zoomAt(.78, { x: vb.x + vb.width/2, y: vb.y + vb.height/2 }));
    document.getElementById('zoom-out').addEventListener('click', () => zoomAt(1.28, { x: vb.x + vb.width/2, y: vb.y + vb.height/2 }));
    document.getElementById('zoom-reset').addEventListener('click', () => { vb.x=home.x; vb.y=home.y; vb.width=home.width; vb.height=home.height; });
  }

  const modal = document.getElementById('site-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalData = {
    archive: {
      title: 'ARQUIVO DE TERRITÓRIOS',
      html: '<p>O arquivo reúne os oito dossiês nacionais atualmente indexados. Selecione um registro para abrir sua ficha.</p><div class="modal-list">' +
        [['BRASIL','brasil'],['ESTADOS UNIDOS','eua'],['MÉXICO','mexico'],['REICH','reich'],['UNIÃO SOVIÉTICA','urss'],['ARGENTINA','argentina'],['FRANÇA','franca'],['REINO UNIDO','reino-unido']].map(([n,s])=>`<a href="paises/${s}.html">${n}　↗</a>`).join('') + '</div>'
    },
    reports: {
      title: 'RELATÓRIO DE INTEGRIDADE',
      html: '<p>Resumo automático do estado da rede cartográfica. Os indicadores refletem o conteúdo local deste painel.</p><div class="report-line"><span>Dossiês nacionais indexados</span><b>08</b></div><div class="report-line"><span>Base cartográfica</span><b>1939</b></div><div class="report-line"><span>Interação do mapa</span><b>OPERACIONAL</b></div><div class="report-line"><span>Registros restantes</span><b>EM CATALOGAÇÃO</b></div>'
    }
  };
  document.querySelectorAll('[data-modal]').forEach(button => button.addEventListener('click', () => {
    const data = modalData[button.dataset.modal]; if (!data) return;
    modalTitle.textContent = data.title; modalBody.innerHTML = data.html; modal.hidden = false;
  }));
  const closeModal = () => { modal.hidden = true; };
  document.getElementById('modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  window.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });
});
