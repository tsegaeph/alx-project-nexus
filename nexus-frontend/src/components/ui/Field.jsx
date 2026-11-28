import { cloneElement, isValidElement, useId } from "react";
import { AlertCircle } from "lucide-react";
import { cx } from "../../lib/format";

/**
 * Wraps one control with label, hint and error, and wires up
 * id / aria-describedby / aria-invalid automatically.
 *
 * <Field label="Email" error={errors.email} required>
 *   <Input type="email" ... />
 * </Field>
 */
export default function Field({ label, hint, error, required, optional, className, children }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id || id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        required: required || children.props.required,
      })
    : children;

  return (
    <div className={cx("field", className)}>
      {label && (
        <label className="field__label" htmlFor={children?.props?.id || id}>
          {label}
          {required && <span className="field__required" aria-hidden="true">*</span>}
          {optional && <span className="field__optional">(optional)</span>}
        </label>
      )}
      {control}
      {hint && !error && <p id={hintId} className="field__hint">{hint}</p>}
      {error && (
        <p id={errorId} className="field__error" role="alert">
          <AlertCircle aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...props }) {
  return <input className={cx("input", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cx("textarea", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cx("select", className)} {...props}>
      {children}
    </select>
  );
}
