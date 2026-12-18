# Exotic Barber · PASOS (VS Code)
1. Abre la carpeta en VS Code (File > Open Folder). Instala la extensión **Live Server** para probar local.
2. Cuenta Google de la barbería → console.firebase.google.com → Crear proyecto (sin Analytics).
3. Compilación > **Firestore Database** > Crear (producción, región us-east1 o la más cercana).
4. Compilación > **Authentication** > Comenzar > Email/contraseña > Activar.
5. Configuración del proyecto (engranaje) > Tus apps > </> Web > registra la app y copia `firebaseConfig` en `js/config.js` (línea FIREBASE).
6. Authentication > Usuarios > Agregar usuario: correo `eduar@exoticbarber.app`, contraseña la que quiera. Copia su **UID**.
   (Eduar entra al panel escribiendo solo `eduar`. Si prefiere un correo real y poder recuperar la clave por correo, créalo con ese correo y entra con él.)
7. Firestore > Iniciar colección `staff` > ID del documento = el UID > campos (string): `name`=Eduar, `username`=eduar, `role`=owner, `barberId`=eduar.
8. Firestore > Reglas > pega `firestore.rules` > Publicar.
9. Prueba local con Live Server: `index.html` (cliente) y `admin.html` (panel). Reserva una cita de prueba.
10. Sube a GitHub (Source Control de VS Code > Publish to GitHub) > repo Settings > Pages > main / root.
11. Firebase > Authentication > Configuración > Dominios autorizados > agrega `TUUSUARIO.github.io`.
12. En el panel (Eduar) > Barberos: agrega a Arley con usuario y contraseña. Cada barbero puede cambiar su contraseña en el panel.

Notas: Arley aparece para los clientes solo los días que Eduar pulse "Activar este día". El cierre general es 8:00 pm; cámbialo por día con "Guardar cierre". Si un barbero olvida su clave: quítalo y créalo con otro usuario (o Eduar con correo real usa "olvidé mi clave" desde la consola).
Recordatorios: el panel lista las citas de mañana con botón "Avisar" (abre WhatsApp con el mensaje escrito). Envío 100% automático requeriría la API de WhatsApp Cloud + Cloud Functions (plan Blaze).

## Diseño (v3)
- Todo el estilo está en `css/style.css`; colores, fuentes y tamaños en `:root` (arriba).
- Fotos que debes agregar en `img/`: `banner-1.jpg` (portada de la página principal) y `banner-2.jpg` (portada de Información). Sin ellas se ve un fondo dorado/oscuro.
- Cortes: sube las fotos a una carpeta de Google Drive > Compartir > "Cualquier persona con el enlace" (Lector). El ID es lo que va después de `/folders/` en la URL. Pégalo en `CUTS_FOLDER_ID` de `js/config.js`.
- Barbero fijo: en el panel de Eduar, elige al barbero y pulsa "Habilitar todos los días".
