import { useState } from "react";
import { updateProfile } from "../../api/authApi";
import PageShell from "../../components/layout/PageShell";
import Card from "../../components/ui/Card";
import ImageUpload from "../../components/upload/ImageUpload";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  return (
    <PageShell>
      <Card className="qf-auth-panel">
        <h1 className="h2">Your profile</h1>
        <p>
          {user.email} · {user.role}
        </p>
        <ImageUpload
          label="Avatar"
          path="/auth/avatar/"
          value={avatar}
          onChange={(value) => {
            setAvatar(value);
            refreshUser().catch((error) => showToast(error.message, "error"));
          }}
        />
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await updateProfile(name);
              await refreshUser().catch((error) =>
                showToast(error.message, "error"),
              );
              showToast("Profile saved.", "success");
            } catch (error) {
              showToast(error.message, "error");
            } finally {
              setSaving(false);
            }
          }}
        >
          <label className="form-label">
            Display name
            <input
              className="form-control"
              required
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button className="qf-btn qf-btn-primary" disabled={saving}>
            Save profile
          </button>
        </form>
      </Card>
    </PageShell>
  );
}
