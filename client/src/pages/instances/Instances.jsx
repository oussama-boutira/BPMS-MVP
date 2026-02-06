import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PlayCircle,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Filter,
  Search,
  Eye,
} from "lucide-react";
import { instanceAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./Instances.css";

export default function Instances() {
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizationStore();
  const [instances, setInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (currentOrganization?.id) {
      loadInstances();
    }
  }, [currentOrganization?.id]);

  const loadInstances = async () => {
    setLoading(true);
    try {
      const res = await instanceAPI.getAll(currentOrganization.id);
      setInstances(res.data.data || []);
    } catch (error) {
      console.error("Failed to load instances:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    const icons = {
      in_progress: <Clock size={16} className="status-icon in-progress" />,
      completed: <CheckCircle size={16} className="status-icon completed" />,
      rejected: <XCircle size={16} className="status-icon rejected" />,
      cancelled: <AlertCircle size={16} className="status-icon cancelled" />,
      pending: <Clock size={16} className="status-icon pending" />,
    };
    return icons[status] || icons.pending;
  };

  const getStatusBadge = (status) => {
    const badges = {
      in_progress: "badge-primary",
      completed: "badge-success",
      rejected: "badge-error",
      cancelled: "badge-warning",
      pending: "badge-warning",
    };
    return badges[status] || "badge-primary";
  };

  const filteredInstances = instances.filter((inst) => {
    const matchesSearch = inst.workflow_name
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || inst.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner large" />
        <p>Loading processes...</p>
      </div>
    );
  }

  return (
    <div className="instances-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Process Instances</h1>
          <p>Track and manage running processes</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search processes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-tabs">
          {["all", "in_progress", "completed", "rejected"].map((status) => (
            <button
              key={status}
              className={`filter-tab ${statusFilter === status ? "active" : ""}`}
              onClick={() => setStatusFilter(status)}
            >
              {status === "all" ? "All" : status.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {filteredInstances.length === 0 ? (
        <div className="empty-state">
          <PlayCircle size={48} />
          <h3>No processes yet</h3>
          <p>Start a workflow to create a new process instance</p>
          <Link to="/workflows" className="btn btn-primary">
            View Workflows
          </Link>
        </div>
      ) : (
        <div className="instances-table">
          <table>
            <thead>
              <tr>
                <th>Workflow</th>
                <th>Current Step</th>
                <th>Initiated By</th>
                <th>Started</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInstances.map((instance) => (
                <tr key={instance.id}>
                  <td>
                    <div className="workflow-info">
                      <PlayCircle size={16} className="text-primary" />
                      <span>{instance.workflow_name}</span>
                    </div>
                  </td>
                  <td>{instance.current_step_name || "-"}</td>
                  <td>{instance.initiated_by_name || "Unknown"}</td>
                  <td>{new Date(instance.started_at).toLocaleDateString()}</td>
                  <td>
                    <span
                      className={`badge ${getStatusBadge(instance.status)}`}
                    >
                      {getStatusIcon(instance.status)}
                      {instance.status.replace("_", " ")}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost"
                      onClick={() => navigate(`/instances/${instance.id}`)}
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
