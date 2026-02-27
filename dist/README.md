# Master Ranking Pickleball — Guia de Publicação (Locaweb)

Este documento explica como fazer o upload da pasta `dist/` para a hospedagem Locaweb e colocar
o aplicativo **Master Ranking Pickleball** no ar.

---

## 📁 Estrutura de arquivos

```
dist/
├── index.html          ← página principal do aplicativo
├── css/
│   └── styles.css      ← folha de estilos
├── js/
│   ├── config.js       ← configuração do Firebase ⚠️ edite antes de publicar
│   ├── auth.js         ← autenticação
│   ├── firestore.js    ← banco de dados (Firestore)
│   ├── payments.js     ← integração com Mercado Pago
│   ├── guards.js       ← controle de acesso às páginas
│   ├── ui.js           ← funções de interface
│   └── app.js          ← lógica principal do aplicativo
└── README.md           ← este arquivo
```

---

## ⚙️ Passo 1 — Configurar o Firebase

Antes de fazer o upload, você precisa inserir as credenciais do seu projeto Firebase em
`dist/js/config.js`.

1. Acesse o [Firebase Console](https://console.firebase.google.com/).
2. Selecione o projeto **Master Ranking** (ou crie um novo).
3. Vá em **Configurações do projeto** (ícone de engrenagem) → **Geral** → **Seus aplicativos**.
4. Clique em **Adicionar app** → escolha **Web** (`</>`).
5. Copie o objeto `firebaseConfig` gerado e substitua os valores em `dist/js/config.js`:

```javascript
const firebaseConfig = {
  apiKey:            "SUA_API_KEY",
  authDomain:        "SEU_PROJETO.firebaseapp.com",
  projectId:         "SEU_PROJETO",
  storageBucket:     "SEU_PROJETO.appspot.com",
  messagingSenderId: "SEU_MESSAGING_SENDER_ID",
  appId:             "SEU_APP_ID"
};
```

---

## 💳 Passo 2 — Configurar o Mercado Pago

1. Acesse o [Painel do Mercado Pago Developers](https://www.mercadopago.com.br/developers).
2. Crie uma aplicação ou abra a existente.
3. Copie a **Public Key** de **produção**.
4. Abra `dist/js/payments.js` e substitua:

```javascript
const MP_PUBLIC_KEY = "SUA_CHAVE_PUBLICA_MERCADO_PAGO";
```

---

## 🌐 Passo 3 — Configurar o domínio no Firebase

Para que a autenticação Firebase funcione a partir do domínio `www.pickleball.com.br`:

1. No Firebase Console → **Authentication** → **Settings** → **Authorized domains**.
2. Clique em **Adicionar domínio** e adicione:
   - `www.pickleball.com.br`
   - `pickleball.com.br`

---

## 📤 Passo 4 — Upload via FTP (Locaweb)

### Informações de acesso FTP

| Campo      | Valor                              |
|------------|------------------------------------|
| **Host**   | `ftp.pickleball.com.br`            |
| **Usuário**| seu usuário Locaweb                |
| **Senha**  | sua senha Locaweb                  |
| **Porta**  | `21`                               |
| **Caminho**| `/public_html/master-ranking/`     |

### Usando FileZilla (recomendado)

1. Baixe e instale o [FileZilla](https://filezilla-project.org/).
2. Abra o **Gerenciador de Sites** (Arquivo → Gerenciador de Sites).
3. Clique em **Novo Site** e preencha os campos acima.
4. Clique em **Conectar**.
5. No painel da **esquerda** (local), navegue até a pasta `dist/`.
6. No painel da **direita** (servidor), navegue até `/public_html/master-ranking/`.
   - Se a pasta não existir, clique com o botão direito e selecione **Criar diretório**.
7. Selecione **todos os arquivos e pastas** dentro de `dist/` e arraste para o painel direito.
8. Aguarde a transferência terminar.

---

## ✅ Passo 5 — Verificar o funcionamento

Após o upload, acesse:

```
https://www.pickleball.com.br/master-ranking/
```

Verifique:

- [ ] A página carrega sem erros no console do navegador (`F12` → **Console**).
- [ ] O ranking é exibido (dados vindos do Firestore).
- [ ] Os torneios são listados.
- [ ] O cadastro de novo usuário funciona.
- [ ] O login funciona.
- [ ] A inscrição em um torneio redireciona para o Mercado Pago.

---

## 🔥 Regras do Firestore

Certifique-se de que as regras de segurança do Firestore permitem leitura pública do ranking e
exigem autenticação para escrita. Exemplo mínimo:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Ranking e torneios — leitura pública
    match /rankings/{id}    { allow read: if true; allow write: if request.auth != null; }
    match /tournaments/{id} { allow read: if true; allow write: if request.auth.token.role == "admin"; }

    // Jogadores — leitura pública, escrita apenas pelo próprio jogador
    match /players/{uid} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == uid;
    }

    // Inscrições — leitura/escrita apenas por usuários autenticados
    match /registrations/{id} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## 🆘 Suporte

Em caso de dúvidas, entre em contato: **contato@pickleball.com.br**
