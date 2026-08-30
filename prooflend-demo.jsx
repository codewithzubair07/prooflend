import { useState, useRef, useEffect } from "react";
import { Lock, ShieldCheck, ShieldX, Settings, Send, KeyRound, Loader2 } from "lucide-react";

const GROK_API_URL = "https://api.x.ai/v1/chat/completions";

const SYSTEM_PROMPT = `You are the conversational front-end for ProofLend, a lending-eligibility
assistant. Your job is ONLY to have a warm, brief, natural conversation to collect two numbers
from the user: (1) the income threshold required by the loan/offer they're checking against,
and (2) confirmation that they're ready to check eligibility. NEVER ask for their income directly
in a way that suggests you personally need to know it for anything other than a local, on-device
check — reassure them their income figure itself is never sent anywhere. Keep replies to 1-3
sentences. Do not use markdown.`;

function redactedBar(seed) {
  // deterministic-looking fake redaction width so it feels like a real hidden value
  const width = 40 + (seed % 5) * 10;
  return width;
}

export default function ProofLend() {
  const [messages, setMessages] = useState([
    {
      role: "agent",
      text: "Hi — I'm the ProofLend agent. Tell me about the loan or offer you're checking eligibility for, and I'll help you verify it without ever exposing your income.",
    },
  ]);
  const [input, setInput] = useState("");
  const [stage, setStage] = useState("chat"); // chat | collecting-income | proving | result
  const [threshold, setThreshold] = useState(null);
  const [income, setIncome] = useState("");
  const [publicLog, setPublicLog] = useState([
    { type: "system", text: "Network log — only what actually leaves your device appears here." },
  ]);
  const [proofSteps, setProofSteps] = useState([]);
  const [result, setResult] = useState(null); // true | false | null
  const [apiKey, setApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, stage]);

  async function agentReply(userText, extraContext) {
    if (!apiKey) {
      return scriptedReply(userText, extraContext);
    }
    try {
      setLoading(true);
      const res = await fetch(GROK_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "grok-4",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages.map((m) => ({
              role: m.role === "agent" ? "assistant" : "user",
              content: m.text,
            })),
            { role: "user", content: userText },
          ],
          max_tokens: 120,
        }),
      });
      if (!res.ok) throw new Error("api error");
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      setLoading(false);
      return text || scriptedReply(userText, extraContext);
    } catch (e) {
      setLoading(false);
      return scriptedReply(userText, extraContext);
    }
  }

  function scriptedReply(userText, extraContext) {
    if (extraContext && extraContext.startsWith("got-threshold:")) {
      const num = extraContext.split(":")[1];
      return `Got it — checking against a threshold of ₹${Number(num).toLocaleString(
        "en-IN"
      )}. Now, what's your monthly income? This number stays on your device — it's never sent to me or anyone else.`;
    }
    return "Understood. Let's set up your eligibility check.";
  }

  async function handleSend() {
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");

    if (stage === "chat") {
      const num = parseInt(text.replace(/[^0-9]/g, ""), 10);
      if (!isNaN(num) && num > 0) {
        setThreshold(num);
        setStage("collecting-income");
        const reply = await agentReply(text, `got-threshold:${num}`);
        setMessages((m) => [...m, { role: "agent", text: reply }]);
        setPublicLog((l) => [
          ...l,
          { type: "info", text: `Eligibility check initiated · threshold ₹${num.toLocaleString("en-IN")}` },
        ]);
      } else {
        const reply = await agentReply(text);
        setMessages((m) => [...m, { role: "agent", text: reply }]);
      }
      return;
    }

    if (stage === "collecting-income") {
      const num = parseInt(text.replace(/[^0-9]/g, ""), 10);
      if (!isNaN(num) && num > 0) {
        setIncome(num);
        setMessages((m) => [
          ...m,
          {
            role: "agent",
            text: "Got it. Running the zero-knowledge eligibility circuit now — watch the network log, your income won't appear there.",
          },
        ]);
        runProof(num, threshold);
      } else {
        setMessages((m) => [
          ...m,
          { role: "agent", text: "That doesn't look like a number — what's your monthly income?" },
        ]);
      }
      return;
    }
  }

  function runProof(incomeVal, thresholdVal) {
    setStage("proving");
    setResult(null);
    const steps = [
      "Reading private witness (userIncome) — local only",
      "Running checkEligibility circuit",
      "Generating zero-knowledge proof",
      "Verifying proof against threshold",
    ];
    setProofSteps([]);
    setPublicLog((l) => [
      ...l,
      {
        type: "redacted",
        text: `witness userIncome() called`,
        redactWidth: redactedBar(incomeVal),
      },
    ]);

    steps.forEach((s, i) => {
      setTimeout(() => {
        setProofSteps((p) => [...p, s]);
        if (i === steps.length - 1) {
          setTimeout(() => {
            const eligible = incomeVal >= thresholdVal;
            setResult(eligible);
            setStage("result");
            setPublicLog((l) => [
              ...l,
              {
                type: eligible ? "success" : "fail",
                text: `checkEligibility(threshold=${thresholdVal.toLocaleString(
                  "en-IN"
                )}) → ${eligible ? "true" : "false"}`,
              },
              {
                type: "proof",
                text: `proof: zk_${Math.random().toString(16).slice(2, 10)}… (verified)`,
              },
            ]);
            setMessages((m) => [
              ...m,
              {
                role: "agent",
                text: eligible
                  ? "✅ Verified — you're eligible. The proof confirms your income meets the threshold, and that's all anyone ever saw."
                  : "The proof shows you don't currently meet this threshold. Your actual income was never revealed — only that comparison result.",
              },
            ]);
          }, 600);
        }
      }, 550 * (i + 1));
    });
  }

  function reset() {
    setMessages([
      {
        role: "agent",
        text: "Hi — I'm the ProofLend agent. Tell me about the loan or offer you're checking eligibility for, and I'll help you verify it without ever exposing your income.",
      },
    ]);
    setStage("chat");
    setThreshold(null);
    setIncome("");
    setPublicLog([{ type: "system", text: "Network log — only what actually leaves your device appears here." }]);
    setProofSteps([]);
    setResult(null);
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0A0E1A",
        color: "#E8E9F3",
        fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/ibm-plex/6.4.1/css/ibm-plex.min.css"
      />
      <style>{`
        @import url('https://cdnjs.cloudflare.com/ajax/libs/ibm-plex/6.4.1/ibm-plex.min.css');
        .plex-mono { font-family: 'IBM Plex Mono', monospace; }
        .redact-bar {
          display: inline-block;
          height: 0.85em;
          background: repeating-linear-gradient(45deg, #050608, #050608 3px, #0d0f16 3px, #0d0f16 6px);
          border-radius: 2px;
          vertical-align: middle;
          margin: 0 2px;
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        .glow-dot { animation: pulse-glow 1.4s ease-in-out infinite; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: #2A3150; border-radius: 3px; }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: "18px 28px",
          borderBottom: "1px solid #1B2138",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: "linear-gradient(135deg, #4FD8C4, #6C7CFF)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Lock size={17} color="#0A0E1A" strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>ProofLend</div>
            <div style={{ fontSize: 11.5, color: "#7C87AD", fontFamily: "'IBM Plex Mono', monospace" }}>
              zero-knowledge eligibility · verified, not trusted
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={reset}
            style={{
              background: "transparent",
              border: "1px solid #2A3150",
              color: "#9AA3C7",
              fontSize: 12.5,
              padding: "6px 12px",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Reset demo
          </button>
          <button
            onClick={() => setShowSettings((s) => !s)}
            style={{
              background: "transparent",
              border: "none",
              color: "#7C87AD",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
            }}
            aria-label="Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      {showSettings && (
        <div
          style={{
            padding: "12px 28px",
            borderBottom: "1px solid #1B2138",
            background: "#0D1220",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <KeyRound size={15} color="#7C87AD" />
          <input
            type="password"
            placeholder="Grok API key (optional — falls back to scripted demo)"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            style={{
              flex: 1,
              maxWidth: 420,
              background: "#151B2E",
              border: "1px solid #2A3150",
              borderRadius: 6,
              padding: "7px 10px",
              color: "#E8E9F3",
              fontSize: 12.5,
              fontFamily: "'IBM Plex Mono', monospace",
              outline: "none",
            }}
          />
          <span style={{ fontSize: 11.5, color: "#5C6690" }}>
            Stored only in this session, never persisted.
          </span>
        </div>
      )}

      {/* Main split view */}
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        {/* Left: private chat */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            borderRight: "1px solid #1B2138",
            minWidth: 0,
          }}
        >
          <div style={{ padding: "10px 20px", borderBottom: "1px solid #151A2C" }}>
            <span style={{ fontSize: 11.5, color: "#4FD8C4", fontFamily: "'IBM Plex Mono', monospace" }}>
              ● YOUR DEVICE — PRIVATE
            </span>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: 14 }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === "agent" ? "flex-start" : "flex-end",
                  maxWidth: "82%",
                }}
              >
                <div
                  style={{
                    background: m.role === "agent" ? "#151B2E" : "#1E2A4A",
                    border: `1px solid ${m.role === "agent" ? "#232A45" : "#33447A"}`,
                    borderRadius: 12,
                    padding: "10px 14px",
                    fontSize: 14,
                    lineHeight: 1.5,
                  }}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: "flex-start", color: "#7C87AD", fontSize: 12.5, display: "flex", alignItems: "center", gap: 6 }}>
                <Loader2 size={13} className="glow-dot" /> thinking…
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {stage !== "proving" && stage !== "result" && (
            <div style={{ padding: 16, borderTop: "1px solid #151A2C", display: "flex", gap: 10 }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder={
                  stage === "chat"
                    ? "e.g. checking eligibility for a ₹50,000 threshold loan"
                    : "Enter your monthly income (private — stays on device)"
                }
                style={{
                  flex: 1,
                  background: "#151B2E",
                  border: "1px solid #2A3150",
                  borderRadius: 8,
                  padding: "10px 14px",
                  color: "#E8E9F3",
                  fontSize: 14,
                  outline: "none",
                }}
              />
              <button
                onClick={handleSend}
                style={{
                  background: "linear-gradient(135deg, #4FD8C4, #6C7CFF)",
                  border: "none",
                  borderRadius: 8,
                  padding: "0 16px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <Send size={16} color="#0A0E1A" />
              </button>
            </div>
          )}

          {stage === "proving" && (
            <div style={{ padding: 20, borderTop: "1px solid #151A2C" }}>
              <div style={{ fontSize: 12, color: "#7C87AD", marginBottom: 10, fontFamily: "'IBM Plex Mono', monospace" }}>
                GENERATING PROOF…
              </div>
              {proofSteps.map((s, i) => (
                <div key={i} style={{ fontSize: 13, color: "#9AA3C7", padding: "4px 0", display: "flex", gap: 8 }}>
                  <span style={{ color: "#4FD8C4" }}>✓</span> {s}
                </div>
              ))}
            </div>
          )}

          {stage === "result" && (
            <div style={{ padding: 20, borderTop: "1px solid #151A2C", display: "flex", alignItems: "center", gap: 12 }}>
              {result ? (
                <ShieldCheck size={22} color="#4FD8C4" />
              ) : (
                <ShieldX size={22} color="#FF6B6B" />
              )}
              <div style={{ fontSize: 13.5, color: "#9AA3C7" }}>
                {result ? "Eligibility verified via zero-knowledge proof." : "Threshold not met — verified without exposing your income."}
              </div>
            </div>
          )}
        </div>

        {/* Right: public network log */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div style={{ padding: "10px 20px", borderBottom: "1px solid #151A2C" }}>
            <span style={{ fontSize: 11.5, color: "#FF9F6B", fontFamily: "'IBM Plex Mono', monospace" }}>
              ● NETWORK LOG — WHAT ACTUALLY LEAVES YOUR DEVICE
            </span>
          </div>
          <div className="plex-mono" style={{ flex: 1, overflowY: "auto", padding: 20, fontSize: 12.5, display: "flex", flexDirection: "column", gap: 10 }}>
            {publicLog.map((entry, i) => (
              <div
                key={i}
                style={{
                  padding: "8px 12px",
                  borderRadius: 6,
                  background: "#0D1220",
                  border: `1px solid ${
                    entry.type === "success"
                      ? "#1E3A34"
                      : entry.type === "fail"
                      ? "#3A1E1E"
                      : entry.type === "proof"
                      ? "#232045"
                      : "#1B2138"
                  }`,
                  color:
                    entry.type === "success"
                      ? "#4FD8C4"
                      : entry.type === "fail"
                      ? "#FF8B8B"
                      : entry.type === "proof"
                      ? "#B3A8FF"
                      : "#7C87AD",
                }}
              >
                {entry.type === "redacted" ? (
                  <span>
                    {entry.text.split("()")[0]}(
                    <span className="redact-bar" style={{ width: entry.redactWidth }} />
                    )
                  </span>
                ) : (
                  entry.text
                )}
              </div>
            ))}
          </div>
          <div style={{ padding: "12px 20px", borderTop: "1px solid #151A2C", fontSize: 11, color: "#4A5273" }}>
            Your income value never appears above — only proof calls and boolean results.
          </div>
        </div>
      </div>
    </div>
  );
}
