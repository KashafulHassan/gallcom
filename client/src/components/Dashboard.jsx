import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client.js";
import FolderTree from "../components/FolderTree.jsx";
import FileList from "../components/FileList.jsx";
import Upload from "../components/Upload.jsx";

export default function Dashboard({ user, onLogout }) {
  const [currentId, setCurrentId] = useState(null);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [f, filesData] = await Promise.all([
        api.listFolders(currentId),
        api.listFiles(currentId),
      ]);
      setFolders(f.folders);
      setFiles(filesData.files);
      // Remember the current folder's name for the breadcrumb
      if (currentId) {
        const all = await api.listFolders(null); // fetch root level to find name is not enough;
        // keep it simple: store the name when navigating instead (see below)
      }
      setError("");
    } catch (err) {
      if (err.message.includes("401") || err.message.includes("session")) onLogout();
      setError(err.message);
    }
  }, [currentId, onLogout]);

  useEffect(() => { refresh(); }, [refresh]);

  return (
    <div className="app-shell">
      <div className="toolbar bars" style={{ padding: "12px 16px", borderRadius: 10 }}>
        <strong style={{ color: "var(--accent-glow)" }}>GallCom</strong>
        <span className="muted">{user.name} ({user.email})</span>
        <button className="secondary" onClick={onLogout} style={{ marginLeft: "auto" }}>Log out</button>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="layout" style={{ marginTop: 16 }}>
        <FolderTree
          currentId={currentId}
          onSelect={setCurrentId}
          folders={folders}
          onRefresh={refresh}
        />
        <div>
          <Upload currentId={currentId} onUploaded={refresh} />
          <FileList files={files} currentId={currentId} onRefresh={refresh} />
        </div>
      </div>
    </div>
  );
}