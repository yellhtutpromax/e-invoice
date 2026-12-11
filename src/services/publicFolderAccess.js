const DATABASE = 'mesoft-local-reports';
const STORE = 'folder-handles';
const KEY = 'public';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Folder storage is blocked.'));
  });
}

async function storedFolder(mode, handle) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const store = transaction.objectStore(STORE);
      const request = mode === 'readonly' ? store.get(KEY) : store.put(handle, KEY);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function loadPublicFolder() {
  try {
    const folder = await storedFolder('readonly');
    return folder?.kind === 'directory' && folder.name.toLowerCase() === 'public' ? folder : null;
  } catch {
    return null;
  }
}

export async function rememberPublicFolder(folder) {
  try {
    await storedFolder('readwrite', folder);
    return true;
  } catch {
    // Browser storage restrictions must not prevent the current save.
    return false;
  }
}
