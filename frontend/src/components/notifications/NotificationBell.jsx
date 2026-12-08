import { Bell } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} from "../../api/notificationApi";
import { usePolling } from "../../hooks/usePolling";
import { useToast } from "../../hooks/useToast";
import { relativeTime } from "../../utils/formatters";
export default function NotificationBell() {
  const [count, setCount] = useState(0),
    [open, setOpen] = useState(false),
    [items, setItems] = useState([]),
    [error, setError] = useState("");
  const previous = useRef(null);
  const { showToast } = useToast();
  const navigate = useNavigate();
  usePolling(async () => {
    try {
      const data = await getUnreadCount();
      if (previous.current !== null && data.count > previous.current)
        showToast("You have a new notification.", "success");
      previous.current = data.count;
      setCount(data.count);
      if (open) setItems(await getNotifications());
    } catch (error) {
      if (open) setError(error.message);
    }
  });
  const load = async () => {
    setOpen(!open);
    if (!open) {
      try {
        setItems(await getNotifications());
        setError("");
      } catch (error) {
        setError(error.message);
      }
    }
  };
  return (
    <div className="notification-wrapper">
      <button
        className="qf-btn qf-btn-surface qf-btn-sm"
        onClick={load}
        aria-label={`Notifications, ${count} unread`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {count > 0 && <span>{count}</span>}
      </button>
      {open && (
        <section
          className="notification-panel qf-card p-3"
          aria-label="Notifications"
        >
          <div className="d-flex justify-content-between">
            <strong>Notifications</strong>
            <button
              className="qf-btn qf-btn-sm"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
            >
              Close
            </button>
          </div>
          <button
            className="qf-btn qf-btn-surface qf-btn-sm my-2"
            onClick={async () => {
              try {
                await markAllRead();
                setCount(0);
                setItems(await getNotifications());
              } catch (error) {
                setError(error.message);
              }
            }}
          >
            Mark all as read
          </button>
          {error && <p role="alert">{error}</p>}
          {!items.length && <p>You’re all caught up.</p>}
          {items.map((item) => (
            <button
              key={item.id}
              className="notification-item"
              onClick={async () => {
                try {
                  await markRead(item.id);
                  setCount((await getUnreadCount()).count);
                  setOpen(false);
                  navigate(item.link);
                } catch (error) {
                  setError(error.message);
                }
              }}
            >
              <strong>
                {!item.is_read ? "● " : ""}
                {item.title}
              </strong>
              <span>{item.message}</span>
              <small>{relativeTime(item.created_at)}</small>
            </button>
          ))}
          <Link to="/notifications" onClick={() => setOpen(false)}>
            All notifications
          </Link>
        </section>
      )}
    </div>
  );
}
