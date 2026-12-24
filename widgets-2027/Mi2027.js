// Mi 2027 · widgets para iPhone con la app Scriptable
// Parámetro del widget: libros | pelis | series | recuerdos | todo

// ───────── Lo que puedes cambiar ─────────
const ANIO = 2027;
const CONTADORES = {
  libros: { emoji: "📚", nombre: "Libros", uno: "libro", objetivo: 24, colores: ["#F58A07", "#D93A2B"] },
  pelis: { emoji: "🍿", nombre: "Pelis", uno: "peli", objetivo: 52, colores: ["#7B2FF7", "#3B5BDB"] },
  series: { emoji: "📺", nombre: "Series", uno: "serie", objetivo: 12, colores: ["#06906C", "#006D94"] },
};
const RECUERDOS = { emoji: "💖", nombre: "Recuerdos", colores: ["#F0427F", "#9D1C9A"] };
const TIPOS = [
  ["🎤", "Concierto"], ["🎭", "Teatro"], ["🖼️", "Exposición"], ["🍝", "Restaurante"],
  ["✈️", "Viaje"], ["🎉", "Fiesta"], ["💖", "Otro momento"],
];
// ─────────────────────────────────────────

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
  "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];
const BLANCO = new Color("#FFFFFF");
const SUAVE = new Color("#FFFFFF", 0.85);

