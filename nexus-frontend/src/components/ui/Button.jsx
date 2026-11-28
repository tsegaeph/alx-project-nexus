import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { cx } from "../../lib/format";
import Spinner from "./Spinner";

/**
 * <Button variant="primary|secondary|ghost|soft|danger|danger-ghost" size="sm|md|lg"
 *         loading block icon to="/path" />
 * Renders a <Link> when `to` is given.
 */
const Button = forwardRef(function Button(
  { variant = "primary", size = "md", loading = false, block = false, iconOnly = false,
    to, type = "button", className, children, disabled, ...props },
  ref
) {
  const classes = cx(
    "btn",
    `btn--${variant}`,
    size !== "md" && `btn--${size}`,
    block && "btn--block",
    iconOnly && "btn--icon",
    loading && "btn--loading",
    className
  );
  const content = (
    <>
      {loading && <Spinner label="Working" />}
      <span className="btn__label">{children}</span>
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} aria-disabled={disabled || undefined} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  );
});

export default Button;
