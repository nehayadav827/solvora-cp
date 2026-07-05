import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";

const EMPTY_FORM = {
  title: "",
  statement: "",
  difficulty: "Easy",
  tags: "",
  constraints: "",
  timeLimit: 1,
  memoryLimit: 256,
  isPublished: false,
  examples: [{ input: "", output: "", explanation: "" }],
  testCases: [{ input: "", expectedOutput: "" }],
};

const AdminProblemForm = () => {
  const { slug } = useParams(); // if slug exists = edit mode
  const navigate = useNavigate();
  const isEdit = Boolean(slug);

  const [form, setForm]       = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");

  // Load existing problem in edit mode
  useEffect(() => {
    if (!isEdit) return;
    const fetchProblem = async () => {
      try {
        const res = await axiosInstance.get(`/problems/${slug}/full`);
        const p   = res.data.problem;
        setForm({
          title:       p.title,
          statement:   p.statement,
          difficulty:  p.difficulty,
          tags:        p.tags.join(", "),
          constraints: p.constraints || "",
          timeLimit:   p.timeLimit,
          memoryLimit: p.memoryLimit,
          isPublished: p.isPublished,
          examples:    p.examples?.length ? p.examples : EMPTY_FORM.examples,
          testCases:   p.testCases?.length ? p.testCases : EMPTY_FORM.testCases,
        });
      } catch {
        setError("Failed to load problem");
      } finally {
        setLoading(false);
      }
    };
    fetchProblem();
  }, [slug]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  // Example handlers
  const addExample = () =>
    setForm({ ...form, examples: [...form.examples, { input: "", output: "", explanation: "" }] });

  const removeExample = (i) =>
    setForm({ ...form, examples: form.examples.filter((_, idx) => idx !== i) });

  const updateExample = (i, field, value) => {
    const updated = [...form.examples];
    updated[i][field] = value;
    setForm({ ...form, examples: updated });
  };

  // Test case handlers
  const addTestCase = () =>
    setForm({ ...form, testCases: [...form.testCases, { input: "", expectedOutput: "" }] });

  const removeTestCase = (i) =>
    setForm({ ...form, testCases: form.testCases.filter((_, idx) => idx !== i) });

  const updateTestCase = (i, field, value) => {
    const updated = [...form.testCases];
    updated[i][field] = value;
    setForm({ ...form, testCases: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      timeLimit: Number(form.timeLimit),
      memoryLimit: Number(form.memoryLimit),
    };

    try {
      if (isEdit) {
        await axiosInstance.put(`/problems/${slug}`, payload);
        setSuccess("Problem updated successfully!");
      } else {
        await axiosInstance.post("/problems", payload);
        setSuccess("Problem created successfully!");
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save problem");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="placeholder">Loading problem...</div>;

  return (
    <div className="admin-form-page">
      <div className="admin-form-header">
        <button onClick={() => navigate("/admin")} className="back-link">
          ← Back to Admin
        </button>
        <h2>{isEdit ? "Edit Problem" : "Create New Problem"}</h2>
      </div>

      {error   && <div className="error" style={{ marginBottom: 16 }}>{error}</div>}
      {success && <div className="success-msg">{success}</div>}

      <form onSubmit={handleSubmit} className="admin-form">

        {/* Basic Info */}
        <div className="form-section">
          <h3>Basic Info</h3>

          <div className="form-group">
            <label>Title *</label>
            <input
              name="title" value={form.title}
              onChange={handleChange} required
              placeholder="e.g. Two Sum"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Difficulty *</label>
              <select name="difficulty" value={form.difficulty} onChange={handleChange}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </div>
            <div className="form-group">
              <label>Time Limit (seconds)</label>
              <input
                type="number" name="timeLimit"
                value={form.timeLimit} onChange={handleChange}
                min="1" max="10"
              />
            </div>
            <div className="form-group">
              <label>Memory Limit (MB)</label>
              <input
                type="number" name="memoryLimit"
                value={form.memoryLimit} onChange={handleChange}
                min="64" max="512"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Tags (comma separated)</label>
            <input
              name="tags" value={form.tags}
              onChange={handleChange}
              placeholder="e.g. Array, Hashing, Two Pointers"
            />
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox" name="isPublished"
                checked={form.isPublished} onChange={handleChange}
              />
              Publish immediately (visible to all users)
            </label>
          </div>
        </div>

        {/* Problem Statement */}
        <div className="form-section">
          <h3>Problem Statement *</h3>
          <textarea
            name="statement" value={form.statement}
            onChange={handleChange} required
            rows={8}
            placeholder="Write the full problem statement here..."
          />
        </div>

        {/* Constraints */}
        <div className="form-section">
          <h3>Constraints</h3>
          <textarea
            name="constraints" value={form.constraints}
            onChange={handleChange} rows={4}
            placeholder="e.g. 1 <= nums.length <= 10^4"
          />
        </div>

        {/* Examples */}
        <div className="form-section">
          <div className="form-section-header">
            <h3>Examples (shown to users)</h3>
            <button type="button" className="add-btn" onClick={addExample}>
              + Add Example
            </button>
          </div>

          {form.examples.map((ex, i) => (
            <div key={i} className="example-form-block">
              <div className="example-form-header">
                <span>Example {i + 1}</span>
                {form.examples.length > 1 && (
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => removeExample(i)}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Input</label>
                  <textarea
                    value={ex.input} rows={3}
                    onChange={e => updateExample(i, "input", e.target.value)}
                    placeholder="Example input"
                  />
                </div>
                <div className="form-group">
                  <label>Output</label>
                  <textarea
                    value={ex.output} rows={3}
                    onChange={e => updateExample(i, "output", e.target.value)}
                    placeholder="Example output"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Explanation (optional)</label>
                <input
                  value={ex.explanation}
                  onChange={e => updateExample(i, "explanation", e.target.value)}
                  placeholder="Brief explanation"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Test Cases */}
        <div className="form-section">
          <div className="form-section-header">
            <h3>Hidden Test Cases (used for judging)</h3>
            <button type="button" className="add-btn" onClick={addTestCase}>
              + Add Test Case
            </button>
          </div>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 12 }}>
            These are never shown to users. Input/output must match exactly (including whitespace).
          </p>

          {form.testCases.map((tc, i) => (
            <div key={i} className="testcase-form-block">
              <div className="example-form-header">
                <span>Test Case {i + 1}</span>
                {form.testCases.length > 1 && (
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => removeTestCase(i)}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Input (stdin format)</label>
                  <textarea
                    value={tc.input} rows={3}
                    onChange={e => updateTestCase(i, "input", e.target.value)}
                    placeholder={"e.g.\n4\n2 7 11 15\n9"}
                    style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}
                  />
                </div>
                <div className="form-group">
                  <label>Expected Output</label>
                  <textarea
                    value={tc.expectedOutput} rows={3}
                    onChange={e => updateTestCase(i, "expectedOutput", e.target.value)}
                    placeholder={"e.g.\n0 1"}
                    style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="form-submit-row">
          <button type="submit" className="submit-button" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Update Problem" : "Create Problem"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminProblemForm;