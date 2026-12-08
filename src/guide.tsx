import type { Copy } from "./locale";

export function GuideBody({ text, showTitle = true }: { text: Copy; showTitle?: boolean }) {
  return (
    <div className="guide">
      {showTitle ? <h2>{text.guideHeading}</h2> : null}
      <p>{text.guideLead}</p>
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
