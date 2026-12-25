import { useEffect, useId, useRef } from "react";
import styles from "./Modal.module.css";

const FOCUSABLE =
  'button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const alwaysRestoreFocus = () => true;

function Modal({
  title,
  label,
  closeLabel,
  children,
  actions,
  onClose,
  isBusy = false,
  tone = "default",
  shouldRestoreFocus = alwaysRestoreFocus,
}) {
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const previousFocusRef = useRef(null);
  const overlayPressRef = useRef(false);
  const headingId = `modal-title-${useId()}`;
  const dialogClassName = [
    styles.dialog,
    tone === "danger" ? styles.danger : "",
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    headingRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      if (
        shouldRestoreFocus() &&
        previous instanceof HTMLElement &&
        previous.isConnected
      ) {
        previous.focus();
      }
    };
  }, [shouldRestoreFocus]);

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      if (!isBusy) onClose();
      return;
    }

    if (event.key !== "Tab") return;

    const items = Array.from(
      dialogRef.current?.querySelectorAll(FOCUSABLE) ?? [],
    ).filter((item) => item.getClientRects().length > 0);

    if (items.length === 0) {
      event.preventDefault();
      headingRef.current?.focus();
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;

    if (active === headingRef.current || active === dialogRef.current) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleOverlayMouseDown = (event) => {
    overlayPressRef.current = event.target === event.currentTarget;
  };

  const handleOverlayClick = (event) => {
    const shouldClose =
      overlayPressRef.current &&
      event.target === event.currentTarget &&
      !isBusy;
    overlayPressRef.current = false;

    if (shouldClose) {
      onClose();
    }
  };

  return (
    <div
      className={styles.overlay}
      onMouseDown={handleOverlayMouseDown}
      onClick={handleOverlayClick}
    >
      <div
        className={dialogClassName}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        {closeLabel && (
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={isBusy}
          >
            {closeLabel}
          </button>
        )}
        {label && <span className={styles.label}>{label}</span>}
        <h2
          className={styles.title}
          id={headingId}
          tabIndex={-1}
          ref={headingRef}
        >
          {title}
        </h2>
        <div className={styles.content}>{children}</div>
        {actions != null && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}

export default Modal;
