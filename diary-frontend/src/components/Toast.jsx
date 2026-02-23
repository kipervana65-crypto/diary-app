import { useEffect } from "react";

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => onClose?.(), 2600);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div style={styles.wrap}>
      <div style={{ ...styles.box, ...(toast.type === "error" ? styles.err : styles.ok) }}>
        <div style={{ fontWeight: 700 }}>{toast.type === "error" ? "Ошибка" : "Готово"}</div>
        <div style={{ marginTop: 6 }}>{toast.message}</div>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    position: "fixed",
    right: 16,
    bottom: 16,
    zIndex: 50,
  },
  box: {
    width: 320,
    borderRadius: 14,
    padding: "12px 14px",
    boxShadow: "0 10px 30px rgba(0,0,0,.18)",
    border: "1px solid rgba(255,255,255,.18)",
    backdropFilter: "blur(10px)",
    background: "rgba(20,20,20,.88)",
    color: "white",
  },
  ok: {
    outline: "2px solid rgba(34,197,94,.25)",
  },
  err: {
    outline: "2px solid rgba(239,68,68,.25)",
  },
};