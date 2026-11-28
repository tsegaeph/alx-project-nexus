import { Children, cloneElement, isValidElement, useId } from "react";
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

  const controlProps = (el) => ({
    id: el.props.id || id,
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : undefined,
    required: required || el.props.required,
  });

  // Support one wrapper level (e.g. <div className="input-group"><span/>…<Input/></div>):
  // the id/aria props must land on the actual form control, not the wrapper.
  let control = children;
  if (isValidElement(children)) {
    if (typeof children.type === "string" && children.type === "div") {
      control = cloneElement(children, {
        children: Children.map(children.props.children, (child) =>
          isValidElement(child) && typeof child.type !== "string" ? cloneElement(child, controlProps(child)) : child
        ),
      });
    } else {
      control = cloneElement(children, controlProps(children));
    }
  }

  return (
    <div className={cx("field", className)}>
      {label && (
        <label className="field__label" htmlFor={id}>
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
