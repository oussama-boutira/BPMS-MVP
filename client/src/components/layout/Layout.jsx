import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  GitBranch,
  PlayCircle,
  Bell,
  Settings,
  Users,
  LogOut,
  Calendar,
  FileText,
  BarChart3,
} from "lucide-react";
import useAuthStore from "../../store/authStore";
import useOrganizationStore from "../../store/organizationStore";
import useNotificationStore from "../../store/notificationStore";
import "./Layout.css";

const navItems = [
  { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/workflows", icon: GitBranch, label: "Workflows" },
  { path: "/instances", icon: PlayCircle, label: "Processes" },
  { path: "/calendar", icon: Calendar, label: "Calendar" },
  { path: "/reports", icon: BarChart3, label: "Reports" },
  { path: "/members", icon: Users, label: "Members" },
  { path: "/settings", icon: Settings, label: "Settings" },
];

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { organizations, currentOrganization } = useOrganizationStore();
  const { unreadCount } = useNotificationStore();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Get current date info
  const today = new Date();
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const dayNames = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div className="layout">
      {/* Left Sidebar - Icons Only */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <GitBranch size={24} />
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-icon ${location.pathname === item.path ? "active" : ""}`}
              title={item.label}
            >
              <item.icon size={20} />
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="nav-icon" onClick={handleLogout} title="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">{children}</main>

      {/* Right Sidebar */}
      <aside className="right-sidebar">
        {/* User Profile */}
        <div className="user-profile">
          <div className="user-avatar">
            {user?.first_name?.charAt(0)}
            {user?.last_name?.charAt(0)}
          </div>
          <div className="user-info">
            <span className="user-name">
              {user?.first_name} {user?.last_name}
            </span>
            <span className="user-role">
              {currentOrganization?.name || "Member"}
            </span>
          </div>
          <button
            className="notification-btn"
            onClick={() => navigate("/notifications")}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </button>
        </div>

        {/* Calendar Widget */}
        <div className="calendar-widget">
          <div className="calendar-header">
            <span className="calendar-month">
              {monthNames[today.getMonth()]}
            </span>
          </div>
          <div className="calendar-days">
            {dayNames.map((day) => (
              <span key={day} className="day-name">
                {day}
              </span>
            ))}
          </div>
          <div className="calendar-dates">
            {Array.from({ length: 7 }, (_, i) => {
              const date = new Date(today);
              date.setDate(today.getDate() - today.getDay() + i);
              const isToday = date.getDate() === today.getDate();
              return (
                <span key={i} className={`date-num ${isToday ? "today" : ""}`}>
                  {date.getDate()}
                </span>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="action-cards">
            <div className="action-card workflows">
              <FileText size={20} />
              <span>Workflows</span>
              <small>{organizations?.length || 0} active</small>
            </div>
            <div className="action-card processes">
              <PlayCircle size={20} />
              <span>Processes</span>
              <small>View all</small>
            </div>
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="recent-section">
          <h3>Your Tasks</h3>
          <div className="task-items">
            <div className="task-item">
              <div className="task-icon pending"></div>
              <div className="task-details">
                <span className="task-title">Review pending</span>
                <small>2 items waiting</small>
              </div>
            </div>
            <div className="task-item">
              <div className="task-icon completed"></div>
              <div className="task-details">
                <span className="task-title">Completed today</span>
                <small>5 items done</small>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
