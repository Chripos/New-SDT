// Zahlen und Daten so, wie man sie in Deutschland liest.
const EURO = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const DATUM = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

export const euro = (n: number | null | undefined) => EURO.format(n || 0);
export const datum = (d: string | null | undefined) => (d ? DATUM.format(new Date(d + "T12:00:00")) : "");
