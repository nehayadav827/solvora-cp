import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { verifyOTP, resendOTP } from "../api/authApi";
import { useAuthStore } from "../store/authStore";

const VerifyOTP = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const setAuth   = useAuthStore((s) => s.setAuth);

  // Email passed from Register/Login page
  const email = location.state?.email || "";

  const [otp, setOtp]               = useState(["", "", "", "", "", ""]);
  const [error, setError]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [resending, setResending]   = useState(false);
  const [resendMsg, setResendMsg]   = useState("");
  const [countdown, setCountdown]   = useState(60);

  const inputRefs = useRef([]);

  // Countdown timer for resend button
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Redirect if no email
  useEffect(() => {
    if (!email) navigate("/register");
  }, [email]);

  const handleChange = (i, value) => {
    // Only allow single digit
    if (!/^\d?$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[i]    = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && i < 5) {
      inputRefs.current[i + 1]?.focus();
    }
  };

  const handleKeyDown = (i, e) => {
    // On backspace with empty input — go to previous
    if (e.key === "Backspace" && !otp[i] && i > 0) {
      inputRefs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(""));
      inputRefs.current[5]?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const otpString = otp.join("");
    if (otpString.length !== 6) {
      setError("Please enter the complete 6-digit OTP");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOTP({ email, otp: otpString });
      setAuth(res.data.user, res.data.accessToken);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed");
      // Clear OTP on wrong attempt
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMsg("");
    setError("");
    try {
      await resendOTP(email);
      setResendMsg("New OTP sent to your email!");
      setCountdown(60);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend OTP");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📧</div>
          <h2>Check your email</h2>
          <p className="auth-subtitle" style={{ marginBottom: 8 }}>
            We sent a 6-digit code to
          </p>
          <p style={{ color: "var(--blue)", fontWeight: 600, fontSize: 14 }}>
            {email}
          </p>
        </div>

        {error    && <p className="error" style={{ marginBottom: 16, textAlign: "center" }}>{error}</p>}
        {resendMsg && (
          <p style={{
            color: "var(--green)", fontSize: 13,
            textAlign: "center", marginBottom: 16,
            padding: "8px", background: "var(--green-dim)",
            borderRadius: "var(--radius-md)",
          }}>
            {resendMsg}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          {/* OTP input boxes */}
          <div className="otp-inputs" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => inputRefs.current[i] = el}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                className="otp-box"
                autoFocus={i === 0}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || otp.join("").length !== 6}
            style={{
              width: "100%", padding: 11,
              background: "var(--blue)", color: "#fff",
              border: "none", borderRadius: "var(--radius-md)",
              fontSize: 14, fontWeight: 600, cursor: "pointer",
              opacity: loading || otp.join("").length !== 6 ? 0.5 : 1,
              marginTop: 8,
            }}
          >
            {loading ? "Verifying..." : "Verify Email"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 20 }}>
          {countdown > 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
              Resend OTP in {countdown}s
            </p>
          ) : (
            <button
              onClick={handleResend}
              disabled={resending}
              style={{
                background: "none", border: "none",
                color: "var(--blue)", cursor: "pointer",
                fontSize: 13, fontWeight: 500,
              }}
            >
              {resending ? "Sending..." : "Resend OTP"}
            </button>
          )}
        </div>

        <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "var(--text-muted)" }}>
          Wrong email? <Link to="/register" style={{ color: "var(--blue)" }}>Go back</Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyOTP;