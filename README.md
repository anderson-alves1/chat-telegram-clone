# Chat estilo Telegram (React + Firebase Realtime Database)

Projeto de Extensão: chat em tempo real com grupos, feito em React (Vite) e Firebase.

## Como rodar
1. `npm install`
2. Copie `.env.example` para `.env` e preencha com os dados do seu projeto Firebase.
3. `npm run dev`

## Configuração do Firebase
- Crie um projeto e um **Realtime Database**.
- Em **Authentication > Sign-in method**, ative **Anônimo**.
- Em **Realtime Database > Regras**, cole o conteúdo de `database.rules.json`.

## Publicação (Netlify)
Conecte o repositório do GitHub ao Netlify (build `npm run build`, pasta `dist`) e cadastre as mesmas variáveis do `.env` em *Site settings > Environment variables*.

## Estrutura dos dados
- `rooms/{id}`: `name`, `createdAt`, `lastText`, `lastName`, `lastTs`
- `messages/{roomId}/{msgId}`: `uid`, `name`, `text`, `ts`

## Trocar as cores
Edite as variáveis no topo de `src/styles.css`.
