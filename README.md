# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## FACEIT API

В проект добавлен backend-proxy для FACEIT. API ключ не хранится во фронтенде.

1. Создайте файл `.env` в корне проекта:

```env
FACEIT_API_KEY=your_faceit_api_key_here
```

2. Для локальной разработки запустите три процесса:

```bash
npm run server
npm run faceit:server
npm run dev
```

- `npm run server` запускает json-server на `http://localhost:5000`.
- `npm run faceit:server` запускает FACEIT proxy на `http://localhost:5050`.
- Vite проксирует `/api/*` на FACEIT proxy.

3. На Vercel добавьте переменную окружения `FACEIT_API_KEY` в Project Settings → Environment Variables.

Фронт вызывает `/api/faceit/player?nickname=<nick>`, а сервер уже обращается к FACEIT Data API.
