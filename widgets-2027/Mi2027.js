// Mi 2027 · widgets para iPhone con la app Scriptable
// Parámetro del widget: libros | pelis | series | recuerdos | todo

// ───────── Lo que puedes cambiar ─────────
const ANIO = 2027;
const CONTADORES = {
  libros: { emoji: "📚", nombre: "Libros", uno: "libro", objetivo: 24, color: "#7A5C3E" },
  pelis: { emoji: "🍿", nombre: "Pelis", uno: "peli", objetivo: 52, color: "#8C2F39" },
  series: { emoji: "📺", nombre: "Series", uno: "serie", objetivo: 12, color: "#2F5D62" },
};
const RECUERDOS = { emoji: "💖", nombre: "Recuerdos", color: "#B5615A" };
const PAPEL = "#F6F1E7"; // fondo de los widgets
const LOMOS = ["#8C2F39", "#2F5D62", "#C99A3B", "#3D405B", "#B5615A", "#6B7F5E", "#7A5C3E"]; // libros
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
const TINTA = new Color("#2B2A28");
const GRIS = new Color("#2B2A28", 0.62);
const TENUE = new Color("#2B2A28", 0.2);
const letra = (n) => new Font("Georgia", n);
const negrita = (n) => new Font("Georgia-Bold", n);
const cursiva = (n) => new Font("Georgia-Italic", n);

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

