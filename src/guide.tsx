export function GuideBody({ showTitle = true }: { showTitle?: boolean }) {
  return (
    <div className="guide">
      {showTitle ? <h2>브라우저에서 캔버스 파일을 미리봅니다</h2> : null}
      <p>
        <code>.canvas.tsx</code> 또는 <code>.tsx</code> 파일을 놓으면 이 화면 안에서 바로 그려집니다. 파일 내용은 서버로
        전송되지 않습니다.
      </p>
      <ol className="steps">
        <li>
          <span>1. 파일 열기</span>
          파일을 이 화면에 놓거나 <strong>파일 선택</strong>을 누릅니다. 처음이면 <strong>샘플 열기</strong>로 예시를 볼 수
          있습니다.
        </li>
        <li>
          <span>2. 미리보기</span>
          버튼, 표, 차트가 이 브라우저에서 동작합니다. 화면이 길면 미리보기 안에서 스크롤합니다.
        </li>
        <li>
          <span>3. HTML 저장</span>
          캔버스가 열린 뒤 <strong>HTML 저장</strong>을 누르면 클릭이 되는 HTML 파일이 받아집니다. 그 파일은 나중에
          브라우저로 열어도 버튼이 동작합니다.
        </li>
      </ol>
      <h3>받을 수 있는 파일</h3>
      <ul>
        <li>
          <code>cursor/canvas</code>의 컴포넌트로 만든 캔버스
        </li>
        <li>
          <code>react</code>의 <code>useState</code> 같은 훅을 쓰는 컴포넌트. 그릴 컴포넌트는 <code>export default</code>{" "}
          이거나 이름이 <code>App</code>이어야 합니다
        </li>
      </ul>
      <h3>파일은 이 브라우저 안에만 있습니다</h3>
      <ul>
        <li>선택한 파일은 변환과 렌더링이 끝난 뒤에도 이 기기에 남고, 서버에 저장되지 않습니다.</li>
        <li>캔버스가 이 브라우저에 남긴 상태 값은 파일 이름별로 이 브라우저의 저장소에만 기록됩니다.</li>
        <li>HTML 저장은 내 컴퓨터로 파일을 받는 동작입니다. 이미 받은 HTML은 이 사이트를 고쳐도 바뀌지 않습니다.</li>
      </ul>
    </div>
  );
}
