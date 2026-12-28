import { student } from "../../api";
import { Empty, Panel } from "../../components/ui";
import { useData } from "../../data";
import { timeAgo } from "../../lib";

export default function Notifications() {
  const { notifications, act } = useData();
  if (!notifications.length) return <Empty title="No notifications">You get one when a company approves or rejects your application.</Empty>;
  const unread = notifications.filter((n) => !n.isRead);
  const markRead = (items) => act(() => Promise.all(items.map((n) => student.markRead(n._id))));
  return (
    <Panel
      title={unread.length ? `${unread.length} unread` : "All read"}
      action={unread.length > 1 && <button className="btn" onClick={() => markRead(unread)}>Mark all as read</button>}
    >
      <ul className="entries">
        {notifications.map((n) => (
          <li key={n._id} className={n.isRead ? "read" : ""}>
            <i className={`mark ${n.type === "application_approved" ? "approved" : "rejected"}`} />
            <div><strong>{n.message}</strong><p className="dim">{timeAgo(n.createdAt)}</p></div>
            {!n.isRead && <button className="btn" onClick={() => markRead([n])}>Mark as read</button>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
