import { cx } from "../../lib/format";

/** tone: neutral | primary | success | warning | danger */
export default function Badge({ tone = "neutral", dot = false, className, children }) {
  return (
    <span className={cx("badge", tone !== "neutral" && `badge--${tone}`, dot && "badge--dot", className)}>
      {children}
    </span>
  );
}
