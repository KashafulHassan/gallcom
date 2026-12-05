import { useState } from "react";
import { api } from "../api/client.js";

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function FileList({ files, currentId, onRefresh }) {
  const [renaming, setRenaming] = useState(null);
  const [newName, setNewName] = useState("");

  async function remove(id, name) {
    if (!window.confirm(`Delete file "${name}"?`)) return;
    await api.deleteFile(id);
    onRefresh();
  }

  async function submitRename(e) {
    e.preventDefault();
    await api.renameFile(renaming, newName);
    setRenaming(null);
    onRefresh();
  }

  if (files.length === 0) {
    return <div className="card muted">No files here yet. Upload one below.</div>;
  }

  return (
    <div className="card">
      {files.map((f) => (
        <div key={f.id} className="file-row">
          <div>
            {renaming === f.id ? (
              <form onSubmit={submitRename}>
                <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} />
              </form>
            ) : (
              <div className="name">{f.name}</div>
            )}
            <div className="meta">{f.mimeType} · {formatSize(f.sizeBytes)}</div>
          </div>
          <div className="row-actions">
            {renaming === f.id ? (
              <button onClick={submitRename}>Save</button>
            ) : (
              <button className="secondary" onClick={() => { setRenaming(f.id); setNewName(f.name); }}>Rename</button>
            )}
            <a href={api.downloadUrl(f.id)} download>
              <button className="secondary">Download</button>
            </a>
            <button className="danger" onClick={() => remove(f.id, f.name)}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}