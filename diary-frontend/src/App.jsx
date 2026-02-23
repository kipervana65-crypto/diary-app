import { useEffect, useMemo, useState } from "react";
import { api, API_BASE } from "./api";
import { clearUser, loadUser, saveUser } from "./storage";
import { Toast } from "./components/Toast";
import { Modal } from "./components/Modal";
import { formatDt } from "./ui";

export default function App() {
  const [user, setUser] = useState(() => loadUser());

  const [toast, setToast] = useState(null);

  // auth / registration
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");

  // notes
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState([]);
  const [selected, setSelected] = useState(null);

  // editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const isAuthed = !!user?.id;

  const headerSubtitle = useMemo(() => {
    if (!isAuthed) return "Войди одним кликом: создай пользователя и веди заметки.";
    return `Подключено к: ${API_BASE} · user_id: ${user.id}`;
  }, [isAuthed, user]);

  function notify(type, message) {
    setToast({ type, message });
  }

  async function fetchNotes() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const r = await api.get(`/notes/${user.id}`);
      setNotes(Array.isArray(r.data) ? r.data : []);
    } catch (e) {
      notify("error", extractErr(e) ?? "Не удалось загрузить заметки");
    } finally {
      setLoading(false);
    }
  }

  async function openNote(noteId) {
    setSelected(null);
    try {
      const r = await api.get(`/note/${noteId}`);
      setSelected(r.data);
    } catch (e) {
      notify("error", extractErr(e) ?? "Не удалось открыть заметку");
    }
  }

  function openCreate() {
    setEditId(null);
    setTitle("");
    setDescription("");
    setEditorOpen(true);
  }

  function openEdit(note) {
    setEditId(note.id);
    setTitle(note.title ?? "");
    setDescription(note.description ?? "");
    setEditorOpen(true);
  }

  async function saveNote() {
    if (!user?.id) return;
    if (!title.trim()) {
      notify("error", "Название не может быть пустым");
      return;
    }

    setLoading(true);
    try {
      if (editId == null) {
        await api.post(`/add_notes/${user.id}`, { title, description });
        notify("ok", "Заметка создана");
      } else {
        await api.put(`/update_note/${editId}`, { title, description });
        notify("ok", "Заметка обновлена");
      }
      setEditorOpen(false);
      await fetchNotes();
      setSelected(null);
    } catch (e) {
      notify("error", extractErr(e) ?? "Не удалось сохранить");
    } finally {
      setLoading(false);
    }
  }

  async function deleteNote(noteId) {
    if (!confirm("Удалить заметку?")) return;
    setLoading(true);
    try {
      await api.delete(`/delete_note/${noteId}`);
      notify("ok", "Удалено");
      setSelected(null);
      await fetchNotes();
    } catch (e) {
      notify("error", extractErr(e) ?? "Не удалось удалить");
    } finally {
      setLoading(false);
    }
  }

  async function register() {
    if (!email.trim() || !password.trim()) {
      notify("error", "Заполни email и пароль");
      return;
    }

    setLoading(true);
    try {
      const r = await api.post("/create_user", { email, password });
      const u = r.data;
      setUser(u);
      saveUser(u);
      notify("ok", "Пользователь создан");
    } catch (e) {
      notify("error", extractErr(e) ?? "Не удалось создать пользователя");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearUser();
    setUser(null);
    setNotes([]);
    setSelected(null);
    setPassword("");
    notify("ok", "Вышли");
  }

  useEffect(() => {
    if (isAuthed) fetchNotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthed, user?.id]);

  return (
    <div style={styles.page}>
      <div style={styles.bg} />

      <header style={styles.header}>
        <div>
          <div style={styles.h1}>Diary</div>
          <div style={styles.sub}>{headerSubtitle}</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {isAuthed ? (
            <button style={styles.secondaryBtn} onClick={logout}>
              Выйти
            </button>
          ) : (
            <span style={styles.badge}>FastAPI + SQLite</span>
          )}
        </div>
      </header>

      {!isAuthed ? (
        <div style={styles.card}>
          <div style={styles.cardTitle}>Регистрация</div>
          <div style={styles.form}>
            <label style={styles.label}>
              Email
              <input
                style={styles.input}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label style={styles.label}>
              Пароль
              <input
                style={styles.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                type="password"
              />
            </label>

            <button style={styles.primaryBtn} onClick={register} disabled={loading}>
              {loading ? "…" : "Создать пользователя"}
            </button>

            <div style={styles.hint}>
              Совет: после регистрации я сохраню <code>user_id</code> в браузере, чтобы ты сразу видел заметки.
            </div>
          </div>
        </div>
      ) : (
        <main style={styles.grid}>
          <section style={styles.panel}>
            <div style={styles.panelHead}>
              <div style={styles.panelTitle}>Заметки</div>
              <div style={{ display: "flex", gap: 10 }}>
                <button style={styles.secondaryBtn} onClick={fetchNotes} disabled={loading}>
                  Обновить
                </button>
                <button style={styles.primaryBtn} onClick={openCreate}>
                  + Новая
                </button>
              </div>
            </div>

            {loading && notes.length === 0 ? (
              <div style={styles.empty}>Загружаю…</div>
            ) : notes.length === 0 ? (
              <div style={styles.empty}>Пока нет заметок. Создай первую ✍️</div>
            ) : (
              <div style={styles.list}>
                {notes.map((n) => (
                  <button
                    key={n.id}
                    style={{
                      ...styles.item,
                      ...(selected?.id === n.id ? styles.itemActive : null),
                    }}
                    onClick={() => openNote(n.id)}
                  >
                    <div style={styles.itemTitle}>{n.title}</div>
                    <div style={styles.itemMeta}>
                      <span>id: {n.id}</span>
                      {n.created_at ? <span>· {formatDt(n.created_at)}</span> : null}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section style={styles.panel}>
            <div style={styles.panelHead}>
              <div style={styles.panelTitle}>Просмотр</div>
              <div style={{ display: "flex", gap: 10 }}>
                {selected ? (
                  <>
                    <button style={styles.secondaryBtn} onClick={() => openEdit(selected)}>
                      Редактировать
                    </button>
                    <button style={styles.dangerBtn} onClick={() => deleteNote(selected.id)}>
                      Удалить
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {!selected ? (
              <div style={styles.empty}>Выбери заметку слева или создай новую.</div>
            ) : (
              <div style={styles.noteCard}>
                <div style={styles.noteTitle}>{selected.title}</div>
                <div style={styles.noteMeta}>
                  <span>ID: {selected.id}</span>
                  {selected.created_at ? <span>· {formatDt(selected.created_at)}</span> : null}
                  {selected.user_id ? <span>· user_id: {selected.user_id}</span> : null}
                </div>

                <div style={styles.noteBody}>
                  {selected.description?.trim() ? selected.description : <span style={{ opacity: 0.6 }}>Без описания</span>}
                </div>
              </div>
            )}
          </section>
        </main>
      )}

      <Modal
        open={editorOpen}
        title={editId == null ? "Новая заметка" : `Редактировать заметку #${editId}`}
        onClose={() => setEditorOpen(false)}
      >
        <div style={{ display: "grid", gap: 12 }}>
          <label style={styles.label}>
            Title
            <input style={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название" />
          </label>
          <label style={styles.label}>
            Description
            <textarea
              style={{ ...styles.input, minHeight: 140, resize: "vertical", paddingTop: 10 }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Текст заметки…"
            />
          </label>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button style={styles.secondaryBtn} onClick={() => setEditorOpen(false)} disabled={loading}>
              Отмена
            </button>
            <button style={styles.primaryBtn} onClick={saveNote} disabled={loading}>
              {loading ? "…" : "Сохранить"}
            </button>
          </div>
        </div>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function extractErr(e) {
  // axios error shape
  const data = e?.response?.data;
  if (!data) return null;
  if (typeof data === "string") return data;
  if (typeof data?.detail === "string") return data.detail;
  return null;
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: 18,
    color: "#0b1220",
    position: "relative",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji","Segoe UI Emoji"',
  },
  bg: {
    position: "fixed",
    inset: 0,
    background:
      "radial-gradient(1200px 600px at 20% 10%, rgba(99,102,241,.20), transparent 55%), radial-gradient(1000px 600px at 80% 0%, rgba(34,197,94,.18), transparent 60%), radial-gradient(900px 600px at 70% 90%, rgba(236,72,153,.14), transparent 60%), linear-gradient(180deg, #f7f8fb, #eef2ff)",
    zIndex: -1,
  },
  header: {
    maxWidth: 1100,
    margin: "0 auto",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    padding: "8px 6px 18px",
  },
  h1: { fontSize: 28, fontWeight: 900, letterSpacing: -0.4 },
  sub: { marginTop: 6, opacity: 0.7 },
  badge: {
    fontSize: 12,
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(15,23,42,.06)",
    border: "1px solid rgba(15,23,42,.08)",
  },

  card: {
    maxWidth: 520,
    margin: "0 auto",
    borderRadius: 20,
    padding: 18,
    background: "rgba(255,255,255,.75)",
    border: "1px solid rgba(15,23,42,.08)",
    boxShadow: "0 16px 40px rgba(2,6,23,.08)",
  },
  cardTitle: { fontSize: 16, fontWeight: 900, marginBottom: 12 },
  form: { display: "grid", gap: 12 },

  grid: {
    maxWidth: 1100,
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "1fr 1.2fr",
    gap: 14,
    alignItems: "start",
  },
  panel: {
    borderRadius: 20,
    padding: 14,
    background: "rgba(255,255,255,.75)",
    border: "1px solid rgba(15,23,42,.08)",
    boxShadow: "0 16px 40px rgba(2,6,23,.08)",
    minHeight: 520,
  },
  panelHead: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  panelTitle: { fontSize: 16, fontWeight: 900 },

  list: { display: "grid", gap: 10 },
  item: {
    width: "100%",
    textAlign: "left",
    borderRadius: 16,
    padding: "12px 12px",
    background: "rgba(2,6,23,.03)",
    border: "1px solid rgba(2,6,23,.07)",
    cursor: "pointer",
    transition: "transform .04s ease",
  },
  itemActive: {
    background: "rgba(99,102,241,.09)",
    border: "1px solid rgba(99,102,241,.25)",
  },
  itemTitle: { fontWeight: 900, marginBottom: 6 },
  itemMeta: { fontSize: 12, opacity: 0.7, display: "flex", gap: 8, flexWrap: "wrap" },

  empty: {
    padding: 18,
    borderRadius: 16,
    background: "rgba(2,6,23,.03)",
    border: "1px dashed rgba(2,6,23,.15)",
    opacity: 0.8,
  },

  noteCard: {
    borderRadius: 18,
    padding: 16,
    background: "rgba(2,6,23,.03)",
    border: "1px solid rgba(2,6,23,.08)",
  },
  noteTitle: { fontSize: 18, fontWeight: 950, letterSpacing: -0.2 },
  noteMeta: { fontSize: 12, opacity: 0.7, marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" },
  noteBody: { marginTop: 14, lineHeight: 1.55, whiteSpace: "pre-wrap" },

  label: { display: "grid", gap: 6, fontSize: 12, fontWeight: 800, opacity: 0.85 },
  input: {
    borderRadius: 14,
    border: "1px solid rgba(15,23,42,.14)",
    padding: "10px 12px",
    fontSize: 14,
    outline: "none",
    background: "rgba(255,255,255,.92)",
  },

  primaryBtn: {
    border: "none",
    borderRadius: 14,
    padding: "10px 12px",
    fontWeight: 900,
    cursor: "pointer",
    background: "linear-gradient(135deg, rgba(99,102,241,.95), rgba(34,197,94,.85))",
    color: "white",
    boxShadow: "0 10px 30px rgba(99,102,241,.18)",
  },
  secondaryBtn: {
    borderRadius: 14,
    padding: "10px 12px",
    fontWeight: 900,
    cursor: "pointer",
    background: "rgba(15,23,42,.06)",
    border: "1px solid rgba(15,23,42,.12)",
  },
  dangerBtn: {
    borderRadius: 14,
    padding: "10px 12px",
    fontWeight: 900,
    cursor: "pointer",
    background: "rgba(239,68,68,.10)",
    border: "1px solid rgba(239,68,68,.25)",
    color: "#991b1b",
  },
  hint: { fontSize: 12, opacity: 0.75, marginTop: 6 },
};