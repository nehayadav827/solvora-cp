import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getAdminStats,
  getAllUsers,
  updateUserRole,
  getAllProblemsAdmin,
  toggleProblemPublish,
  getAllContestsAdmin,
  toggleContestPublish,
} from "../api/adminApi";
import { useAuthStore } from "../store/authStore";

const TABS = ["Overview", "Problems", "Contests", "Users"];

const AdminPanel = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Overview");

  // Overview
  const [stats, setStats]         = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Problems
  const [problems, setProblems]   = useState([]);
  const [probLoading, setProbLoading] = useState(false);

  // Contests
  const [contests, setContests]   = useState([]);
  const [contLoading, setContLoading] = useState(false);

  // Users
  const [users, setUsers]         = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const [actionMsg, setActionMsg] = useState("");

  // Redirect if not admin
  useEffect(() => {
    if (user && user.role !== "admin" && user.role !== "problemsetter") {
      navigate("/");
    }
  }, [user]);

  // Fetch stats on load
  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (activeTab === "Problems") fetchProblems();
    if (activeTab === "Contests") fetchContests();
    if (activeTab === "Users")    fetchUsers();
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      const res = await getAdminStats();
      setStats(res.data.stats);
    } catch {}
    finally { setStatsLoading(false); }
  };

  const fetchProblems = async () => {
    setProbLoading(true);
    try {
      const res = await getAllProblemsAdmin();
      setProblems(res.data.problems);
    } catch {}
    finally { setProbLoading(false); }
  };

  const fetchContests = async () => {
    setContLoading(true);
    try {
      const res = await getAllContestsAdmin();
      setContests(res.data.contests);
    } catch {}
    finally { setContLoading(false); }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await getAllUsers();
      setUsers(res.data.users);
    } catch {}
    finally { setUsersLoading(false); }
  };

  const showMsg = (msg) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(""), 3000);
  };

  const handleToggleProblem = async (slug, current) => {
    try {
      await toggleProblemPublish(slug);
      setProblems(problems.map(p =>
        p.slug === slug ? { ...p, isPublished: !current } : p
      ));
      showMsg(`Problem ${!current ? "published" : "unpublished"}`);
    } catch (err) {
      showMsg(err.response?.data?.message || "Action failed");
    }
  };

  const handleToggleContest = async (slug, current) => {
    try {
      await toggleContestPublish(slug);
      setContests(contests.map(c =>
        c.slug === slug ? { ...c, isPublished: !current } : c
      ));
      showMsg(`Contest ${!current ? "published" : "unpublished"}`);
    } catch (err) {
      showMsg(err.response?.data?.message || "Action failed");
    }
  };

  const handleRoleChange = async (id, newRole) => {
    try {
      await updateUserRole(id, newRole);
      setUsers(users.map(u =>
        u._id === id ? { ...u, role: newRole } : u
      ));
      showMsg("Role updated successfully");
    } catch (err) {
      showMsg(err.response?.data?.message || "Failed to update role");
    }
  };

  const DIFFICULTY_COLORS = {
    Easy: "var(--easy)",
    Medium: "var(--medium)",
    Hard: "var(--hard)",
  };

  const VERDICT_COLORS = {
    Accepted: "var(--green)",
    "Wrong Answer": "var(--red)",
    "Time Limit Exceeded": "var(--orange)",
    "Runtime Error": "var(--red)",
    "Compile Error": "var(--purple)",
  };

  return (
    <div className="admin-page">

      {/* Header */}
      <div className="admin-header">
        <div>
          <h2>Admin Panel</h2>
          <p className="dashboard-subtitle">Manage your platform</p>
        </div>
        {actionMsg && (
          <div className="admin-action-msg">{actionMsg}</div>
        )}
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        {TABS.map(tab => (
          <button
            key={tab}
            className={`admin-tab-btn ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {activeTab === "Overview" && (
        <div className="admin-overview">
          {statsLoading ? (
            <div className="placeholder">Loading stats...</div>
          ) : stats ? (
            <>
              {/* Stat cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-number">{stats.totalUsers}</div>
                  <div className="stat-label">Total Users</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{stats.totalProblems}</div>
                  <div className="stat-label">Problems</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{stats.totalSubmissions}</div>
                  <div className="stat-label">Submissions</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{stats.totalContests}</div>
                  <div className="stat-label">Contests</div>
                </div>
              </div>

              <div className="dashboard-grid">
                {/* Recent users */}
                <div className="dash-card">
                  <h3>Recent Users</h3>
                  <table className="submission-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentUsers.map(u => (
                        <tr key={u._id}>
                          <td>{u.firstName} {u.lastName}</td>
                          <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{u.email}</td>
                          <td>
                            <span className={`role-badge role-${u.role}`}>{u.role}</span>
                          </td>
                          <td style={{ color: "var(--text-muted)", fontSize: 12 }}>
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Recent submissions */}
                <div className="dash-card">
                  <h3>Recent Submissions</h3>
                  <table className="submission-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Problem</th>
                        <th>Verdict</th>
                        <th>Lang</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentSubmissions.map(s => (
                        <tr key={s._id}>
                          <td style={{ fontSize: 12 }}>
                            {s.userId?.firstName} {s.userId?.lastName}
                          </td>
                          <td style={{ fontSize: 12 }}>{s.problemSlug}</td>
                          <td style={{
                            color: VERDICT_COLORS[s.verdict] || "var(--text-muted)",
                            fontSize: 12,
                            fontWeight: 600,
                          }}>
                            {s.verdict}
                          </td>
                          <td style={{ fontSize: 12 }}>{s.language}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Quick actions */}
              <div className="dash-card" style={{ marginTop: 14 }}>
                <h3>Quick Actions</h3>
                <div className="admin-quick-actions">
                  <Link to="/admin/problems/new" className="admin-action-btn primary">
                    + Add Problem
                  </Link>
                  <Link to="/admin/contests/new" className="admin-action-btn primary">
                    + Create Contest
                  </Link>
                  <button
                    className="admin-action-btn secondary"
                    onClick={() => setActiveTab("Problems")}
                  >
                    Manage Problems
                  </button>
                  <button
                    className="admin-action-btn secondary"
                    onClick={() => setActiveTab("Users")}
                  >
                    Manage Users
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="placeholder">Failed to load stats</div>
          )}
        </div>
      )}

      {/* ── PROBLEMS ── */}
      {activeTab === "Problems" && (
        <div className="admin-section">
          <div className="admin-section-header">
            <h3>{problems.length} Problems</h3>
            <Link to="/admin/problems/new" className="admin-action-btn primary">
              + Add Problem
            </Link>
          </div>

          {probLoading ? (
            <div className="placeholder">Loading problems...</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Difficulty</th>
                  <th>Tags</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {problems.map(p => (
                  <tr key={p._id}>
                    <td>
                      <Link
                        to={`/problems/${p.slug}`}
                        style={{ color: "var(--blue)" }}
                        target="_blank"
                      >
                        {p.title}
                      </Link>
                    </td>
                    <td>
                      <span style={{ color: DIFFICULTY_COLORS[p.difficulty], fontWeight: 600, fontSize: 12 }}>
                        {p.difficulty}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {p.tags.slice(0, 2).map(t => (
                          <span key={t} className="tag">{t}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${p.isPublished ? "published" : "draft"}`}>
                        {p.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td>
                      <div className="admin-actions-row">
                        <button
                          className={`admin-toggle-btn ${p.isPublished ? "unpublish" : "publish"}`}
                          onClick={() => handleToggleProblem(p.slug, p.isPublished)}
                        >
                          {p.isPublished ? "Unpublish" : "Publish"}
                        </button>
                        <Link
                          to={`/admin/problems/edit/${p.slug}`}
                          className="admin-edit-btn"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── CONTESTS ── */}
      {activeTab === "Contests" && (
        <div className="admin-section">
          <div className="admin-section-header">
            <h3>{contests.length} Contests</h3>
            <Link to="/admin/contests/new" className="admin-action-btn primary">
              + Create Contest
            </Link>
          </div>

          {contLoading ? (
            <div className="placeholder">Loading contests...</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Mode</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {contests.map(c => (
                  <tr key={c._id}>
                    <td>
                      <Link
                        to={`/contests/${c.slug}`}
                        style={{ color: "var(--blue)" }}
                        target="_blank"
                      >
                        {c.title}
                      </Link>
                    </td>
                    <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(c.startTime).toLocaleString()}
                    </td>
                    <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(c.endTime).toLocaleString()}
                    </td>
                    <td style={{ fontSize: 12 }}>{c.scoringMode}</td>
                    <td>
                      <span className={`status-pill ${c.isPublished ? "published" : "draft"}`}>
                        {c.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td>
                      <button
                        className={`admin-toggle-btn ${c.isPublished ? "unpublish" : "publish"}`}
                        onClick={() => handleToggleContest(c.slug, c.isPublished)}
                      >
                        {c.isPublished ? "Unpublish" : "Publish"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── USERS ── */}
      {activeTab === "Users" && (
        <div className="admin-section">
          <div className="admin-section-header">
            <h3>{users.length} Users</h3>
          </div>

          {usersLoading ? (
            <div className="placeholder">Loading users...</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Change Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td style={{ fontWeight: 500 }}>
                      {u.firstName} {u.lastName}
                    </td>
                    <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {u.email}
                    </td>
                    <td>
                      <span className={`role-badge role-${u.role}`}>{u.role}</span>
                    </td>
                    <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="role-select"
                      >
                        <option value="user">user</option>
                        <option value="problemsetter">problemsetter</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminPanel;