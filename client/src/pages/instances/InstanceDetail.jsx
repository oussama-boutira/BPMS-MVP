import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Send,
  User,
  AlertTriangle,
} from "lucide-react";
import { instanceAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./InstanceDetail.css";

export default function InstanceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizationStore();
  const [instance, setInstance] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentOrganization?.id && id) {
      loadInstance();
    }
  }, [currentOrganization?.id, id]);

  const loadInstance = async () => {
    setLoading(true);
    try {
      const [instRes, histRes] = await Promise.all([
        instanceAPI.getById(currentOrganization.id, id),
        instanceAPI.getHistory(currentOrganization.id, id),
      ]);
      setInstance(instRes.data.data);
      setHistory(histRes.data.data || []);
    } catch (error) {
      console.error("Failed to load instance:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action) => {
    setSubmitting(true);
    try {
      await instanceAPI.executeAction(currentOrganization.id, id, {
        action,
        comment: comment || undefined,
      });
      setComment("");
      loadInstance();
    } catch (error) {
      console.error("Failed to execute action:", error);
      alert("Failed to execute action");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm("Are you sure you want to cancel this process?")) return;

    try {
      await instanceAPI.cancel(currentOrganization.id, id);
      loadInstance();
    } catch (error) {
      console.error("Failed to cancel:", error);
    }
  };

  const addComment = async () => {
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      await instanceAPI.addComment(currentOrganization.id, id, { comment });
      setComment("");
      loadInstance();
    } catch (error) {
      console.error("Failed to add comment:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const getActionIcon = (action) => {
    const icons = {
      started: <Clock size={16} />,
      approved: <CheckCircle size={16} />,
      rejected: <XCircle size={16} />,
      commented: <MessageSquare size={16} />,
      cancelled: <AlertTriangle size={16} />,
    };
    return icons[action] || <Clock size={16} />;
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner large" />
        <p>Loading process...</p>
      </div>
    );
  }

  if (!instance) {
    return (
      <div className="empty-state">
        <h3>Process not found</h3>
        <button
          className="btn btn-primary"
          onClick={() => navigate("/instances")}
        >
          Back to Processes
        </button>
      </div>
    );
  }

  return (
    <div className="instance-detail">
      <div className="detail-header">
        <button
          className="btn btn-ghost"
          onClick={() => navigate("/instances")}
        >
          <ArrowLeft size={18} />
        </button>
        <div className="header-info">
          <h1>{instance.workflow_name}</h1>
          <span
            className={`badge badge-${instance.status === "completed" ? "success" : instance.status === "rejected" ? "error" : "primary"}`}
          >
            {instance.status.replace("_", " ")}
          </span>
        </div>
      </div>

      <div className="detail-content">
        <div className="main-panel">
          {/* Current Step */}
          {instance.status === "in_progress" && instance.current_step_name && (
            <div className="current-step-card">
              <h3>Current Step: {instance.current_step_name}</h3>
              <p>Type: {instance.current_step_type}</p>

              <div className="action-buttons">
                <button
                  className="btn btn-primary"
                  onClick={() => handleAction("approve")}
                  disabled={submitting}
                >
                  <CheckCircle size={16} />
                  Approve
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleAction("reject")}
                  disabled={submitting}
                >
                  <XCircle size={16} />
                  Reject
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={handleCancel}
                  disabled={submitting}
                >
                  Cancel Process
                </button>
              </div>
            </div>
          )}

          {/* Instance Data */}
          <div className="data-card">
            <h3>Process Data</h3>
            <pre className="data-preview">
              {JSON.stringify(instance.data, null, 2)}
            </pre>
          </div>

          {/* Comment Box */}
          <div className="comment-box">
            <textarea
              placeholder="Add a comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button
              className="btn btn-primary"
              onClick={addComment}
              disabled={!comment.trim() || submitting}
            >
              <Send size={16} />
              Send
            </button>
          </div>
        </div>

        {/* History Timeline */}
        <div className="history-panel">
          <h3>History</h3>
          <div className="timeline">
            {history.map((entry, index) => (
              <div
                key={entry.id || index}
                className={`timeline-item ${entry.action}`}
              >
                <div className="timeline-icon">
                  {getActionIcon(entry.action)}
                </div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <span className="action-label">{entry.action}</span>
                    <span className="timestamp">
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </div>
                  {entry.step_name && (
                    <span className="step-label">{entry.step_name}</span>
                  )}
                  <span className="actor">
                    <User size={12} />
                    {entry.actor_name || "System"}
                  </span>
                  {entry.comment && (
                    <p className="comment-text">{entry.comment}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
