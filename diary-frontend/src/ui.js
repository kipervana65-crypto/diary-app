export function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function formatDt(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}