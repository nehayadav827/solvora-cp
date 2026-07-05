import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";

const AdminContestForm = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    scoringMode: "ACM",
    isPublished: false,
  });

  const [problemSlug, setProblemSlug]   = useState("");
  const [problemPoints, setProblemPoints] = useState(100);
  const [addedProblems, setAddedProblems] = useState([]);
  const [problemSearch, setProblemSearch] = useState([]);

  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const searchProblem = async (slug) => {
    setProblemSlug(slug);
    if (slug.length < 2) { setProblemSearch([]); return; }
    try {
      const res = await axiosInstance.get("/problems", { params: { search: slug, limit: 5 } });
      setProblemSearch(res.data.problems);
    } catch {}
  };

  const addProblem = (problem) => {
    if (addedProblems.find(p => p.problemId === problem._id)) return;
    setAddedProblems([...addedProblems, {
      problemId: problem._id,
      problemSlug: problem.slug,
      problemTitle: problem.title,
      points: problemPoints,
      order: addedProblems.length,
    }]);
    setProblemSlug("");
    setProblemSearch([]);
  };

  const removeProblem = (id) =>
    setAddedProblems(addedProblems.filter(p => p.problemId !== id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (addedProblems.length === 0) {
      setError("Add at least one problem");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await axiosInstance.post("/contests", {
        ...form,
        problems: addedProblems,
      });
      setSuccess("Contest created successfully!");
      setTimeout(() => navigate("/admin"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create contest");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-form-page">
      <div className="admin-form-header">
        <button onClick={() => navigate("/admin")} className="back-link">
          ← Back to Admin
        </button>
        <h2>Create New Contest</h2>
      </div>

      {error   && <div className="error" style={{ marginBottom: 16 }}>{error}</div>}
      {success && <div className="success-msg">{success}</div>}

      <form onSubmit={handleSubmit} className="admin-form">

        <div className="form-section">
          <h3>Contest Info</h3>

          <div className="form-group">
            <label>Title *</label>
            <input
              name="title" value={form.title}
              onChange={handleChange} required
              placeholder="e.g. CodeArena Round 1"
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description" value={form.description}
              onChange={handleChange} rows={3}
              placeholder="Brief description of the contest"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Start Time *</label>
              <input
                type="datetime-local" name="startTime"
                value={form.startTime} onChange={handleChange} required
              />
            </div>
            <div className="form-group">
              <label>End Time *</label>
              <input
                type="datetime-local" name="endTime"
                value={form.endTime} onChange={handleChange} required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Scoring Mode</label>
              <select name="scoringMode" value={form.scoringMode} onChange={handleChange}>
                <option value="ACM">ACM (penalty time)</option>
                <option value="IOI">IOI (partial score)</option>
              </select>
            </div>
            <div className="form-group" style={{ justifyContent: "flex-end", paddingTop: 24 }}>
              <label className="checkbox-label">
                <input
                  type="checkbox" name="isPublished"
                  checked={form.isPublished} onChange={handleChange}
                />
                Publish immediately
              </label>
            </div>
          </div>
        </div>

        {/* Add Problems */}
        <div className="form-section">
          <h3>Problems</h3>

          <div className="form-row" style={{ alignItems: "flex-end" }}>
            <div className="form-group" style={{ flex: 2, position: "relative" }}>
              <label>Search problem by slug or title</label>
              <input
                value={problemSlug}
                onChange={e => searchProblem(e.target.value)}
                placeholder="e.g. two-sum"
              />
              {problemSearch.length > 0 && (
                <div className="problem-search-dropdown">
                  {problemSearch.map(p => (
                    <button
                      key={p._id}
                      type="button"
                      className="problem-search-item"
                      onClick={() => addProblem(p)}
                    >
                      <span>{p.title}</span>
                      <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                        {p.difficulty}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Points</label>
              <input
                type="number" value={problemPoints}
                onChange={e => setProblemPoints(Number(e.target.value))}
                min="50" max="1000" step="50"
              />
            </div>
          </div>

          {addedProblems.length > 0 && (
            <div className="added-problems-list">
              {addedProblems.map((p, i) => (
                <div key={p.problemId} className="added-problem-item">
                  <span className="cp-label">{String.fromCharCode(65 + i)}</span>
                  <span style={{ flex: 1 }}>{p.problemTitle}</span>
                  <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                    {p.points} pts
                  </span>
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => removeProblem(p.problemId)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="form-submit-row">
          <button type="submit" className="submit-button" disabled={saving}>
            {saving ? "Creating..." : "Create Contest"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminContestForm;