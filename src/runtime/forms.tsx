import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useHostTheme } from "./host";

function useFieldStyle(style?: CSSProperties): { style: CSSProperties; focus: () => void; blur: () => void } {
  const theme = useHostTheme();
  const [focused, setFocused] = useState(false);
  return {
    focus: () => setFocused(true),
    blur: () => setFocused(false),
    style: {
      width: "100%",
      boxSizing: "border-box",
      background: theme.bg.editor,
      color: theme.text.primary,
      border: `1px solid ${focused ? theme.stroke.focused : theme.stroke.secondary}`,
      borderRadius: theme.radius.sm,
      fontFamily: theme.typography.fontFamily,
      fontSize: 13,
      lineHeight: "18px",
      outline: "none",
      ...style,
    },
  };
}

export type TextInputProps = {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  type?: "text" | "email" | "password" | "number" | "url" | "search";
  style?: CSSProperties;
};

export function TextInput({ value, onChange, placeholder, disabled = false, type = "text", style }: TextInputProps) {
  const field = useFieldStyle(style);
  return (
    <input
      type={type}
      value={value ?? ""}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.value)}
      onFocus={field.focus}
      onBlur={field.blur}
      style={{ ...field.style, height: 28, padding: "0 8px", opacity: disabled ? 0.5 : 1 }}
    />
  );
}

export type TextAreaProps = {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
  style?: CSSProperties;
};

export function TextArea({ value, onChange, placeholder, disabled = false, rows = 3, style }: TextAreaProps) {
  const theme = useHostTheme();
  const field = useFieldStyle(style);
  const ref = useRef<HTMLTextAreaElement>(null);
  const lockedHeight = style?.height != null;
  useEffect(() => {
    const element = ref.current;
    if (!element || lockedHeight) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [lockedHeight, rows, value]);
  return (
    <textarea
      ref={ref}
      value={value ?? ""}
      placeholder={placeholder}
      disabled={disabled}
      rows={rows}
      onChange={(event) => onChange?.(event.target.value)}
      onFocus={field.focus}
      onBlur={field.blur}
      style={{
        ...field.style,
        minHeight: rows * 20 + 16,
        padding: "8px",
        resize: lockedHeight ? "none" : "vertical",
        opacity: disabled ? 0.5 : 1,
        colorScheme: theme.kind === "light" || theme.kind === "hc-light" ? "light" : "dark",
      }}
    />
  );
}

export type CheckboxProps = {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: ReactNode;
  style?: CSSProperties;
};

export function Checkbox({ checked = false, onChange, disabled = false, label, style }: CheckboxProps) {
  const theme = useHostTheme();
  return (
    <label
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        color: theme.text.primary,
        fontSize: 14,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.checked)}
        style={{ accentColor: theme.accent.primary, width: 14, height: 14, margin: 0 }}
      />
      {label}
    </label>
  );
}

export type ToggleProps = {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  size?: "sm" | "md";
  style?: CSSProperties;
};

export function Toggle({ checked = false, onChange, disabled = false, size = "sm", style }: ToggleProps) {
  const theme = useHostTheme();
  const trackHeight = size === "md" ? 20 : 16;
  const knob = trackHeight - 4;
  const trackWidth = size === "md" ? 36 : 28;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      style={{
        width: trackWidth,
        height: trackHeight,
        padding: 0,
        border: "none",
        borderRadius: theme.radius.full,
        background: checked ? theme.accent.primary : theme.fill.primary,
        position: "relative",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 2,
          left: checked ? trackWidth - knob - 2 : 2,
          width: knob,
          height: knob,
          borderRadius: theme.radius.full,
          background: theme.bg.editor,
        }}
      />
    </button>
  );
}

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = {
  value?: string;
  onChange?: (value: string) => void;
  options?: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  style?: CSSProperties;
};

export function Select({ value, onChange, options = [], placeholder, disabled = false, style }: SelectProps) {
  const theme = useHostTheme();
  const field = useFieldStyle(style);
  const light = theme.kind === "light" || theme.kind === "hc-light";
  return (
    <select
      value={value ?? ""}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.value)}
      onFocus={field.focus}
      onBlur={field.blur}
      style={{
        ...field.style,
        height: 28,
        padding: "0 8px",
        opacity: disabled ? 0.5 : 1,
        colorScheme: light ? "light" : "dark",
      }}
    >
      {placeholder != null ? (
        <option value="" disabled>
          {placeholder}
        </option>
      ) : null}
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export type IconButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  variant?: "default" | "circle";
  size?: "sm" | "md";
  style?: CSSProperties;
};

export function IconButton({
  children,
  onClick,
  disabled = false,
  title,
  variant = "default",
  size = "md",
  style,
}: IconButtonProps) {
  const theme = useHostTheme();
  const [hover, setHover] = useState(false);
  const dimension = size === "sm" ? 16 : 20;
  const background =
    variant === "circle" ? theme.fill.secondary : hover && !disabled ? theme.fill.tertiary : "transparent";
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: dimension,
        height: dimension,
        padding: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        borderRadius: variant === "circle" ? theme.radius.full : theme.radius.sm,
        background,
        color: theme.text.secondary,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.45 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
