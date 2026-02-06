import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  GitBranch,
  Edit,
  Trash2,
  PlayCircle,
  MoreVertical,
  Search,
  Filter,
} from "lucide-react";
import { workflowAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./Workflows.css";

export default function Workflows() {
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizationStore();
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (currentOrganization?.id) {
      console.log("Loading workflows for org:", currentOrganization.id);
      loadWorkflows();
    } else {
      console.log("No organization selected yet, waiting...");
    }
  }, [currentOrganization?.id]);

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      console.log("Fetching workflows from API...");
      const res = await workflowAPI.getAll(currentOrganization.id);
      console.log("Workflows API response:", res.data);
      setWorkflows(res.data.data || []);
    } catch (error) {
      console.error("Failed to load workflows:", error);
      console.error("Error response:", error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this workflow?")) return;

    try {
      await workflowAPI.delete(currentOrganization.id, id);
      setWorkflows(workflows.filter((w) => w.id !== id));
    } catch (error) {
      console.error("Failed to delete workflow:", error);
    }
  };

  const filteredWorkflows = workflows.filter((w) => {
    const matchesSearch = w.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || w.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const badges = {
      active: "badge-success",
      draft: "badge-warning",
      archived: "badge-error",
    };
    return badges[status] || "badge-primary";
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner large" />
        <p>Loading workflows...</p>
      </div>
    );
  }

  return (
    <div className="workflows-page">
      <div className="page-header">
        <div className="header-content">
          <h1>Workflows</h1>
          <p>Design and manage your business processes</p>
        </div>
        <Link to="/workflows/new" className="btn btn-primary">
          <Plus size={18} />
          New Workflow
        </Link>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search workflows..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <Filter size={18} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {filteredWorkflows.length === 0 ? (
        <div className="empty-state">
          <GitBranch size={48} />
          <h3>No workflows yet</h3>
          <p>Create your first workflow to get started</p>
          <Link to="/workflows/new" className="btn btn-primary">
            <Plus size={18} />
            Create Workflow
          </Link>
        </div>
      ) : (
        <div className="workflows-grid">
          {filteredWorkflows.map((workflow) => (
            <div key={workflow.id} className="workflow-card">
              <div className="workflow-header">
                <div className="workflow-icon">
                  <GitBranch size={20} />
                </div>
                <span className={`badge ${getStatusBadge(workflow.status)}`}>
                  {workflow.status}
                </span>
              </div>

              <h3>{workflow.name}</h3>
              <p>{workflow.description || "No description"}</p>

              <div className="workflow-meta">
                <span>{workflow.step_count || 0} steps</span>
                <span>•</span>
                <span>
                  {new Date(workflow.created_at).toLocaleDateString()}
                </span>
              </div>

              <div className="workflow-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate(`/workflows/${workflow.id}`)}
                >
                  <Edit size={16} />
                  Edit
                </button>
                {workflow.status === "active" && (
                  <button
                    className="btn btn-primary"
                    onClick={() =>
                      navigate(`/instances/new?workflow=${workflow.id}`)
                    }
                  >
                    <PlayCircle size={16} />
                    Start
                  </button>
                )}
                <button
                  className="btn btn-ghost"
                  onClick={() => handleDelete(workflow.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
