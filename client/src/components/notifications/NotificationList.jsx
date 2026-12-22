import NotificationEmpty from "./NotificationEmpty";
import NotificationItem from "./NotificationItem";
import NotificationSkeleton from "./NotificationSkeleton";

function NotificationList({
  notifications = [],
  loading = false,
  onRead,
  onDelete,
  onNavigate,
  emptyTitle,
  emptyDescription,
}) {
  if (loading) return <NotificationSkeleton />;
  if (notifications.length === 0) {
    return (
      <NotificationEmpty
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <ul className="divide-y divide-velvet-line/10">
      {notifications.map((notification) => (
        <li key={notification._id}>
          <NotificationItem
            notification={notification}
            onRead={onRead}
            onDelete={onDelete}
            onNavigate={onNavigate}
          />
        </li>
      ))}
    </ul>
  );
}

export default NotificationList;
