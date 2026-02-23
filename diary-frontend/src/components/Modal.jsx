import { useEffect } from "react";

export function Modal({ open, title, children, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div style={styles.backdrop} onMouseDown={onClose}>
      <div style={styles.card} onMouseDown={(e) => e.stopPropagation()}>
        <div style={styles.head}>
          <div style={{ fontWeight: 800 }}>{title}</div>
          <button style={styles.x} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div style={{ marginTop: 12 }}>{children}</div>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,.45)",
    display: "grid",
    placeItems: "center",
    padding: 16,
    zIndex: 40,
  },
  card: {
    width: "min(720px, 100%)",
    borderRadius: 18,
    background: "rgba(255,255,255,.92)",
    boxShadow: "0 18px 60px rgba(0,0,0,.25)",
    padding: 16,
    border: "1px solid rgba(0,0,0,.08)",
  },
  head: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  x: {
    border: "none",
    background: "transparent",
    fontSize: 18,
    cursor: "pointer",
    padding: 6,
    borderRadius: 10,
  },
};