import { useEffect, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Heart,
} from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardAPI } from "../../services/api";
import useOrganizationStore from "../../store/organizationStore";
import "./Dashboard.css";

export default function Dashboard() {
  const { currentOrganization } = useOrganizationStore();
  const [stats, setStats] = useState(null);
  const [myTasks, setMyTasks] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentOrganization?.id) {
      loadDashboardData();
    }
  }, [currentOrganization?.id]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, tasksRes, perfRes] = await Promise.all([
        dashboardAPI.getStats(currentOrganization.id),
        dashboardAPI.getMyTasks(currentOrganization.id),
        dashboardAPI.getWorkflowPerformance(currentOrganization.id),
      ]);

      setStats(statsRes.data.data);
      setMyTasks(tasksRes.data.data || []);
      setPerformance(perfRes.data.data || []);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!currentOrganization) {
    return (
      <div className="dashboard-empty">
        <Activity size={48} />
        <h2>No Organization Selected</h2>
        <p>Create or select an organization to get started.</p>
        <Link to="/organizations/new" className="btn btn-primary">
          Create Organization
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner large" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Main Stats Chart Card */}
      <div className="main-chart-card">
        <div className="chart-header">
          <h2>Statistics of your workflows</h2>
          <div className="chart-controls">
            <button className="chart-btn active">2026</button>
            <select className="chart-select">
              <option>Monthly</option>
              <option>Weekly</option>
            </select>
          </div>
        </div>
        <div className="chart-area">
          {/* Simulated chart visualization */}
          <svg viewBox="0 0 600 150" className="stats-chart">
            <defs>
              <linearGradient
                id="chartGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="rgba(13, 148, 136, 0.3)" />
                <stop offset="100%" stopColor="rgba(13, 148, 136, 0)" />
              </linearGradient>
            </defs>
            <path
              d="M0,120 Q50,100 100,90 T200,70 T300,80 T400,40 T500,60 T600,50 L600,150 L0,150 Z"
              fill="url(#chartGradient)"
            />
            <path
              d="M0,120 Q50,100 100,90 T200,70 T300,80 T400,40 T500,60 T600,50"
              fill="none"
              stroke="#0d9488"
              strokeWidth="2"
            />
            <circle cx="400" cy="40" r="6" fill="#0d9488" />
            <text x="410" y="35" className="chart-label">
              Peak: {stats?.instances?.total || 0}
            </text>
          </svg>
        </div>
      </div>

      {/* Promo Banner */}
      <div className="promo-banner">
        <div className="promo-content">
          <span className="promo-tag">Today</span>
          <h3>10% faster processes</h3>
          <p>with automated workflows</p>
        </div>
        <div className="promo-decoration"></div>
      </div>

      {/* Stats Grid */}
      <div className="stats-row">
        {/* Heart Rate Style Card - Active Processes */}
        <div className="stat-card-large">
          <div className="stat-card-header">
            <Heart className="stat-icon" size={20} />
            <span>Active processes</span>
          </div>
          <div className="stat-big-number">
            {stats?.instances?.in_progress || 0}
          </div>
          <div className="mini-chart">
            <svg viewBox="0 0 100 30" preserveAspectRatio="none">
              <path
                d="M0,15 L10,15 L15,5 L20,25 L25,10 L30,20 L35,15 L100,15"
                fill="none"
                stroke="#0d9488"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>

        {/* Activity Chart Card */}
        <div className="stat-card-large">
          <div className="stat-card-header">
            <Activity className="stat-icon" size={20} />
            <span>Your activity</span>
            <select className="mini-select">
              <option>Month</option>
              <option>Week</option>
            </select>
          </div>
          <div className="bar-chart">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => (
              <div key={day} className="bar-group">
                <div
                  className="bar"
                  style={{ height: `${20 + Math.random() * 60}%` }}
                ></div>
                <div
                  className="bar secondary"
                  style={{ height: `${10 + Math.random() * 40}%` }}
                ></div>
                <span>{day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats-grid">
        <div className="quick-stat-card">
          <div className="stat-icon-wrap success">
            <CheckCircle size={18} />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {stats?.instances?.completed || 0}
            </span>
            <span className="stat-label">Completed</span>
          </div>
        </div>

        <div className="quick-stat-card">
          <div className="stat-icon-wrap warning">
            <Clock size={18} />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {stats?.avgCompletionTimeHours || 0}h
            </span>
            <span className="stat-label">Avg. Time</span>
          </div>
        </div>

        <div className="quick-stat-card">
          <div className="stat-icon-wrap primary">
            <TrendingUp size={18} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{stats?.workflows?.active || 0}</span>
            <span className="stat-label">Workflows</span>
          </div>
        </div>

        <div className="quick-stat-card">
          <div className="stat-icon-wrap error">
            <AlertCircle size={18} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{myTasks?.length || 0}</span>
            <span className="stat-label">Pending</span>
          </div>
        </div>
      </div>

      {/* Tasks Section */}
      {myTasks.length > 0 && (
        <div className="tasks-section">
          <div className="section-header">
            <h3>Pending Tasks</h3>
            <Link to="/instances" className="btn btn-ghost">
              View All <ArrowRight size={16} />
            </Link>
          </div>
          <div className="task-list">
            {myTasks.slice(0, 3).map((task) => (
              <Link
                key={task.id}
                to={`/instances/${task.id}`}
                className="task-card"
              >
                <div className="task-indicator"></div>
                <div className="task-info">
                  <span className="task-name">{task.workflow_name}</span>
                  <span className="task-step">{task.current_step_name}</span>
                </div>
                <span className="badge badge-warning">Action</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
