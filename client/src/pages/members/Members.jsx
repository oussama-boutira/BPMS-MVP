import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  MoreVertical,
  Mail,
  Shield,
  Trash2,
  Search,
} from "lucide-react";
import { organizationAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./Members.css";

export default function Members() {
  const { currentOrganization } = useOrganizationStore();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("user");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (currentOrganization?.id) {
      loadMembers();
    }
  }, [currentOrganization?.id]);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const res = await organizationAPI.getMembers(currentOrganization.id);
      setMembers(res.data.data || []);
    } catch (error) {
      console.error("Failed to load members:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      await organizationAPI.inviteMember(currentOrganization.id, {
        email: inviteEmail,
        role: inviteRole,
      });
      setInviteEmail("");
      setShowInviteModal(false);
      loadMembers();
    } catch (error) {
      console.error("Failed to invite member:", error);
      alert("Failed to invite member");
    }
  };

  const handleRemove = async (userId) => {
    if (!confirm("Are you sure you want to remove this member?")) return;

    try {
      await organizationAPI.removeMember(currentOrganization.id, userId);
      loadMembers();
    } catch (error) {
      console.error("Failed to remove member:", error);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await organizationAPI.updateMemberRole(currentOrganization.id, userId, {
        role: newRole,
      });
      loadMembers();
    } catch (error) {
      console.error("Failed to update role:", error);
    }
  };

  const getRoleBadge = (role) => {
    const badges = {
      admin: "badge-error",
      manager: "badge-warning",
      user: "badge-primary",
    };
    return badges[role] || "badge-primary";
  };

  const filteredMembers = members.filter(
    (m) =>
      m.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.user?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.user?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner large" />
        <p>Loading members...</p>
      </div>
    );
  }

  return (
    <div className="members-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Team Members</h1>
          <p>Manage your organization's team</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowInviteModal(true)}
        >
          <UserPlus size={18} />
          Invite Member
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search members..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="member-count">
          <Users size={18} />
          <span>{members.length} members</span>
        </div>
      </div>

      <div className="members-grid">
        {filteredMembers.map((member) => (
          <div key={member.id} className="member-card">
            <div className="member-avatar">
              {member.user?.first_name?.charAt(0)}
              {member.user?.last_name?.charAt(0)}
            </div>
            <div className="member-info">
              <span className="member-name">
                {member.user?.first_name} {member.user?.last_name}
              </span>
              <span className="member-email">{member.user?.email}</span>
            </div>
            <div className="member-role">
              <select
                value={member.role}
                onChange={(e) =>
                  handleRoleChange(member.user_id, e.target.value)
                }
                className={`role-select ${member.role}`}
              >
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="user">User</option>
              </select>
            </div>
            <button
              className="btn btn-ghost delete-btn"
              onClick={() => handleRemove(member.user_id)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowInviteModal(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Invite Team Member</h2>
            <form onSubmit={handleInvite}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-input"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="user">User</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowInviteModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Mail size={16} />
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
