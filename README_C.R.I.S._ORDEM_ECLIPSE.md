# C.R.I.S. — Ordem Paranormal + Formação Eclipse

## O que foi integrado nesta versão

- Mantida a arquitetura existente do Protocolo Sentinela: portal, entrada secreta pelo `S`, painel global, mapa, páginas nacionais e acesso ao C.R.I.S. pelo botão junto ao mapa.
- Mantido o cadastro por ID individual, sem conta, e-mail ou senha de jogador.
- Preservadas as fichas antigas: registros anteriores continuam recuperáveis e seus dados legados são conservados durante a migração para o novo esquema.
- O criador de personagem agora separa as regras de Ordem Paranormal da formação profissional da Unidade Eclipse.
- Classe: Combatente, Especialista ou Ocultista.
- Origem: escolha entre as origens listadas, com opção de origem personalizada e seleção das perícias associadas.
- NEX: seleção entre 5% e 99%, trilha disponível a partir de 10% e campos para registrar os avanços de atributo em 20%, 50%, 80% e 95%.
- Atributos iniciais: distribuição base com 4 pontos, valor inicial 1, possibilidade de reduzir um atributo a 0 para recuperar um ponto e limite inicial 3.
- Perícias: lista de 28 perícias, seleção de treinamento e visualização da progressão Treinado / Veterano / Expert.
- Recursos calculados: PV, PE, Sanidade e limite de PE por rodada, a partir da classe, NEX, Vigor e Presença.
- Formação Eclipse: Enganação, Furtividade e uma terceira perícia elegível, sem duplicar treinamentos da origem/classe.
- Grau Operacional inicial GO II, independente do NEX.
- Especializações Fantasma, Diplomata e Engenheiro de Campo, com três habilidades próprias cada e visualização das habilidades bloqueadas/desbloqueadas pelo GO.
- Identidade de cobertura, carta formal, aparência, personalidade, histórico e objetivo.
- Registro para elementos, poderes, rituais, PV/PE/SAN atuais, defesa, deslocamento, resistências, armas e equipamento.
- Exportação TXT/JSON e impressão do dossiê.

## O que foi preservado como elemento narrativo

O memorando do Coronel A. Vance permanece dentro da aba **Diretriz do Comando**. A seção que descreve “Rituais”, “Poderes”, “NEX” e “Elementos” como erros de interface foi mantida deliberadamente. O formulário, por outro lado, passou a registrar esses dados de verdade. A contradição é intencional e faz parte da narrativa do site.

As instruções antigas que exigiam uma origem Espião, classe Mundano e dez perícias foram adaptadas no memorando para refletir a nova regra: origem civil livre, classe normal de Ordem Paranormal e formação Eclipse separada.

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
