import type { Copy } from "./locale";

export function GuideBody({ text, showTitle = true }: { text: Copy; showTitle?: boolean }) {
  return (
    <div className="guide">
      {showTitle ? (
        <header className="intro">
          <h2>{text.title}</h2>
          <p>{text.guideHeading}</p>
          <p>{text.subtitle}</p>
        </header>
      ) : (
        <p>{text.guideLead}</p>
      )}
      <ol className="steps">
        {text.steps.map((step) => (
          <li key={step.title}>
            <span>{step.title}</span>
            {step.body}
          </li>
        ))}
      </ol>
      <h3>{text.acceptedTitle}</h3>
      <ul>
        {text.accepted.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <h3>{text.privacyTitle}</h3>
      <ul>
        {text.privacy.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
