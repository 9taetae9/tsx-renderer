# Tsx Viewer

Tsx Viewer previews a tsx file in the browser. Open a `.canvas.tsx` file or a React component on the page. The file stays in the browser and is not uploaded to a server.

**Live site:** https://tsxviewer.9taetae9.workers.dev/

The page opens in English. Use EN and KO in the header to switch languages.

## What you can do

- Drop a `.canvas.tsx` or `.tsx` file on the page, or choose a file. Open the built-in sample to see an example first.
- Click **Tsx Viewer** in the header to leave the current screen and return to the start. **Reset** clears the open canvas so another file can be attached.
- **Guide** explains how to open a file, preview it, and save HTML.
- **View HTML** shows the converted source beside the preview. The source is formatted for reading, with color and line numbers. **Hide number** removes the numbers, and **Show number** brings them back. Drag the divider between the preview and the source to change their widths. **Copy** copies the source text without the line numbers.
- **Save HTML** downloads that page as a file. Buttons in the file still work when you open it in a browser later. The downloaded file is the working page. The source shown by View HTML is the same page, arranged so it is easier to read.
- **Save PDF** saves the preview as it looks at that moment, including the full height across pages. Text in the PDF can be selected, copied, and searched. A folded box stays folded, and an opened box stays open. The PDF does not fold or unfold those boxes again. External images and some styles may be missing. The file is built in the browser and is not sent to a server.

A React component needs `export default`, or a component named `App`. Imports are limited to `cursor/canvas`, `react`, and `react-dom/server`.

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

**Tsx 뷰어**는 tsx 파일을 브라우저에서 미리봅니다. `.canvas.tsx` 파일이나 React 컴포넌트를 이 화면에서 열 수 있고, 파일은 서버로 보내지 않고 이 브라우저에 남습니다.

사이트: https://tsxviewer.9taetae9.workers.dev/

페이지는 영어로 열립니다. 헤더의 EN과 KO로 언어를 바꿉니다.

- `.canvas.tsx` 또는 `.tsx` 파일을 화면에 놓거나 파일 선택으로 엽니다. 샘플 열기로 예시를 먼저 볼 수 있습니다.
- 헤더의 **Tsx 뷰어**를 누르면 지금 화면을 닫고 처음으로 돌아갑니다. **새로고침**은 열린 캔버스를 지워서 다른 파일을 첨부할 수 있게 합니다.
- **사용 안내**에서 파일을 열고, 미리보고, HTML로 저장하는 방법을 볼 수 있습니다.
- **HTML 보기**는 변환된 소스를 미리보기 옆에 보여 줍니다. 소스는 읽기 쉽게 정리되어 있고, 색과 줄 번호가 있습니다. **번호 숨기기**는 번호만 없애고, **번호 보기**는 다시 표시합니다. 미리보기와 소스 사이의 경계를 끌면 너비가 바뀝니다. **복사**는 줄 번호 없는 소스 글을 클립보드에 둡니다.
- **HTML 저장**은 그 페이지를 파일로 받습니다. 나중에 브라우저로 열어도 버튼이 동작합니다. 받는 파일은 실제로 열리는 페이지이고, HTML 보기에 나온 소스는 같은 페이지를 읽기 쉽게 정리한 것입니다.
- **PDF 저장**은 그 순간의 미리보기를 페이지로 나눠 저장합니다. 긴 화면도 높이까지 들어갑니다. PDF 안의 글자는 선택하고, 복사하고, 찾을 수 있습니다. 접힌 상자는 접힌 채로, 펼친 상자는 펼친 채로 저장되며, PDF 안에서는 다시 접거나 펼 수 없습니다. 외부 이미지와 일부 스타일은 빠질 수 있습니다. 파일은 브라우저에서 만들어지며 서버로 보내지 않습니다.

React 컴포넌트는 `export default`가 있거나, 그릴 컴포넌트 이름이 `App`이어야 합니다. 가져올 수 있는 모듈은 `cursor/canvas`, `react`, `react-dom/server`입니다.
