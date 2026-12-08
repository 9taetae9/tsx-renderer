import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { useHostTheme } from "./host";

const InlineContext = createContext(false);

export type TextWeight = "normal" | "medium" | "semibold" | "bold";

const weightValue: Record<TextWeight, number> = {
  normal: 400,
  medium: 500,
  semibold: 590,
  bold: 700,
};

export type TextProps = {
  children?: ReactNode;
  tone?: "primary" | "secondary" | "tertiary" | "quaternary";
  size?: "body" | "small";
  as?: "p" | "span";
  weight?: TextWeight;
  italic?: boolean;
  truncate?: boolean | "start" | "end";
  style?: CSSProperties;
};

function parseInline(text: string): ReactNode {
  const pattern = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] != null) {
      nodes.push(<Code key={index}>{match[1]}</Code>);
    } else {
      nodes.push(
        <Link key={index} href={match[3] ?? ""}>
          {match[2]}
        </Link>,
      );
    }
    index += 1;
    last = match.index + match[0].length;
  }
  if (last === 0) return text;
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function renderTextChildren(children: ReactNode): ReactNode {
  if (typeof children === "string") return parseInline(children);
  if (!Array.isArray(children)) return children;
  return children.map((child, index) =>
    typeof child === "string" ? <span key={index}>{parseInline(child)}</span> : child,
  );
}

export function Text({
  children,
  tone = "primary",
  size = "body",
  as,
  weight = "normal",
  italic = false,
  truncate,
  style,
}: TextProps) {
  const theme = useHostTheme();
  const nested = useContext(InlineContext);
  const Tag = as ?? (nested ? "span" : "p");
  const preset = size === "small" ? theme.typography.small : theme.typography.body;
  const truncateStyle: CSSProperties | undefined =
    truncate === true || truncate === "end"
      ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%", minWidth: 0 }
      : truncate === "start"
        ? {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            direction: "rtl",
            textAlign: "left",
            maxWidth: "100%",
            minWidth: 0,
          }
        : undefined;
  return (
    <InlineContext.Provider value>
      <Tag
        style={{
          margin: 0,
          color: theme.text[tone],
          fontFamily: theme.typography.fontFamily,
          fontSize: preset.fontSize,
          lineHeight: preset.lineHeight,
          fontWeight: weightValue[weight],
          fontStyle: italic ? "italic" : "normal",
          ...truncateStyle,
          ...style,
        }}
      >
        {truncate === "start" ? <bdi>{renderTextChildren(children)}</bdi> : renderTextChildren(children)}
      </Tag>
    </InlineContext.Provider>
  );
}

export type H1Props = { children?: ReactNode; style?: CSSProperties };
export type H2Props = { children?: ReactNode; style?: CSSProperties };
export type H3Props = { children?: ReactNode; style?: CSSProperties };

function Heading({
  tag,
  preset,
  children,
  style,
}: {
  tag: "h1" | "h2" | "h3";
  preset: "h1" | "h2" | "h3";
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const theme = useHostTheme();
  const type = theme.typography[preset];
  const Tag = tag;
  return (
    <InlineContext.Provider value>
      <Tag
        style={{
          margin: 0,
          color: theme.text.primary,
          fontFamily: theme.typography.fontFamily,
          fontSize: type.fontSize,
          lineHeight: type.lineHeight,
          fontWeight: type.fontWeight,
          ...style,
        }}
      >
        {children}
      </Tag>
    </InlineContext.Provider>
  );
}

export function H1({ children, style }: H1Props) {
  return (
    <Heading tag="h1" preset="h1" style={style}>
      {children}
    </Heading>
  );
}

export function H2({ children, style }: H2Props) {
  return (
    <Heading tag="h2" preset="h2" style={style}>
      {children}
    </Heading>
  );
}

export function H3({ children, style }: H3Props) {
  return (
    <Heading tag="h3" preset="h3" style={style}>
      {children}
    </Heading>
  );
}

export type CodeProps = { children?: ReactNode; style?: CSSProperties };

export function Code({ children, style }: CodeProps) {
  const theme = useHostTheme();
  return (
    <code
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: "0.92em",
        background: theme.fill.tertiary,
        color: theme.text.primary,
        borderRadius: theme.radius.xs,
        padding: "0 4px",
        ...style,
      }}
    >
      {children}
    </code>
  );
}

export type LinkProps = { children?: ReactNode; href: string; style?: CSSProperties };

export function Link({ children, href, style }: LinkProps) {
  const theme = useHostTheme();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      style={{ color: theme.text.link, textDecoration: "underline", ...style }}
    >
      {children}
    </a>
  );
}
