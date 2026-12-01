# Registro del sueño con Firebase y Firestore

Aplicación web sencilla para registrar hábitos de sueño y practicar operaciones CRUD con Cloud Firestore. Está construida con HTML, CSS y JavaScript nativo; no necesita un servidor propio ni instalar paquetes.

> **Uso educativo:** esta versión envía solicitudes directamente desde el navegador y no implementa autenticación. Usa únicamente datos ficticios y un proyecto de Firebase separado para las prácticas. No la publiques con reglas de acceso abiertas ni guardes datos personales o de salud reales.

## Contenido

- [Qué hace la aplicación](#qué-hace-la-aplicación)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Preparar Firebase y Firestore](#preparar-firebase-y-firestore)
- [Conectar la aplicación](#conectar-la-aplicación)
- [Ejecutar localmente](#ejecutar-localmente)
- [Cómo funciona el código](#cómo-funciona-el-código)
- [Modelo de datos](#modelo-de-datos)
- [Probar las operaciones](#probar-las-operaciones)
- [Seguridad y siguientes pasos](#seguridad-y-siguientes-pasos)
- [Solución de problemas](#solución-de-problemas)

## Qué hace la aplicación

Permite capturar un alias, fecha, horario de sueño, calidad percibida, estado de ánimo y uso de pantallas antes de dormir. Calcula la duración, guarda cada registro en Firestore, muestra la lista y un resumen, y permite eliminar registros.

La aplicación enseña estas operaciones:

| Operación | Acción | Método HTTP |
| --- | --- | --- |
| Create | Agregar un registro | `POST` |
| Read | Consultar los registros | `GET` |
| Delete | Eliminar un registro | `DELETE` |

No implementa actualización (`UPDATE`).

## Estructura del proyecto

```text
registro-sueno/
├── index.html   # Formulario, estado, resumen y tabla
├── styles.css   # Presentación adaptable
├── app.js       # Lógica, cálculo y solicitudes REST a Firestore
└── README.md    # Esta guía
```

No hay un proceso de compilación ni dependencias de npm.

## Preparar Firebase y Firestore

### 1. Crear un proyecto de Firebase

1. Abre [Firebase Console](https://console.firebase.google.com/) e inicia sesión con una cuenta de Google.
2. Selecciona **Agregar proyecto**.
3. Escribe un nombre para el proyecto, por ejemplo `registro-sueno-aula`, y continúa.
4. Configura Google Analytics según las indicaciones. Para este ejemplo no es necesario; puedes desactivarlo.
5. Revisa las opciones y selecciona **Crear proyecto**. Cuando termine, entra al proyecto.

El proyecto debe ser uno de práctica: no reutilices un proyecto que contenga datos de producción.

### 2. Registrar una aplicación web

1. En la página principal del proyecto, selecciona el icono **Web** (`</>`) para agregar una aplicación.
2. Escribe un apodo, por ejemplo `registro-sueno-web`.
3. No es necesario configurar Firebase Hosting para ejecutarla localmente.
4. Selecciona **Registrar app**.
5. En la configuración que muestra Firebase, localiza el valor `apiKey`. Lo necesitarás en el siguiente apartado. También puedes volver a encontrarlo en **Configuración del proyecto** → **General** → **Tus aplicaciones** → configuración de Firebase.

La aplicación de este repositorio usa la **API REST de Cloud Firestore**; por eso solo necesita el ID del proyecto y la clave de API de la aplicación web. No pegues ni publiques credenciales de cuentas de servicio o claves privadas.

### 3. Crear la base de datos de Firestore

1. En el menú lateral de Firebase Console, abre **Compilación** → **Firestore Database**.
2. Selecciona **Crear base de datos**.
3. Elige **Modo nativo** si aparece la selección de edición.
4. Selecciona la ubicación de la base de datos. Elige una región cercana a quienes usarán la práctica: esta decisión no se puede cambiar después de crear la base de datos.
5. En la configuración inicial de reglas, selecciona **modo de prueba** solo para una práctica temporal y aislada, si esa opción está disponible.
6. Confirma la creación y espera a que la base de datos esté lista.

El modo de prueba puede permitir lecturas y escrituras sin iniciar sesión y sus reglas pueden caducar. Es adecuado únicamente para aprender en un proyecto desechable y con datos ficticios. La aplicación, tal como está escrita, no inicia sesión con Firebase Authentication: si las reglas deniegan el acceso, las operaciones fallarán. Consulta [Seguridad y siguientes pasos](#seguridad-y-siguientes-pasos) antes de compartir o publicar la aplicación.

No hace falta crear manualmente la colección `registrosSueno`: Firestore crea la colección y el primer documento cuando se guarda el primer registro.

## Conectar la aplicación

1. Abre `app.js`.
2. En la sección `CONFIGURACIÓN`, reemplaza los valores de ejemplo por el ID de tu proyecto y el `apiKey` de la aplicación web:

   ```js
   const PROJECT_ID = "ID_REAL_DE_TU_PROYECTO";
   const API_KEY = "API_KEY_DE_TU_APLICACION_WEB";
   const COLECCION = "registrosSueno";
   ```

3. Guarda el archivo.

El ID del proyecto aparece en **Configuración del proyecto** → **General**. La clave `apiKey` se encuentra en la configuración de la aplicación web registrada. Conserva el nombre de colección `registrosSueno`, o cámbialo sabiendo que Firestore creará/consultará una colección con ese nuevo nombre.

La URL base utilizada por el programa tiene esta forma:

```text
https://firestore.googleapis.com/v1/projects/ID_DEL_PROYECTO/databases/(default)/documents
```

`(default)` es el nombre de la base de datos creada por defecto en Firestore.

## Ejecutar localmente

1. Abre la carpeta del proyecto en Visual Studio Code.
2. Inicia un servidor HTTP local, por ejemplo con la extensión **Live Server**.
3. Abre la página servida localmente (normalmente `http://127.0.0.1:5500` o una dirección similar).
4. No abras `index.html` directamente como archivo (`file://`): usar un servidor local evita problemas de origen del navegador y se aproxima a cómo se sirve una página web.
5. Completa el formulario y selecciona **Guardar registro**.

La página intenta cargar los registros al abrirse. El estado debajo del formulario muestra el resultado o el error recibido de Firestore.

## Cómo funciona el código

### 1. Interfaz HTML

`index.html` define el formulario, el indicador de estado, el resumen y una tabla vacía. Los identificadores de los elementos (`formSueno`, `btnGuardar`, `estado`, `resumen` y `tablaRegistros`) son los puntos que `app.js` utiliza para interactuar con la página.

### 2. Presentación CSS

`styles.css` establece colores y espaciado, y organiza el formulario con una cuadrícula adaptable. No contiene lógica de Firebase.

### 3. Configuración y referencias del DOM

Al principio de `app.js` se configuran el ID del proyecto, la clave de API, el nombre de colección y la URL base. Después se obtienen los elementos del formulario y de la tabla mediante `document.getElementById`.

### 4. Cálculo de duración

`calcularHoras(horaDormir, horaDespertar)` convierte las horas en minutos, calcula la diferencia y la expresa en horas con dos decimales. Si la hora de despertar es igual o anterior a la de dormir, suma 24 horas para contemplar un intervalo que cruza la medianoche.

### 5. Conversión del modelo a Firestore

La API REST de Firestore requiere que cada valor indique su tipo. `aFormatoFirestore(registro)` transforma los campos JavaScript al formato REST:

- texto: `stringValue`
- número decimal: `doubleValue`
- entero: `integerValue` (se envía como texto)
- booleano: `booleanValue`
- fecha y hora de creación: `timestampValue`

`desdeFormatoFirestore(documento)` realiza la conversión inversa y obtiene el ID a partir del nombre completo del documento.

### 6. Solicitudes REST

- `guardarRegistro` envía un `POST` a la colección. Firestore crea un documento con ID automático.
- `obtenerRegistros` envía un `GET` a la colección con `pageSize=100` y transforma los documentos recibidos. Si aún no hay documentos, devuelve una lista vacía. La aplicación no procesa páginas siguientes, por lo que esta versión muestra como máximo 100 registros.
- `eliminarRegistro` envía un `DELETE` a la ruta del documento.
- `verificarRespuesta` detecta respuestas HTTP fallidas y muestra el mensaje de error devuelto por la API cuando está disponible.

La clave de API identifica el proyecto para la solicitud, pero **no concede permisos** ni sustituye las reglas de seguridad de Firestore.

### 7. Renderizado y eventos

`mostrarRegistros` crea filas y celdas usando `document.createElement` y asigna el contenido con `textContent`. `mostrarResumen` calcula promedios y cuenta noches de menos de ocho horas.

Al enviar el formulario, el programa construye un objeto JavaScript, desactiva temporalmente el botón, guarda el registro y vuelve a cargar la lista. Cada botón **Eliminar** solicita confirmación antes de borrar su documento. `cargarRegistros()` también se ejecuta al final del archivo para mostrar los datos al abrir la página.

## Modelo de datos

Cada documento de `registrosSueno` contiene estos campos:

| Campo | Tipo Firestore | Descripción |
| --- | --- | --- |
| `alias` | String | Alias de la persona (máximo 20 caracteres en el formulario) |
| `fecha` | String | Fecha elegida en el formulario |
| `horaDormir` | String | Hora en formato `HH:mm` |
| `horaDespertar` | String | Hora en formato `HH:mm` |
| `horas` | Number | Duración calculada |
| `calidad` | Integer | Calidad indicada, de 1 a 5 |
| `estadoAnimo` | String | Estado de ánimo seleccionado |
| `usoPantallas` | Boolean | Si usó pantallas antes de dormir |
| `creadoEn` | Timestamp | Fecha y hora de creación del documento |

Los documentos se guardan en la colección `registrosSueno`. La aplicación ordena en el navegador por `fecha` descendente; no solicita un orden al servidor.

## Probar las operaciones

1. Guarda un registro y comprueba que aparece en la tabla.
2. En Firebase Console, abre **Firestore Database** → **Datos** y revisa la colección `registrosSueno` y los tipos de sus campos.
3. Guarda varios registros para observar cómo cambia el promedio de horas, la calidad media y el conteo de noches cortas.
4. Selecciona **Eliminar** en una fila y confirma la acción. Comprueba que desaparece de la página y de Firestore.
5. Prueba un horario que cruce la medianoche (por ejemplo, dormir a las `23:00` y despertar a las `07:00`): debe calcular ocho horas.

## Seguridad y siguientes pasos

Esta versión es una demostración didáctica, no una arquitectura lista para producción:

- Las solicitudes se hacen desde el navegador y no hay autenticación. Con reglas públicas, cualquier persona que conozca el proyecto podría leer, agregar o borrar datos.
- La clave de API web puede verse en el código del navegador; no debe tratarse como una contraseña. Las reglas de Firestore son las que autorizan o deniegan el acceso a los documentos.
- No almacenes información identificable ni datos reales sobre salud o sueño en esta práctica.
- No publiques la aplicación con reglas de lectura/escritura abiertas ni dejes reglas temporales de prueba activas. Al terminar el ejercicio, elimina el proyecto de práctica o bloquea el acceso desde **Firestore Database** → **Reglas**.
- Para una aplicación compartida o real, agrega Firebase Authentication y reglas que validen la identidad y limiten el acceso a los datos que corresponden a cada usuario. También valida los datos en el servidor/reglas: las validaciones HTML del formulario no son una barrera de seguridad.

## Solución de problemas

| Síntoma | Qué revisar |
| --- | --- |
| `Error HTTP 403` o `Missing or insufficient permissions` | Revisa que la base de datos exista y que las reglas actuales permitan la operación. La API key no evita las reglas. |
| `Error HTTP 404` | Confirma el `PROJECT_ID`, que exista la base de datos `(default)` y que la ruta de Firestore esté escrita correctamente. |
| `API key not valid` o error de clave | Revisa que copiaste el campo `apiKey` de la aplicación web correcta, sin espacios ni comillas adicionales. |
| No aparece ningún registro | Confirma que el formulario se envió, revisa el mensaje en `estado` y mira **Firestore Database** → **Datos**. |
| La página no carga o no hace solicitudes | Usa la URL HTTP de Live Server y revisa la consola y la pestaña **Red/Network** de las herramientas de desarrollador del navegador. |
| La solicitud muestra un error de red | Comprueba la conexión y que el navegador pueda acceder a `firestore.googleapis.com`. |

Para aprender más, consulta la documentación oficial de [Cloud Firestore](https://firebase.google.com/docs/firestore) y la [API REST de Firestore](https://firebase.google.com/docs/firestore/use-rest-api).
