import { useState } from "react";
import { api } from "../api/client.js";

export default function Upload({ currentId, onUploaded }) {
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file) {
    setError("");
    setBusy(true);
    try {
      await api.uploadFile(file, currentId);
      onUploaded();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {error && <div className="error-text">{error}</div>}
      <div
        className={`dropzone ${drag ? "drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]);
        }}
      >
        {busy ? "Uploading..." : "Drag a file here, or"}
        {!busy && (
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf,text/plain"
            style={{ display: "inline-block", width: "auto", margin: "0 8px" }}
            onChange={(e) => e.target.files[0] && upload(e.target.files[0])}
          />
        )}
      </div>
    </div>
  );
}