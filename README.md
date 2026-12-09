# Tsx Renderer

Preview a tsx file in the browser.

Open a `.canvas.tsx` file or a React component in the browser. The file stays in the browser and is not uploaded to a server.

**Live site:** https://tsxviewer.9taetae9.workers.dev/

## What you can do

- Drop a `.canvas.tsx` or `.tsx` file on the page, or choose a file. Open the built-in sample to see an example first.
- Switch the page between English and Korean.
- Reset the open file and return to the start screen.
- Save an interactive HTML file. Buttons in that file still work when you open it in a browser later.

A React component needs `export default`, or a component named `App`.

## Run locally

```bash
npm install
npm run dev
```

The dev server is at `http://127.0.0.1:5173`.

```bash
npm run build
npm run preview
```

## 한국어

**Tsx 랜더러.** 브라우저에서 tsx 파일을 미리봅니다.

`.canvas.tsx` 파일이나 React 컴포넌트를 브라우저에서 엽니다. 파일은 이 브라우저에 남고, 서버로 보내지 않습니다.

사이트: https://tsxviewer.9taetae9.workers.dev/

HTML 저장, 새로고침, 영어/한국어 전환을 쓸 수 있습니다.
