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
    // Origens da tabela base (2d20).
    'Acadêmico':['Ciências','Investigação'], 'Agente de Saúde':['Intuição','Medicina'],
    'Amnésico':[null,null], 'Artista':['Artes','Enganação'], 'Atleta':['Acrobacia','Atletismo'],
    'Chef':['Fortitude','Profissão'], 'Criminoso':['Crime','Furtividade'],
    'Cultista Arrependido':['Ocultismo','Religião'], 'Desgarrado':['Fortitude','Sobrevivência'],
    'Engenheiro':['Profissão','Tecnologia'], 'Executivo':['Diplomacia','Profissão'],
    'Investigador':['Investigação','Percepção'], 'Lutador':['Luta','Reflexos'],
    'Magnata':['Diplomacia','Pilotagem'], 'Mercenário':['Iniciativa','Intimidação'],
    'Militar':['Pontaria','Tática'], 'Operário':['Fortitude','Profissão'],
    'Policial':['Percepção','Pontaria'], 'Religioso':['Religião','Vontade'],
    'Servidor Público':['Intuição','Vontade'], 'Teórico da Conspiração':['Investigação','Ocultismo'],
    'T.I.':['Investigação','Tecnologia'], 'Trabalhador Rural':['Adestramento','Sobrevivência'],
    'Trambiqueiro':['Crime','Enganação'], 'Universitário':['Atualidades','Investigação'],
    'Vítima':['Reflexos','Vontade'],
    // Origens adicionais do suplemento anexado.
    'Amigo dos Animais':['Adestramento','Percepção'], 'Astronauta':['Ciências','Fortitude'],
    'Chef do Outro Lado':['Ocultismo','Profissão'], 'Colegial':['Atualidades','Tecnologia'],
    'Cosplayer':['Artes','Vontade'], 'Diplomata':['Atualidades','Diplomacia'],
    'Explorador':['Fortitude','Sobrevivência'], 'Experimento':['Atletismo','Fortitude'],
    'Fanático por Criaturas':['Investigação','Ocultismo'], 'Fotógrafo':['Artes','Percepção'],
    'Inventor Paranormal':['Profissão','Vontade'], 'Jovem Místico':['Ocultismo','Religião'],
    'Legista do Turno da Noite':['Ciências','Medicina'], 'Mateiro':['Percepção','Sobrevivência'],
    'Mergulhador':['Atletismo','Fortitude'], 'Motorista':['Pilotagem','Reflexos'],
    'Nerd Entusiasta':['Ciências','Tecnologia'], 'Profetizado':['Vontade',null],
    'Psicólogo':['Intuição','Profissão'], 'Repórter Investigativo':['Atualidades','Investigação']
  };
  const ORIGIN_POWERS = {
    'Acadêmico':'Saber é Poder', 'Agente de Saúde':'Técnica Medicinal', 'Amnésico':'Vislumbres do Passado',
    'Artista':'Magnum Opus', 'Atleta':'110%', 'Chef':'Ingrediente Secreto', 'Criminoso':'O Crime Compensa',
    'Cultista Arrependido':'Traços do Outro Lado', 'Desgarrado':'Calejado', 'Engenheiro':'Ferramenta Favorita',
    'Executivo':'Processo Otimizado', 'Investigador':'Faro para Pistas', 'Lutador':'Mão Pesada',
    'Magnata':'Patrocinador da Ordem', 'Mercenário':'Posição de Combate', 'Militar':'Para Bellum',
    'Operário':'Ferramenta de Trabalho', 'Policial':'Patrulha', 'Religioso':'Acalentar',
    'Servidor Público':'Espírito Cívico', 'Teórico da Conspiração':'Eu Já Sabia', 'T.I.':'Motor de Busca',
    'Trabalhador Rural':'Desbravador', 'Trambiqueiro':'Impostor', 'Universitário':'Dedicação',
    'Vítima':'Cicatrizes Psicológicas', 'Amigo dos Animais':'Companheiro Animal',
    'Astronauta':'Acostumado ao Extremo', 'Chef do Outro Lado':'Fome do Outro Lado',
    'Colegial':'Poder da Amizade', 'Cosplayer':'Não É Fantasia, É Cosplay!', 'Diplomata':'Conexões',
    'Explorador':'Manual do Sobrevivente', 'Experimento':'Mutação',
    'Fanático por Criaturas':'Conhecimento Oculto', 'Fotógrafo':'Através da Lente',
    'Inventor Paranormal':'Invenção Paranormal', 'Jovem Místico':'A Culpa é das Estrelas',
    'Legista do Turno da Noite':'Luto Habitual', 'Mateiro':'Mapa Celeste',
    'Mergulhador':'Fôlego de Nadador', 'Motorista':'Mãos no Volante',
    'Nerd Entusiasta':'O Inteligentão', 'Profetizado':'Luta ou Fuga',
    'Psicólogo':'Terapia', 'Repórter Investigativo':'Encontrar a Verdade'
  };
  const ORIGIN_TABLE_2D20 = [
    [2,8,'Acadêmico'], [9,10,'Agente de Saúde'], [11,11,'Amnésico'], [12,13,'Artista'],
    [14,15,'Atleta'], [16,16,'Chef'], [17,17,'Criminoso'], [18,18,'Cultista Arrependido'],
    [19,19,'Desgarrado'], [20,20,'Engenheiro'], [21,21,'Executivo'], [22,23,'Investigador'],
    [24,24,'Lutador'], [25,25,'Magnata'], [26,26,'Mercenário'], [27,27,'Militar'],
    [28,28,'Operário'], [29,30,'Policial'], [31,31,'Religioso'], [32,32,'Servidor Público'],
    [33,33,'Teórico da Conspiração'], [34,34,'T.I.'], [35,35,'Trabalhador Rural'],
    [36,36,'Trambiqueiro'], [37,38,'Universitário'], [39,40,'Vítima']
  ];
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
  let autoSkillNames = new Set(); // Mantido para compatibilidade com registros anteriores.
  let manualSkillLevels = {};
  let pendingMundanoExtraSkills = [];
  let pendingClassExtraSkills = [];
  let creationPointsBudget = 4;
  let legacyClassTraining = false;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const form = $('#agent-form');
  const feedback = $('#form-feedback');
  const panels = $$('[data-step-panel]');

  function currentNex(value = $('#nex')?.value) {
    return value === undefined || value === null || value === '' ? 0 : Number(value);
  }

  function readLocalRecords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn('Não foi possível ler os registros A.R.C.A. locais.', error);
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
    $$('.skill-row select, .eclipse-skill-select, .class-extra-skill-select, .spy-skill-select').forEach(select => { select.disabled = readOnly; });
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

  const SKILL_LEVEL_VALUE = { '': 0, trained: 1, veteran: 2, expert: 3 };
  const SKILL_LEVEL_NAME = { trained: 'Treinado', veteran: 'Veterano', expert: 'Expert' };

  function strongerSkillLevel(current, incoming) {
    return (SKILL_LEVEL_VALUE[incoming] || 0) > (SKILL_LEVEL_VALUE[current] || 0) ? incoming : current;
  }

  function spySkillSelections() {
    return [
      { field: 'spySkillExpert', level: 'expert', label: 'Expert' },
      { field: 'spySkillVeteranOne', level: 'veteran', label: 'Veterano 01' },
      { field: 'spySkillVeteranTwo', level: 'veteran', label: 'Veterano 02' },
      { field: 'spySkillTrainedOne', level: 'trained', label: 'Treinado 01' },
      { field: 'spySkillTrainedTwo', level: 'trained', label: 'Treinado 02' }
    ].map(item => ({ ...item, skill: $('#' + item.field.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase()))?.value || '' }));
  }

  function sourceSkillLevels({ includeEclipse = true } = {}) {
    const levels = {};
    const add = (name, level = 'trained') => {
      if (!name) return;
      levels[name] = strongerSkillLevel(levels[name] || '', level);
    };

    currentOriginSkills().forEach(name => add(name));
    $$('.mundano-extra-skill-select').forEach(select => add(select.value));
    classMandatorySkillNames().forEach(name => add(name));
    $$('.class-extra-skill-select').forEach(select => add(select.value));

    spySkillSelections().forEach(item => add(item.skill, item.level));
    if (includeEclipse) {
      $$('.eclipse-skill-select').forEach(select => add(select.value));
    }
    return levels;
  }

  function effectiveSkillLevels({ includeEclipse = true } = {}) {
    const levels = sourceSkillLevels({ includeEclipse });
    Object.entries(manualSkillLevels).forEach(([name, level]) => {
      if (level) levels[name] = strongerSkillLevel(levels[name] || '', level);
    });
    return levels;
  }

  function getSkills() {
    const selected = {};
    $$('.skill-row select').forEach(select => {
      if (select.value) selected[select.dataset.skill] = select.value;
    });
    return selected;
  }

  function skillSourceLabels(skillName) {
    const labels = [];
    if (currentOriginSkills().includes(skillName)) labels.push('ORIGEM');
    if ($$('.mundano-extra-skill-select').some(select => select.value === skillName)) labels.push('MUNDANO');
    if (classMandatorySkillNames().includes(skillName) || $$('.class-extra-skill-select').some(select => select.value === skillName)) labels.push('ORDEM');
    const spy = spySkillSelections().find(item => item.skill === skillName);
    if (spy) labels.push(`ESPIONAGEM / ${spy.label.toUpperCase()}`);
    if ($$('.eclipse-skill-select').some(select => select.value === skillName)) labels.push('ECLIPSE');
    if (manualSkillLevels[skillName]) labels.push('AJUSTE MANUAL');
    return [...new Set(labels)];
  }

  function syncSkillMatrix() {
    const effective = effectiveSkillLevels();
    $$('.skill-row select').forEach(select => {
      const name = select.dataset.skill;
      select.value = effective[name] || '';
      const detail = $('.skill-source-detail', select.closest('.skill-row'));
      if (detail) {
        const labels = skillSourceLabels(name);
        detail.textContent = `ATRIBUTO / ${SKILLS.find(([skill]) => skill === name)?.[1] || '—'}${labels.length ? ' · ' + labels.join(' + ') : ' · SEM TREINAMENTO'}`;
      }
    });
  }

  function skillAdvancementUsage() {
    const source = sourceSkillLevels();
    let veteranImprovements = 0;
    let expertImprovements = 0;
    let unsupportedAdvanced = 0;
    let unsupportedTraining = 0;
    Object.entries(manualSkillLevels).forEach(([name, manual]) => {
      const baseRank = SKILL_LEVEL_VALUE[source[name] || ''] || 0;
      const manualRank = SKILL_LEVEL_VALUE[manual || ''] || 0;
      const finalRank = Math.max(baseRank, manualRank);
      if (finalRank <= baseRank) return;
      if (baseRank === 0 && finalRank === 1) unsupportedTraining += 1;
      if (baseRank === 0 && finalRank >= 2) unsupportedAdvanced += 1;
      if (baseRank >= 1 && baseRank < 2 && finalRank >= 2) veteranImprovements += 1;
      if (baseRank >= 1 && baseRank < 3 && finalRank >= 3) expertImprovements += 1;
    });
    return { veteranImprovements, expertImprovements, unsupportedAdvanced, unsupportedTraining };
  }

  function getFormData() {
    const fields = getFields();
    return {
      ...fields,
      attributes: { ...attributes },
      attributesFinal: finalAttributes(),
      skills: getSkills(),
      manualSkills: { ...manualSkillLevels },
      spyTraining: {
        expert: fields.spySkillExpert || '',
        veteran: [fields.spySkillVeteranOne, fields.spySkillVeteranTwo].filter(Boolean),
        trained: [fields.spySkillTrainedOne, fields.spySkillTrainedTwo].filter(Boolean)
      },
      mundanoExtraSkills: $$('.mundano-extra-skill-select').map(select => select.value).filter(Boolean),
      classExtraSkills: $$('.class-extra-skill-select').map(select => select.value).filter(Boolean),
      activeClass: activeClass(),
      creationPointsBudget,
      legacyClassTraining,
      originDoctrine: 'Formação Eclipse (camada profissional)',
      eclipseTraining: [fields.eclipseSkillOne, fields.eclipseSkillTwo, fields.eclipseSkillThree].filter(Boolean),
      eclipseGO: 'GO II',
      schemaVersion: 6
    };
  }

  function pointsSpent() {
    return ATTRIBUTE_KEYS.reduce((sum, key) => sum + attributes[key], 0) - 5;
  }

  function classTrainingComplete() {
    return currentNex() >= 5 && $('#class-training-status')?.value === 'CONCLUIDO';
  }

  function selectedClass() {
    return $('#character-class')?.value || '';
  }

  function activeClass() {
    if (currentNex() < 5 || !classTrainingComplete() || !selectedClass()) return 'Mundano';
    return selectedClass();
  }

  function attributeZeros() {
    return ATTRIBUTE_KEYS.filter(key => attributes[key] === 0);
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
    if (classTrainingComplete()) {
      const trainedAttribute = fields.trainingAttribute;
      if (trainedAttribute && Object.prototype.hasOwnProperty.call(result, trainedAttribute)) result[trainedAttribute] += 1;
    }
    [['20',20],['50',50],['80',80],['95',95]].forEach(([mark, threshold]) => {
      const key = fields[`attributeBoost${mark}`];
      if (currentNex() >= threshold && key && Object.prototype.hasOwnProperty.call(result, key)) result[key] += 1;
    });
    return result;
  }

  function updateAttributeAdvancementFields() {
    const nex = currentNex();
    [['20',20],['50',50],['80',80],['95',95]].forEach(([mark, threshold]) => {
      const field = $(`#attribute-boost-${mark}`);
      if (!field) return;
      if (nex < threshold) field.value = '';
      field.disabled = isReadOnlyRecord || nex < threshold;
    });
    const trainingAttribute = $('#training-attribute');
    if (trainingAttribute) trainingAttribute.disabled = isReadOnlyRecord || !classTrainingComplete();
    const final = finalAttributes();
    const invalid = Object.values(final).some(value => value > 5);
    const note = $('#attribute-advancement-feedback');
    if (note) note.textContent = invalid ? 'Um atributo ultrapassou o limite 5. Revise os avanços registrados.' : `Atributos finais: FOR ${final.for} · AGI ${final.agi} · INT ${final.int} · PRE ${final.pre} · VIG ${final.vig}. O bônus de treinamento só é aplicado após a conclusão do treinamento de classe.`;
  }

  function expectedClassSkills() {
    const cls = activeClass();
    if (cls === 'Mundano') return 1 + attributes.int;
    if (cls === 'Combatente') return 2;
    if (cls === 'Especialista') return 6;
    if (cls === 'Ocultista') return 4;
    return 0;
  }

  function trainingUpgradeCapacityAt(mark) {
    const cls = activeClass();
    if (mark < 35 || !classTrainingComplete() || cls === 'Mundano') return 0;
    // Cada avanço usa o Intelecto que o personagem possuía naquele marco.
    // Assim, um aumento de Intelecto no NEX 50% não amplia retroativamente
    // a quantidade de perícias que podia melhorar no NEX 35%.
    let intellect = attributes.int;
    if (classTrainingComplete() && $('#training-attribute')?.value === 'int') intellect += 1;
    if ($('#attribute-boost-20')?.value === 'int') intellect += 1;
    if (mark >= 70 && $('#attribute-boost-50')?.value === 'int') intellect += 1;
    if (cls === 'Combatente') return 2 + intellect;
    if (cls === 'Especialista') return 5 + intellect;
    if (cls === 'Ocultista') return 3 + intellect;
    return 0;
  }

  function trainingUpgradeCapacity() {
    return currentNex() >= 70 ? trainingUpgradeCapacityAt(70) : trainingUpgradeCapacityAt(35);
  }

  function updateTrainingRankGuidance() {
    const host = $('#training-rank-guidance');
    if (!host) return;
    const nex = currentNex();
    const cls = activeClass();
    const usage = skillAdvancementUsage();
    if (cls === 'Mundano') {
      host.innerHTML = '<span>!</span> Enquanto estiver como Mundano, não há avanços de Grau de Treinamento da classe. Os graus concedidos pelo pacote de Espionagem são independentes do NEX.';
    } else if (nex < 35) {
      host.innerHTML = `<span>!</span> No NEX ${nex}%, ainda não há avanço de Grau de Treinamento pela Ordem. Os graus do pacote de Espionagem são fixos e não consomem esses avanços. No NEX 35%, ${cls} poderá melhorar ${trainingUpgradeCapacityAt(35)} perícias.`;
    } else if (nex < 70) {
      host.innerHTML = `<span>!</span> NEX ${nex}%: avanço de NEX 35% = até ${trainingUpgradeCapacityAt(35)} perícias para Veterano. Melhorias já aplicadas acima da graduação concedida por Espionagem/Eclipse: ${usage.veteranImprovements} Veterano(s).`;
    } else {
      host.innerHTML = `<span>!</span> NEX ${nex}%: limite de NEX 35% = ${trainingUpgradeCapacityAt(35)} Veterano(s); limite de NEX 70% = ${trainingUpgradeCapacityAt(70)} Expert(s). O pacote de Espionagem não consome esses limites.`;
    }
  }

  function classDerivedStats() {
    const cls = activeClass();
    const nex = currentNex();
    const final = finalAttributes();
    if (cls === 'Mundano') {
      return { pv: 8 + final.vig, pe: 1 + final.pre, san: 8, peRound: '—' };
    }
    const steps = nex >= 99 ? 19 : Math.max(0, Math.floor((nex - 5) / 5));
    const base = {
      'Combatente': { pv: 20, pvGain: 4, pe: 2, peGain: 2, san: 12, sanGain: 3 },
      'Especialista': { pv: 16, pvGain: 3, pe: 3, peGain: 3, san: 16, sanGain: 4 },
      'Ocultista': { pv: 12, pvGain: 2, pe: 4, peGain: 4, san: 20, sanGain: 5 }
    }[cls];
    if (!base) return { pv: 8 + final.vig, pe: 1 + final.pre, san: 8, peRound: '—' };
    return {
      pv: base.pv + final.vig + steps * (base.pvGain + final.vig),
      pe: base.pe + final.pre + steps * (base.peGain + final.pre),
      san: base.san + steps * base.sanGain,
      peRound: Math.ceil(nex / 5)
    };
  }

  function resetClassTrainingFields() {
    legacyClassTraining = false;
    const status = $('#class-training-status');
    if (status) status.value = currentNex() < 5 ? 'NAO_APLICAVEL' : 'PENDENTE';
    ['training-attribute','training-mentor','training-mentor-nex','class-trail','class-power','class-notes'].forEach(id => {
      const field = $('#'+id);
      if (field) field.value = '';
    });
    if ($('#class-required-one')) $('#class-required-one').selectedIndex = 0;
    if ($('#class-required-two')) $('#class-required-two').selectedIndex = 0;
    pendingClassExtraSkills = [];
  }

  function updateClassAvailability() {
    const nex = currentNex();
    const classSelect = $('#character-class');
    const status = $('#class-training-status');
    const unlocked = nex >= 5;

    if (classSelect && !unlocked) {
      if (classSelect.value !== 'Mundano') {
        classSelect.value = 'Mundano';
        resetClassTrainingFields();
      }
      if (status) status.value = 'NAO_APLICAVEL';
    } else if (classSelect && unlocked) {
      if (classSelect.value === 'Mundano') classSelect.value = '';
      if (status && (!status.value || status.value === 'NAO_APLICAVEL')) status.value = 'PENDENTE';
    }

    if (classSelect) {
      classSelect.disabled = isReadOnlyRecord || !unlocked;
      classSelect.title = unlocked ? 'Escolha a classe que seguirá após o treinamento.' : 'NEX 0% utiliza a classe Mundano.';
    }

    const selected = selectedClass();
    const completed = classTrainingComplete();
    const transitionPanel = $('#class-transition-panel');
    if (transitionPanel) transitionPanel.classList.toggle('hidden', !unlocked || !selected || selected === 'Mundano');
    if (status) status.disabled = isReadOnlyRecord || !unlocked || !selected || selected === 'Mundano';

    ['training-attribute','training-mentor','training-mentor-nex'].forEach(id => {
      const field = $('#'+id);
      if (field) field.disabled = isReadOnlyRecord || !unlocked || !selected || selected === 'Mundano' || (id === 'training-attribute' && !completed);
    });

    const isCombatant = activeClass() === 'Combatente';
    const combatantSkillsPanel = $('#combatant-required-skills');
    if (combatantSkillsPanel) combatantSkillsPanel.classList.toggle('hidden', !isCombatant);
    ['class-required-one','class-required-two'].forEach(id => {
      const field = $('#'+id);
      if (field) field.disabled = isReadOnlyRecord || !isCombatant;
    });
    ['class-power','class-notes'].forEach(id => {
      const field = $('#'+id);
      if (field) field.disabled = isReadOnlyRecord || !completed;
    });

    const benefitsNote = $('#class-transition-benefits-note');
    if (benefitsNote) {
      const active = activeClass();
      if (active === 'Mundano') {
        benefitsNote.textContent = 'MUNDANO: proficiência com armas simples. Empenho: gaste 1 PE para receber +2 em um teste de perícia.';
      } else if (!completed) {
        benefitsNote.textContent = 'Os benefícios da classe pretendida ainda não estão ativos. Enquanto o treinamento estiver pendente, mantenha proficiências e habilidade de Mundano.';
      } else if (active === 'Combatente') {
        benefitsNote.textContent = 'COMBATENTE: +12 PV, +1 PE e +4 SAN; recebe proficiência com armas táticas e proteções leves. Habilidade inicial: Ataque Especial.';
      } else if (active === 'Especialista') {
        benefitsNote.textContent = 'ESPECIALISTA: +8 PV, +2 PE e +8 SAN; recebe proficiência com proteções leves. Habilidades iniciais: Eclético e Perito.';
      } else if (active === 'Ocultista') {
        benefitsNote.textContent = 'OCULTISTA: +4 PV, +3 PE e +12 SAN; não recebe proficiências adicionais na transição. Habilidade inicial: Escolhido pelo Outro Lado.';
      }
    }

    const note = $('#class-availability-note');
    if (note) {
      if (!unlocked) {
        note.innerHTML = '<span>!</span> NEX 0%: classe Mundano. Use 4 pontos adicionais para distribuir atributos; o personagem recebe PV, PE, SAN e perícias da classe Mundano. Ao atingir NEX 5%, poderá escolher uma futura classe.';
      } else if (!selected) {
        note.innerHTML = '<span>!</span> NEX 5%: escolha Combatente, Especialista ou Ocultista. Até concluir o treinamento, o personagem continua usando os benefícios de Mundano.';
      } else if (!completed) {
        note.innerHTML = `<span>!</span> Classe pretendida: ${escapeHTML(selected)}. O personagem continua Mundano até concluir o treinamento com um agente de NEX 20% ou superior.`;
      } else {
        note.innerHTML = `<span>✓</span> Treinamento concluído: ${escapeHTML(selected)}. O bônus de atributo e os benefícios iniciais da classe estão ativos.`;
      }
      note.classList.toggle('class-locked-note', !unlocked || !completed);
      note.classList.toggle('class-unlocked-note', unlocked && completed);
    }
  }

  function updateClassOptions() {
    updateClassAvailability();
    const cls = selectedClass();
    const trail = $('#class-trail');
    if (!trail) return;
    const nex = currentNex();
    const canChooseTrail = classTrainingComplete() && nex >= 10;
    const options = canChooseTrail ? (CLASS_TRAILS[cls] || []) : [];
    const current = trail.value;
    const placeholder = nex < 5 ? 'TRILHA BLOQUEADA / MUNDANO'
      : !cls ? 'SELECIONE A CLASSE PRIMEIRO'
      : !classTrainingComplete() ? 'CONCLUA O TREINAMENTO DE CLASSE'
      : nex < 10 ? 'TRILHA DISPONÍVEL A PARTIR DE NEX 10%'
      : 'SELECIONE A TRILHA';
    trail.innerHTML = `<option value="">${placeholder}</option>` + options.map(name => `<option>${escapeHTML(name)}</option>`).join('');
    if (options.includes(current)) trail.value = current;
    else if (!canChooseTrail) trail.value = '';
    trail.disabled = isReadOnlyRecord || !canChooseTrail;
    const stats = classDerivedStats();
    if (stats) {
      $('#class-pv').textContent = stats.pv;
      $('#class-pe').textContent = stats.pe;
      $('#class-san').textContent = stats.san;
      $('#class-pe-round').textContent = stats.peRound ?? '—';
    } else {
      ['class-pv','class-pe','class-san','class-pe-round'].forEach(id => { const node=$('#'+id); if(node) node.textContent='—'; });
    }
  }

  function updateOriginSkills({ preservePower = false } = {}) {
    const origin = $('#origin')?.value || '';
    const known = ORIGIN_SKILLS[origin] || [];
    const one = $('#origin-skill-one');
    const two = $('#origin-skill-two');
    if (!one || !two) return;

    [one, two].forEach(select => {
      const current = select.value;
      select.innerHTML = '<option value="">SELECIONE</option>' + SKILLS.map(([name]) => `<option>${escapeHTML(name)}</option>`).join('');
      if (current && (origin === 'Amnésico' || origin === '__custom' || (origin === 'Profetizado' && select === two))) select.value = current;
    });

    if (origin === 'Profetizado') {
      one.value = 'Vontade';
      if (two.value === 'Vontade') two.value = '';
    } else if (origin === 'Amnésico' || origin === '__custom' || !origin) {
      // Amnésico: duas perícias escolhidas com o mestre. Personalizada: escolhas aprovadas pelo mestre.
      // Ao restaurar uma ficha, mantém as escolhas salvas; numa troca manual, inicia os campos vazios.
      if (!preservePower) { one.value = ''; two.value = ''; }
    } else {
      one.value = known[0] || '';
      two.value = known[1] || '';
    }

    const powerField = $('#origin-power');
    const mappedPower = ORIGIN_POWERS[origin] || '';
    if (powerField && mappedPower && (!preservePower || !powerField.value)) powerField.value = mappedPower;
    else if (powerField && !mappedPower && !preservePower) powerField.value = '';

  }

  function classExtraSkillBaseCount() {
    const cls = activeClass();
    if (cls === 'Mundano') return 1 + attributes.int;
    if (cls === 'Especialista') return 6;
    if (cls === 'Ocultista') return 2;
    return 0;
  }

  function classMandatorySkillNames() {
    const cls = activeClass();
    if (cls === 'Combatente') return [$('#class-required-one')?.value || 'Luta', $('#class-required-two')?.value || 'Fortitude'];
    if (cls === 'Ocultista') return ['Ocultismo', 'Vontade'];
    return [];
  }

  function currentOriginSkills() {
    return [$('#origin-skill-one')?.value, $('#origin-skill-two')?.value].filter(Boolean);
  }

  function updateMundaneExtraSkillChoices() {
    const host = $('#mundano-extra-training');
    if (!host) return [];
    const originSkills = new Set(currentOriginSkills());
    const oldValues = $$('.mundano-extra-skill-select').map(select => select.value);
    const sourceValues = oldValues.some(Boolean) ? oldValues : pendingMundanoExtraSkills;
    const count = 1 + attributes.int;
    const blocked = new Set(originSkills);
    const chosen = Array(count).fill('');

    host.innerHTML = Array.from({ length: count }, (_, index) => {
      let value = sourceValues[index] || '';
      if (value && blocked.has(value)) value = '';
      const options = SKILLS.map(([name]) => {
        if (blocked.has(name) && name !== value) return '';
        return `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`;
      }).join('');
      const markup = `<label class="class-extra-skill-row"><span><b>MUNDANO / ESCOLHA ${String(index + 1).padStart(2, '0')}</b><small>PERÍCIA ADICIONAL / 1 + INTELECTO</small></span><select class="mundano-extra-skill-select" aria-label="Perícia adicional Mundano ${index + 1}" ${isReadOnlyRecord || classTrainingComplete() ? 'disabled' : ''}><option value="">SELECIONE UMA PERÍCIA</option>${options}</select></label>`;
      if (value) { blocked.add(value); chosen[index] = value; }
      return markup;
    }).join('');

    $$('.mundano-extra-skill-select').forEach((select, index) => {
      if (chosen[index]) select.value = chosen[index];
      select.addEventListener('change', () => {
        pendingMundanoExtraSkills = $$('.mundano-extra-skill-select').map(item => item.value).filter(Boolean);
        applyRequiredTraining();
        updatePreview();
      });
    });
    pendingMundanoExtraSkills = chosen.filter(Boolean);
    host.dataset.requiredCount = String(count);
    host.dataset.selectedCount = String(chosen.filter(Boolean).length);
    return chosen.filter(Boolean);
  }

  function updateClassExtraSkillChoices() {
    const host = $('#class-extra-training');
    if (!host) return [];
    const cls = activeClass();
    if (cls === 'Mundano') {
      host.innerHTML = currentNex() < 5
        ? '<p>Classe Mundano: as perícias adicionais são 1 + Intelecto. Elas são escolhidas acima e permanecem registradas após a mudança de classe.</p>'
        : (selectedClass()
          ? '<p>A classe futura foi escolhida. As perícias de transição serão liberadas quando o treinamento com um agente experiente for concluído.</p>'
          : '<p>Escolha uma classe em NEX 5%. Até concluir o treinamento, as perícias de Mundano continuam ativas.</p>');
      const mundanoCount = 1 + attributes.int;
      $('#class-skill-qty').textContent = String(mundanoCount);
      $('#origin-skill-qty').textContent = String(currentOriginSkills().length || 2);
      $('#expected-skill-qty').textContent = String((currentOriginSkills().length || 2) + mundanoCount);
      host.dataset.requiredCount = '0';
      host.dataset.selectedCount = '0';
      pendingClassExtraSkills = [];
      return [];
    }

    const originSkills = new Set(currentOriginSkills());
    const mundanoSkills = new Set($$('.mundano-extra-skill-select').map(select => select.value).filter(Boolean));
    const blockedBase = new Set([...originSkills, ...mundanoSkills]);
    const combatantPairs = [
      ['class-required-one', ['Luta', 'Pontaria']],
      ['class-required-two', ['Fortitude', 'Reflexos']]
    ];
    if (cls === 'Combatente') {
      combatantPairs.forEach(([id, options], index) => {
        const select = $('#' + id);
        if (!select) return;
        const other = $('#' + combatantPairs[index === 0 ? 1 : 0][0]);
        if (blockedBase.has(select.value) || select.value === other?.value) {
          const alternative = options.find(name => !blockedBase.has(name) && name !== other?.value);
          if (alternative) select.value = alternative;
        }
      });
    }

    const oldValues = $$('.class-extra-skill-select').map(select => select.value);
    const sourceValues = oldValues.some(Boolean) ? oldValues : pendingClassExtraSkills;
    const mandatory = classMandatorySkillNames();
    const overlaps = mandatory.filter(name => blockedBase.has(name)).length;
    const count = classExtraSkillBaseCount() + overlaps;
    const blocked = new Set([...blockedBase, ...mandatory]);
    const chosen = Array(count).fill('');

    if (!count) {
      host.innerHTML = '<p>Esta classe não possui escolhas adicionais nesta etapa de transição.</p>';
    } else {
      host.innerHTML = Array.from({ length: count }, (_, index) => {
        let value = sourceValues[index] || '';
        if (value && blocked.has(value)) value = '';
        const options = SKILLS.map(([name]) => {
          if (blocked.has(name) && name !== value) return '';
          return `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`;
        }).join('');
        const markup = `<label class="class-extra-skill-row"><span><b>CLASSE / ESCOLHA ${String(index + 1).padStart(2, '0')}</b><small>PERÍCIA DE TRANSIÇÃO / ${escapeHTML(cls.toUpperCase())}</small></span><select class="class-extra-skill-select" aria-label="Perícia de transição ${index + 1}" ${isReadOnlyRecord ? 'disabled' : ''}><option value="">SELECIONE UMA PERÍCIA</option>${options}</select></label>`;
        if (value) { blocked.add(value); chosen[index] = value; }
        return markup;
      }).join('');
      $$('.class-extra-skill-select').forEach((select, index) => {
        if (chosen[index]) select.value = chosen[index];
        select.addEventListener('change', () => {
          pendingClassExtraSkills = $$('.class-extra-skill-select').map(item => item.value).filter(Boolean);
          applyRequiredTraining();
          updatePreview();
        });
      });
    }

    pendingClassExtraSkills = chosen.filter(Boolean);
    const transitionCount = mandatory.length + count;
    const mundanoCount = 1 + attributes.int;
    $('#class-skill-qty').textContent = String(mundanoCount + transitionCount);
    $('#origin-skill-qty').textContent = String(currentOriginSkills().length || 2);
    $('#expected-skill-qty').textContent = String((currentOriginSkills().length || 2) + mundanoCount + transitionCount);
    host.dataset.requiredCount = String(count);
    host.dataset.selectedCount = String(chosen.length);
    return chosen.filter(Boolean);
  }

  function applyRequiredTraining() {
    updateSpySkillOptions();
    updateMundaneExtraSkillChoices();
    updateClassExtraSkillChoices();
    updateEclipseSkillOptions();
    syncSkillMatrix();
    updateSkills();
    updateEclipseValidation();
  }

  function rollOriginFromTable() {
    const dieOne = 1 + Math.floor(Math.random() * 20);
    const dieTwo = 1 + Math.floor(Math.random() * 20);
    const total = dieOne + dieTwo;
    const row = ORIGIN_TABLE_2D20.find(([min, max]) => total >= min && total <= max);
    if (!row) return;
    const origin = row[2];
    $('#origin').value = origin;
    $('#origin-custom').value = '';
    $('#origin-custom-wrap').classList.add('hidden');
    if (origin === 'Amnésico') {
      $('#origin-skill-one').value = '';
      $('#origin-skill-two').value = '';
    }
    updateOriginSkills();
    applyRequiredTraining();
    updatePreview();
    $('#origin-roll-result').textContent = `ROLAGEM 2D20: ${dieOne} + ${dieTwo} = ${total} → ${origin}.`;
    showToast(`Origem sorteada: ${origin}. Confira as perícias atribuídas automaticamente.`);
  }

  function updateSpySkillOptions() {
    const selects = $$('.spy-skill-select');
    const previous = selects.map(select => select.value);
    selects.forEach((select, index) => {
      const blocked = new Set(previous.filter((value, otherIndex) => value && otherIndex !== index));
      const current = previous[index];
      const options = SKILLS.map(([name]) => blocked.has(name) ? '' : `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join('');
      select.innerHTML = '<option value="">SELECIONE UMA PERÍCIA</option>' + options;
      select.value = current && !blocked.has(current) ? current : '';
      select.disabled = isReadOnlyRecord;
    });
    const selected = selects.filter(select => select.value).length;
    const count = $('#spy-training-count');
    if (count) count.textContent = `${selected}/5`;
  }

  function updateEclipseSkillOptions() {
    const selects = $$('.eclipse-skill-select');
    if (selects.length !== 3) return;

    const baseSkills = new Set(Object.keys(effectiveSkillLevels({ includeEclipse: false })));
    const fixedSkills = ['Enganação', 'Furtividade'];
    const alternatives = ECLIPSE_CHOICES.slice(2);
    const previous = selects.map(select => select.value);
    const assigned = [];

    selects.forEach((select, index) => {
      const fixed = fixedSkills[index];
      const pool = index < 2
        ? [...(baseSkills.has(fixed) ? [] : [fixed]), ...alternatives]
        : alternatives;
      const allowed = pool.filter(name => !baseSkills.has(name) && !assigned.includes(name));
      let value = previous[index];
      if (index < 2 && !baseSkills.has(fixed)) value = fixed;
      else if (!allowed.includes(value)) value = '';

      select.innerHTML = '<option value="">SELECIONE</option>' + allowed.map(name => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join('');
      select.value = value;
      select.disabled = isReadOnlyRecord;
      if (value) assigned.push(value);
    });
  }

  function populateEclipseSkills() {
    updateEclipseSkillOptions();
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
    const selected = $$('.eclipse-skill-select').map(select => select.value);
    const base = new Set(Object.keys(effectiveSkillLevels({ includeEclipse: false })));
    const fixed = ['Enganação', 'Furtividade'];
    let error = '';

    if (selected.length !== 3 || selected.some(value => !value)) {
      error = 'Selecione as três perícias da Formação Eclipse.';
    } else if (new Set(selected).size !== 3) {
      error = 'As três perícias da Formação Eclipse precisam ser diferentes.';
    } else {
      for (let index = 0; index < 2; index += 1) {
        const required = fixed[index];
        if (base.has(required)) {
          if (!ECLIPSE_CHOICES.slice(2).includes(selected[index])) {
            error = `${required} já consta em outra camada; substitua o slot ${index + 1} por uma alternativa permitida.`;
            break;
          }
        } else if (selected[index] !== required) {
          error = `O slot ${index + 1} deve conceder ${required}, pois ela ainda não consta em outra camada.`;
          break;
        }
      }
      if (!error && !ECLIPSE_CHOICES.slice(2).includes(selected[2])) {
        error = 'A terceira perícia deve ser escolhida entre Crime, Investigação, Percepção, Tecnologia, Diplomacia, Intuição e Profissão.';
      }
      if (!error) {
        const duplicates = selected.filter(name => base.has(name));
        if (duplicates.length) error = `Substitua perícias já registradas em outra camada: ${[...new Set(duplicates)].join(', ')}.`;
      }
    }

    const info = $('#eclipse-training-feedback');
    if (info) info.textContent = error || '03 treinamentos Eclipse registrados e consolidados no quadro geral.';
    return !error;
  }

  function updateAttributes() {
    const spent = pointsSpent();
    const remaining = creationPointsBudget - spent;
    const total = ATTRIBUTE_KEYS.reduce((sum, key) => sum + attributes[key], 0);

    $('#attribute-total').textContent = String(total).padStart(2, '0');
    $('#points-left').textContent = String(remaining).padStart(2, '0');
    $('#points-progress').style.width = `${Math.max(0, Math.min(100, spent / creationPointsBudget * 100))}%`;
    const counter = $('.points-counter small');
    if (counter) counter.textContent = ` / ${String(creationPointsBudget).padStart(2, '0')}`;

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
    const total = $('#unique-skill-count');
    if (total) total.textContent = String(counts.total).padStart(2, '0');
    const eclipseCount = $('#eclipse-skill-count');
    if (eclipseCount) eclipseCount.textContent = `${$$('.eclipse-skill-select').filter(select => select.value).length}/3`;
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
    const intendedClass = selectedClass();
    const currentClass = activeClass();
    const previewClass = currentClass === 'Mundano' && intendedClass && currentNex(data.nex) >= 5
      ? `MUNDANO → ${intendedClass} (TREINAMENTO PENDENTE)`
      : currentClass;
    $('#preview-class').textContent = `${previewClass} / ${(data.nex ?? 0)}%`;
    $('#preview-eclipse').textContent = data.eclipseSpecialization || 'PENDENTE';
    $('#agent-character').value = name;
    updateAttributes();
    updateClassOptions();
    applyRequiredTraining();
    updateSpecializationInfo();
    $('#preview-state-text').textContent = isReadOnlyRecord ? 'CONSULTA / SOMENTE LEITURA' : (currentRecordId ? (firebaseConfigured ? 'REGISTRO CENTRAL EM EDIÇÃO' : 'REGISTRO LOCAL EM EDIÇÃO') : 'CADASTRO EM PREPARAÇÃO');
  }

  function renderSkills() {
    const list = $('#skill-list');
    list.innerHTML = SKILLS.map(([name, attribute]) => `
      <label class="skill-row">
        <span class="skill-name"><b>${escapeHTML(name)}</b><small class="skill-source-detail">ATRIBUTO / ${attribute} · SEM TREINAMENTO</small></span>
        <select aria-label="Grau de treinamento em ${escapeHTML(name)}" data-skill="${escapeHTML(name)}">
          <option value="">NÃO TREINADA</option>
          <option value="trained">TREINADO (+5)</option>
          <option value="veteran">VETERANO (+10)</option>
          <option value="expert">EXPERT (+15)</option>
        </select>
      </label>`).join('');
    $$('.skill-row select').forEach(select => select.addEventListener('change', () => {
      const skillName = select.dataset.skill;
      const sourceLevel = sourceSkillLevels()[skillName] || '';
      if (select.value && !sourceLevel) {
        delete manualSkillLevels[skillName];
        syncSkillMatrix();
        updateSkills();
        showToast('O quadro inferior consolida e aprimora treinamentos existentes. Para adquirir uma perícia Treinada, escolha-a em uma das camadas superiores.');
        return;
      }
      const sourceRank = SKILL_LEVEL_VALUE[sourceLevel] || 0;
      const requestedRank = SKILL_LEVEL_VALUE[select.value] || 0;
      if (!select.value || requestedRank <= sourceRank) delete manualSkillLevels[skillName];
      else manualSkillLevels[skillName] = select.value;
      applyRequiredTraining();
      updatePreview();
    }));
  }

  function renderSpySkillOptions() {
    $$('.spy-skill-select').forEach(select => {
      select.innerHTML = '<option value="">SELECIONE UMA PERÍCIA</option>' + SKILLS.map(([name]) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join('');
      select.addEventListener('change', () => {
        updateSpySkillOptions();
        applyRequiredTraining();
        updatePreview();
      });
    });
    updateSpySkillOptions();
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
    if (step === 1) {
      if (pointsSpent() !== creationPointsBudget) return `Distribua exatamente ${creationPointsBudget} pontos de criação.`;
      if (attributeZeros().length > 1) return 'A regra de Mundano permite reduzir apenas um atributo para 0.';
      if (ATTRIBUTE_KEYS.some(key => attributes[key] < 0 || attributes[key] > 3)) return 'Na criação de Mundano, cada atributo deve ficar entre 0 e 3.';
    }
    if (step === 2) {
      if (!fields.origin) return 'Selecione a origem do personagem.';
      if (fields.origin === '__custom' && !fields.originCustom) return 'Descreva a origem personalizada e solicite validação do mestre.';
      if (!fields.originSkillOne || !fields.originSkillTwo || fields.originSkillOne === fields.originSkillTwo) return 'Registre duas perícias diferentes concedidas pela origem.';
    }
    if (step === 3) {
      const nex = currentNex(fields.nex);
      if (nex < 5 && fields.characterClass !== 'Mundano') return 'Em NEX 0%, a classe atual deve ser Mundano.';
      if (nex >= 5 && !['Combatente','Especialista','Ocultista'].includes(fields.characterClass)) return 'Ao alcançar NEX 5%, escolha a classe que seguirá após o treinamento.';
      if (nex >= 10 && !classTrainingComplete()) return 'Conclua o treinamento da classe antes de avançar para NEX 10% ou superior.';
      if (classTrainingComplete() && !legacyClassTraining) {
        if (!fields.trainingAttribute) return 'Registre o atributo +1 recebido ao concluir o treinamento.';
        if (attributes[fields.trainingAttribute] >= 3) return 'O atributo escolhido para o bônus de treinamento já está no limite 3. Escolha outro atributo.';
        if (!fields.trainingMentor) return 'Informe o agente que conduziu o treinamento.';
        if (Number(fields.trainingMentorNex) < 20 || Number(fields.trainingMentorNex) > 99) return 'O instrutor precisa possuir NEX entre 20% e 99%.';
      }
      if (fields.characterClass === 'Combatente' && classTrainingComplete() && (!fields.classRequiredOne || !fields.classRequiredTwo)) return 'O Combatente precisa registrar Fortitude ou Reflexos e Luta ou Pontaria.';
      if (nex >= 10 && classTrainingComplete() && !fields.classTrail) return 'A partir de NEX 10%, registre a trilha do personagem.';
      for (const [mark, threshold] of [['20',20],['50',50],['80',80],['95',95]]) {
        if (nex >= threshold && !fields[`attributeBoost${mark}`]) return `Registre o aumento de atributo concedido no NEX ${threshold}%.`;
        if (nex < threshold && fields[`attributeBoost${mark}`]) return `O aumento de atributo de NEX ${threshold}% não pode permanecer registrado abaixo desse marco.`;
      }
      if (Object.values(finalAttributes()).some(value => value > 5)) return 'Um atributo ultrapassa o limite 5 após os avanços de NEX.';
    }
    if (step === 4) {
      const originSkills = currentOriginSkills();
      if (originSkills.length !== 2 || new Set(originSkills).size !== 2) return 'A origem precisa conceder duas perícias diferentes.';
      const mundaneChoices = $$('.mundano-extra-skill-select').map(select => select.value);
      const expectedMundane = 1 + attributes.int;
      if (mundaneChoices.length !== expectedMundane || mundaneChoices.some(value => !value)) return `Mundano precisa escolher ${expectedMundane} perícia(s) adicional(is), conforme Intelecto.`;
      if (new Set(mundaneChoices).size !== mundaneChoices.length || mundaneChoices.some(value => originSkills.includes(value))) return 'As perícias adicionais de Mundano não podem repetir as perícias da origem ou entre si.';

      const spySelections = spySkillSelections();
      const transitionChoices = $$('.class-extra-skill-select').map(select => select.value);
      const requiredClassSkills = classMandatorySkillNames();
      const expectedTransitionChoices = Number($('#class-extra-training')?.dataset.requiredCount || 0);
      if (classTrainingComplete()) {
        if (transitionChoices.length !== expectedTransitionChoices || transitionChoices.some(value => !value)) return `A transição para ${fields.characterClass} exige ${expectedTransitionChoices} perícia(s) adicional(is) preenchida(s), além das escolhas fixas.`;
        if (new Set(transitionChoices).size !== transitionChoices.length) return 'As perícias adicionais da classe não podem se repetir.';
        const preExisting = new Set([...originSkills, ...mundaneChoices, ...requiredClassSkills]);
        if (transitionChoices.some(value => preExisting.has(value))) return 'As perícias da transição não podem repetir as perícias da origem, do Mundano ou as obrigatórias da classe. A sobreposição com Espionagem é permitida e será consolidada pelo maior grau.';
      } else if (transitionChoices.length) {
        return 'As perícias da futura classe só podem ser escolhidas depois de concluir o treinamento.';
      }
      if (spySelections.length !== 5 || spySelections.some(item => !item.skill)) return 'A Formação de Espionagem exige cinco escolhas: 1 Expert, 2 Veteranas e 2 Treinadas.';
      if (new Set(spySelections.map(item => item.skill)).size !== 5) return 'As cinco perícias do pacote de Espionagem devem ser diferentes entre si.';
      if (spySelections.some(item => !getSkills()[item.skill])) return 'Uma perícia de Espionagem não foi consolidada na matriz. Revise as escolhas superiores.';
      const allRequiredSkills = [...originSkills, ...mundaneChoices, ...requiredClassSkills, ...transitionChoices];
      const registeredSkills = getSkills();
      if (allRequiredSkills.some(name => !registeredSkills[name])) return 'Uma ou mais perícias obrigatórias ainda não aparecem como treinadas no quadro principal.';

      updateEclipseSkillOptions();
      if (!updateEclipseValidation()) return $('#eclipse-training-feedback')?.textContent || 'Revise as três perícias da Formação Eclipse.';
      if (!fields.eclipseSpecialization) return 'Escolha Fantasma, Diplomata ou Engenheiro de Campo.';
      const nex = currentNex(fields.nex);
      const advancement = skillAdvancementUsage();
      const upgrade35 = trainingUpgradeCapacityAt(35);
      const upgrade70 = trainingUpgradeCapacityAt(70);
      if (advancement.unsupportedTraining) return 'O quadro consolidado não concede treinamento básico. Escolha as perícias nas camadas de Ordem, Espionagem ou Eclipse; use a matriz inferior apenas para melhorias posteriores.';
      if (advancement.unsupportedAdvanced) return 'Uma perícia precisa estar treinada por uma camada válida antes de receber Veterano ou Expert. Confira a origem do treinamento.';
      if (nex < 35 && advancement.veteranImprovements) return 'A progressão normal da Ordem só permite melhorar perícias para Veterano a partir de NEX 35%. Os graus fixos de Espionagem são independentes.';
      if (nex < 70 && advancement.expertImprovements) return 'A progressão normal da Ordem só permite melhorar perícias para Expert a partir de NEX 70%. Os graus fixos de Espionagem são independentes.';
      if (nex >= 35 && advancement.veteranImprovements > upgrade35) return `No NEX ${nex}%, o avanço de NEX 35% permite elevar até ${upgrade35} perícias para Veterano pela progressão normal.`;
      if (nex >= 70 && advancement.expertImprovements > upgrade70) return `No NEX ${nex}%, sua classe pode elevar até ${upgrade70} perícias para Expert pela progressão normal.`;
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
      data: { ...(existing?.data || {}), ...data }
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
      console.error('Falha ao salvar registro A.R.C.A.:', error);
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
      else if (field.dataset.field === 'nex') field.value = '0';
    });
    $('#agent-character').value = data.coverName || '';
    const legacyOrigin = data.origin || (data.originCivil && data.originCivil !== '__custom' ? data.originCivil : '');
    if (legacyOrigin && Array.from($('#origin').options).some(option => option.value === legacyOrigin)) $('#origin').value = legacyOrigin;
    else if (data.originCivil === '__custom') { $('#origin').value = '__custom'; $('#origin-custom').value = data.originCustom || ''; }
    $('#origin-custom-wrap').classList.toggle('hidden', $('#origin').value !== '__custom');
    const savedNex = Number(data.nex ?? 0);
    const isOldClassRecord = Number(data.schemaVersion || 0) < 4 && savedNex >= 5 && ['Combatente','Especialista','Ocultista'].includes(data.characterClass);
    legacyClassTraining = Boolean(data.legacyClassTraining || isOldClassRecord);
    creationPointsBudget = 4; // Regra da mesa: quatro pontos adicionais para todos os agentes.
    pendingMundanoExtraSkills = Array.isArray(data.mundanoExtraSkills) ? [...data.mundanoExtraSkills] : [];
    pendingClassExtraSkills = Array.isArray(data.classExtraSkills) ? [...data.classExtraSkills] : [];
    if (savedNex < 5) {
      legacyClassTraining = false;
      $('#character-class').value = 'Mundano';
      $('#class-training-status').value = 'NAO_APLICAVEL';
    } else if (!data.mundaneTrainingStatus && isOldClassRecord) {
      $('#class-training-status').value = 'CONCLUIDO';
    } else if (!data.mundaneTrainingStatus) {
      $('#class-training-status').value = 'PENDENTE';
    }
    updateOriginSkills({ preservePower: true });
    updateAttributeAdvancementFields();
    if (data.originSkillOne) $('#origin-skill-one').value = data.originSkillOne;
    if (data.originSkillTwo) $('#origin-skill-two').value = data.originSkillTwo;
    updateClassOptions();
    if (data.classTrail) $('#class-trail').value = data.classTrail;
    populateEclipseSkills();
    updateSpySkillOptions();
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
    manualSkillLevels = { ...(record.data?.manualSkills || record.data?.skills || {}) };
    setFields(record.data || {});
    if (!Array.isArray(record.data?.classExtraSkills)) {
      const fixed = new Set([
        $('#origin-skill-one').value, $('#origin-skill-two').value,
        ...classMandatorySkillNames()
      ].filter(Boolean));
      pendingClassExtraSkills = Object.entries(record.data?.skills || {})
        .filter(([name, level]) => Boolean(level) && !fixed.has(name))
        .map(([name]) => name)
        .slice(0, classExtraSkillBaseCount());
    }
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
    manualSkillLevels = {};
    pendingMundanoExtraSkills = [];
    pendingClassExtraSkills = [];
    creationPointsBudget = 4;
    legacyClassTraining = false;
    $$('.skill-row select').forEach(select => { select.value = ''; delete select.dataset.autoAssigned; });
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
        <div class="credential-field"><span>ORIGEM / CLASSE ATUAL</span><b>${escapeHTML(data.origin === '__custom' ? data.originCustom : (data.origin || data.originCivil || '—'))} / ${escapeHTML(data.activeClass || (Number(data.nex ?? 0) < 5 ? 'Mundano' : 'Pendente'))}</b></div>
      <div class="credential-field"><span>CLASSE PRETENDIDA</span><b>${escapeHTML(Number(data.nex ?? 0) >= 5 ? (data.characterClass || 'PENDENTE') : '—')}</b></div>
        <div class="credential-field"><span>NEX / FORMAÇÃO ECLIPSE</span><b>${escapeHTML((data.nex ?? '0'))}% / ${escapeHTML(data.eclipseSpecialization || '—')} · GO II</b></div>
        <div class="credential-field"><span>ATRIBUTOS</span><b>${escapeHTML(attributeText)}</b></div>
        <div class="credential-field"><span>PERÍCIAS REGISTRADAS</span><b>${skills.length} / 28</b></div>
      </div>
      <div class="credential-foot"><span>DATA: ${escapeHTML(formatDate(record.updatedAt))}</span><span>VALIDAÇÃO A.R.C.A. / AGUARDANDO COMANDO</span></div>`;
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

  function classRulesSummary(data) {
    const nex = Number(data.nex ?? 0);
    const legacyClassRecord = Number(data.schemaVersion || 0) < 4 && nex >= 5 && ['Combatente','Especialista','Ocultista'].includes(data.characterClass);
    const trainingComplete = data.mundaneTrainingStatus === 'CONCLUIDO' || Boolean(data.legacyClassTraining) || legacyClassRecord;
    const active = nex < 5 || !trainingComplete ? 'Mundano' : (data.characterClass || data.activeClass || 'Mundano');
    if (active === 'Mundano') return 'Mundano — PV 8 + Vigor; PE 1 + Presença; SAN 8; proficiência com armas simples; Empenho (1 PE para +2 em um teste de perícia).';
    if (active === 'Combatente') return 'Combatente — benefícios iniciais de transição: +12 PV, +1 PE, +4 SAN; proficiência com armas táticas e proteções leves; Ataque Especial.';
    if (active === 'Especialista') return 'Especialista — benefícios iniciais de transição: +8 PV, +2 PE, +8 SAN; proficiência com proteções leves; Eclético e Perito.';
    if (active === 'Ocultista') return 'Ocultista — benefícios iniciais de transição: +4 PV, +3 PE, +12 SAN; sem novas proficiências; Escolhido pelo Outro Lado.';
    return active;
  }

  function buildTextDossier(record) {
    const data = record.data || {};
    const skills = Object.entries(data.skills || {}).map(([name, value]) => `- ${name}: ${{trained:'TREINADO',veteran:'VETERANO',expert:'EXPERT'}[value] || value}`).join('\n');
    const attributesText = ATTRIBUTE_KEYS.map(key => `${ATTRIBUTE_NAMES[key]} ${data.attributesFinal?.[key] ?? data.attributes?.[key] ?? 1}`).join(' | ');
    return [
      'PROTOCOLO SENTINELA — SISTEMA A.R.C.A.',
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
      `Classe atual: ${data.activeClass || (Number(data.nex ?? 0) < 5 ? 'Mundano' : 'Pendente')}`,
      `Benefícios atuais: ${classRulesSummary(data)}`,
      `Classe pretendida: ${Number(data.nex ?? 0) >= 5 ? (data.characterClass || 'Pendente') : '—'}`,
      `Treinamento da classe: ${data.mundaneTrainingStatus || 'NÃO APLICÁVEL'}`,
      `Instrutor: ${data.trainingMentor || ''} / NEX ${data.trainingMentorNex || ''}`,
      `Atributo adicional de treinamento: ${data.trainingAttribute || '—'}`,
      `NEX: ${(data.nex ?? '0')}%`,
      `Trilha: ${data.classTrail || ''}`,
      `Origem: ${data.origin === '__custom' ? data.originCustom : data.origin || data.originCivil || ''}`,
      `Formação Eclipse: GO II / ${data.eclipseSpecialization || ''}`,
      `Treinamentos Eclipse: ${(data.eclipseTraining || []).join(', ')}`,
      `Treinamento de espionagem: 1 Expert (${data.spyTraining?.expert || data.spySkillExpert || '—'}); 2 Veteranas (${(data.spyTraining?.veteran || [data.spySkillVeteranOne, data.spySkillVeteranTwo].filter(Boolean)).join(', ') || '—'}); 2 Treinadas (${(data.spyTraining?.trained || [data.spySkillTrainedOne, data.spySkillTrainedTwo].filter(Boolean)).join(', ') || '—'})`,
      `Poder de origem: ${data.originPower || ''}`,
      `Registro do poder de origem: ${data.originPowerNotes || ''}`,
      `Habilidades de classe/trilha: ${data.classPower || ''}\n${data.classNotes || ''}`,
      `Status paranormal: ${data.paranormalStatus || ''} | Transcender: ${data.transcendenceCount || ''}`, 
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
      'FIM DO REGISTRO — A.R.C.A.'
    ].join('\n');
  }

  function buildPrintDossier(record) {
    const data = record.data || {};
    const fields = [
      ['Personagem / cobertura', data.coverName], ['Jogador', data.player],
      ['Profissão de fachada', data.coverProfession], ['Nacionalidade', data.coverNationality],
      ['Origem', data.origin === '__custom' ? data.originCustom : (data.origin || data.originCivil)],
      ['Classe atual / classe pretendida / NEX', `${data.activeClass || (Number(data.nex ?? 0) < 5 ? 'Mundano' : 'Pendente')} / ${Number(data.nex ?? 0) >= 5 ? (data.characterClass || 'Pendente') : '—'} / ${(data.nex ?? '0')}%`],
      ['Benefícios e proficiências atuais', classRulesSummary(data)],
      ['Treinamento de classe', `${data.mundaneTrainingStatus || 'NÃO APLICÁVEL'} / Instrutor: ${data.trainingMentor || '—'} (NEX ${data.trainingMentorNex || '—'})`],
      ['Trilha', data.classTrail],
      ['Formação Eclipse', `${data.eclipseSpecialization || '—'} / GO II`],
      ['Treinamento de espionagem', `Expert: ${data.spyTraining?.expert || data.spySkillExpert || '—'} / Veterano: ${(data.spyTraining?.veteran || [data.spySkillVeteranOne, data.spySkillVeteranTwo].filter(Boolean)).join(', ') || '—'} / Treinado: ${(data.spyTraining?.trained || [data.spySkillTrainedOne, data.spySkillTrainedTwo].filter(Boolean)).join(', ') || '—'}`],
      ['PV / PE / SAN atuais', `${data.currentPV || '—'} / ${data.currentPE || '—'} / ${data.currentSAN || '—'}`],
      ['Defesa / Deslocamento', `${data.defense || '—'} / ${data.movement || '—'}`],
      ['Elementos', data.elements],
      ['Atributos', ATTRIBUTE_KEYS.map(key => `${ATTRIBUTE_NAMES[key]} ${data.attributesFinal?.[key] ?? data.attributes?.[key] ?? 1}`).join(' · ')],
      ['Perícias', Object.entries(data.skills || {}).map(([name, level]) => `${name} (${{trained:'Treinado',veteran:'Veterano',expert:'Expert'}[level] || level})`).join(', ')],
      ['Perícias Mundano', (data.mundanoExtraSkills || []).join(', ')],
      ['Perícias de transição de classe', (data.classExtraSkills || []).join(', ')],
      ['Formação Eclipse', (data.eclipseTraining || []).join(', ')],
      ['Treinamento de classe', data.mundaneTrainingStatus || '—'],
      ['Instrutor', `${data.trainingMentor || '—'} / NEX ${data.trainingMentorNex || '—'}`]
    ];
    const fieldHTML = fields.map(([label, value]) => `<div class="print-field"><div class="print-label">${escapeHTML(label)}</div><b>${escapeHTML(value || '—')}</b></div>`).join('');
    const section = (title, text) => `<h2>${escapeHTML(title)}</h2><p>${escapeHTML(text || '—')}</p>`;
    $('#print-dossier').innerHTML = `
      <h1>PROTOCOLO SENTINELA / SISTEMA A.R.C.A.</h1>
      <p><b>DIRETORIA DE LOGÍSTICA E REGISTRO — UNIDADE ECLIPSE</b></p>
      <p>Código: <b>${escapeHTML(record.code)}</b> · Estado: <b>${escapeHTML(record.status)}</b> · Data: ${escapeHTML(formatDate(record.updatedAt))}</p>
      <div class="print-meta">${fieldHTML}</div>
      ${section('Carta formal aos superiores', data.coverLetter)}
      ${section('Aparência', data.appearance)}
      ${section('Personalidade', data.personality)}
      ${section('Histórico', data.history)}
      ${section('Objetivo', data.objective)}
      ${section('Perícias de Mundano', (data.mundanoExtraSkills || []).join(', '))}
      ${section('Perícias de transição de classe', (data.classExtraSkills || []).join(', '))}
      ${section('Treinamento de Espionagem', `Expert: ${data.spyTraining?.expert || data.spySkillExpert || '—'}\nVeteranas: ${(data.spyTraining?.veteran || [data.spySkillVeteranOne, data.spySkillVeteranTwo].filter(Boolean)).join(', ') || '—'}\nTreinadas: ${(data.spyTraining?.trained || [data.spySkillTrainedOne, data.spySkillTrainedTwo].filter(Boolean)).join(', ') || '—'}`)}
      ${section('Formação Eclipse', (data.eclipseTraining || []).join(', '))}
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
    const remaining = creationPointsBudget - pointsSpent();
    const nextValue = attributes[key] + delta;
    const otherZero = ATTRIBUTE_KEYS.some(other => other !== key && attributes[other] === 0);
    if (nextValue < 0 || nextValue > 3 || (delta > 0 && remaining <= 0) || (delta < 0 && nextValue === 0 && otherZero)) return;
    attributes[key] = nextValue;
    updatePreview();
    setFeedback(`CALIBRAGEM ATUALIZADA / ${ATTRIBUTE_NAMES[key].toUpperCase()}: ${nextValue}`);
  }));

  $('#origin').addEventListener('change', event => {
    const origin = event.target.value;
    $('#origin-custom-wrap').classList.toggle('hidden', origin !== '__custom');
    if (origin === 'Amnésico' || origin === '__custom') {
      $('#origin-skill-one').value = '';
      $('#origin-skill-two').value = '';
    } else if (origin === 'Profetizado') {
      $('#origin-skill-one').value = 'Vontade';
      $('#origin-skill-two').value = '';
    }
    updateOriginSkills();
    applyRequiredTraining();
    updatePreview();
    $('#origin-roll-result').textContent = origin ? `ORIGEM SELECIONADA MANUALMENTE: ${origin}.` : 'Selecione uma origem ou use o sorteio 2d20.';
  });
  $('#roll-origin')?.addEventListener('click', rollOriginFromTable);
  $('#character-class').addEventListener('change', () => {
    resetClassTrainingFields();
    if ($('#class-training-status')) $('#class-training-status').value = 'PENDENTE';
    updateClassOptions(); applyRequiredTraining(); updatePreview();
  });
  $('#class-training-status')?.addEventListener('change', () => {
    if ($('#class-training-status').value !== 'CONCLUIDO') $('#training-attribute').value = '';
    updateAttributeAdvancementFields(); updateClassOptions(); applyRequiredTraining(); updatePreview();
  });
  ['training-attribute','training-mentor','training-mentor-nex'].forEach(id => $('#'+id)?.addEventListener('input', () => { updateClassOptions(); updatePreview(); }));
  $('#nex').addEventListener('change', () => {
    updateAttributeAdvancementFields();
    updateClassOptions();
    applyRequiredTraining();
    updatePreview();
    if (currentNex() < 5) showToast('NEX 0%: a classe Mundano foi restaurada. A classe futura e o treinamento foram reiniciados.');
    else if (currentNex() === 5 && !$('#character-class').value) showToast('NEX 5% alcançado: escolha a classe que seguirá após o treinamento.');
  });
  ['20','50','80','95'].forEach(mark => $(`#attribute-boost-${mark}`).addEventListener('change', () => { updateAttributeAdvancementFields(); updateClassOptions(); updatePreview(); }));
  $('#eclipse-specialization').addEventListener('change', updateSpecializationInfo);
  $$('.eclipse-skill-select').forEach(select => select.addEventListener('change', () => { updateEclipseSkillOptions(); updateEclipseValidation(); updatePreview(); }));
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
  renderSpySkillOptions();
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
