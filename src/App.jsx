import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  ReceiptText,
  Package,
  SlidersHorizontal,
  Lightbulb,
  Calculator,
  BookOpen,
  Download,
  Upload,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { sampleData, validateBackup, today } from "./lib/calculations.js";
import { loadData, saveData, clearData } from "./lib/storage.js";
import { slug } from "./lib/format.js";
import Home from "./pages/Home.jsx";
import Moves from "./pages/Moves.jsx";
import Products from "./pages/Products.jsx";
import Simulator from "./pages/Simulator.jsx";
import Diagnosis from "./pages/Diagnosis.jsx";
import Tax from "./pages/Tax.jsx";
import Guide from "./pages/Guide.jsx";

const NAV = [
  { id: "home", label: "Resumen", icon: LayoutDashboard, Page: Home },
  { id: "moves", label: "Movimientos", icon: ReceiptText, Page: Moves },
  { id: "products", label: "Productos y costos", icon: Package, Page: Products },
  { id: "sim", label: "Simulador", icon: SlidersHorizontal, Page: Simulator },
  { id: "diag", label: "Diagnóstico", icon: Lightbulb, Page: Diagnosis },
  { id: "tax", label: "IVA", icon: Calculator, Page: Tax },
  { id: "guide", label: "Guía", icon: BookOpen, Page: Guide },
];

export default function App() {
  const [page, setPage] = useState(() => (NAV.some((n) => `#${n.id}` === location.hash) ? location.hash.slice(1) : "home"));
  const [d, setD] = useState(loadData);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saved, setSaved] = useState(true);
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);
  const mainRef = useRef(null);

  // Autoguardado: cualquier cambio se guarda en este navegador.
  useEffect(() => {
    setSaved(saveData(d));
  }, [d]);

  useEffect(() => {
    if (location.hash.slice(1) !== page) history.replaceState(null, "", `#${page}`);
    mainRef.current?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  }, [page]);

  // Permite enlazar secciones (#sim, #diag…) y usar atrás/adelante del navegador.
  useEffect(() => {
    const onHash = () => {
      const id = location.hash.slice(1);
      if (NAV.some((n) => n.id === id)) {
        setPage(id);
        setMenuOpen(false);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (patch) => setD((v) => ({ ...v, ...(typeof patch === "function" ? patch(v) : patch) }));
  const notify = (text, tone = "ok") => setToast({ text, tone });
  const go = (id) => {
    setPage(id);
    setMenuOpen(false);
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `respaldo-${slug(d.business)}-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Respaldo descargado. Guárdalo en un lugar seguro.");
  };

  const importData = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = validateBackup(JSON.parse(String(reader.result)));
        if (!confirm("El respaldo reemplazará los datos que tienes ahora. ¿Continuar?")) return;
        setD(data);
        notify("Respaldo cargado correctamente.");
      } catch (err) {
        notify(err instanceof SyntaxError ? "El archivo no es un respaldo válido (JSON dañado)." : err.message, "error");
      }
    };
    reader.onerror = () => notify("No se pudo leer el archivo.", "error");
    reader.readAsText(file);
  };

  const reset = () => {
    if (!confirm("Se borrarán tus datos y se cargarán los de ejemplo. Exporta un respaldo antes si lo necesitas. ¿Continuar?")) return;
    clearData();
    setD(sampleData());
    notify("Se restablecieron los datos de ejemplo.");
  };

  const current = NAV.find((n) => n.id === page) ?? NAV[0];
  const Page = current.Page;

  return (
    <div className="app">
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <aside className={menuOpen ? "open" : ""} aria-label="Menú principal">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            $
          </span>
          <strong>
            Decisiones
            <br />
            Financieras
            <small>Finanzas para emprendedores</small>
          </strong>
          <button className="icon-btn close" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú">
            <X size={22} />
          </button>
        </div>
        <div className="biz">
          <span>{d.business}</span>
          <small>Decide con tus números</small>
        </div>
        <nav>
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={page === id ? "active" : ""} aria-current={page === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon size={19} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <small className="sidefoot">Versión 1.3 · Tus datos se quedan en este navegador</small>
      </aside>
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      <main ref={mainRef}>
        <header>
          <button className="icon-btn hamb" onClick={() => setMenuOpen(true)} aria-label="Abrir menú">
            <Menu size={24} />
          </button>
          <span className="crumb">
            <span className="crumb-biz">{d.business} / </span>
            <b>{current.label}</b>
          </span>
          <div className="actions">
            <span className={`save-state ${saved ? "ok" : "bad"}`} title={saved ? "Los cambios se guardan solos en este navegador" : "Este navegador no permite guardar. Exporta un respaldo."}>
              {saved ? <CheckCircle2 size={16} aria-hidden="true" /> : <AlertTriangle size={16} aria-hidden="true" />}
              <span className="label">{saved ? "Guardado" : "Sin guardar"}</span>
            </span>
            <button className="btn" onClick={() => fileRef.current?.click()} aria-label="Importar respaldo">
              <Upload size={16} aria-hidden="true" />
              <span className="label">Importar</span>
            </button>
            <input ref={fileRef} hidden type="file" accept="application/json,.json" onChange={importData} data-testid="import" />
            <button className="btn" onClick={exportData} aria-label="Exportar respaldo">
              <Download size={16} aria-hidden="true" />
              <span className="label">Exportar</span>
            </button>
          </div>
        </header>

        <div className="content" id="contenido">
          <Page d={d} update={update} go={go} notify={notify} reset={reset} />
          <footer>
            Decisiones Financieras · Finanzas para emprendedores · Versión 1.3
            <br />© 2026 Jorge Luis Hernández Ulloa. Todos los derechos reservados. Herramienta de apoyo: verifica tus datos antes de decidir.
          </footer>
        </div>
      </main>

      {toast && (
        <div className={`toast ${toast.tone}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
