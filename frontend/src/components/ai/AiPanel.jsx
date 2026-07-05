import { useState } from "react";
import {
  getCodeReview,
  getComplexityAnalysis,
  getHint,
  explainWrongAnswer,
  explainError,
  generateTestCases,
  getDryRun,
} from "../../api/aiApi";

const AI_FEATURES = [
  { id: "review", label: "Code Review", icon: "🔍" },
  { id: "complexity", label: "Complexity", icon: "📊" },
  { id: "hint", label: "Hint", icon: "💡" },
  { id: "wrong-answer", label: "WA Help", icon: "❌" },
  { id: "error", label: "Error", icon: "🐛" },
  { id: "testcases", label: "Tests", icon: "🧪" },
  { id: "dryrun", label: "Dry Run", icon: "▶️" },
];

const MarkdownResult = ({ text }) => {
  const lines = text.split("\n");
  return (
    <div className="ai-markdown">
      {lines.map((line, i) => {
        if (line.startsWith("```")) return <div key={i} className="ai-code-fence" />;
        if (line.startsWith("**") && line.includes("**")) {
          const parts = line.split("**").filter(Boolean);
          return (
            <p key={i} className="ai-bold-line">
              {parts.map((part, j) =>
                j % 2 === 0 ? <strong key={j}>{part}</strong> : <span key={j}>{part}</span>
              )}
            </p>
          );
        }
        if (/^\d+\./.test(line)) return <p key={i} className="ai-list-item">{line}</p>;
        if (line.trim() === "") return <br key={i} />;
        return <p key={i} className="ai-text-line">{line}</p>;
      })}
    </div>
  );
};

const AiPanel = ({ code, language, problem, submitResult, input }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState(null);
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hintLevel, setHintLevel] = useState(1);
  const [testCases, setTestCases] = useState([]);

  const runFeature = async (featureId) => {
    setActiveFeature(featureId);
    setResult("");
    setError("");
    setTestCases([]);
    setLoading(true);
    setIsOpen(true); // open panel when a feature is clicked

    try {
      let res;
      switch (featureId) {
        case "review":
          res = await getCodeReview({ code, language, problemTitle: problem?.title });
          setResult(res.data.review);
          break;
        case "complexity":
          res = await getComplexityAnalysis({ code, language });
          setResult(res.data.analysis);
          break;
        case "hint":
          res = await getHint({
            problemTitle: problem?.title,
            problemStatement: problem?.statement,
            level: hintLevel,
          });
          setResult(res.data.hint);
          if (hintLevel < 3) setHintLevel(hintLevel + 1);
          break;
        case "wrong-answer":
          res = await explainWrongAnswer({
            code, language,
            problemTitle: problem?.title,
            problemStatement: problem?.statement,
            errorMessage: submitResult?.errorMessage || "",
          });
          setResult(res.data.explanation);
          break;
        case "error":
          res = await explainError({
            code, language,
            errorMessage: submitResult?.errorMessage || "Unknown error",
            errorType: submitResult?.verdict || "Runtime Error",
          });
          setResult(res.data.explanation);
          break;
        case "testcases":
          res = await generateTestCases({
            problemTitle: problem?.title,
            problemStatement: problem?.statement,
            constraints: problem?.constraints,
          });
          if (res.data.success) {
            setTestCases(res.data.testCases || []);
          } else {
            setError(res.data.message || "Failed to generate test cases");
          }
          break;
        case "dryrun":
          res = await getDryRun({ code, language, input });
          setResult(res.data.dryRun);
          break;
      }
    } catch (err) {
      setError(err.response?.data?.message || "AI request failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const closePanel = () => {
    setIsOpen(false);
    setActiveFeature(null);
    setResult("");
    setError("");
    setTestCases([]);
    setHintLevel(1);
  };

  return (
    <>
      {/* AI Feature buttons — always visible, compact row */}
      <div className="ai-toolbar">
        <span className="ai-toolbar-label">🤖 AI</span>
        <div className="ai-toolbar-buttons">
          {AI_FEATURES.map((f) => (
            <button
              key={f.id}
              className={`ai-toolbar-btn ${activeFeature === f.id && isOpen ? "active" : ""}`}
              onClick={() => runFeature(f.id)}
              disabled={loading}
              title={f.label}
            >
              <span>{f.icon}</span>
              <span className="ai-btn-label">{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sliding drawer — appears from bottom, doesn't cover editor */}
      {isOpen && (
        <div className="ai-drawer">
          <div className="ai-drawer-header">
            <span className="ai-drawer-title">
              {AI_FEATURES.find(f => f.id === activeFeature)?.icon}{" "}
              {AI_FEATURES.find(f => f.id === activeFeature)?.label}
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {activeFeature === "hint" && !loading && result && hintLevel <= 3 && (
                <button
                  className="ai-hint-next"
                  onClick={() => runFeature("hint")}
                  disabled={loading}
                >
                  Next hint (Level {hintLevel})
                </button>
              )}
              <button className="ai-close-btn" onClick={closePanel}>✕</button>
            </div>
          </div>

          <div className="ai-drawer-body">
            {loading && (
              <div className="ai-loading">
                <div className="ai-spinner" />
                <span>AI is thinking...</span>
              </div>
            )}

           
{error && !loading && (
  <div className={`ai-error ${error.includes("hour") ? "ai-rate-limit" : ""}`}>
    {error.includes("hour") ? (
      <>
        <span style={{ fontSize: 18 }}>⏳</span>
        <span>{error}</span>
      </>
    ) : (
      error
    )}
  </div>
)}

            {testCases.length > 0 && !loading && (
              <div>
                {testCases.map((tc, i) => (
                  <div key={i} className="ai-testcase">
                    <div className="ai-testcase-header">
                      <strong>Test {i + 1}</strong>
                      {tc.description && (
                        <span className="ai-testcase-desc">{tc.description}</span>
                      )}
                    </div>
                    <div className="ai-testcase-row">
                      <span>Input:</span>
                      <pre>{tc.input}</pre>
                    </div>
                    <div className="ai-testcase-row">
                      <span>Expected:</span>
                      <pre>{tc.expectedOutput}</pre>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {result && !loading && (
              <MarkdownResult text={result} />
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default AiPanel;