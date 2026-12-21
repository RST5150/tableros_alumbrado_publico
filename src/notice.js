// Avisos de error visibles sobre el mapa. Cada aviso tiene una clave, así se puede reemplazar o
// quitar sin afectar a los demás.
const notices = new Map();
let container = null;

export function showNotice(key, message) {
  if (!container) {
    container = document.createElement('div');
    container.className = 'notices';
    container.setAttribute('role', 'alert');
    document.body.appendChild(container);
  }
  hideNotice(key);
  const node = document.createElement('div');
  node.className = 'notice';
  const text = document.createElement('span');
  text.textContent = message;
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Reintentar';
  retry.onclick = () => window.location.reload();
  node.append(text, retry);
  container.appendChild(node);
  notices.set(key, node);
}

export function hideNotice(key) {
  notices.get(key)?.remove();
  notices.delete(key);
}
