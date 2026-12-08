# 캔버스 렌더러

`.canvas.tsx` 파일을 브라우저에서 그려 보는 앱입니다. 파일은 서버로 보내지 않습니다. 렌더링은 `cursor/canvas` SDK의 공개 컴포넌트, 훅, 토큰을 따릅니다.

## 실행

```bash
npm install
npm run dev
```

개발 서버 주소는 기본적으로 `http://127.0.0.1:5173` 입니다.

프로덕션 빌드:

```bash
npm run build
npm run preview
```

## 받는 파일

- 확장자가 `.canvas.tsx` 또는 `.tsx`인 파일 하나
- 기본 내보내기가 최상위 React 컴포넌트인 단일 모듈. 기본 내보내기가 없으면 이름이 `App`인 컴포넌트를 그립니다
- import는 `cursor/canvas`, `react`, `react-dom/server`만 사용할 수 있습니다
- 상대 경로, 그 밖의 npm 패키지, Node 내장 모듈, 네트워크 요청은 사용할 수 없습니다
- `react-dom/server`의 `renderToStaticMarkup`은 화면 대신 터미널용으로 쓰인 호출이라, 샌드박스에서는 빈 문자열을 반환합니다. 화면에는 컴포넌트가 마운트됩니다

파일을 끌어다 놓거나 **파일 선택**으로 엽니다. **샘플 열기**는 레이아웃, 카드, 표, 차트, `useHostTheme`를 쓰는 내장 샘플(`src/sample.canvas.tsx`)을 불러옵니다. 새 파일을 열면 현재 캔버스가 바뀝니다.

문법 오류와 실행 중 오류는 화면의 오류 패널에 표시됩니다. 캔버스는 샌드박스 iframe 안에서 실행되므로, 캔버스가 실패해도 바깥 화면은 유지됩니다.

## 렌더링

1. 브라우저에서 Sucrase로 TypeScript와 JSX를 변환합니다.
2. `cursor/canvas`는 이 앱의 런타임으로, `react`는 샌드박스의 React로 연결합니다.
3. 변환된 기본 컴포넌트를 샌드박스 iframe에 마운트합니다.

`useCanvasState` 값은 파일 이름별로 이 브라우저의 `localStorage`에 남습니다. `useCanvasAction`이 요청한 IDE 동작은 이 앱 안에 IDE가 없으므로 화면 아래에 표시만 합니다.