// ───────── Dibujos ─────────
// Lienzo en puntos; se pinta al triple de tamaño para que salga nítido.
function dibujar(ancho, alto, pintar) {
  const E = 3, ctx = new DrawContext();
  ctx.size = new Size(ancho * E, alto * E);
  ctx.opaque = false;
  ctx.respectScreenScale = false;
  const trazo = (p, relleno, borde, grosor = 1) => {
    if (relleno) { ctx.addPath(p); ctx.setFillColor(relleno); ctx.fillPath(); }
    if (borde) { ctx.addPath(p); ctx.setStrokeColor(borde); ctx.setLineWidth(grosor * E); ctx.strokePath(); }
  };
  pintar({
    caja(x, y, w, h, r, relleno, borde, grosor) {
      const p = new Path();
      p.addRoundedRect(new Rect(x * E, y * E, w * E, h * E), r * E, r * E);
      trazo(p, relleno, borde, grosor);
    },
    linea(x1, y1, x2, y2, color, grosor) {
      const p = new Path();
      p.move(new Point(x1 * E, y1 * E));
      p.addLine(new Point(x2 * E, y2 * E));
      trazo(p, null, color, grosor);
    },
    curva(x1, y1, x2, y2, cx, cy, color, grosor) {
      const p = new Path();
      p.move(new Point(x1 * E, y1 * E));
      p.addQuadCurve(new Point(x2 * E, y2 * E), new Point(cx * E, cy * E));
      trazo(p, null, color, grosor);
    },
  });
  return ctx.getImage();
}
// Reparte `total` piezas en el hueco; `forma` es el alto de cada pieza entre su ancho.
function rejilla(total, ancho, alto, forma) {
  const lado = Math.sqrt((ancho * alto) / (forma * total));
  const filas = Math.max(1, Math.min(total, Math.round(alto / (forma * lado))));
  const cols = Math.ceil(total / filas);
  return { filas: Math.ceil(total / cols), cols, w: ancho / cols };
}
const DIBUJOS = {
  // Una estantería: cada libro leído es un lomo; los que faltan, solo la silueta.
  libros: (ancho, alto, hechos, total) => dibujar(ancho, alto, (d) => {
    const { filas, cols, w } = rejilla(total, ancho, alto, 3.6), h = alto / filas;
    for (let f = 0; f < filas; f++) {
      const suelo = (f + 1) * h - 1.5;
      for (let c = 0; c < cols && f * cols + c < total; c++) {
        const i = f * cols + c;
        const lw = w * [0.84, 0.68, 0.9, 0.74, 0.8][i % 5];
        const lh = (h - 4) * [0.9, 0.76, 0.84, 0.97, 0.7, 0.88, 0.8][i % 7];
        const x = c * w + (w - lw) / 2, y = suelo - lh, r = Math.min(1.5, lw / 6);
        if (i >= hechos) { d.caja(x, y, lw, lh - 0.5, r, null, TENUE, 0.8); continue; }
        d.caja(x, y, lw, lh, r, new Color(LOMOS[i % LOMOS.length]));
        const banda = new Color(PAPEL, 0.75);
        d.linea(x, y + lh * 0.16, x + lw, y + lh * 0.16, banda, 0.9);
        if (i % 2) d.linea(x, y + lh * 0.24, x + lw, y + lh * 0.24, banda, 0.9);
        if (i % 3 === 0) d.linea(x, y + lh * 0.84, x + lw, y + lh * 0.84, banda, 0.9);
      }
      d.linea(0, suelo + 0.7, ancho, suelo + 0.7, TINTA, 1.4);
    }
  }),
  // Una sala de cine: cada peli vista ocupa una butaca.
  pelis: (ancho, alto, hechos, total) => dibujar(ancho, alto, (d) => {
    const arriba = total > 1 ? 13 : 0;
    if (arriba) d.curva(ancho * 0.1, 7, ancho * 0.9, 7, ancho / 2, 0, TINTA, 2);
    const { filas, cols, w } = rejilla(total, ancho, alto - arriba, 1);
    const h = (alto - arriba) / filas, s = Math.min(w, h) * 0.8;
    for (let i = 0; i < total; i++) {
      const f = Math.floor(i / cols), enFila = Math.min(cols, total - f * cols);
      const x = (ancho - enFila * w) / 2 + (i % cols) * w + (w - s) / 2;
      const y = arriba + f * h + (h - s) / 2;
      const color = i < hechos ? new Color(CONTADORES.pelis.color) : TENUE;
      d.caja(x + s * 0.14, y, s * 0.72, s * 0.56, s * 0.2, color);
      d.caja(x, y + s * 0.64, s, s * 0.34, s * 0.14, color);
    }
  }),
  // Una pared de teles: cada serie terminada enciende una.
  series: (ancho, alto, hechos, total) => dibujar(ancho, alto, (d) => {
    const { filas, cols, w } = rejilla(total, ancho, alto, 0.9), h = alto / filas;
    const s = Math.min(w * 0.84, h / 1.0);
    for (let i = 0; i < total; i++) {
      const f = Math.floor(i / cols), si = i < hechos;
      const x = (i % cols) * w + (w - s) / 2, y = f * h + (h - s * 0.9) / 2;
      const color = si ? new Color(CONTADORES.series.color) : TENUE, g = Math.max(0.9, s * 0.04);
      const cy = y + s * 0.22, ch = s * 0.6;
      d.linea(x + s * 0.5, cy, x + s * 0.3, y + s * 0.03, color, g);
      d.linea(x + s * 0.5, cy, x + s * 0.7, y + s * 0.03, color, g);
      d.linea(x + s * 0.24, cy + ch, x + s * 0.18, cy + ch + s * 0.07, color, g);
      d.linea(x + s * 0.76, cy + ch, x + s * 0.82, cy + ch + s * 0.07, color, g);
      d.caja(x + g / 2, cy, s - g, ch, s * 0.1, si ? color : null, si ? null : color, g);
      d.caja(x + s * 0.1, cy + s * 0.09, s * 0.58, ch - s * 0.18, s * 0.07,
        si ? new Color("#E9C46A") : null, si ? null : color, g);
      for (const b of [0.2, 0.36]) {
        d.caja(x + s * 0.78, cy + s * b - s * 0.04, s * 0.09, s * 0.09, s * 0.045, si ? new Color(PAPEL) : color);
      }
    }
  }),
  // Una polaroid.
  recuerdos: (ancho, alto) => dibujar(ancho, alto, (d) => {
    const h = alto * 0.94, w = h * 0.82, x = (ancho - w) / 2, y = alto * 0.03;
    d.caja(x, y, w, h, 2, new Color("#FFFFFF"), TINTA, 1.1);
    d.caja(x + w * 0.1, y + w * 0.1, w * 0.8, w * 0.8, 1, new Color(RECUERDOS.color));
    d.caja(x + w * 0.55, y + w * 0.22, w * 0.2, w * 0.2, w * 0.1, new Color("#E9C46A"));
    d.curva(x + w * 0.1, y + w * 0.82, x + w * 0.9, y + w * 0.76, x + w * 0.4, y + w * 0.4, new Color(PAPEL), 1.3);
  }),
};

