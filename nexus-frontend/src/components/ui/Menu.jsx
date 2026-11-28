import { useEffect, useId, useRef, useState } from "react";
import { cx } from "../../lib/format";

/**
 * Small dropdown menu. `trigger` is a render function receiving button props.
 * Closes on outside click, Escape, or selecting an item.
 */
export default function Menu({ trigger, align = "end", children, className }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector("[aria-haspopup]")?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cx("menu", className)}>
      {trigger({
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": id,
        onClick: () => setOpen((o) => !o),
      })}
      {open && (
        <div id={id} role="menu" className={cx("menu__panel", `menu__panel--${align}`)} onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
}
