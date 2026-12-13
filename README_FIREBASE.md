# C.R.I.S. — conexão com Firebase por ID de recuperação

O C.R.I.S. **não utiliza login, cadastro de contas, e-mail, senha ou Firebase Authentication**. A entrada narrativa do portal é separada: na primeira página, o formulário de acesso continua escondido atrás do S de SENTINELA. Essa credencial não autentica nem controla as fichas no Firestore.

Cada ficha recebe um identificador aleatório de 128 bits, no formato:

`PS-39-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX`

Esse ID é usado como chave do documento no Cloud Firestore. O agente pode guardar o código e digitá-lo no campo **Recuperar ficha** para abrir o registro em qualquer dispositivo.

> **Importante:** o ID é uma credencial de acesso, não um número público de matrícula. Quem tiver o código poderá consultar e editar a ficha correspondente. Não o publique nem o envie em canais abertos.

## 1. Criar o projeto

1. Acesse <https://console.firebase.google.com/>.
2. Crie um projeto chamado `Protocolo Sentinela` (ou utilize um projeto existente).
3. Adicione um aplicativo Web (`</>`).
4. Copie o objeto de configuração exibido pelo Firebase.
5. Cole os valores em `firebase-config.js`, substituindo os campos `COLE_...` e `SEU_...`.

A configuração Web identifica o projeto e pode ficar no código do site. **Não coloque chaves privadas, arquivos JSON de conta de serviço ou credenciais administrativas nesse arquivo.**

## 2. Criar o banco

1. No Firebase Console, abra **Firestore Database**.
2. Clique em **Create database**.
3. Escolha uma região próxima dos jogadores.
4. Após a criação, abra a aba **Rules**.
5. Substitua as regras pelo conteúdo de `firestore.rules` e publique.

As regras permitem consultar um documento individual pelo seu ID, mas bloqueiam a listagem da coleção. Criação e atualização exigem que o código enviado corresponda ao ID do documento. A exclusão pelo terminal público fica desabilitada.

## 3. Publicar o site

O projeto já contém `firebase.json`. Com o Firebase CLI instalado e autenticado no terminal:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules,hosting
```

Selecione o projeto criado no passo 1. O Hosting publica o site; as regras publicam as permissões do banco.

Também é possível hospedar os arquivos estáticos em outro serviço HTTPS. Nesse caso, publique manualmente as regras no Console do Firestore.

## 4. Como funciona para os agentes

1. O jogador abre o Sistema C.R.I.S. e cria uma ficha.
2. Ao salvar o primeiro rascunho ou finalizar o cadastro, o sistema gera o ID.
3. O jogador copia ou anota o ID e o mantém em segurança.
4. Em outro computador ou navegador, abre **Recuperar ficha**, informa o ID completo e localiza o registro.
5. Após recuperar, pode continuar editando e salvar as alterações no mesmo documento.

O painel **Registros recentes neste terminal** é apenas uma lista local de atalhos para fichas que já foram abertas naquele navegador. Não é uma listagem completa do banco central.

## 5. Limites e segurança

- Não há contas individuais nem recuperação por e-mail. A recuperação é feita pelo ID.
- O ID possui 128 bits aleatórios para dificultar tentativas de adivinhação.
- O Firestore não permite listar a coleção `agents` pelo navegador.
- Qualquer pessoa que conheça um ID válido poderá consultar e alterar aquela ficha. Trate o ID como uma senha privada.
- A exclusão de fichas não está disponível no terminal. Isso evita que alguém com o código apague permanentemente um registro.
- Para um portal publicado na internet, recomenda-se integrar **Firebase App Check** (por exemplo, reCAPTCHA Enterprise) e só então ativar a aplicação obrigatória no Console. Este pacote ainda não inclui a chave/provedor App Check; não ative a exigência antes de concluir essa integração. Acompanhe também o uso e os limites do Firestore para reduzir abuso automatizado.
- O cadastro não exige aprovação técnica de conta. A revisão narrativa e a aprovação do perfil continuam sendo procedimentos do Comando, fora da autenticação do sistema.

## 6. Teste rápido

1. Abra `cris.html` no site publicado por HTTPS (ou use um servidor local).
2. Preencha uma ficha e salve um rascunho.
3. Copie o ID que aparece no painel de credencial.
4. Abra uma janela anônima ou outro dispositivo.
5. Digite o ID em **Recuperar ficha**.
6. Confirme que a ficha é carregada e que uma alteração salva aparece ao recuperá-la novamente.

Se o sistema informar falha de permissão, confira se publicou as regras do arquivo `firestore.rules` no mesmo projeto indicado em `firebase-config.js`.
