# Mapa de Tableros

Reemplazo del Google My Maps "Tableros V4.1" por una web propia: Leaflet + OpenStreetMap,
datos editables desde Google Sheets/Drive, y capas visibles según el rol de cada usuario
(login con Google). Sitio 100% estático, pensado para publicarse gratis en GitHub Pages.

## Cómo está armado

- **Zonas / Subzonas / Sectores** (polígonos): archivos `public/data/*.geojson`, generados con
  `pnpm shp-convert` a partir de los shapefiles de QGIS (3 zonas, 23 subzonas, 174 sectores),
  reproyectados a lat/lon y conservando el color de cada una. Cambian poco, así que quedan
  versionados en el repo (ver "Actualizar límites..." más abajo para regenerarlos).
- **Tableros Zona 1/2/3** (puntos): se leen en vivo desde hojas de Google Sheets publicadas
  como CSV. Así el equipo edita ubicaciones/datos desde Drive sin tocar código. **Por ahora**
  `src/config.js` apunta a `public/local-data/*.csv`, que son los datos reales ya convertidos
  (831 + 760 + 610 tableros) pero todavía no migrados a una planilla — ver "Privacidad
  mientras tanto" más abajo y el paso 2 para completar la migración.
- **Roles**: hoja "Roles" (Email, Capas_permitidas) también publicada como CSV. Al iniciar
  sesión con Google, la app matchea el email contra esa hoja y solo muestra las capas
  permitidas. Seguridad "simple" (como se acordó): la interfaz oculta lo no permitido, pero
  los CSV publicados son accesibles por URL directa — no usar para datos sensibles.

## ⚠️ Privacidad mientras tanto

El repo es **público**, así que `public/local-data/tableros_zona*.csv` (direcciones reales de
~2200 tableros) está en `.gitignore` — existe en tu disco para poder probar en local, pero
**no se sube** a GitHub ni queda en el sitio publicado. Resultado: hasta que migres a Google
Sheets (paso 2) y pegues las URLs reales en `src/config.js`, el sitio publicado va a mostrar
Zonas/Subzonas/Sectores pero **no** los Tableros (la capa intenta cargar y falla en silencio,
sin romper el resto del mapa). Una vez migrado a Sheets, las URLs publicadas ahí sí son
públicas por diseño (es la forma más simple que se eligió) — si eso no es aceptable, avisame y
lo pasamos a un esquema con backend que valide accesos.