// ───────── Widgets ─────────
function enlace(tipo) {
  const base = URLScheme.forRunningScript();
  return `${base}${base.includes("?") ? "&" : "?"}tipo=${tipo}`;
}
function texto(donde, t, fuente, color = TINTA, lineas = 1) {
  const x = donde.addText(t);
  x.font = fuente;
  x.textColor = color;
  x.lineLimit = lineas;
  return x;
}
function fraseVacia(tipo) {
  const d = diasParaEmpezar();
  if (d > 0) return d === 1 ? "¡Empieza mañana!" : `Empieza en ${d} días`;
  return tipo === "recuerdos" ? "Toca para guardar un recuerdo" : "Toca para añadir";
}

function widgetContador(w, tipo, familia) {
  const c = CONTADORES[tipo], cosas = lista(tipo), meta = objetivo(tipo);
  const total = Math.max(meta, cosas.length);
  const dibujo = (donde, ancho, alto) => donde.addImage(DIBUJOS[tipo](ancho, alto, cosas.length, total));
  const cifra = (donde, conNombre) => {
    const s = donde.addStack();
    s.bottomAlignContent();
    texto(s, String(cosas.length), negrita(30)).minimumScaleFactor = 0.6;
    s.addSpacer(4);
    texto(s, `de ${meta}`, letra(13), GRIS);
    if (conNombre) { s.addSpacer(); texto(s, c.nombre, cursiva(14)); }
  };
  const ultimas = (donde, cuantas) => {
    if (!cosas.length) texto(donde, fraseVacia(tipo), cursiva(12), GRIS, 2);
    cosas.slice(0, cuantas).forEach((x, i) => {
      if (i) donde.addSpacer(3);
      const fila = donde.addStack();
      texto(fila, x.titulo, letra(12));
      fila.addSpacer(5);
      if (x.nota) texto(fila, `${x.nota}★`, letra(11), GRIS);
    });
  };

  if (familia === "small") {
    dibujo(w, 130, 78);
    w.addSpacer();
    cifra(w, true);
  } else if (familia === "medium") {
    const fila = w.addStack();
    fila.centerAlignContent();
    dibujo(fila, 160, 112).imageSize = new Size(148, 103.6);
    fila.addSpacer(16);
    const col = fila.addStack();
    col.layoutVertically();
    texto(col, c.nombre, cursiva(14));
    cifra(col, false);
    col.addSpacer(5);
    ultimas(col, 3);
    fila.addSpacer();
  } else {
    dibujo(w, 310, 150);
    w.addSpacer();
    cifra(w, true);
    w.addSpacer(8);
    ultimas(w, 4);
  }
}

async function calendario(donde, mes, lado, hueco, grande) {
  const deLunes = (new Date(ANIO, mes, 1).getDay() + 6) % 7;
  const total = new Date(ANIO, mes + 1, 0).getDate();
  const cab = donde.addStack();
  cab.spacing = hueco;
  for (const d of DIAS) {
    const s = cab.addStack();
    s.size = new Size(lado, grande ? 14 : 11);
    s.centerAlignContent();
    texto(s, d, cursiva(grande ? 11 : 8), GRIS);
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
      const fecha = fechaDe(mes, dia), rs = recuerdosDe(fecha);
      const conFoto = rs.find((r) => r.foto);
      const foto = grande && conFoto ? await leerFoto(conFoto.id, true) : null;
      s.cornerRadius = foto ? 4 : lado / 2;
      if (foto) {
        s.backgroundImage = foto;
        s.addSpacer();
      } else {
        if (rs.length) s.backgroundColor = new Color(RECUERDOS.color, grande ? 0.22 : 1);
        if (rs.length && grande) texto(s, rs[0].emoji, letra(18)).minimumScaleFactor = 0.5;
        else texto(s, String(dia), letra(grande ? 14 : 9), rs.length ? new Color("#FFFFFF") : TINTA).minimumScaleFactor = 0.6;
      }
      if (fecha === HOY) { s.borderColor = TINTA; s.borderWidth = grande ? 1.5 : 1; }
    }
  }
}

