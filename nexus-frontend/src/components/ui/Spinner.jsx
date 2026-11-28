import { cx } from "../../lib/format";

export default function Spinner({ size, label = "Loading", className }) {
  return <span className={cx("spinner", size === "lg" && "spinner--lg", className)} role="status" aria-label={label} />;
}
