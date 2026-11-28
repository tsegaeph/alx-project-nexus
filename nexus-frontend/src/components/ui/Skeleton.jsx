import { cx } from "../../lib/format";

export default function Skeleton({ width, height, radius, circle, text, className, style }) {
  return (
    <span
      aria-hidden="true"
      className={cx("skeleton", circle && "skeleton--circle", text && "skeleton--text", className)}
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}
