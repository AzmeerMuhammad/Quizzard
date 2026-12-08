import { useState } from "react";
import { uploadImage, removeImage } from "../../api/uploadApi";
import { useToast } from "../../hooks/useToast";
export default function ImageUpload({
  path,
  value,
  onChange,
  label = "Image",
  onFile,
}) {
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  const run = async (file) => {
    if (
      file &&
      (file.size > 2097152 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    ) {
      showToast("Choose a JPEG, PNG or WebP under 2 MB.", "error");
      return;
    }
    if (onFile) {
      onFile(file, file ? URL.createObjectURL(file) : null);
      return;
    }
    setBusy(true);
    try {
      const data = file
        ? await uploadImage(path, file)
        : await removeImage(path);
      onChange(Object.values(data)[0]);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className="image-upload mb-3"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files[0]) run(e.dataTransfer.files[0]);
      }}
    >
      <label className="form-label">
        {label} (JPEG, PNG, WebP · max 2 MB)
        <input
          className="form-control"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => {
            if (e.target.files[0]) run(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </label>
      {value && (
        <div>
          <img src={value} alt={label} className="upload-preview" />
          <button
            type="button"
            className="qf-btn qf-btn-surface"
            disabled={busy}
            onClick={() => run(null)}
          >
            Remove image
          </button>
        </div>
      )}
      {busy && <p role="status">Saving image…</p>}
    </div>
  );
}
