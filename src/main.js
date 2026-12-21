import 'leaflet/dist/leaflet.css';
import './style.css';
import { initAuth, allowedLayerIds, editableLayerIds, inspectableLayerIds, hasNoPermissions, notifyNoAccess } from './auth.js';
import { buildMap } from './layers.js';
import { initSearch } from './search.js';
import { initForms } from './forms.js';
import { initKonamiCode } from './easterEgg.js';
import { showNotice, hideNotice } from './notice.js';

function main() {
  initKonamiCode();

  // buildMap necesita un callback de "editar" al crearse, pero ese callback vive en forms.js,
  // que a su vez necesita `upsertTablero` (que devuelve buildMap). Se resuelve con esta
  // indirección: se le pasa una función que delega en `handleEditRequest`, reasignada una vez
  // que forms.js ya existe.
  let handleEditRequest = () => {};
  const { map, applyVisibility, getSearchableTableros, setEditableZonaIds, setInspectableZonaIds, upsertTablero } =
    buildMap(allowedLayerIds(null, new Map()), (def, row, marker, mode) =>
      handleEditRequest(def, row, marker, mode)
    );

  initSearch(map, getSearchableTableros);
  const forms = initForms({ map, upsertTablero });
  handleEditRequest = forms.openEditForm;

  const auth = initAuth(async (user) => {
    let roles = new Map();
    let rolesFailed = false;
    hideNotice('roles');
    if (user) {
      try {
        roles = await auth.fetchRoles();
      } catch (err) {
        console.error('Error cargando permisos:', err);
        rolesFailed = true;
        showNotice('roles', 'No se pudieron cargar tus permisos.');
      }
    }
    applyVisibility(allowedLayerIds(user, roles));
    const editable = editableLayerIds(user, roles);
    const inspectable = inspectableLayerIds(user, roles);
    setEditableZonaIds(editable);
    setInspectableZonaIds(inspectable);
    forms.setAuthState(user, editable, inspectable);
    // Si la hoja no se pudo leer no se sabe si tiene permisos: no hay que avisar de un alta.
    if (!rolesFailed && hasNoPermissions(user, roles)) notifyNoAccess(user);
  });
}

main();
