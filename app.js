// ===== 1. CONFIGURACIÓN =====
const PROJECT_ID = "xxxx";
const API_KEY = "xxxx";
const COLECCION = "registrosSueno";
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

const formulario = document.getElementById("formSueno");
const btnGuardar = document.getElementById("btnGuardar");
const estado = document.getElementById("estado");
const resumen = document.getElementById("resumen");
const tabla = document.getElementById("tablaRegistros");

// ===== 2. FUNCIONES DE APOYO =====
function calcularHoras(horaDormir, horaDespertar) {
  const [hd, md] = horaDormir.split(":").map(Number);
  const [hw, mw] = horaDespertar.split(":").map(Number);
  let minutos = (hw * 60 + mw) - (hd * 60 + md);
  if (minutos <= 0) {
    minutos += 24 * 60; // Me dormí antes de la medianoche
  }
  return Math.round((minutos / 60) * 100) / 100;
}

function aFormatoFirestore(registro) {
  return {
    fields: {
      alias: { stringValue: registro.alias },
      fecha: { stringValue: registro.fecha },
      horaDormir: { stringValue: registro.horaDormir },
      horaDespertar: { stringValue: registro.horaDespertar },
      horas: { doubleValue: registro.horas },
      calidad: { integerValue: String(registro.calidad) },
      estadoAnimo: { stringValue: registro.estadoAnimo },
      usoPantallas: { booleanValue: registro.usoPantallas },
      creadoEn: { timestampValue: new Date().toISOString() }
    }
  };
}

function desdeFormatoFirestore(documento) {
  const f = documento.fields;
  return {
    id: documento.name.split("/").pop(),
    alias: f.alias?.stringValue ?? "",
    fecha: f.fecha?.stringValue ?? "",
    horaDormir: f.horaDormir?.stringValue ?? "",
    horaDespertar: f.horaDespertar?.stringValue ?? "",
    horas: Number(f.horas?.doubleValue ?? f.horas?.integerValue ?? 0),
    calidad: Number(f.calidad?.integerValue ?? 0),
    estadoAnimo: f.estadoAnimo?.stringValue ?? "",
    usoPantallas: f.usoPantallas?.booleanValue ?? false
  };
}

function mostrarEstado(mensaje, esError = false) {
  estado.textContent = mensaje;
  estado.classList.toggle("error", esError);
}

// ===== 3. FUNCIONES ASÍNCRONAS (fetch + Firestore) =====
async function verificarRespuesta(respuesta) {
  if (!respuesta.ok) {
    let mensaje = `Error HTTP ${respuesta.status}`;
    try {
      const datos = await respuesta.json();
      mensaje = datos.error?.message ?? mensaje;
    } catch {
      // La respuesta no traía JSON
    }
    throw new Error(mensaje);
  }
}

// CREATE: guarda un nuevo registro
async function guardarRegistro(registro) {
  const respuesta = await fetch(`${BASE_URL}/${COLECCION}?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(aFormatoFirestore(registro))
  });
  await verificarRespuesta(respuesta);
  const documento = await respuesta.json();
  return desdeFormatoFirestore(documento);
}

// READ: obtiene todos los registros
async function obtenerRegistros() {
  const respuesta = await fetch(`${BASE_URL}/${COLECCION}?key=${API_KEY}&pageSize=100`);
  await verificarRespuesta(respuesta);
  const datos = await respuesta.json();
  // Si la colección está vacía, Firestore responde {} (sin "documents")
  return (datos.documents ?? []).map(desdeFormatoFirestore);
}

// DELETE: elimina un registro por su id
async function eliminarRegistro(id) {
  const respuesta = await fetch(`${BASE_URL}/${COLECCION}/${id}?key=${API_KEY}`, {
    method: "DELETE"
  });
  await verificarRespuesta(respuesta);
}

// ===== 4. INTERFAZ =====
function crearCelda(texto) {
  const celda = document.createElement("td");
  celda.textContent = texto; // textContent evita inyectar HTML malicioso
  return celda;
}

function mostrarRegistros(registros) {
  tabla.replaceChildren();
  registros.forEach((r) => {
    const fila = document.createElement("tr");
    fila.append(
      crearCelda(r.alias),
      crearCelda(r.fecha),
      crearCelda(`${r.horaDormir} - ${r.horaDespertar}`),
      crearCelda(r.horas.toFixed(1)),
      crearCelda(r.calidad),
      crearCelda(r.estadoAnimo),
      crearCelda(r.usoPantallas ? "Sí" : "No")
    );

    const celdaAccion = document.createElement("td");
    const btnEliminar = document.createElement("button");
    btnEliminar.textContent = "Eliminar";
    btnEliminar.addEventListener("click", () => manejarEliminar(r.id));
    celdaAccion.append(btnEliminar);
    fila.append(celdaAccion);

    tabla.append(fila);
  });
}

function mostrarResumen(registros) {
  if (registros.length === 0) {
    resumen.textContent = "Aún no hay registros.";
    return;
  }
  const promedioHoras = registros.reduce((suma, r) => suma + r.horas, 0) / registros.length;
  const promedioCalidad = registros.reduce((suma, r) => suma + r.calidad, 0) / registros.length;
  const nochesCortas = registros.filter((r) => r.horas < 8).length;

  resumen.textContent =
    `Registros: ${registros.length} | ` +
    `Promedio de horas: ${promedioHoras.toFixed(1)} | ` +
    `Calidad promedio: ${promedioCalidad.toFixed(1)} / 5 | ` +
    `Noches con menos de 8 h: ${nochesCortas}`;
}

// ===== 5. EVENTOS =====
async function cargarRegistros() {
  mostrarEstado("Cargando registros...");
  try {
    const registros = await obtenerRegistros();
    registros.sort((a, b) => b.fecha.localeCompare(a.fecha));
    mostrarRegistros(registros);
    mostrarResumen(registros);
    mostrarEstado(`Se cargaron ${registros.length} registros.`);
  } catch (error) {
    mostrarEstado(`No se pudieron cargar los registros: ${error.message}`, true);
  }
}

async function manejarEliminar(id) {
  if (!confirm("¿Seguro que deseas eliminar este registro?")) return;
  mostrarEstado("Eliminando...");
  try {
    await eliminarRegistro(id);
    await cargarRegistros();
  } catch (error) {
    mostrarEstado(`No se pudo eliminar: ${error.message}`, true);
  }
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const horaDormir = document.getElementById("horaDormir").value;
  const horaDespertar = document.getElementById("horaDespertar").value;

  const registro = {
    alias: document.getElementById("alias").value.trim(),
    fecha: document.getElementById("fecha").value,
    horaDormir,
    horaDespertar,
    horas: calcularHoras(horaDormir, horaDespertar),
    calidad: Number(document.getElementById("calidad").value),
    estadoAnimo: document.getElementById("estadoAnimo").value,
    usoPantallas: document.getElementById("usoPantallas").checked
  };

  btnGuardar.disabled = true;
  mostrarEstado("Guardando...");
  try {
    await guardarRegistro(registro);
    formulario.reset();
    await cargarRegistros();
    mostrarEstado("Registro guardado correctamente.");
  } catch (error) {
    mostrarEstado(`No se pudo guardar: ${error.message}`, true);
  } finally {
    btnGuardar.disabled = false;
  }
});

cargarRegistros();
