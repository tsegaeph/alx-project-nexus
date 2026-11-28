import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import useOverlay from "../../hooks/useOverlay";
import useDelayedUnmount from "../../hooks/useDelayedUnmount";
import { cx } from "../../lib/format";
import Button from "./Button";

/**
 * Accessible dialog: portal, focus trap, Escape/backdrop to close, animated in and out.
 * On phones (<480px) it becomes a bottom sheet.
 */
export default function Modal({ open, onClose, title, description, footer, size, children, dismissible = true }) {
  const { mounted, closing } = useDelayedUnmount(open);
  const panelRef = useOverlay(open, dismissible ? onClose : undefined);
  const titleId = useId();
  const descId = useId();

  if (!mounted) return null;

  return createPortal(
    <div
      className={cx("overlay", closing && "overlay--closing")}
      onMouseDown={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        className={cx("modal", size === "lg" && "modal--lg")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
      >
        {(title || dismissible) && (
          <div className="modal__header">
            <div>
              {title && <h2 id={titleId} className="modal__title">{title}</h2>}
              {description && <p id={descId} className="modal__description">{description}</p>}
            </div>
            {dismissible && (
              <Button variant="ghost" size="sm" iconOnly className="modal__close" onClick={onClose} aria-label="Close">
                <X />
              </Button>
            )}
          </div>
        )}
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