async function widgetRecuerdos(w, familia) {
  const grande = familia === "large" || familia === "extraLarge";
  const pantalla = Device.screenSize();
  const amplio = Math.min(pantalla.width, pantalla.height) >= 390;
  const delMes = lista("recuerdos").filter((r) => aFecha(r.fecha).getMonth() === MES_ACTUAL);
  const titulo = (donde) => texto(donde, MESES[MES_ACTUAL], cursiva(grande ? 22 : 13));

  if (familia !== "medium") {
    const cab = w.addStack();
    cab.bottomAlignContent();
    titulo(cab);
    cab.addSpacer();
    if (grande) texto(cab, `${lista("recuerdos").length} recuerdos en ${ANIO}`, letra(12), GRIS);
    w.addSpacer(grande ? 6 : 2);
    const centro = w.addStack();
    centro.addSpacer();
    const cal = centro.addStack();
    cal.layoutVertically();
    centro.addSpacer();
    await calendario(cal, MES_ACTUAL, grande ? (amplio ? 40 : 34) : (amplio ? 17 : 14), grande ? 4 : 1, grande);
    return;
  }
  const fila = w.addStack();
  fila.centerAlignContent();
  const izq = fila.addStack();
  izq.layoutVertically();
  titulo(izq);
  izq.addSpacer(2);
  await calendario(izq, MES_ACTUAL, amplio ? 17 : 14, 1, false);
  fila.addSpacer(18);
  const der = fila.addStack();
  der.layoutVertically();
  if (!delMes.length) texto(der, fraseVacia("recuerdos"), cursiva(13), GRIS, 3);
  delMes.slice(0, 3).forEach((r, i) => {
    if (i) der.addSpacer(6);
    texto(der, r.titulo, letra(13));
    texto(der, bonita(r.fecha), cursiva(11), GRIS);
  });
  fila.addSpacer();
}

function widgetTodo(w, familia) {
  const pequeno = familia === "small";
  const bloques = [...Object.keys(CONTADORES), "recuerdos"];
  if (!pequeno) texto(w, `Mi ${ANIO}`, cursiva(16));
  const porFila = familia === "medium" ? 4 : 2;
  for (let i = 0; i < bloques.length; i += porFila) {
    if (i || !pequeno) w.addSpacer(8);
    const fila = w.addStack();
    for (const tipo of bloques.slice(i, i + porFila)) {
      const s = fila.addStack();
      s.layoutVertically();
      s.url = enlace(tipo);
      s.addSpacer();
      const centrado = (poner) => {
        const l = s.addStack();
        l.addSpacer();
        poner(l);
        l.addSpacer();
      };
      const lado = pequeno ? 28 : 38, piezas = tipo === "libros" ? 3 : 1;
      centrado((l) => { l.addImage(DIBUJOS[tipo](lado, lado, piezas, piezas)).imageSize = new Size(lado, lado); });
      s.addSpacer(pequeno ? 2 : 4);
      centrado((l) => { texto(l, String(lista(tipo).length), negrita(pequeno ? 18 : 22)).minimumScaleFactor = 0.6; });
      if (!pequeno) centrado((l) => { texto(l, (CONTADORES[tipo] || RECUERDOS).nombre, cursiva(11), GRIS); });
      s.addSpacer();
    }
  }
}

async function crearWidget(tipo, familia) {
  const w = new ListWidget();
  const margen = tipo === "recuerdos" && familia === "small" ? 10 : 14;
  w.setPadding(margen, margen, margen, margen);
  w.url = enlace(tipo);
  w.backgroundColor = new Color(PAPEL);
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
    y(() => cambiarObjetivo(tipo)), c.color);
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
    filaTexto(t, delMes.length ? "Recuerdos del mes" : "Toca un día para guardar un recuerdo", "", null, RECUERDOS.color);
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
  filaTexto(t, `✨ Mi ${ANIO}`, diasParaEmpezar() > 0 ? fraseVacia("libros") : "", null, "#2B2A28");
  for (const [tipo, c] of [...Object.entries(CONTADORES), ["recuerdos", RECUERDOS]]) {
    const n = lista(tipo).length;
    filaTexto(t, `${c.emoji} ${c.nombre}`, tipo === "recuerdos" ? `${n} guardados` : `${n} de ${objetivo(tipo)}`,
      y(() => abrir(tipo)), c.color);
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
