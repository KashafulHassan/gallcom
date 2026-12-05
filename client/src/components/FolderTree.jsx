import { useState } from "react";
import { api } from "../api/client.js";

export default function FolderTree({ currentId, currentName, onSelect, folders, onRefresh }) {
  const [newName, setNewName] = useState("");

  async function createFolder(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await api.createFolder({ name: newName.trim(), parentId: currentId || undefined });
      setNewName("");
      onRefresh();
    } catch (err) {
      alert(err.message);
    }
  }

  async function removeFolder(id, name) {
    if (!window.confirm(`Delete folder "${name}" and everything inside it?`)) return;
    await api.deleteFolder(id);
    onRefresh();
  }

  return (
    <div className="card">
      <h1 style={{ fontSize: 18 }}>Folders</h1>

      {/* Breadcrumb path: shows where you are */}
      <div className="muted" style={{ marginBottom: 8 }}>
        <span className="tree-item" style={{ display: "inline", padding: "2px 4px" }}
              onClick={() => onSelect(null)}>
          root
        </span>
        {currentId && (
          <>
            {" / "}
            <strong style={{ color: "var(--accent-glow)" }}>{currentName}</strong>
          </>
        )}
      </div>

      {folders.length === 0 && <div className="muted">No subfolders here.</div>}
      {folders.map((f) => (
        <div key={f.id} className="tree-item">
          <span onClick={() => onSelect(f.id)}>{f.name}</span>
          <button className="danger" onClick={() => removeFolder(f.id, f.name)}>x</button>
        </div>
      ))}

      <form onSubmit={createFolder} style={{ marginTop: 12 }}>
        <input placeholder={currentId ? "New subfolder name" : "New folder name"}
               value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button style={{ width: "100%" }}>Create folder</button>
      </form>
    </div>
  );
}