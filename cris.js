import {
  firebaseConfigured,
  createCredentialCode,
  normaliseCredentialCode,
  isValidCredentialCode,
  getAgentRecord,
  saveAgentRecord
} from "./firebase.js";

(() => {
  'use strict';

  const STORAGE_KEY = 'protocoloSentinela.cris.records.v1';
  const ATTRIBUTE_KEYS = ['for', 'agi', 'int', 'pre', 'vig'];
  const ATTRIBUTE_NAMES = { for: 'Força', agi: 'Agilidade', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' };
  const SKILLS = [
    ['Acrobacia', 'AGI'], ['Adestramento', 'PRE'], ['Artes', 'PRE'], ['Atletismo', 'FOR'],
    ['Atualidades', 'INT'], ['Ciências', 'INT'], ['Crime', 'AGI'], ['Diplomacia', 'PRE'],
    ['Enganação', 'PRE'], ['Fortitude', 'VIG'], ['Furtividade', 'AGI'], ['Iniciativa', 'AGI'],
    ['Intimidação', 'PRE'], ['Intuição', 'PRE'], ['Investigação', 'INT'], ['Luta', 'FOR'],
    ['Medicina', 'INT'], ['Ocultismo', 'INT'], ['Percepção', 'PRE'], ['Pilotagem', 'AGI'],
    ['Pontaria', 'AGI'], ['Profissão', 'INT'], ['Reflexos', 'AGI'], ['Religião', 'PRE'],
    ['Sobrevivência', 'INT'], ['Tática', 'INT'], ['Tecnologia', 'INT'], ['Vontade', 'PRE']
  ];
  const ORIGIN_SKILLS = {
    'Acadêmico':['Ciências','Investigação'], 'Agente de Saúde':['Intuição','Medicina'],
    'Artista':['Artes','Enganação'], 'Atleta':['Acrobacia','Atletismo'], 'Chef':['Fortitude','Profissão'],
    'Criminoso':['Crime','Furtividade'], 'Cultista Arrependido':['Ocultismo','Religião'],
    'Desgarrado':['Fortitude','Sobrevivência'], 'Engenheiro':['Profissão','Tecnologia'],
    'Executivo':['Diplomacia','Profissão'], 'Investigador':['Investigação','Percepção'],
    'Lutador':['Luta','Reflexos'], 'Magnata':['Diplomacia','Pilotagem'], 'Mercenário':['Iniciativa','Intimidação'],
    'Militar':['Pontaria','Tática'], 'Operário':['Fortitude','Profissão'], 'Policial':['Percepção','Pontaria'],
    'Religioso':['Religião','Vontade'], 'Servidor Público':['Intuição','Vontade'],
    'Teórico da Conspiração':['Investigação','Ocultismo'], 'T.I.':['Investigação','Tecnologia'],
    'Trabalhador Rural':['Adestramento','Sobrevivência'], 'Trambiqueiro':['Crime','Enganação'],
    'Universitário':['Atualidades','Investigação'], 'Vítima':['Reflexos','Vontade']
  };
  const CLASS_TRAILS = {
    'Combatente':['Aniquilador','Comandante de Campo','Guerreiro','Operações Especiais','Tropa de Choque'],
    'Especialista':['Atirador de Elite','Infiltrador','Médico de Campo','Negociador','Técnico'],
    'Ocultista':['Conduíte','Flagelador','Graduado','Intuitivo','Lâmina Paranormal']
  };
  const ECLIPSE_CHOICES = ['Enganação','Furtividade','Crime','Investigação','Percepção','Tecnologia','Diplomacia','Intuição','Profissão'];
  const ECLIPSE_ABILITIES = {
    'Fantasma':[
      ['GO I — Rosto Emprestado','Quando mantém um disfarce preparado para imitar uma pessoa específica, recebe +1d20 em testes de Enganação ligados à sustentação daquela identidade. Após observar o indivíduo por dez minutos, também consegue reproduzir sotaques, padrões de fala e maneirismos.'],
      ['GO II — Passagem Invisível','Uma vez por cena, após obter sucesso em Furtividade para infiltrar um local, pode permitir que um aliado próximo que siga exatamente o mesmo caminho utilize o resultado do seu teste.'],
      ['GO III — Sem Rastros','Uma vez por operação, pode dedicar dez minutos para remover ou adulterar evidências físicas comuns de sua passagem. Faça Crime contra DT 20. Não remove testemunhas, fotografias ou registros já transmitidos.']
    ],
    'Diplomata':[
      ['GO I — Leitura de Intenções','Após conversar com alguém por um minuto, faça Intuição contra DT 15. Se passar, pergunte ao mestre o que a pessoa deseja ou teme, qual assunto evita ou se demonstra desconfiança. Não lê pensamentos nem detecta mentiras automaticamente.'],
      ['GO II — Conversa Dirigida','Uma vez por cena, após cinco minutos de interação, faça Diplomacia ou Enganação contra DT definida pelo mestre para obter uma informação relevante que a pessoa conhece e teria motivo para revelar.'],
      ['GO III — Rede de Informantes','No início de cada operação, pode propor um informante plausível na região, sujeito à aprovação do mestre. Uma vez por operação, solicita informação regional, assistência logística, indicação de contato ou distração discreta.']
    ],
    'Engenheiro de Campo':[
      ['GO I — Diagnóstico de Campo','Após examinar um mecanismo por um minuto, faça Tecnologia ou Profissão (Engenharia). Se passar, faça duas perguntas sobre função, funcionamento, fonte de energia, vulnerabilidades ou ferramentas necessárias.'],
      ['GO II — Improviso Técnico','Uma vez por cena, dedique dez minutos para reparar, adaptar ou desativar temporariamente um mecanismo mundano. Teste Tecnologia ou Profissão (Engenharia): DT 15 simples, 20 moderada, 25 complexa.'],
      ['GO III — Engenharia Reversa','Uma vez por operação, dedique uma hora para analisar equipamento ou sistema complexo e faça Tecnologia ou Profissão (Engenharia) contra DT do mestre. Sucesso revela funcionamento e vulnerabilidades físicas, sem explicar automaticamente fenômenos paranormais.']
    ]
  };

  let attributes = { for: 1, agi: 1, int: 1, pre: 1, vig: 1 };
  let currentStep = 1;
  let maxUnlockedStep = 1;
  let currentRecordId = null;
  let activeRecord = null;
  let toastTimeout = null;
  let isReadOnlyRecord = false;
  let recordsCache = null;
  let autoSkillNames = new Set();

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const form = $('#agent-form');
  const feedback = $('#form-feedback');
  const panels = $$('[data-step-panel]');

  function readLocalRecords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn('Não foi possível ler os registros C.R.I.S. locais.', error);
      return [];
    }
  }

  function safeRecords() {
    if (!Array.isArray(recordsCache)) recordsCache = readLocalRecords();
    return recordsCache;
  }

  function persistRecords(records) {
    recordsCache = records;
    try {
      // Mantém apenas os registros criados/recuperados neste navegador como atalhos recentes.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, 20)));
      return true;
    } catch (error) {
      console.warn('Não foi possível atualizar a lista de registros recentes.', error);
      return false;
    }
  }

  function setRecordReadOnly(readOnly) {
    isReadOnlyRecord = readOnly;
    $$('[data-field]', form).forEach(field => { field.disabled = readOnly; });
    $$('.skill-row select, .eclipse-skill-select').forEach(select => { select.disabled = readOnly; });
    $$('[data-attr-change]').forEach(button => { button.disabled = readOnly; });
    $('#generate-letter').disabled = readOnly;
    $('#save-draft').classList.toggle('hidden', readOnly);
    $('#finish-registration').classList.toggle('hidden', readOnly || currentStep !== 7);
    $('#preview-state-text').textContent = readOnly ? 'CONSULTA / SOMENTE LEITURA' : (currentRecordId ? (firebaseConfigured ? 'REGISTRO CENTRAL EM EDIÇÃO' : 'REGISTRO LOCAL EM EDIÇÃO') : 'CADASTRO EM PREPARAÇÃO');
  }

  function updateSessionDisplay() {
    const userLabel = $('#cris-session-user');
    userLabel.textContent = 'ACESSO POR ID / SEM CONTA';
    $('.preview-led').textContent = firebaseConfigured ? '● REDE FIREBASE' : '● MODO LOCAL';
  }

  function showToast(message) {
    const toast = $('#cris-toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('visible'), 3600);
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function setFeedback(message = '', success = false) {
    feedback.textContent = message;
    feedback.classList.toggle('success', success);
  }

  function getFields() {
    const data = {};
    $$('[data-field]', form).forEach(field => { data[field.dataset.field] = field.value.trim(); });
    return data;
  }

  function getSkills() {
    const selected = {};
    $$('.skill-row select').forEach(select => {
      if (select.value) selected[select.dataset.skill] = select.value;
    });
    return selected;
  }

  function getFormData() {
    const fields = getFields();
    return {
      ...fields,
      attributes: { ...attributes },
      attributesFinal: finalAttributes(),
      skills: getSkills(),
      originDoctrine: 'Formação Eclipse (camada profissional)',
      eclipseTraining: [fields.eclipseSkillOne, fields.eclipseSkillTwo, fields.eclipseSkillThree].filter(Boolean),
      eclipseGO: 'GO II',
      schemaVersion: 2
    };
  }

  function pointsSpent() {
    return ATTRIBUTE_KEYS.reduce((sum, key) => sum + attributes[key], 0) - 5;
  }

  function skillCounts() {
    const values = Object.values(getSkills());
    return {
      trained: values.filter(value => value === 'trained').length,
      veteran: values.filter(value => value === 'veteran').length,
      expert: values.filter(value => value === 'expert').length,
      total: values.length
    };
  }

  function finalAttributes() {
    const result = { ...attributes };
    const fields = getFields();
    ['20','50','80','95'].forEach(mark => {
      const key = fields[`attributeBoost${mark}`];
      if (key && Object.prototype.hasOwnProperty.call(result, key)) result[key] += 1;
    });
    return result;
  }

  function updateAttributeAdvancementFields() {
    const nex = Number($('#nex')?.value || 5);
    [['20',20],['50',50],['80',80],['95',95]].forEach(([mark, threshold]) => {
      const field = $(`#attribute-boost-${mark}`);
      if (field) field.disabled = isReadOnlyRecord || nex < threshold;
    });
    const final = finalAttributes();
    const invalid = Object.values(final).some(value => value > 5);
    const note = $('#attribute-advancement-feedback');
    if (note) note.textContent = invalid ? 'Um atributo ultrapassou o limite 5. Revise os avanços registrados.' : `Atributos após os avanços registrados: FOR ${final.for} · AGI ${final.agi} · INT ${final.int} · PRE ${final.pre} · VIG ${final.vig}.`;
  }

  function expectedClassSkills() {
    const cls = $('#character-class')?.value || '';
    const intellect = finalAttributes().int;
    if (cls === 'Combatente') return 3 + intellect;
    if (cls === 'Especialista') return 7 + intellect;
    if (cls === 'Ocultista') return 5 + intellect;
    return 0;
  }

  function trainingUpgradeCapacity() {
    const cls = $('#character-class')?.value || '';
    const intellect = finalAttributes().int;
    if (cls === 'Combatente') return 2 + intellect;
    if (cls === 'Especialista') return 5 + intellect;
    if (cls === 'Ocultista') return 3 + intellect;
    return 0;
  }

  function updateTrainingRankGuidance() {
    const host = $('#training-rank-guidance');
    if (!host) return;
    const cls = $('#character-class')?.value || '';
    const nex = Number($('#nex')?.value || 5);
    const slots = trainingUpgradeCapacity();
    if (!cls) {
      host.innerHTML = '<span>!</span> Selecione a classe e o NEX para consultar os avanços de Grau de Treinamento disponíveis.';
    } else if (nex < 35) {
      host.innerHTML = `<span>!</span> No NEX ${nex}%, ainda não há avanço de Grau de Treinamento. A partir do NEX 35%, esta classe eleva ${slots} perícias treinadas; no NEX 70%, recebe o mesmo avanço novamente.`;
    } else if (nex < 70) {
      host.innerHTML = `<span>!</span> NEX ${nex}%: registre até ${slots} perícias como Veteranas. No NEX 70%, poderá elevar novamente ${slots} perícias de Treinado para Veterano ou de Veterano para Expert.`;
    } else {
      host.innerHTML = `<span>!</span> NEX ${nex}%: a classe possui ${slots} avanços de Grau de Treinamento no NEX 35% e mais ${slots} no NEX 70%. Uma perícia Expert consumiu dois avanços.`;
    }
  }

  function classDerivedStats() {
    const cls = $('#character-class')?.value || '';
    const nex = Number($('#nex')?.value || 5);
    const steps = nex >= 99 ? 19 : Math.max(0, Math.floor((nex - 5) / 5));
    const final = finalAttributes();
    const base = {
      'Combatente': { pv: 20, pvGain: 4, pe: 2, peGain: 2, san: 12, sanGain: 3 },
      'Especialista': { pv: 16, pvGain: 3, pe: 3, peGain: 3, san: 16, sanGain: 4 },
      'Ocultista': { pv: 12, pvGain: 2, pe: 4, peGain: 4, san: 20, sanGain: 5 }
    }[cls];
    if (!base) return null;
    return {
      pv: base.pv + final.vig + steps * (base.pvGain + final.vig),
      pe: base.pe + final.pre + steps * (base.peGain + final.pre),
      san: base.san + steps * base.sanGain,
      peRound: Math.ceil(nex / 5)
    };
  }

  function updateClassOptions() {
    const cls = $('#character-class')?.value || '';
    const trail = $('#class-trail');
    if (!trail) return;
    const options = CLASS_TRAILS[cls] || [];
    const current = trail.value;
    trail.innerHTML = '<option value="">' + (Number($('#nex')?.value || 5) >= 10 ? 'SELECIONE A TRILHA' : 'TRILHA DISPONÍVEL A PARTIR DE NEX 10%') + '</option>' + options.map(name => `<option>${escapeHTML(name)}</option>`).join('');
    if (options.includes(current)) trail.value = current;
    trail.disabled = !cls || Number($('#nex')?.value || 5) < 10;
    const stats = classDerivedStats();
    if (stats) {
      $('#class-pv').textContent = stats.pv;
      $('#class-pe').textContent = stats.pe;
      $('#class-san').textContent = stats.san;
      $('#class-pe-round').textContent = stats.peRound;
    } else {
      ['class-pv','class-pe','class-san','class-pe-round'].forEach(id => { const node=$('#'+id); if(node) node.textContent='—'; });
    }
  }

  function updateOriginSkills() {
    const origin = $('#origin')?.value || '';
    const known = ORIGIN_SKILLS[origin] || [];
    const one = $('#origin-skill-one');
    const two = $('#origin-skill-two');
    if (!one || !two) return;
    [one,two].forEach((select,index) => {
      const current = select.value;
      select.innerHTML = '<option value="">SELECIONE</option>' + SKILLS.map(([name]) => `<option>${escapeHTML(name)}</option>`).join('');
      if (known[index]) select.value = known[index];
      else if (origin === 'Amnésico' || origin === '__custom' || !origin) select.value = current;
      else select.value = '';
    });
  }


  function applyRequiredTraining() {
    const desired = new Set([
      $('#origin-skill-one')?.value,
      $('#origin-skill-two')?.value
    ].filter(Boolean));
    const cls = $('#character-class')?.value || '';
    if (cls === 'Combatente') {
      desired.add($('#class-required-one')?.value || 'Luta');
      desired.add($('#class-required-two')?.value || 'Fortitude');
      $('#combatant-required-skills')?.classList.remove('hidden');
    } else {
      $('#combatant-required-skills')?.classList.add('hidden');
    }
    if (cls === 'Ocultista') { desired.add('Ocultismo'); desired.add('Vontade'); }
    autoSkillNames.forEach(name => {
      if (!desired.has(name)) {
        const input = $(`[data-skill="${CSS.escape(name)}"]`);
        if (input && input.dataset.autoAssigned === 'true' && input.value === 'trained') input.value = '';
      }
    });
    desired.forEach(name => {
      const input = $(`[data-skill="${CSS.escape(name)}"]`);
      if (input && !input.value) { input.value = 'trained'; input.dataset.autoAssigned = 'true'; }
    });
    autoSkillNames = desired;
    updateSkills();
  }

  function populateEclipseSkills() {
    $$('.eclipse-skill-select').forEach((select, index) => {
      const current = select.value;
      select.innerHTML = '<option value="">SELECIONE</option>' + ECLIPSE_CHOICES.map(name => `<option>${escapeHTML(name)}</option>`).join('');
      if (current) select.value = current;
      else if (index === 0) select.value = 'Enganação';
      else if (index === 1) select.value = 'Furtividade';
    });
  }

  function updateSpecializationInfo() {
    const spec = $('#eclipse-specialization')?.value || '';
    const host = $('#eclipse-specialization-info');
    if (!host) return;
    const abilities = ECLIPSE_ABILITIES[spec] || [];
    if (!abilities.length) { host.innerHTML = '<p>Selecione sua especialização para consultar as habilidades autorizadas.</p>'; return; }
    host.innerHTML = `<div class="specialization-heading"><span>FORMAÇÃO ECLIPSE</span><b>${escapeHTML(spec)} / GO II</b></div><div class="specialization-abilities">${abilities.map((item,index)=>`<article class="specialization-ability ${index===2?'locked-ability':''}"><span>${index===0?'DESBLOQUEADA / GO I':index===1?'DESBLOQUEADA / GO II':'BLOQUEADA / GO III'}</span><b>${escapeHTML(item[0])}</b><p>${escapeHTML(item[1])}</p></article>`).join('')}</div>`;
  }

  function updateEclipseValidation() {
    const selected = $$('.eclipse-skill-select').map(select => select.value).filter(Boolean);
    const base = new Set(Object.entries(getSkills()).filter(([,level])=>level).map(([name])=>name));
    const duplicates = selected.filter(name => base.has(name));
    const valid = selected.length === 3 && new Set(selected).size === 3 && duplicates.length === 0;
    const info = $('#eclipse-training-feedback');
    if (info) info.textContent = valid ? '03 treinamentos Eclipse registrados sem duplicação.' : (duplicates.length ? `Substitua perícia já treinada: ${[...new Set(duplicates)].join(', ')}.` : 'Selecione três perícias diferentes e não treinadas previamente.');
  }

  function updateAttributes() {
    const spent = pointsSpent();
    const remaining = 4 - spent;
    const total = ATTRIBUTE_KEYS.reduce((sum, key) => sum + attributes[key], 0);

    $('#attribute-total').textContent = String(total).padStart(2, '0');
    $('#points-left').textContent = String(remaining).padStart(2, '0');
    $('#points-progress').style.width = `${Math.max(0, Math.min(100, spent / 4 * 100))}%`;

    ATTRIBUTE_KEYS.forEach(key => {
      $(`#value-${key}`).textContent = attributes[key];
      const row = $(`[data-attribute="${key}"]`);
      $('strong', row.querySelector('.stepper-control')).textContent = attributes[key];
      const down = $(`[data-attr-change="${key}"][data-delta="-1"]`);
      const up = $(`[data-attr-change="${key}"][data-delta="1"]`);
      down.disabled = isReadOnlyRecord || attributes[key] <= 0;
      up.disabled = isReadOnlyRecord || attributes[key] >= 3 || remaining <= 0;
    });
    const final = finalAttributes();
    $('#preview-attributes').textContent = `FOR ${final.for} · AGI ${final.agi} · INT ${final.int} · PRE ${final.pre} · VIG ${final.vig}`;
    updateAttributeAdvancementFields();
  }

  function updateSkills() {
    const counts = skillCounts();
    $('#trained-count').textContent = String(counts.trained).padStart(2, '0');
    $('#veteran-count').textContent = String(counts.veteran).padStart(2, '0');
    $('#expert-count').textContent = String(counts.expert).padStart(2, '0');
    $('#preview-skills').textContent = `${String(counts.total).padStart(2, '0')} REGISTRADAS`;
    $$('.skill-row').forEach(row => {
      const level = $('select', row).value;
      row.classList.toggle('selected-standard', level === 'trained');
      row.classList.toggle('selected-special', level === 'veteran' || level === 'expert');
    });
    updateEclipseValidation();
    updateTrainingRankGuidance();
  }

  function updatePreview() {
    const data = getFields();
    const name = data.coverName || '';
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('');
    $('#preview-monogram').textContent = initials || '—';
    $('#preview-name').textContent = name || 'AGENTE NÃO IDENTIFICADO';
    $('#preview-player').textContent = `RESPONSÁVEL: ${data.player || 'NÃO INFORMADO'}`;
    $('#preview-origin').textContent = data.origin === '__custom' ? (data.originCustom || 'PERSONALIZADA') : (data.origin || 'PENDENTE');
    $('#preview-class').textContent = `${data.characterClass || 'PENDENTE'} / ${data.nex || 5}%`;
    $('#preview-eclipse').textContent = data.eclipseSpecialization || 'PENDENTE';
    $('#agent-character').value = name;
    updateAttributes();
    updateSkills();
    updateClassOptions();
    updateSpecializationInfo();
    $('#preview-state-text').textContent = isReadOnlyRecord ? 'CONSULTA / SOMENTE LEITURA' : (currentRecordId ? (firebaseConfigured ? 'REGISTRO CENTRAL EM EDIÇÃO' : 'REGISTRO LOCAL EM EDIÇÃO') : 'CADASTRO EM PREPARAÇÃO');
  }

  function renderSkills() {
    const list = $('#skill-list');
    list.innerHTML = SKILLS.map(([name, attribute]) => `
      <label class="skill-row">
        <span class="skill-name"><b>${escapeHTML(name)}</b><small>ATRIBUTO / ${attribute}</small></span>
        <select aria-label="Grau de treinamento em ${escapeHTML(name)}" data-skill="${escapeHTML(name)}">
          <option value="">NÃO TREINADA</option>
          <option value="trained">TREINADO (+5)</option>
          <option value="veteran">VETERANO (+10)</option>
          <option value="expert">EXPERT (+15)</option>
        </select>
      </label>`).join('');
    $$('.skill-row select').forEach(select => select.addEventListener('change', () => { updateSkills(); updatePreview(); }));
  }

  function switchView(viewName) {
    $$('.view-tab').forEach(tab => {
      const selected = tab.dataset.view === viewName;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    $('#builder-view').classList.toggle('active', viewName === 'builder');
    $('#manual-view').classList.toggle('active', viewName === 'manual');
    $('#builder-view').hidden = viewName !== 'builder';
    $('#manual-view').hidden = viewName !== 'manual';
    if (viewName === 'manual') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goToStep(step) {
    if (step > maxUnlockedStep) {
      showToast('Etapa ainda não liberada. Conclua a etapa atual antes de prosseguir.');
      return;
    }
    currentStep = step;
    panels.forEach(panel => panel.classList.toggle('active', Number(panel.dataset.stepPanel) === step));
    $$('.step-chip').forEach(chip => {
      const chipStep = Number(chip.dataset.goStep);
      chip.classList.toggle('active', chipStep === step);
      chip.classList.toggle('complete', chipStep < step);
      chip.disabled = chipStep > maxUnlockedStep;
    });
    $('#progress-fill').style.width = `${step / 7 * 100}%`;
    $('#prev-step').disabled = step === 1;
    $('#next-step').classList.toggle('hidden', step === 7);
    $('#finish-registration').classList.toggle('hidden', step !== 7 || isReadOnlyRecord);
    $('#terminal-state').textContent = `ETAPA ${String(step).padStart(2, '0')} / 07`;
    setFeedback('');
  }

  function validateStep(step) {
    const fields = getFields();
    if (step === 1 && pointsSpent() !== 4) return 'Distribua exatamente os 04 pontos adicionais. Reduzir um atributo a zero libera um ponto extra.';
    if (step === 2) {
      if (!fields.origin) return 'Selecione a origem do personagem.';
      if (fields.origin === '__custom' && !fields.originCustom) return 'Descreva a origem personalizada e solicite validação do mestre.';
      if (!fields.originSkillOne || !fields.originSkillTwo || fields.originSkillOne === fields.originSkillTwo) return 'Registre duas perícias diferentes concedidas pela origem.';
    }
    if (step === 3) {
      if (!fields.characterClass) return 'Selecione Combatente, Especialista ou Ocultista.';
      if (fields.characterClass === 'Combatente' && (!fields.classRequiredOne || !fields.classRequiredTwo)) return 'O Combatente precisa registrar as duas perícias obrigatórias de classe.';
      if (Number(fields.nex || 5) >= 10 && !fields.classTrail) return 'A partir de NEX 10%, registre a trilha do personagem.';
      for (const [mark, threshold] of [['20',20],['50',50],['80',80],['95',95]]) { if (Number(fields.nex || 5) >= threshold && !fields[`attributeBoost${mark}`]) return `Registre o aumento de atributo concedido no NEX ${threshold}%.`; }
      if (Object.values(finalAttributes()).some(value => value > 5)) return 'Um atributo ultrapassa o limite 5 após os avanços de NEX.';
    }
    if (step === 4) {
      const selected = $$('.eclipse-skill-select').map(select => select.value);
      const baseSkills = Object.entries(getSkills()).filter(([,level])=>level).map(([name])=>name);
      const repeats = selected.filter((name,index)=>!name || selected.indexOf(name)!==index || baseSkills.includes(name));
      if (selected.length !== 3 || repeats.length) return 'A Formação Eclipse exige três perícias diferentes, sem duplicar treinamento já recebido.';
      if (!fields.eclipseSpecialization) return 'Escolha Fantasma, Diplomata ou Engenheiro de Campo.';
      const nex = Number(fields.nex || 5);
      const counts = skillCounts();
      const upgradeSlots = trainingUpgradeCapacity();
      if (nex < 35 && (counts.veteran || counts.expert)) return 'O grau Veterano só pode ser obtido a partir de NEX 35%.';
      if (nex < 70 && counts.expert) return 'O grau Expert só pode ser obtido a partir de NEX 70%.';
      if (nex >= 35 && nex < 70 && counts.veteran > upgradeSlots) return `No NEX ${nex}%, sua classe pode elevar até ${upgradeSlots} perícias para Veterano.`;
      if (nex >= 70 && counts.expert > upgradeSlots) return `No NEX ${nex}%, sua classe pode elevar até ${upgradeSlots} perícias para Expert.`;
      if (nex >= 70 && counts.veteran + 2 * counts.expert > upgradeSlots * 2) return `O total de avanços de treinamento excede os ${upgradeSlots * 2} graus disponíveis até NEX 70%.`;
      const expected = expectedClassSkills() + 2;
      if (skillCounts().total < expected) return `O quadro de perícias parece incompleto. Para a classe e Intelecto atuais, registre ao menos ${expected} perícias de classe e origem.`;
    }
    if (step === 5) {
      if (!fields.coverName || !fields.coverProfession || !fields.coverNationality) return 'Nome falso, profissão de fachada e nacionalidade da cobertura são obrigatórios.';
      if (!fields.coverLetter || fields.coverLetter.length < 30) return 'Redija a carta formal aos superiores com os dados da identidade de cobertura.';
    }
    if (step === 6) {
      if (!fields.player) return 'Informe o responsável pelo registro no campo JOGADOR.';
      if ((fields.appearance || '').length < 15) return 'A descrição de APARÊNCIA precisa conter informações suficientes para identificação.';
      if ((fields.personality || '').length < 15) return 'Descreva padrões observáveis no campo PERSONALIDADE.';
      if ((fields.history || '').length < 15) return 'Registre um histórico defensável para a identidade de cobertura.';
      if ((fields.objective || '').length < 15) return 'Declare por que o agente está vinculado à Ordem e aceita participar das operações.';
    }
    return '';
  }

  function validateAll() {
    for (let step = 1; step <= 6; step += 1) {
      const error = validateStep(step);
      if (error) {
        maxUnlockedStep = 6;
        goToStep(step);
        setFeedback(error);
        showToast(error);
        return false;
      }
    }
    return true;
  }

  function generateCoverLetter() {
    const fields = getFields();
    if (!fields.coverName || !fields.coverProfession || !fields.coverNationality) {
      showToast('Preencha nome falso, profissão de fachada e nacionalidade antes de gerar a minuta.');
      return;
    }
    const letter = [
      'AO CORONEL A. VANCE — COMANDO GERAL',
      'DIRETORIA DE LOGÍSTICA E REGISTRO',
      '',
      'Assunto: solicitação de validação de identidade de cobertura',
      '',
      'Solicito a inclusão e validação da identidade de cobertura abaixo indicada para utilização durante as operações da Unidade Eclipse em território alemão.',
      '',
      `Nome funcional: ${fields.coverName}`,
      `Profissão de fachada: ${fields.coverProfession}`,
      `Nacionalidade da cobertura: ${fields.coverNationality}`,
      '',
      'Declaro que os dados acima correspondem à documentação externa que deverá ser preparada para a minha atuação. Solicito a emissão dos documentos de suporte e a conferência de grafia antes da liberação.',
      '',
      'Respeitosamente,',
      fields.coverName,
      'Agente Operacional — Unidade Eclipse'
    ].join('\n');
    $('#cover-letter').value = letter;
    showToast('Minuta redigida. Revise o texto antes de enviar o registro.');
  }

  async function saveRecord(status) {
    if (isReadOnlyRecord) {
      showToast('Este registro está disponível apenas para consulta.');
      return null;
    }

    const records = safeRecords();
    const now = new Date().toISOString();
    const data = getFormData();
    const existing = records.find(record => record.id === currentRecordId) || activeRecord;
    let record = {
      ...(existing || {}),
      id: existing?.id || null,
      code: existing?.code || null,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      status,
      data: { ...(existing?.data?.schemaVersion === 2 ? {} : (existing?.data ? { legacyRecord: existing.data } : {})), ...data }
    };

    try {
      if (firebaseConfigured) {
        // O código é a chave do documento no Firestore e a credencial de recuperação.
        record = await saveAgentRecord(record);
      } else {
        if (!record.code) record.code = createCredentialCode();
        record.id = record.code;
      }
    } catch (error) {
      console.error('Falha ao salvar registro C.R.I.S.:', error);
      showToast(error.code === 'permission-denied'
        ? 'ACESSO NEGADO // Confira as regras de acesso do Firestore.'
        : `Falha ao gravar o registro: ${error.message || 'erro desconhecido'}`);
      return null;
    }

    const updatedRecords = safeRecords().filter(item => item.id !== record.id);
    updatedRecords.unshift(record);
    persistRecords(updatedRecords);
    currentRecordId = record.id;
    activeRecord = record;
    showIssuedId(record.code);
    renderSavedRecords();
    updatePreview();
    return record;
  }

  function formatDate(value) {
    if (!value) return 'DATA NÃO REGISTRADA';
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
  }

  function renderSavedRecords() {
    const records = safeRecords();
    $('#record-count').textContent = String(records.length).padStart(2, '0');
    const host = $('#saved-records');
    if (!records.length) {
      host.innerHTML = '<p class="empty-records">Nenhuma ficha foi recuperada neste terminal. Utilize o ID para localizar um registro da Aliança.</p>';
      return;
    }
    host.innerHTML = records.map(record => `
      <div class="saved-record">
        <div><b>${escapeHTML(record.data?.coverName || 'AGENTE SEM IDENTIFICAÇÃO')}</b><small>${escapeHTML(record.code)} · ${record.status === 'FINALIZADO' ? 'FINALIZADO' : 'RASCUNHO'}</small></div>
        <div><button type="button" data-load-record="${escapeHTML(record.id)}">ABRIR</button></div>
      </div>`).join('');
  }

  function setFields(data = {}) {
    $$('[data-field]', form).forEach(field => {
      if (field.id === 'class-trail' || field.classList.contains('eclipse-skill-select')) return;
      if (Object.prototype.hasOwnProperty.call(data, field.dataset.field)) field.value = data[field.dataset.field] ?? '';
      else if (field.dataset.field === 'nex') field.value = '5';
    });
    $('#agent-character').value = data.coverName || '';
    const legacyOrigin = data.origin || (data.originCivil && data.originCivil !== '__custom' ? data.originCivil : '');
    if (legacyOrigin && $('#origin').querySelector(`option[value="${CSS.escape(legacyOrigin)}"]`)) $('#origin').value = legacyOrigin;
    else if (data.originCivil === '__custom') { $('#origin').value = '__custom'; $('#origin-custom').value = data.originCustom || ''; }
    $('#origin-custom-wrap').classList.toggle('hidden', $('#origin').value !== '__custom');
    updateOriginSkills();
    updateAttributeAdvancementFields();
    if (data.originSkillOne) $('#origin-skill-one').value = data.originSkillOne;
    if (data.originSkillTwo) $('#origin-skill-two').value = data.originSkillTwo;
    updateClassOptions();
    if (data.classTrail) $('#class-trail').value = data.classTrail;
    populateEclipseSkills();
    ['eclipseSkillOne','eclipseSkillTwo','eclipseSkillThree'].forEach((key,index) => {
      const select = $$('.eclipse-skill-select')[index];
      if (select && data[key]) select.value = data[key];
    });
    applyRequiredTraining();
    updateSpecializationInfo();
  }

  function loadRecord(id) {
    const record = safeRecords().find(item => item.id === id);
    if (!record) return;
    resetForm(false);
    currentRecordId = record.id;
    activeRecord = record;
    setRecordReadOnly(false);
    attributes = { ...attributes, ...(record.data?.attributes || {}) };
    setFields(record.data || {});
    $$('.skill-row select').forEach(select => { const old = record.data?.skills?.[select.dataset.skill] || ''; select.value = old === 'special' ? 'veteran' : old; });
    applyRequiredTraining();
    updatePreview();
    showIssuedId(record.code);
    maxUnlockedStep = 7;
    goToStep(1);
    switchView('builder');
    $('#credential-result').classList.toggle('hidden', record.status !== 'FINALIZADO');
    if (record.status === 'FINALIZADO') renderCredential(record);
    showToast(`Registro ${record.code} aberto. O ID permite recuperar esta ficha em outro dispositivo.`);
  }

  async function recoverRecordByCode() {
    const input = $('#record-lookup-id');
    const button = $('#recover-record');
    const feedbackBox = $('#recovery-feedback');
    const code = normaliseCredentialCode(input.value);
    input.value = code;
    if (!isValidCredentialCode(code)) {
      feedbackBox.textContent = 'FORMATO INVÁLIDO // utilize o ID completo impresso na credencial.';
      feedbackBox.classList.remove('success');
      input.focus();
      return;
    }

    button.disabled = true;
    feedbackBox.textContent = 'CONSULTANDO O ARQUIVO CENTRAL...';
    feedbackBox.classList.remove('success');
    try {
      let record = safeRecords().find(item => item.code === code || item.id === code) || null;
      if (firebaseConfigured) record = await getAgentRecord(code);
      if (!record) {
        feedbackBox.textContent = 'NENHUM REGISTRO ENCONTRADO PARA ESTE ID.';
        return;
      }
      record.id = record.id || record.code;
      const recent = safeRecords().filter(item => item.id !== record.id);
      recent.unshift(record);
      persistRecords(recent);
      renderSavedRecords();
      feedbackBox.textContent = `REGISTRO LOCALIZADO // ${record.code}`;
      feedbackBox.classList.add('success');
      loadRecord(record.id);
    } catch (error) {
      console.error('Falha ao recuperar ficha:', error);
      feedbackBox.textContent = error.code === 'permission-denied'
        ? 'ACESSO NEGADO // publique as regras do Firestore fornecidas com o projeto.'
        : `FALHA NA CONSULTA // ${error.message || 'verifique a conexão'}`;
    } finally {
      button.disabled = false;
    }
  }

  function showIssuedId(code) {
    const panel = $('#issued-id-panel');
    if (!panel || !code) return;
    $('#issued-id-value').textContent = code;
    panel.classList.remove('hidden');
  }

  function resetForm(clearActive = true) {
    form.reset();
    attributes = { for: 1, agi: 1, int: 1, pre: 1, vig: 1 };
    autoSkillNames = new Set();
    $$('.skill-row select').forEach(select => { select.value = ''; });
    currentRecordId = clearActive ? null : currentRecordId;
    if (clearActive) activeRecord = null;
    setRecordReadOnly(false);
    maxUnlockedStep = 1;
    $('#origin-custom-wrap').classList.add('hidden');
    populateEclipseSkills(); updateOriginSkills(); updateAttributeAdvancementFields(); updateClassOptions(); updateSpecializationInfo();
    $('#credential-result').classList.add('hidden');
    if (clearActive) $('#issued-id-panel').classList.add('hidden');
    updatePreview();
    goToStep(1);
    setFeedback('');
  }

  function renderCredential(record) {
    const data = record.data || {};
    const skills = Object.entries(data.skills || {}).map(([name, value]) => `${name} — ${{trained:'TREINADO',veteran:'VETERANO',expert:'EXPERT'}[value] || value}`);
    const attributeText = ATTRIBUTE_KEYS.map(key => `${ATTRIBUTE_NAMES[key]} ${data.attributesFinal?.[key] ?? data.attributes?.[key] ?? 1}`).join(' · ');
    $('#credential-card').innerHTML = `
      <div class="credential-head"><div><b>PROTOCOLO SENTINELA</b><small>DIRETORIA DE LOGÍSTICA E REGISTRO / UNIDADE ECLIPSE</small></div><div class="credential-code">${escapeHTML(record.code)}<small>ACESSO OPERACIONAL 01</small></div></div>
      <div class="credential-body">
        <div class="credential-field"><span>IDENTIDADE DE COBERTURA</span><b>${escapeHTML(data.coverName || '—')}</b></div>
        <div class="credential-field"><span>JOGADOR / RESPONSÁVEL</span><b>${escapeHTML(data.player || '—')}</b></div>
        <div class="credential-field"><span>PROFISSÃO DE FACHADA</span><b>${escapeHTML(data.coverProfession || '—')}</b></div>
        <div class="credential-field"><span>NACIONALIDADE</span><b>${escapeHTML(data.coverNationality || '—')}</b></div>
        <div class="credential-field"><span>ORIGEM / CLASSE</span><b>${escapeHTML(data.origin === '__custom' ? data.originCustom : (data.origin || data.originCivil || '—'))} / ${escapeHTML(data.characterClass || '—')}</b></div>
        <div class="credential-field"><span>NEX / FORMAÇÃO ECLIPSE</span><b>${escapeHTML(data.nex || '5')}% / ${escapeHTML(data.eclipseSpecialization || '—')} · GO II</b></div>
        <div class="credential-field"><span>ATRIBUTOS</span><b>${escapeHTML(attributeText)}</b></div>
        <div class="credential-field"><span>PERÍCIAS REGISTRADAS</span><b>${skills.length} / 28</b></div>
      </div>
      <div class="credential-foot"><span>DATA: ${escapeHTML(formatDate(record.updatedAt))}</span><span>VALIDAÇÃO C.R.I.S. / AGUARDANDO COMANDO</span></div>`;
    $('#credential-result').classList.remove('hidden');
  }

  function currentOrActiveRecord() {
    if (activeRecord && activeRecord.id === currentRecordId) {
      const latest = safeRecords().find(record => record.id === currentRecordId);
      if (latest) activeRecord = latest;
      return activeRecord;
    }
    return currentRecordId ? safeRecords().find(record => record.id === currentRecordId) : null;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function buildTextDossier(record) {
    const data = record.data || {};
    const skills = Object.entries(data.skills || {}).map(([name, value]) => `- ${name}: ${{trained:'TREINADO',veteran:'VETERANO',expert:'EXPERT'}[value] || value}`).join('\n');
    const attributesText = ATTRIBUTE_KEYS.map(key => `${ATTRIBUTE_NAMES[key]} ${data.attributesFinal?.[key] ?? data.attributes?.[key] ?? 1}`).join(' | ');
    return [
      'PROTOCOLO SENTINELA — SISTEMA C.R.I.S.',
      'DIRETORIA DE LOGÍSTICA E REGISTRO / UNIDADE ECLIPSE',
      `CÓDIGO: ${record.code}`,
      `STATUS: ${record.status}`,
      `DATA: ${formatDate(record.updatedAt)}`,
      '',
      'IDENTIFICAÇÃO',
      `Personagem: ${data.coverName || ''}`,
      `Jogador: ${data.player || ''}`,
      `Profissão de fachada: ${data.coverProfession || ''}`,
      `Nacionalidade da cobertura: ${data.coverNationality || ''}`,
      '',
      'CLASSIFICAÇÃO',
      `Classe: ${data.characterClass || ''}`,
      `NEX: ${data.nex || '5'}%`,
      `Trilha: ${data.classTrail || ''}`,
      `Origem: ${data.origin === '__custom' ? data.originCustom : data.origin || data.originCivil || ''}`,
      `Formação Eclipse: GO II / ${data.eclipseSpecialization || ''}`,
      `Treinamentos Eclipse: ${(data.eclipseTraining || []).join(', ')}`,
      `Poder de origem: ${data.originPower || ''}`,
      `Registro do poder de origem: ${data.originPowerNotes || ''}`,
      `Habilidades de classe/trilha: ${data.classPower || ''}\n${data.classNotes || ''}`,
      `Status paranormal: ${data.paranormalStatus || ''} | Transcender: ${data.transcendenceCount || ''}`, 
      `Observações do poder de origem: ${data.originPowerNotes || ''}`,
      `Poderes de classe/trilha/paranormais: ${data.paranormalPowers || ''}`,
      `Rituais: ${data.rituals || ''}`,
      `Elementos: ${data.elements || ''}`,
      `PV/PE/SAN atuais: ${data.currentPV || ''} / ${data.currentPE || ''} / ${data.currentSAN || ''}`,
      `Defesa: ${data.defense || ''} | Deslocamento: ${data.movement || ''} | Resistências: ${data.resistances || ''}`,
      `Armas e ataques: ${data.weapons || ''}`,
      `Proteções e equipamento: ${data.equipment || ''}`,
      `Observações paranormais: ${data.paranormalNotes || ''}`,
      '',
      'ATRIBUTOS',
      attributesText,
      '',
      'PERÍCIAS',
      skills,
      '',
      'CARTA FORMAL AOS SUPERIORES',
      data.coverLetter || '',
      '',
      'APARÊNCIA', data.appearance || '',
      '',
      'PERSONALIDADE', data.personality || '',
      '',
      'HISTÓRICO', data.history || '',
      '',
      'OBJETIVO', data.objective || '',
      '',
      'FIM DO REGISTRO — C.R.I.S.'
    ].join('\n');
  }

  function buildPrintDossier(record) {
    const data = record.data || {};
    const fields = [
      ['Personagem / cobertura', data.coverName], ['Jogador', data.player],
      ['Profissão de fachada', data.coverProfession], ['Nacionalidade', data.coverNationality],
      ['Origem', data.origin === '__custom' ? data.originCustom : (data.origin || data.originCivil)],
      ['Classe / NEX', `${data.characterClass || '—'} / ${data.nex || '5'}%`],
      ['Trilha', data.classTrail],
      ['Formação Eclipse', `${data.eclipseSpecialization || '—'} / GO II`],
      ['PV / PE / SAN atuais', `${data.currentPV || '—'} / ${data.currentPE || '—'} / ${data.currentSAN || '—'}`],
      ['Defesa / Deslocamento', `${data.defense || '—'} / ${data.movement || '—'}`],
      ['Elementos', data.elements],
      ['Atributos', ATTRIBUTE_KEYS.map(key => `${ATTRIBUTE_NAMES[key]} ${data.attributesFinal?.[key] ?? data.attributes?.[key] ?? 1}`).join(' · ')],
      ['Perícias', Object.entries(data.skills || {}).map(([name, level]) => `${name} (${level === 'special' ? 'Especialização' : 'Padrão'})`).join(', ')]
    ];
    const fieldHTML = fields.map(([label, value]) => `<div class="print-field"><div class="print-label">${escapeHTML(label)}</div><b>${escapeHTML(value || '—')}</b></div>`).join('');
    const section = (title, text) => `<h2>${escapeHTML(title)}</h2><p>${escapeHTML(text || '—')}</p>`;
    $('#print-dossier').innerHTML = `
      <h1>PROTOCOLO SENTINELA / SISTEMA C.R.I.S.</h1>
      <p><b>DIRETORIA DE LOGÍSTICA E REGISTRO — UNIDADE ECLIPSE</b></p>
      <p>Código: <b>${escapeHTML(record.code)}</b> · Estado: <b>${escapeHTML(record.status)}</b> · Data: ${escapeHTML(formatDate(record.updatedAt))}</p>
      <div class="print-meta">${fieldHTML}</div>
      ${section('Carta formal aos superiores', data.coverLetter)}
      ${section('Aparência', data.appearance)}
      ${section('Personalidade', data.personality)}
      ${section('Histórico', data.history)}
      ${section('Objetivo', data.objective)}
      ${section('Habilidades de classe e trilha', `${data.classPower || ''}\n${data.classNotes || ''}`)}
      ${section('Poder de origem', `${data.originPower || ''}\n${data.originPowerNotes || ''}`)}
      ${section('Poderes e habilidades paranormais', data.paranormalPowers)}
      ${section('Rituais', data.rituals)}
      ${section('Armas e ataques', data.weapons)}
      ${section('Proteções e equipamento', data.equipment)}
      ${section('Observações do Comando', data.paranormalNotes)}
      <p class="print-signature">Cnel. A. Vance<br>Comando Geral</p>`;
  }

  // Eventos do fluxo de atributos.
  $$('[data-attr-change]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.attrChange;
    const delta = Number(button.dataset.delta);
    const remaining = 4 - pointsSpent();
    const nextValue = attributes[key] + delta;
    if (nextValue < 0 || nextValue > 3 || (delta > 0 && remaining <= 0)) return;
    attributes[key] = nextValue;
    updatePreview();
    setFeedback(`CALIBRAGEM ATUALIZADA / ${ATTRIBUTE_NAMES[key].toUpperCase()}: ${nextValue}`);
  }));

  $('#origin').addEventListener('change', event => {
    $('#origin-custom-wrap').classList.toggle('hidden', event.target.value !== '__custom');
    if (event.target.value === 'Amnésico' || event.target.value === '__custom') { $('#origin-skill-one').value = ''; $('#origin-skill-two').value = ''; }
    updateOriginSkills(); applyRequiredTraining(); updatePreview();
  });
  $('#character-class').addEventListener('change', () => { updateClassOptions(); applyRequiredTraining(); updatePreview(); });
  $('#nex').addEventListener('change', () => { updateAttributeAdvancementFields(); updateClassOptions(); updatePreview(); });
  ['20','50','80','95'].forEach(mark => $(`#attribute-boost-${mark}`).addEventListener('change', () => { updateAttributeAdvancementFields(); updateClassOptions(); updatePreview(); }));
  $('#eclipse-specialization').addEventListener('change', updateSpecializationInfo);
  $$('.eclipse-skill-select').forEach(select => select.addEventListener('change', updateEclipseValidation));
  ['origin-skill-one','origin-skill-two','class-required-one','class-required-two'].forEach(id => $('#'+id)?.addEventListener('change', () => { applyRequiredTraining(); updatePreview(); }));

  $('#generate-letter').addEventListener('click', generateCoverLetter);
  ['cover-name', 'cover-profession', 'cover-nationality'].forEach(id => {
    $(`#${id}`).addEventListener('blur', () => {
      updatePreview();
      const letter = $('#cover-letter');
      if (!letter.value.trim()) return;
    });
    $(`#${id}`).addEventListener('input', updatePreview);
  });
  $$('[data-field]', form).forEach(field => {
    if (!['cover-name', 'cover-profession', 'cover-nationality', 'origin'].includes(field.id)) {
      field.addEventListener('input', updatePreview);
    }
  });

  $('#next-step').addEventListener('click', () => {
    const error = validateStep(currentStep);
    if (error) { setFeedback(error); showToast(error); return; }
    maxUnlockedStep = Math.max(maxUnlockedStep, currentStep + 1);
    goToStep(Math.min(7, currentStep + 1));
  });
  $('#prev-step').addEventListener('click', () => goToStep(Math.max(1, currentStep - 1)));
  $$('.step-chip').forEach(chip => chip.addEventListener('click', () => goToStep(Number(chip.dataset.goStep))));
  $('#save-draft').addEventListener('click', async () => {
    const button = $('#save-draft');
    button.disabled = true;
    try {
      const record = await saveRecord('RASCUNHO');
      if (record) {
        const location = firebaseConfigured ? 'no banco central da Aliança' : 'neste navegador';
        setFeedback(`Rascunho salvo ${location}. ID DE RECUPERAÇÃO: ${record.code}`, true);
        showToast(`Rascunho salvo. Guarde o ID: ${record.code}`);
      }
    } finally { button.disabled = false; }
  });
  $('#finish-registration').addEventListener('click', async () => {
    if (!validateAll()) return;
    const button = $('#finish-registration');
    button.disabled = true;
    try {
      const record = await saveRecord('FINALIZADO');
      if (!record) return;
      renderCredential(record);
      const location = firebaseConfigured ? 'no banco central da Aliança' : 'neste navegador';
      setFeedback(`Registro finalizado ${location}. ID DE RECUPERAÇÃO: ${record.code}`, true);
      showToast(`Registro concluído. Guarde seu ID de recuperação: ${record.code}`);
      $('#credential-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } finally { button.disabled = false; }
  });

  // Atalhos de fichas já recuperadas neste navegador.
  $('#saved-records').addEventListener('click', event => {
    const loadButton = event.target.closest('[data-load-record]');
    if (loadButton) loadRecord(loadButton.dataset.loadRecord);
  });
  $('#recover-record').addEventListener('click', recoverRecordByCode);
  $('#record-lookup-id').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      recoverRecordByCode();
    }
  });
  $('#copy-issued-id').addEventListener('click', async () => {
    const code = $('#issued-id-value').textContent.trim();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      showToast('ID de recuperação copiado. Guarde-o em local seguro.');
    } catch (error) {
      showToast(`Anote este ID de recuperação: ${code}`);
    }
  });
  $('#new-agent').addEventListener('click', () => {
    resetForm(true);
    switchView('builder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Novo formulário aberto. Nenhum registro anterior foi alterado.');
  });

  $('#export-text').addEventListener('click', () => {
    const record = currentOrActiveRecord();
    if (!record) { showToast('Salve ou finalize um registro antes de exportar.'); return; }
    downloadFile(`${record.code}-dossie.txt`, buildTextDossier(record), 'text/plain;charset=utf-8');
  });
  $('#export-json').addEventListener('click', () => {
    const record = currentOrActiveRecord();
    if (!record) { showToast('Salve ou finalize um registro antes de exportar.'); return; }
    downloadFile(`${record.code}-backup.json`, JSON.stringify(record, null, 2), 'application/json;charset=utf-8');
  });
  $('#print-record').addEventListener('click', () => {
    const record = currentOrActiveRecord();
    if (!record) { showToast('Salve ou finalize um registro antes de imprimir.'); return; }
    buildPrintDossier(record);
    window.print();
  });

  // Alternância entre o terminal e a circular original.
  $$('.view-tab').forEach(tab => tab.addEventListener('click', () => switchView(tab.dataset.view)));
  $$('[data-return-builder]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    switchView('builder');
    goToStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  renderSkills();
  populateEclipseSkills(); updateOriginSkills(); updateAttributeAdvancementFields(); updateClassOptions(); updateSpecializationInfo(); updateTrainingRankGuidance();
  recordsCache = readLocalRecords();
  updatePreview();
  renderSavedRecords();
  goToStep(1);
  updateSessionDisplay();
  $('#terminal-state').textContent = firebaseConfigured ? 'REDE CENTRAL DISPONÍVEL' : 'MODO LOCAL / NÃO SINCRONIZADO';
  $('.local-note').textContent = firebaseConfigured
    ? 'Cada ficha possui um ID único. Não existe conta ou senha: quem possuir o ID poderá recuperar e editar o registro. Guarde-o e não o divulgue.'
    : 'Modo local: as fichas ficam neste navegador até que o Firebase seja configurado. O ID será mantido para futura sincronização.';
})();
