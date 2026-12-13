# C.R.I.S. — Ordem Paranormal + Formação Eclipse

## O que foi integrado nesta versão

- Mantida a arquitetura existente do Protocolo Sentinela: portal, entrada secreta pelo `S`, painel global, mapa, páginas nacionais e acesso ao C.R.I.S. pelo botão junto ao mapa.
- Mantido o cadastro por ID individual, sem conta, e-mail ou senha de jogador.
- Preservadas as fichas antigas: registros anteriores continuam recuperáveis e seus dados legados são conservados durante a migração para o novo esquema.
- O criador de personagem agora separa as regras de Ordem Paranormal da formação profissional da Unidade Eclipse.
- Classe: Mundano em NEX 0%. Ao alcançar NEX 5%, o jogador escolhe a futura classe (Combatente, Especialista ou Ocultista), mas continua Mundano até concluir treinamento com um agente de NEX 20% ou superior. O mestre determina a duração do treinamento.
- Origem: catálogo com origens da tabela base e do suplemento anexado; sorteio automático pela tabela base 2d20, preenchimento de perícias e nome do poder da origem, com seleção manual para Amnésico, Profetizado e origem personalizada.
- NEX: começa em 0% (ajuste da campanha), com seleção de 5% a 99%, trilha disponível a partir de 10% e avanços de atributo em 20%, 50%, 80% e 95%.
- Atributos iniciais: todos começam em 1; Mundano recebe 3 pontos para distribuir, pode reduzir apenas um atributo para 0 para recuperar 1 ponto e tem limite 3 na criação. Ao concluir o treinamento em NEX 5%, recebe +1 em um atributo (máximo 3 nesse momento).
- Perícias: em NEX 0%, o Mundano recebe as duas perícias da origem mais 1 + Intelecto perícias à escolha. Após concluir o treinamento, a transição concede: Combatente — Fortitude ou Reflexos e Luta ou Pontaria; Especialista — seis perícias à escolha; Ocultista — Ocultismo, Vontade e duas perícias à escolha. As perícias escolhidas como Mundano são mantidas. As escolhas são geradas dinamicamente, sem duplicidades.
- Recursos calculados: em NEX 0%, Mundano tem PV 8 + Vigor, PE 1 + Presença, SAN 8 e não utiliza limite de PE por rodada; possui proficiência com armas simples e a habilidade Empenho (+2 em um teste de perícia gastando 1 PE). Após treinamento, recebe os benefícios iniciais da classe escolhida e passa aos cálculos normais de PV, PE, SAN e limite de PE por rodada.
- Formação Eclipse: Enganação, Furtividade e uma terceira perícia elegível, sem duplicar treinamentos da origem/classe.
- Grau Operacional inicial GO II, independente do NEX.
- Especializações Fantasma, Diplomata e Engenheiro de Campo, com três habilidades próprias cada e visualização das habilidades bloqueadas/desbloqueadas pelo GO.
- Identidade de cobertura, carta formal, aparência, personalidade, histórico e objetivo.
- Registro para elementos, poderes, rituais, PV/PE/SAN atuais, defesa, deslocamento, resistências, armas e equipamento.
- Exportação TXT/JSON e impressão do dossiê.

## O que foi preservado como elemento narrativo

O memorando do Coronel A. Vance permanece dentro da aba **Diretriz do Comando**. A seção que descreve “Rituais”, “Poderes”, “NEX” e “Elementos” como erros de interface foi mantida deliberadamente. O formulário, por outro lado, passou a registrar esses dados de verdade. A contradição é intencional e faz parte da narrativa do site.

A origem permanece ligada ao histórico civil. Mundano é a classe inicial oficial da regra opcional de personagem NEX 0%; a futura classe só entra em vigor após o treinamento. A Formação Eclipse é uma camada profissional separada.

## Limites desta entrega

Esta é a primeira integração do **criador de agentes**. Ela não é ainda o módulo completo de administração de campanha descrito no documento maior. O painel de Comando, edição administrativa de GO, aprovação de requisições, catálogo interativo de equipamentos, gerenciamento de operações e distribuição de dossiês ainda precisam ser construídos em uma etapa própria.

Os campos de poderes, habilidades e rituais estão prontos para receber os registros da mesa, mas não há um catálogo completo de poderes, rituais, habilidades de trilha e itens oficiais preenchido nesta versão. Não inventei efeitos nem copiei trechos do livro. Envie a referência/versão que a campanha usa e o conteúdo que deseja cadastrar para inserir os nomes, requisitos e efeitos corretos.

As listas de classes, origens, trilhas, perícias e fórmulas estão montadas como base de criação de personagem da primeira edição. Suplementos, trilhas adicionais, poderes específicos, alterações de mesa e regras da campanha precisam ser conferidos pelo mestre antes da publicação final. Os recursos calculados são uma prévia para conferência, não substituem a validação do mestre.

## Firebase e recuperação por ID

- Não foi adicionada autenticação de jogador.
- O ID continua sendo a credencial de recuperação. Quem possuir o ID pode consultar e editar a ficha correspondente.
- O projeto ainda precisa receber as credenciais do aplicativo Web no arquivo `firebase-config.js` e ter as regras publicadas no Firebase Console.
- Sem configuração do Firebase, os registros são mantidos apenas no navegador em que foram criados; o ID não sincroniza entre dispositivos até a conexão ser concluída.
- As regras atuais bloqueiam listagem pública, mas usam o ID como credencial do registro. Para uma campanha privada, distribua os IDs individualmente e não publique esses códigos.

## Arquivos centrais

- `cris.html` — formulário e memorando de Vance.
- `cris.js` — lógica do construtor, validações, recuperação, exportação e regras da Formação Eclipse.
- `cris.css` — identidade gráfica do C.R.I.S.
- `firebase.js` e `firebase-config.js` — armazenamento e conexão Firebase.
- `firestore.rules` — regras do banco.

## Importante

O material é uma ferramenta de fã, sem vínculo ou endosso oficial. A licença da comunidade de Ordem Paranormal permite fichas virtuais e conteúdo de fã, mas não permite reproduzir textos dos livros; por isso esta versão usa termos de regras e campos próprios, deixando os textos integrais de poderes e rituais para cadastro a partir da referência da campanha.


## Automatização da criação

- O botão **Sortear origem / 2d20** utiliza as faixas da tabela base de origens fornecida nos materiais anexados. As origens do suplemento aparecem no catálogo e podem ser escolhidas manualmente.
- A origem preenche suas duas perícias e o nome do poder correspondente quando essas informações estão definidas no material de referência. Amnésico exige seleção de duas perícias com o mestre; Profetizado recebe Vontade e uma segunda perícia relacionada à premonição; origens personalizadas exigem aprovação do mestre.
- Em NEX 0%, o personagem é Mundano: PV 8 + Vigor, PE 1 + Presença, SAN 8, proficiência com armas simples e Empenho (1 PE para +2 em um teste de perícia). Recebe 1 + Intelecto perícias à escolha, além das duas da origem.
- Ao alcançar NEX 5%, o jogador escolhe uma futura classe, mas continua Mundano até concluir o treinamento com um agente de NEX 20% ou superior. O mestre determina a duração. Ao concluir, recebe +1 atributo (máximo 3 nesse momento) e os benefícios iniciais da classe. As escolhas de perícias da transição são geradas automaticamente e não repetem origem ou perícias de Mundano.
