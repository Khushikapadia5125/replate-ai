import { useState, useEffect, useRef } from "react";
import { getMyNotifications, markNotificationRead, markAllNotificationsRead } from "../api/notifications.js";

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const loadNotifications = async () => {
    try {
      const { data } = await getMyNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      console.error("Failed to load notifications", err);
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = () => setOpen((prev) => !prev);

  const handleMarkOne = async (id) => {
    try {
      await markNotificationRead(id);
      loadNotifications();
    } catch (err) {
      console.error("Failed to mark notification as read", err);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      loadNotifications();
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  const timeAgo = (dateStr) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <div className="notif-bell" ref={dropdownRef}>
      <button className="notif-bell__trigger" onClick={handleToggle} aria-label="Notifications">
        🔔
        {unreadCount > 0 && <span className="notif-bell__badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown__header">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <button className="notif-dropdown__mark-all" onClick={handleMarkAll}>
                Mark all as read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="notif-dropdown__empty">No notifications yet.</p>
          ) : (
            <div className="notif-dropdown__list">
              {notifications.slice(0, 15).map((n) => (
                <div
                  key={n._id}
                  className={`notif-item ${n.isRead ? "" : "notif-item--unread"}`}
                  onClick={() => !n.isRead && handleMarkOne(n._id)}
                >
                  <p className="notif-item__message">{n.message}</p>
                  <span className="notif-item__time">{timeAgo(n.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;