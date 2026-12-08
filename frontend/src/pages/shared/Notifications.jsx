import { useState } from "react";
import { Link } from "react-router-dom";
import {
  getNotifications,
  markRead,
  markAllRead,
} from "../../api/notificationApi";
import { usePolling } from "../../hooks/usePolling";
import PageShell from "../../components/layout/PageShell";
import Card from "../../components/ui/Card";
import { relativeTime } from "../../utils/formatters";
export default function Notifications() {
  const [unread, setUnread] = useState(false),
    [items, setItems] = useState([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const load = async () => {
    try {
      setItems(await getNotifications(unread));
      setError("");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  usePolling(load);
  return (
    <PageShell>
      <h1>Notifications</h1>
      <label className="d-block mb-3">
        <input
          type="checkbox"
          checked={unread}
          onChange={async (e) => {
            setUnread(e.target.checked);
            try {
              setItems(await getNotifications(e.target.checked));
              setError("");
            } catch (error) {
              setError(error.message);
            }
          }}
        />{" "}
        Unread only
      </label>
      <button
        className="qf-btn qf-btn-surface mb-3"
        onClick={async () => {
          try {
            await markAllRead();
            await load();
          } catch (error) {
            setError(error.message);
          }
        }}
      >
        Mark all as read
      </button>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading notifications…</p>
      ) : (
        !items.length && <p>You’re all caught up.</p>
      )}
      {items.map((item) => (
        <Card key={item.id} className="p-3 mb-3">
          <strong>
            {!item.is_read ? "● " : ""}
            {item.title}
          </strong>
          <p>{item.message}</p>
          <small>{relativeTime(item.created_at)}</small>{" "}
          <Link
            to={item.link}
            onClick={() => markRead(item.id).catch(() => {})}
          >
            Open
          </Link>
        </Card>
      ))}
    </PageShell>
  );
}
