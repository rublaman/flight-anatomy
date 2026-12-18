import { nodo } from "./formato";
import { resaltarSql } from "./resaltado-sql";
import "./editor-sql.css";

// Deshabilitar el botón durante la consulta puede mandar el foco al documento.
// Al terminar, respetamos a quien haya seguido navegando mientras tanto.
export function alTerminarConsulta(boton: HTMLButtonElement, sql: HTMLTextAreaElement) {
  const desdeBoton = document.activeElement === boton;
  return (salida: HTMLElement) => {
    if (desdeBoton && document.activeElement === document.body) boton.focus({ preventScroll: true });
    if (document.activeElement !== boton && document.activeElement !== sql) return;
    const fin = salida.getBoundingClientRect().bottom;
    const cabecera = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
    const margen = boton.getBoundingClientRect().top - cabecera - 12;
    if (fin > innerHeight && margen > 0) window.scrollBy(0, Math.min(fin - innerHeight + 16, margen));
  };
}

export function montarEditorSql(sql: HTMLTextAreaElement, ejecutar: HTMLButtonElement) {
  // El textarea mantiene la edición nativa, el cursor y la selección.
  const editor = nodo("div", "", "edicion-sql");
  const color = nodo("pre");
  color.setAttribute("aria-hidden", "true");
  sql.before(editor);
  editor.append(color, sql);

  function alinearCodigo() {
    color.style.width = sql.clientWidth + "px";
    color.style.height = sql.clientHeight + "px";
    color.scrollTop = sql.scrollTop;
    color.scrollLeft = sql.scrollLeft;
  }
  function pintarCodigo() {
    resaltarSql(color, sql.value);
    alinearCodigo();
  }
  new ResizeObserver(alinearCodigo).observe(sql);
  sql.addEventListener("scroll", alinearCodigo);
  sql.addEventListener("input", pintarCodigo);
  pintarCodigo();

  ejecutar.setAttribute("aria-keyshortcuts", "Control+Enter Meta+Enter");
  const atajo = nodo("span", "", "atajo-sql");
  atajo.append(nodo("kbd", "Ctrl"), " o ", nodo("kbd", "⌘"), " + ", nodo("kbd", "Enter"));
  ejecutar.after(atajo);
  sql.addEventListener("keydown", evento => {
    if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey) && !evento.isComposing) {
      evento.preventDefault();
      if (!evento.repeat) ejecutar.click();
    }
  });
  return pintarCodigo;
}
