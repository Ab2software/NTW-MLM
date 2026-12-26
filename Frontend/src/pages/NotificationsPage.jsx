import React, { useEffect, useState } from 'react';
import api from '../api/client';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);

  const load = () => api.get('/notifications').then((res) => setNotifications(res.data.notifications || []));

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Notifications</h1>
        <button onClick={markAll} className="text-xs font-semibold text-yellow-600 hover:underline">
          Mark all as read
        </button>
      </div>
      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n._id}
            className={`p-4 rounded-2xl border ${n.isRead ? 'bg-neutral-900 border-neutral-800' : 'bg-yellow-400/10/60 border-yellow-400/40'}`}
          >
            <div className="flex items-center justify-between">
              <p className="font-bold text-sm text-white">{n.title}</p>
              <span className="text-[11px] text-neutral-500">{new Date(n.createdAt).toLocaleString()}</span>
            </div>
            <p className="mt-1 text-xs text-neutral-300">{n.message}</p>
          </div>
        ))}
        {notifications.length === 0 && <p className="text-sm text-neutral-500">No notifications yet.</p>}
      </div>
    </div>
  );
}
