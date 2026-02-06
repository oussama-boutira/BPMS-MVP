import { useState } from "react";
import {
  Settings as SettingsIcon,
  User,
  Building,
  Bell,
  Shield,
  Palette,
  Save,
} from "lucide-react";
import useAuthStore from "../../store/authStore";
import useOrganizationStore from "../../store/organizationStore";
import "./Settings.css";

export default function Settings() {
  const { user, updateProfile } = useAuthStore();
  const { currentOrganization } = useOrganizationStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    email: user?.email || "",
  });

  const [notifications, setNotifications] = useState({
    email_notifications: true,
    task_assigned: true,
    task_completed: true,
    process_updates: true,
  });

  const handleProfileSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        first_name: profile.first_name,
        last_name: profile.last_name,
      });
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Failed to update profile:", error);
      alert("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "organization", label: "Organization", icon: Building },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
  ];

  return (
    <div className="settings-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Settings</h1>
          <p>Manage your account and preferences</p>
        </div>
      </div>

      <div className="settings-layout">
        <nav className="settings-nav">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="settings-content">
          {activeTab === "profile" && (
            <div className="settings-section">
              <h2>Profile Settings</h2>
              <p className="section-desc">Update your personal information</p>

              <div className="profile-header">
                <div className="profile-avatar">
                  {profile.first_name?.charAt(0)}
                  {profile.last_name?.charAt(0)}
                </div>
                <div className="profile-info">
                  <span className="profile-name">
                    {profile.first_name} {profile.last_name}
                  </span>
                  <span className="profile-email">{profile.email}</span>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profile.first_name}
                    onChange={(e) =>
                      setProfile({ ...profile, first_name: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profile.last_name}
                    onChange={(e) =>
                      setProfile({ ...profile, last_name: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={profile.email}
                  disabled
                />
                <small className="form-hint">Email cannot be changed</small>
              </div>

              <button
                className="btn btn-primary"
                onClick={handleProfileSave}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}

          {activeTab === "organization" && (
            <div className="settings-section">
              <h2>Organization Settings</h2>
              <p className="section-desc">Manage your organization details</p>

              <div className="org-card">
                <div className="org-icon">
                  <Building size={24} />
                </div>
                <div className="org-info">
                  <span className="org-name">
                    {currentOrganization?.name || "No organization"}
                  </span>
                  <span className="org-slug">
                    {currentOrganization?.slug || "-"}
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Organization Name</label>
                <input
                  type="text"
                  className="form-input"
                  defaultValue={currentOrganization?.name}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Slug</label>
                <input
                  type="text"
                  className="form-input"
                  defaultValue={currentOrganization?.slug}
                />
              </div>

              <button className="btn btn-primary">
                <Save size={16} />
                Save Changes
              </button>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="settings-section">
              <h2>Notification Preferences</h2>
              <p className="section-desc">
                Control how you receive notifications
              </p>

              <div className="toggle-list">
                <div className="toggle-item">
                  <div className="toggle-info">
                    <span className="toggle-label">Email Notifications</span>
                    <span className="toggle-desc">
                      Receive notifications via email
                    </span>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.email_notifications}
                      onChange={(e) =>
                        setNotifications({
                          ...notifications,
                          email_notifications: e.target.checked,
                        })
                      }
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="toggle-item">
                  <div className="toggle-info">
                    <span className="toggle-label">Task Assigned</span>
                    <span className="toggle-desc">
                      When a task is assigned to you
                    </span>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.task_assigned}
                      onChange={(e) =>
                        setNotifications({
                          ...notifications,
                          task_assigned: e.target.checked,
                        })
                      }
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="toggle-item">
                  <div className="toggle-info">
                    <span className="toggle-label">Task Completed</span>
                    <span className="toggle-desc">
                      When a task you're watching is completed
                    </span>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.task_completed}
                      onChange={(e) =>
                        setNotifications({
                          ...notifications,
                          task_completed: e.target.checked,
                        })
                      }
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>

                <div className="toggle-item">
                  <div className="toggle-info">
                    <span className="toggle-label">Process Updates</span>
                    <span className="toggle-desc">
                      Updates on processes you initiated
                    </span>
                  </div>
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={notifications.process_updates}
                      onChange={(e) =>
                        setNotifications({
                          ...notifications,
                          process_updates: e.target.checked,
                        })
                      }
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="settings-section">
              <h2>Appearance</h2>
              <p className="section-desc">Customize how BPMS looks</p>

              <div className="theme-options">
                <div className="theme-card active">
                  <div className="theme-preview light"></div>
                  <span>Light</span>
                </div>
                <div className="theme-card">
                  <div className="theme-preview dark"></div>
                  <span>Dark</span>
                </div>
                <div className="theme-card">
                  <div className="theme-preview system"></div>
                  <span>System</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
