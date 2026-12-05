async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    credentials: "include",
    headers: options.body ? { "Content-Type": "application/json" } : {},
    ...options,
  });

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    const message = data?.error?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),

  listFolders: (parentId) =>
    request(`/folders${parentId ? `?parentId=${parentId}` : ""}`),
  createFolder: (body) => request("/folders", { method: "POST", body: JSON.stringify(body) }),
  renameFolder: (id, name) => request(`/folders/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  deleteFolder: (id) => request(`/folders/${id}`, { method: "DELETE" }),

  listFiles: (folderId) =>
    request(`/files${folderId ? `?folderId=${folderId}` : ""}`),
  uploadFile: (file, folderId) => {
    const form = new FormData();
    form.append("file", file);
    if (folderId) form.append("folderId", folderId);
    return fetch("/api/files", { method: "POST", credentials: "include", body: form })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error?.message || "Upload failed");
        return data;
      });
  },
  renameFile: (id, name) => request(`/files/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  deleteFile: (id) => request(`/files/${id}`, { method: "DELETE" }),
  downloadUrl: (id) => `/api/files/${id}/download`,
};