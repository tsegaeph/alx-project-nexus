import { createPortal } from "react-dom";
import useOverlay from "../../hooks/useOverlay";
import { cx } from "../../lib/format";

/** Off-canvas panel (mobile nav, seller sidebar). Always mounted so it can slide. */
export default function Drawer({ open, onClose, side = "left", label, className, children }) {
  const panelRef = useOverlay(open, onClose);

  return createPortal(
    <>
      <div className="drawer-backdrop" data-open={open} onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={cx("drawer", `drawer--${side}`, className)}
        data-open={open}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-hidden={!open}
        tabIndex={-1}
        inert={open ? undefined : ""}
      >
        {children}
      </aside>
    </>,
    document.body
  );
}