// ───────── Fechas (texto AAAA-MM-DD, siempre en hora local) ─────────
const dos = (n) => String(n).padStart(2, "0");
const aTexto = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const fechaDe = (mes, dia) => `${ANIO}-${dos(mes + 1)}-${dos(dia)}`;
const aFecha = (t) => { const [a, m, d] = t.split("-").map(Number); return new Date(a, m - 1, d, 12); };
const bonita = (t) => { const d = aFecha(t); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3).toLowerCase()}`; };
const HOY = aTexto(new Date());
// Fuera del año, se usa el primer o el último día del año.
const HOY_EN_ANIO = HOY < `${ANIO}-01-01` ? `${ANIO}-01-01` : HOY > `${ANIO}-12-31` ? `${ANIO}-12-31` : HOY;
const MES_ACTUAL = aFecha(HOY_EN_ANIO).getMonth();
const diasParaEmpezar = () => Math.round((aFecha(`${ANIO}-01-01`) - aFecha(HOY)) / 86400000);

// ───────── Datos ─────────
const local = FileManager.local();
const fm = local.isFileStoredIniCloud(module.filename) ? FileManager.iCloud() : local;
const CARPETA = fm.joinPath(fm.documentsDirectory(), "Mi2027");
const ARCHIVO = fm.joinPath(CARPETA, "datos.json");
if (!fm.fileExists(CARPETA)) fm.createDirectory(CARPETA, true);

async function bajar(ruta) {
  if (fm !== local && !fm.isFileDownloaded(ruta)) await fm.downloadFileFromiCloud(ruta);
}
async function cargar() {
  const vacio = { objetivos: {}, libros: [], pelis: [], series: [], recuerdos: [] };
  if (!fm.fileExists(ARCHIVO)) return vacio;
  await bajar(ARCHIVO);
  // Si el archivo estuviera dañado, falla aquí en vez de machacar lo guardado.
  return Object.assign(vacio, JSON.parse(fm.readString(ARCHIVO)));
}
const guardar = () => fm.writeString(ARCHIVO, JSON.stringify(datos, null, 2));
const datos = await cargar();

// Entradas del año, de la más reciente a la más antigua.
const lista = (tipo) => datos[tipo]
  .filter((x) => x.fecha.startsWith(`${ANIO}-`))
  .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
const objetivo = (tipo) => datos.objetivos[tipo] || CONTADORES[tipo].objetivo;
const estrellas = (n) => (n ? "★".repeat(n) + "☆".repeat(5 - n) : "");
const recuerdosDe = (fecha) => lista("recuerdos").filter((r) => r.fecha === fecha);

// ───────── Fotos ─────────
const rutaFoto = (id, mini) => fm.joinPath(CARPETA, `${id}${mini ? "-mini" : ""}.jpg`);
function redimensionar(img, ancho, alto) { // rellena el hueco recortando lo que sobra
  const escala = Math.max(ancho / img.size.width, alto / img.size.height);
  const w = img.size.width * escala, h = img.size.height * escala;
  const ctx = new DrawContext();
  ctx.size = new Size(ancho, alto);
  ctx.respectScreenScale = false;
  ctx.drawImageInRect(img, new Rect((ancho - w) / 2, (alto - h) / 2, w, h));
  return ctx.getImage();
}
function guardarFoto(id, img) {
  const e = Math.min(1, 1400 / Math.max(img.size.width, img.size.height));
  const grande = redimensionar(img, Math.round(img.size.width * e), Math.round(img.size.height * e));
  fm.write(rutaFoto(id, false), Data.fromJPEG(grande));
  fm.write(rutaFoto(id, true), Data.fromJPEG(redimensionar(img, 130, 130)));
}
async function leerFoto(id, mini) {
  try {
    const ruta = rutaFoto(id, mini);
    if (!fm.fileExists(ruta)) return null;
    await bajar(ruta);
    return fm.readImage(ruta);
  } catch (e) { return null; }
}
function borrarFoto(id) {
  for (const mini of [true, false]) if (fm.fileExists(rutaFoto(id, mini))) fm.remove(rutaFoto(id, mini));
}

// ───────── Widgets ─────────
function enlace(tipo) {
  const base = URLScheme.forRunningScript();
  return `${base}${base.includes("?") ? "&" : "?"}tipo=${tipo}`;
}
function degradado(colores) {
  const g = new LinearGradient();
  g.colors = colores.map((c) => new Color(c));
  g.locations = [0, 1];
  g.startPoint = new Point(0, 0);
  g.endPoint = new Point(1, 1);
  return g;
}
function texto(donde, t, fuente, color = BLANCO, lineas = 1) {
  const x = donde.addText(t);
  x.font = fuente;
  x.textColor = color;
  x.lineLimit = lineas;
  return x;
}
function barra(parte, ancho, alto) {
  const ctx = new DrawContext();
  ctx.size = new Size(ancho, alto);
  ctx.opaque = false;
  const pintar = (w, color) => {
    const p = new Path();
    p.addRoundedRect(new Rect(0, 0, w, alto), alto / 2, alto / 2);
    ctx.addPath(p);
    ctx.setFillColor(color);
    ctx.fillPath();
  };
  pintar(ancho, new Color("#FFFFFF", 0.3));
  if (parte > 0) pintar(Math.max(alto, ancho * Math.min(1, parte)), BLANCO);
  return ctx.getImage();
}
function fraseVacia(tipo) {
  const d = diasParaEmpezar();
  if (d > 0) return d === 1 ? "¡Empieza mañana!" : `Empieza en ${d} días`;
  return tipo === "recuerdos" ? "Toca para guardar un recuerdo" : "Toca para añadir";
}

function widgetContador(w, tipo, familia) {
  const c = CONTADORES[tipo], cosas = lista(tipo), meta = objetivo(tipo);
  const pequeno = familia === "small", grande = familia === "large" || familia === "extraLarge";

  const cab = w.addStack();
  cab.centerAlignContent();
  texto(cab, c.emoji, Font.systemFont(20));
  cab.addSpacer(6);
  texto(cab, c.nombre, Font.boldRoundedSystemFont(15));
  cab.addSpacer();
  if (!pequeno) texto(cab, String(ANIO), Font.mediumRoundedSystemFont(13), SUAVE);
  w.addSpacer();

  const cuerpo = w.addStack();
  if (grande) cuerpo.layoutVertically(); else cuerpo.bottomAlignContent();
  const cifra = cuerpo.addStack();
  cifra.bottomAlignContent();
  texto(cifra, String(cosas.length), Font.heavyRoundedSystemFont(46)).minimumScaleFactor = 0.6;
  cifra.addSpacer(4);
  texto(cifra, `/ ${meta}`, Font.semiboldRoundedSystemFont(16), SUAVE);

  if (!pequeno) {
    cuerpo.addSpacer(grande ? 10 : 18);
    const col = cuerpo.addStack();
    col.layoutVertically();
    if (!cosas.length) texto(col, fraseVacia(tipo), Font.mediumRoundedSystemFont(13), SUAVE);
    for (const x of cosas.slice(0, grande ? 7 : 3)) {
      const fila = col.addStack();
      texto(fila, x.titulo, Font.semiboldRoundedSystemFont(13));
      fila.addSpacer(6);
      if (x.nota) texto(fila, "★" + x.nota, Font.semiboldRoundedSystemFont(12), SUAVE);
      col.addSpacer(4);
    }
  }
  w.addSpacer(8);
  w.addImage(barra(cosas.length / meta, pequeno ? 480 : 1200, pequeno ? 24 : 28));
  if (pequeno) {
    w.addSpacer(6);
    texto(w, cosas.length ? cosas[0].titulo : fraseVacia(tipo), Font.mediumRoundedSystemFont(11), SUAVE);
  }
}

async function calendario(donde, mes, lado, hueco, conFotos) {
  const deLunes = (new Date(ANIO, mes, 1).getDay() + 6) % 7;
  const total = new Date(ANIO, mes + 1, 0).getDate();
  const cab = donde.addStack();
  cab.spacing = hueco;
  for (const d of DIAS) {
    const s = cab.addStack();
    s.size = new Size(lado, conFotos ? 14 : 11);
    s.centerAlignContent();
    texto(s, d, Font.boldRoundedSystemFont(conFotos ? 11 : 8), SUAVE);
  }
  for (let ini = 1 - deLunes; ini <= total; ini += 7) {
    donde.addSpacer(hueco);
    const fila = donde.addStack();
    fila.spacing = hueco;
    for (let dia = ini; dia < ini + 7; dia++) {
      const s = fila.addStack();
      s.size = new Size(lado, lado);
      s.centerAlignContent();
      if (dia < 1 || dia > total) { s.addSpacer(); continue; }
      s.cornerRadius = conFotos ? 9 : 4;
      const fecha = fechaDe(mes, dia), rs = recuerdosDe(fecha), esHoy = fecha === HOY;
      const conFoto = rs.find((r) => r.foto);
      const foto = conFotos && conFoto ? await leerFoto(conFoto.id, true) : null;
      if (foto) {
        s.backgroundImage = foto;
        s.addSpacer();
      } else if (rs.length) {
        s.backgroundColor = new Color("#FFFFFF", 0.3);
        texto(s, rs[0].emoji, Font.systemFont(lado * 0.6)).minimumScaleFactor = 0.5;
      } else {
        if (esHoy) s.backgroundColor = BLANCO;
        else if (conFotos) s.backgroundColor = new Color("#FFFFFF", 0.12);
        texto(s, String(dia), Font.semiboldRoundedSystemFont(conFotos ? 14 : 9),
          esHoy ? new Color(RECUERDOS.colores[1]) : BLANCO).minimumScaleFactor = 0.6;
      }
      if (esHoy) { s.borderColor = BLANCO; s.borderWidth = conFotos ? 2 : 1; }
    }
  }
}

async function widgetRecuerdos(w, familia) {
  const grande = familia === "large" || familia === "extraLarge";
  const pantalla = Device.screenSize();
  const amplio = Math.min(pantalla.width, pantalla.height) >= 390;
  const delMes = lista("recuerdos").filter((r) => aFecha(r.fecha).getMonth() === MES_ACTUAL);
  const titulo = (donde) => texto(donde, `${RECUERDOS.emoji} ${MESES[MES_ACTUAL]}`,
    Font.boldRoundedSystemFont(grande ? 18 : 12));

  if (familia !== "medium") {
    const cab = w.addStack();
    cab.centerAlignContent();
    titulo(cab);
    cab.addSpacer();
    if (grande) texto(cab, `${lista("recuerdos").length} en ${ANIO}`, Font.mediumRoundedSystemFont(13), SUAVE);
    w.addSpacer(grande ? 6 : 2);
    const centro = w.addStack();
    centro.addSpacer();
    const cal = centro.addStack();
    cal.layoutVertically();
    centro.addSpacer();
    await calendario(cal, MES_ACTUAL, grande ? (amplio ? 40 : 35) : (amplio ? 17 : 14), grande ? 4 : 1, grande);
    return;
  }
  const fila = w.addStack();
  fila.centerAlignContent();
  const izq = fila.addStack();
  izq.layoutVertically();
  titulo(izq);
  izq.addSpacer(2);
  await calendario(izq, MES_ACTUAL, amplio ? 17 : 14, 1, false);
  fila.addSpacer(16);
  const der = fila.addStack();
  der.layoutVertically();
  if (!delMes.length) texto(der, fraseVacia("recuerdos"), Font.mediumRoundedSystemFont(13), SUAVE, 3);
  for (const r of delMes.slice(0, 3)) {
    texto(der, `${r.emoji} ${r.titulo}`, Font.semiboldRoundedSystemFont(13));
    texto(der, bonita(r.fecha), Font.mediumRoundedSystemFont(11), SUAVE);
    der.addSpacer(5);
  }
  fila.addSpacer();
}

function widgetTodo(w, familia) {
  const pequeno = familia === "small";
  const bloques = [...Object.keys(CONTADORES), "recuerdos"];
  if (!pequeno) {
    texto(w, `✨ Mi ${ANIO}`, Font.boldRoundedSystemFont(15));
    w.addSpacer(8);
  }
  const porFila = familia === "medium" ? 4 : 2;
  for (let i = 0; i < bloques.length; i += porFila) {
    if (i) w.addSpacer(8);
    const fila = w.addStack();
    fila.spacing = 8;
    for (const tipo of bloques.slice(i, i + porFila)) {
      const c = CONTADORES[tipo] || RECUERDOS;
      const s = fila.addStack();
      s.layoutVertically();
      s.backgroundGradient = degradado(c.colores);
      s.cornerRadius = 14;
      s.url = enlace(tipo);
      s.addSpacer();
      const centrado = (t, f, color) => {
        const l = s.addStack();
        l.addSpacer();
        texto(l, t, f, color).minimumScaleFactor = 0.6;
        l.addSpacer();
      };
      centrado(c.emoji, Font.systemFont(pequeno ? 16 : 22));
      centrado(String(lista(tipo).length), Font.heavyRoundedSystemFont(pequeno ? 20 : 26));
      if (!pequeno) centrado(c.nombre, Font.mediumRoundedSystemFont(11), SUAVE);
      s.addSpacer();
    }
  }
}

async function crearWidget(tipo, familia) {
  const w = new ListWidget();
  const margen = tipo === "recuerdos" && familia === "small" ? 10 : 14;
  w.setPadding(margen, margen, margen, margen);
  w.url = enlace(tipo);
  const c = CONTADORES[tipo] || (tipo === "recuerdos" ? RECUERDOS : { colores: ["#2B2D42", "#1B1B2F"] });
  w.backgroundGradient = degradado(c.colores);
  if (CONTADORES[tipo]) widgetContador(w, tipo, familia);
  else if (tipo === "recuerdos") await widgetRecuerdos(w, familia);
  else widgetTodo(w, familia);
  // Pide a iOS refrescar al cambiar de día.
  const manana = new Date();
  manana.setHours(24, 1, 0, 0);
  w.refreshAfterDate = manana;
  return w;
}

// ───────── Preguntas ─────────
async function elegir(titulo, opciones, cancelar = "Cancelar", mensaje = "") {
  const a = new Alert();
  a.title = titulo;
  if (mensaje) a.message = mensaje;
  for (const o of opciones) {
    if (o.startsWith("Borrar")) a.addDestructiveAction(o); else a.addAction(o);
  }
  a.addCancelAction(cancelar);
  return a.presentSheet(); // -1 si se cancela
}
async function escribir(titulo, campos, boton = "Seguir") { // campos: [[pista, valor], …]
  const a = new Alert();
  a.title = titulo;
  for (const [pista, valor] of campos) a.addTextField(pista, valor || "");
  a.addAction(boton);
  a.addCancelAction("Cancelar");
  if ((await a.presentAlert()) === -1) return null;
  return campos.map((_, i) => a.textFieldValue(i).trim());
}
async function pedirFecha(inicial) {
  const p = new DatePicker();
  p.initialDate = aFecha(inicial);
  p.minimumDate = aFecha(`${ANIO}-01-01`);
  p.maximumDate = aFecha(`${ANIO}-12-31`);
  try { return aTexto(await p.pickDate()); } catch (e) { return null; }
}
async function pedirNota() {
  const i = await elegir("¿Qué nota le pones?", [5, 4, 3, 2, 1].map(estrellas), "Sin nota");
  return i === -1 ? 0 : 5 - i;
}
async function pedirFoto(r) {
  let img;
  try { img = await Photos.fromLibrary(); } catch (e) { return; }
  if (!img) return;
  guardarFoto(r.id, img);
  r.foto = true;
}
async function borrar(tipo, x) {
  if ((await elegir(`¿Borrar «${x.titulo}»?`, ["Borrar"])) !== 0) return;
  datos[tipo] = datos[tipo].filter((y) => y.id !== x.id);
  guardar();
  if (x.foto) borrarFoto(x.id);
}

// ───────── Añadir y editar ─────────
async function anadir(tipo) {
  const r = await escribir(`${CONTADORES[tipo].emoji} Nuevo: ${CONTADORES[tipo].uno}`, [["Título"]]);
  if (!r || !r[0]) return;
  const nota = await pedirNota();
  let fecha = HOY_EN_ANIO;
  if ((await elegir("¿Cuándo?", [`${HOY === fecha ? "Hoy, " : ""}${bonita(fecha)}`, "Otra fecha"], "Usar esa fecha")) === 1) {
    fecha = (await pedirFecha(fecha)) || fecha;
  }
  datos[tipo].push({ id: Date.now(), titulo: r[0], nota, fecha });
  guardar();
}
async function editar(tipo, x) {
  const i = await elegir(x.titulo, ["Cambiar título", "Cambiar nota", "Cambiar fecha", "Borrar"], "Cerrar",
    `${bonita(x.fecha)} ${estrellas(x.nota)}`);
  if (i === 0) {
    const r = await escribir("Título", [["Título", x.titulo]], "Guardar");
    if (r && r[0]) x.titulo = r[0];
  } else if (i === 1) x.nota = await pedirNota();
  else if (i === 2) x.fecha = (await pedirFecha(x.fecha)) || x.fecha;
  else if (i === 3) return borrar(tipo, x);
  else return;
  guardar();
}
async function cambiarObjetivo(tipo) {
  const a = await escribir(`Objetivo de ${CONTADORES[tipo].nombre.toLowerCase()}`, [["Número", String(objetivo(tipo))]], "Guardar");
  const n = a ? parseInt(a[0], 10) : 0;
  if (n > 0) { datos.objetivos[tipo] = n; guardar(); }
}
async function anadirRecuerdo(fecha) {
  const t = await elegir(`Recuerdo del ${bonita(fecha)}`, TIPOS.map((x) => x.join(" ")));
  if (t === -1) return;
  const r = await escribir(TIPOS[t].join(" "), [["¿Qué hiciste?"], ["Con quién, dónde, cómo fue…"]]);
  if (!r || !r[0]) return;
  const nuevo = { id: Date.now(), emoji: TIPOS[t][0], titulo: r[0], texto: r[1], fecha, foto: false };
  datos.recuerdos.push(nuevo);
  guardar(); // antes de la foto, para no perderlo si algo falla
  if ((await elegir("¿Le pones una foto?", ["Elegir foto"], "Sin foto")) === 0) {
    await pedirFoto(nuevo);
    guardar();
  }
}
async function verRecuerdo(r) {
  const ops = [r.foto ? "Ver foto" : null, r.foto ? "Cambiar foto" : "Poner foto", "Editar texto", "Cambiar fecha", "Borrar"].filter(Boolean);
  const op = ops[await elegir(`${r.emoji} ${r.titulo}`, ops, "Cerrar", [bonita(r.fecha), r.texto].filter(Boolean).join("\n"))];
  if (op === "Ver foto") {
    const f = await leerFoto(r.id, false);
    if (f) await QuickLook.present(f);
    return;
  }
  if (op === "Borrar") return borrar("recuerdos", r);
  if (op === "Editar texto") {
    const x = await escribir("Editar recuerdo", [["¿Qué hiciste?", r.titulo], ["Detalles", r.texto]], "Guardar");
    if (x && x[0]) [r.titulo, r.texto] = x;
  } else if (op === "Cambiar fecha") r.fecha = (await pedirFecha(r.fecha)) || r.fecha;
  else if (op) await pedirFoto(r);
  else return;
  guardar();
}

// ───────── Pantallas ─────────
function filaTexto(t, titulo, subtitulo, alTocar, color) {
  const f = new UITableRow();
  f.height = subtitulo ? 60 : 50;
  f.dismissOnSelect = false;
  const c = f.addText(titulo, subtitulo || undefined);
  c.titleFont = Font.semiboldRoundedSystemFont(17);
  c.subtitleFont = Font.systemFont(13);
  c.subtitleColor = Color.gray();
  if (color) { f.backgroundColor = new Color(color); c.titleColor = BLANCO; c.subtitleColor = SUAVE; }
  if (alTocar) f.onSelect = alTocar;
  t.addRow(f);
  return c;
}
async function mostrar(pintar) { // pintar(tabla, y) rellena la tabla; y(accion) la ejecuta y repinta
  const t = new UITable();
  t.showSeparators = true;
  const repintar = async () => { t.removeAllRows(); await pintar(t, y); t.reload(); };
  const y = (accion) => async () => { await accion(); await repintar(); };
  await pintar(t, y);
  await t.present(true);
}

const pantallaContador = (tipo) => mostrar((t, y) => {
  const c = CONTADORES[tipo], cosas = lista(tipo), meta = objetivo(tipo);
  filaTexto(t, `${c.emoji} ${c.nombre}: ${cosas.length} de ${meta}`, "Toca aquí para cambiar el objetivo",
    y(() => cambiarObjetivo(tipo)), c.colores[1]);
  filaTexto(t, `➕ Añadir ${c.uno}`, "", y(() => anadir(tipo)));
  for (const x of cosas) {
    filaTexto(t, x.titulo, [bonita(x.fecha), estrellas(x.nota)].filter(Boolean).join("  ·  "), y(() => editar(tipo, x)));
  }
});

function pantallaRecuerdos() {
  let mes = MES_ACTUAL;
  const tocarDia = async (fecha) => {
    const rs = recuerdosDe(fecha);
    if (!rs.length) return anadirRecuerdo(fecha);
    const i = await elegir(bonita(fecha), [...rs.map((r) => `${r.emoji} ${r.titulo}`), "➕ Añadir otro"]);
    if (i === rs.length) await anadirRecuerdo(fecha);
    else if (i >= 0) await verRecuerdo(rs[i]);
  };
  return mostrar(async (t, y) => {
    const boton = (fila, titulo, accion) => {
      const b = fila.addButton(titulo);
      b.centerAligned();
      b.dismissOnTap = false;
      b.onTap = accion;
      return b;
    };
    const nav = new UITableRow();
    nav.height = 54;
    boton(nav, "◀︎", y(() => { mes = (mes + 11) % 12; })).widthWeight = 20;
    const m = nav.addText(`${MESES[mes]} ${ANIO}`);
    m.centerAligned();
    m.titleFont = Font.boldRoundedSystemFont(20);
    m.widthWeight = 60;
    boton(nav, "▶︎", y(() => { mes = (mes + 1) % 12; })).widthWeight = 20;
    t.addRow(nav);

    const cab = new UITableRow();
    cab.height = 26;
    for (const d of DIAS) {
      const c = cab.addText(d);
      c.centerAligned();
      c.titleFont = Font.boldRoundedSystemFont(13);
      c.titleColor = Color.gray();
    }
    t.addRow(cab);

    const deLunes = (new Date(ANIO, mes, 1).getDay() + 6) % 7;
    const total = new Date(ANIO, mes + 1, 0).getDate();
    for (let ini = 1 - deLunes; ini <= total; ini += 7) {
      const f = new UITableRow();
      f.height = 48;
      for (let dia = ini; dia < ini + 7; dia++) {
        if (dia < 1 || dia > total) { f.addText(""); continue; }
        const fecha = fechaDe(mes, dia), rs = recuerdosDe(fecha);
        boton(f, rs.length ? rs[0].emoji : String(dia), y(() => tocarDia(fecha)));
      }
      t.addRow(f);
    }
    const delMes = lista("recuerdos").filter((r) => aFecha(r.fecha).getMonth() === mes);
    filaTexto(t, delMes.length ? "Recuerdos del mes" : "Toca un día para guardar un recuerdo", "", null, RECUERDOS.colores[1]);
    for (const r of delMes) {
      const f = new UITableRow();
      f.height = 70;
      f.dismissOnSelect = false;
      f.onSelect = y(() => verRecuerdo(r));
      const foto = r.foto ? await leerFoto(r.id, true) : null;
      const izq = foto ? f.addImage(foto) : f.addText(r.emoji);
      izq.widthWeight = 18;
      const c = f.addText(r.titulo, [bonita(r.fecha), r.texto].filter(Boolean).join("  ·  "));
      c.widthWeight = 82;
      c.titleFont = Font.semiboldRoundedSystemFont(17);
      c.subtitleColor = Color.gray();
      t.addRow(f);
    }
  });
}

const abrir = (tipo) => (tipo === "recuerdos" ? pantallaRecuerdos() : pantallaContador(tipo));
const pantallaInicio = () => mostrar((t, y) => {
  filaTexto(t, `✨ Mi ${ANIO}`, diasParaEmpezar() > 0 ? fraseVacia("libros") : "", null, "#2B2D42");
  for (const [tipo, c] of [...Object.entries(CONTADORES), ["recuerdos", RECUERDOS]]) {
    const n = lista(tipo).length;
    filaTexto(t, `${c.emoji} ${c.nombre}`, tipo === "recuerdos" ? `${n} guardados` : `${n} de ${objetivo(tipo)}`,
      y(() => abrir(tipo)), c.colores[1]);
  }
});

// ───────── Arranque ─────────
function leerTipo(p) {
  const t = String(p || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/^(libro|lectura)/.test(t)) return "libros";
  if (/^(peli|cine)/.test(t)) return "pelis";
  if (/^serie/.test(t)) return "series";
  if (/^(recuerdo|calendario|plan)/.test(t)) return "recuerdos";
  return "todo";
}
const tipo = leerTipo(args.widgetParameter || (args.queryParameters || {}).tipo);
if (config.runsInWidget) Script.setWidget(await crearWidget(tipo, config.widgetFamily || "small"));
else if (tipo === "todo") await pantallaInicio();
else await abrir(tipo);
Script.complete();