## Desarrollo local

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:5173`. Sin login vas a ver solo Zonas/Subzonas/Sectores (capas
públicas); los Tableros aparecen al iniciar sesión con un email que tenga permisos en la hoja
de Roles (mientras no haya Google Client ID configurado, no se puede iniciar sesión — ver
paso 3).

## 1. Regenerar los datos desde My Maps (si cambian los KMZ)

Ya se hizo una vez con tus archivos de `Downloads/Capas tableros`. Si en el futuro exportás de
nuevo (por cambios en el mapa):

1. En My Maps, por cada capa → menú (⋮) → **Exportar a KML/KMZ** → exportar **esa capa sola**.
2. Poné los archivos en `scripts/input/` con estos nombres exactos (`.kml` o `.kmz`, los dos
   funcionan): `zonas`, `subzonas`, `sectores`, `tableros_zona1`, `tableros_zona2`,
   `tableros_zona3`.
3. Corré:
   ```bash
   pnpm kml-convert
   ```
   Esto regenera `public/data/*.geojson` (polígonos, listos) y
   `scripts/output/tableros_zona*.csv` (para importar a Sheets en el paso 2).

## 2. Migrar los tableros a un Google Sheet editable

1. Creá una planilla nueva en Drive, por ejemplo "Mapa de Tableros - Datos".
2. Por cada `scripts/output/tableros_zona*.csv` (o los que ya están en
   `public/local-data/tableros_zona*.csv`): creá una hoja con ese nombre (ej. `tableros_zona1`)
   y **Archivo → Importar → Subir** ese CSV en esa hoja. Las columnas ya vienen con los datos
   reales de My Maps: `Nombre, Lat, Lon, Tipo, Clasificación, Tipo de ubicación, Calle, Altura,
   Letra, Bis, Responsable, Plano, Foto Externa, Foto Interna, Última Inspección`.
3. Ojo con **Zona 3**: unos ~4 nombres de calle con "Ñ" quedaron corrompidos en la conversión
   (ej. "MU�OZ", "ORDO�EZ") por un problema de codificación en ese KMZ puntual. Buscalos y
   corregilos a mano en la planilla (Ctrl+F por "�").
4. Creá una hoja `Roles` con columnas `Email`, `Capas_permitidas`, `Capas_editables` y
   `Capas_inspeccion`, por ejemplo:

   | Email | Capas_permitidas | Capas_editables | Capas_inspeccion |
   |---|---|---|---|
   | supervisor.zona1@tuempresa.com | tableros_zona1 | tableros_zona1 | |
   | inspector.zona1@tuempresa.com | tableros_zona1 | | tableros_zona1 |
   | jefe.fiscalizacion@tuempresa.com | * | * | |

   `Capas_permitidas` controla qué ve cada quien en el mapa; `Capas_editables` (independiente)
   controla quién puede crear/editar tableros desde el formulario completo — se puede ver una
   zona sin poder tocarla (fila del medio: la ve pero no la edita del todo). `Capas_inspeccion`
   (también independiente) da un formulario reducido, solo para cargar Última Inspección y
   fotos en tableros ya existentes — pensado para quien sale a inspeccionar en la calle y no
   debería poder tocar el resto de los datos del tablero. En las tres, `*` = todas; si no,
   listar los ids separados por coma. Ojo: para que alguien con solo `Capas_inspeccion` pueda
   inspeccionar una zona, esa zona tiene que estar también en su `Capas_permitidas` (si no, ni
   siquiera ve los tableros en el mapa para poder abrirlos).
5. Por cada hoja (`tableros_zona1`, `tableros_zona2`, `tableros_zona3`, `Roles`): **Archivo →
   Compartir → Publicar en la web** → elegí esa hoja específica → formato **CSV** → Publicar.
   Copiá la URL que te da.
6. Pegá esas URLs en `src/config.js`, reemplazando los `url` de `pointLayers` y el
   `rolesCsvUrl`.
7. Una vez migrado, podés borrar `public/local-data/tableros_zona*.csv` (ya no se usan) —
   dejá `public/local-data/roles.csv` solo si todavía no armaste la hoja Roles real.

De ahí en más, cualquier edición en la planilla (agregar un tablero, actualizar la fecha de
inspección, dar de alta un rol) se refleja solo con recargar la página — no hace falta
redesplegar.

## 3. Login con Google

1. En [Google Cloud Console](https://console.cloud.google.com/) creá (o usá) un proyecto →
   **APIs & Services → Credentials → Create Credentials → OAuth client ID** → tipo **Web
   application**.
2. En "Authorized JavaScript origins" agregá `http://localhost:5173` (para probar en local) y
   la URL final de GitHub Pages (ej. `https://tuusuario.github.io`).
3. Copiá el Client ID y pegalo en `src/config.js` (`googleClientId`).

## 4. Publicar en GitHub Pages

1. Creá un repositorio en GitHub (puede ser privado) y pusheá este proyecto.
2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**. El
   workflow `.github/workflows/deploy.yml` ya está armado: compila con pnpm y publica en cada
   push a `main`.
3. Si en algún momento renombrás el repo, actualizá `REPO_NAME` en `vite.config.js` para que
   coincida (o el sitio va a cargar en blanco por una ruta base incorrecta).
4. La URL final va a ser `https://rst5150.github.io/tableros_alumbrado_publico/`.

## 5. Formulario de tableros (Apps Script)

Permite editar tableros ya existentes desde la propia web (botón "Editar" en cada popup), sin
tocar el Sheet a mano — no se pueden crear tableros nuevos ni cambiar su ubicación (Lat/Lon)
desde el formulario, solo el resto de los campos. Como el sitio sigue siendo estático, quien "escribe" en
la planilla es un **Google Apps Script** gratuito vinculado al mismo Sheet — no hace falta
darle acceso de Editor a cada persona: el script valida la identidad (contra Google) y el
permiso (contra la hoja Roles, columnas `Capas_editables` y `Capas_inspeccion`) antes de guardar
nada. Esto último es clave: la restricción de qué campos puede tocar un perfil de inspección
vive en el propio `Code.gs` (no solo se ocultan campos en la web), así que no alcanza con
pegarle directo a la URL del script para saltearla.

1. Abrí el Google Sheet maestro → **Extensiones → Apps Script**.
2. Borrá el contenido de `Code.gs` que viene por defecto y pegá el de
   [`scripts/apps-script/Code.gs`](scripts/apps-script/Code.gs) de este repo.
3. En la primera línea del script (`CLIENT_ID`), pegá el mismo Client ID que usaste en el paso
   3 (`src/config.js` → `googleClientId`).
4. **Implementar → Nueva implementación** → ícono de engranaje → **Aplicación web**.
   - Ejecutar como: **Yo** (tu cuenta, dueña del Sheet).
   - Quién tiene acceso: **Cualquier usuario**.
   - Implementar → autorizá los permisos que pida (acceso a la planilla y a internet, para
     validar el token contra Google) → copiá la **URL de la aplicación web**.
5. Pegá esa URL en `src/config.js` (`appsScriptUrl`).
6. Completá las columnas `Capas_editables` (formulario completo) y/o `Capas_inspeccion`
   (formulario reducido, solo Última Inspección y fotos) en la hoja Roles para cada persona que
   corresponda (ver paso 2).

Cada vez que cambies el código de `Code.gs`, hay que volver a **Implementar → Gestionar
implementaciones → editar (lápiz) → Nueva versión** para que el cambio tenga efecto (la URL no
cambia).

**Subir planos desde el formulario**: además del campo de link, el formulario tiene un
selector de archivo (PDF o imagen, máx. 8 MB) que sube el plano directamente a las carpetas de
Drive que ya se usaban para esto — una por zona (`ZONA_FOLDER_IDS` en `Code.gs`), cada una con
subcarpetas `Sector XX`. El sector se calcula solo a partir del código del tablero (formato
`XYYXX`: el dígito 1 es la zona, los dígitos 2-3 son el sector); si la subcarpeta de ese sector
no existe todavía, el script la crea. Si en algún momento cambian de carpeta, solo hay que
actualizar los 3 IDs en `ZONA_FOLDER_IDS` (el ID es la parte de la URL de Drive después de
`/folders/`). El archivo sube compartido como "cualquiera con el link puede ver" (si no, el
link no serviría para nada al abrirlo desde el popup del mapa). Como esto usa Drive además de
Sheets, la **primera vez** que guardes con `Code.gs` actualizado Google va a pedir autorizar un
permiso nuevo (acceso a Drive) — es un único paso, similar a cuando autorizaste el acceso a la
planilla.

**Subir fotos externa/interna desde el formulario**: mismo selector de archivo, pero a
diferencia del plano el archivo se puede subir tal cual sale del celular — no hace falta
renombrarlo, el script arma el nombre final (código de tablero + `_ext` o `_int`) solo, a
partir de qué tablero se está editando. Antes de subirla, el navegador la comprime sola (la
redimensiona a un máximo de 1600 px de lado y la recodifica como JPEG, ver
`src/imageUtils.js`) — así entran sin problema fotos de celular de varios MB aunque el límite
final de subida sean 8 MB. Si el navegador no puede comprimir un formato puntual, sube el
archivo original tal cual (sin bloquear la carga). Estas fotos van a **Cloudinary** (no a
Drive), que es donde ya se venían guardando:

1. En [cloudinary.com](https://cloudinary.com) → Dashboard, copiá tu **Cloud name** y **API
   Key** (ya están cargados en `Code.gs`: `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` — si
   alguna vez cambian de cuenta, actualizarlos ahí).
2. El **API Secret** NO va en el código (es sensible y el repo es público). Se guarda aparte:
   en el editor de Apps Script → ícono de engranaje **"Configuración del proyecto"** → bajar
   hasta **"Propiedades del script"** → **Agregar propiedad del script** → clave
   `CLOUDINARY_API_SECRET`, valor: tu API Secret (con el botón del ojito en el Dashboard de
   Cloudinary para verlo) → Guardar.
3. Sin ese paso, subir una foto da el error "Falta configurar CLOUDINARY_API_SECRET...".

**Nota**: al guardar, el tablero aparece en el mapa al instante (no espera al Sheet), pero el
CSV publicado que ven el resto de los usuarios puede tardar unos minutos en reflejar el cambio
— es el cacheo propio de "Publicar en la web" de Google Sheets, no algo que se pueda evitar
desde acá.

**Historial (quién cambió qué)**: cada alta o edición hecha desde el formulario queda
registrada en una hoja **Historial** del mismo Sheet maestro, con columnas `Fecha, Email, Zona,
Tablero, Acción, Cambios` — en una edición, `Cambios` lista solo los campos que efectivamente
cambiaron (ej. `Responsable: "Juan" -> "Pedro"; Última Inspección: "" -> "2026-07-30"`); en un
alta, lista los campos con los que se creó el tablero. La hoja se crea sola la primera vez que
hace falta (no requiere ningún paso manual), y al no publicarse como CSV, solo la ve quien
tenga acceso de Editor/Viewer al Sheet real (no queda expuesta en el sitio público). Si ya
tenías el Apps Script instalado de antes, hay que actualizar `Code.gs` con la versión de este
repo y volver a **Implementar → Gestionar implementaciones → Nueva versión** (ver paso 5) para
que empiece a registrar.

**Aviso de usuarios sin permisos**: cada vez que alguien inicia sesión con Google y su email no
tiene ninguna fila (o ninguna capa) asignada en la hoja Roles, la web le avisa al mismo Apps
Script (`action: 'notifyNoAccess'`), que manda un mail a `alumbradorosario@gmail.com` y
`ricardosalvia999@gmail.com` (lista `NOTIFY_NO_ACCESS_EMAILS` en `Code.gs`, por si cambian los
destinatarios) y deja un registro en una hoja **Solicitudes de acceso** (`Fecha, Email,
Nombre`) del mismo Sheet maestro — que también sirve como lista de pendientes para dar de alta.
El aviso se manda **una sola vez por persona** (se chequea contra esa hoja antes de reenviar);
para volver a notificar a alguien, hay que borrar su fila de esa hoja. La primera vez que el
script mande un mail, Google va a pedir autorizar un permiso nuevo (enviar correo), similar al
paso de Drive.

## Actualizar límites de Zonas/Subzonas/Sectores

Desde que se migró a los shapefiles de QGIS, esta es la vía oficial (más precisa que exportar
de nuevo desde My Maps):

1. Exportá/copiá los 3 pares de archivos actualizados (`.shp` + `.dbf`) desde QGIS.
2. Ponelos en `scripts/shp-input/` con estos nombres exactos: `zonas.shp`/`.dbf`,
   `subzonas.shp`/`.dbf`, `sectores.shp`/`.dbf`.
3. Corré:
   ```bash
   pnpm shp-convert
   ```
   Esto reproyecta las coordenadas (los shapefiles vienen en POSGAR 94 / Argentina 5, no en
   lat/lon) y regenera `public/data/zonas.geojson`, `subzonas.geojson` y `sectores.geojson`,
   manteniendo los mismos colores que ya tenía cada zona/subzona/sector.
4. Hacé commit de los `.geojson` actualizados.

Si en algún momento cambia el sistema de coordenadas de origen, hay que actualizar la constante
`POSGAR94_ARG5` en `scripts/shp-convert.mjs` (se puede sacar del archivo `.prj` que acompaña al
shapefile).

(El método viejo, exportar KML/KMZ desde My Maps y correr `pnpm kml-convert`, sigue funcionando
para los Tableros — ver paso 1 más arriba — pero ya no se usa para Zonas/Subzonas/Sectores.)

## Administrar quién ve/edita qué

Editá la hoja "Roles" del Google Sheet: una fila por persona.

- `Capas_permitidas`: qué ve en el mapa (`zonas`, `subzonas`, `sectores`, `tableros_zona1`,
  `tableros_zona2`, `tableros_zona3`, o `*` para todo). Zonas/Subzonas/Sectores son públicas
  por defecto (ver `publicLayerIds` en `src/config.js`) — se puede cambiar eso si en algún
  momento también se quieren restringir.
- `Capas_editables`: cuáles de las capas de tableros puede crear/editar desde el formulario
  completo (independiente de lo anterior — ver paso 5). Los polígonos no son editables desde la web.
- `Capas_inspeccion`: cuáles de las capas de tableros puede tocar desde el formulario reducido
  (solo Última Inspección y fotos, en tableros ya existentes — no puede crear ni editar el
  resto de los campos). Independiente de `Capas_editables`; alguien con edición completa no
  necesita esto además.