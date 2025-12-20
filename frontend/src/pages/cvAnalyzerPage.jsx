import { useState } from "react";
import toast from "react-hot-toast";

export default function CVAnalyzerPage() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!file) return toast.error("Please upload a CV first");

    const token = localStorage.getItem("token");
    if (!token) return toast.error("You are not authenticated");

    const formData = new FormData();
    formData.append("cv_file", file);

    try {
      setLoading(true);
      setResult(null);

      const res = await fetch("http://127.0.0.1:5000/ai/cv/analyze", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "CV analysis failed");

      setResult(data);
      toast.success("CV analyzed successfully!");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const corpus = result?.corpus;
  const ai = result?.ai;

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50 px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-sky-800 tracking-tight">🧠 AI CV Analyzer</h1>
          <p className="mt-2 text-gray-600 max-w-2xl">
            Upload a CV. We show the corpus-based evaluation first, then OpenAI feedback (if enabled).
          </p>
        </div>

        {/* Upload */}
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-sky-100 shadow p-8 space-y-6">
          <label className="text-sm font-medium text-sky-800">Upload CV (PDF or TXT)</label>

          <label className="flex flex-col items-center justify-center w-full rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/40 p-10 cursor-pointer hover:border-sky-400 transition">
            <input
              type="file"
              accept=".pdf,.txt"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <div className="space-y-2 text-center">
              <div className="text-4xl text-sky-600">📄</div>
              <p className="text-sm text-sky-800 font-medium">
                {file ? file.name : "Click to upload or drag & drop"}
              </p>
              <p className="text-xs text-gray-500">PDF / TXT · Max 5MB</p>
            </div>
          </label>

          <div className="flex justify-end">
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className={`px-6 py-3 rounded-xl text-white font-semibold
                bg-gradient-to-r from-sky-500 to-indigo-600
                hover:from-sky-600 hover:to-indigo-700 shadow-md transition-all
                ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              {loading ? "Analyzing..." : "Analyze CV"}
            </button>
          </div>
        </div>

        {/* RESULT */}
        <div className="bg-white/80 backdrop-blur rounded-2xl border border-sky-100 shadow p-8 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-sky-800">Evaluation Result</h2>
            {result?.analysis_type && (
              <span className="text-xs px-2 py-1 rounded-lg bg-sky-100 text-sky-700 font-semibold">
                {result.analysis_type}
              </span>
            )}
          </div>

          {!result && !loading && <p className="text-gray-500">Result will appear here.</p>}

          {/* CORPUS FIRST */}
          {corpus && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-sky-100 bg-white p-6">
                <div className="flex flex-wrap gap-3 items-center">
                  <Badge label="Detected Role" value={corpus.detected_role} tone="indigo" />
                  <Badge label="Level" value={corpus.level} tone="sky" />
                  <Badge label="Score" value={`${corpus.score} / 100`} tone="emerald" />
                </div>

                <div className="mt-6 grid md:grid-cols-2 gap-6">
                  <div>
                    <p className="font-semibold text-sky-800 mb-2">Matched Skills</p>
                    <TagList items={corpus.matched_skills || []} />
                  </div>

                  <div>
                    <p className="font-semibold text-sky-800 mb-2">Top Suggested Roles</p>
                    <div className="space-y-2">
                      {(corpus.top_roles || []).map((r, i) => (
                        <div
                          key={i}
                          className="flex justify-between items-center p-3 rounded-xl border border-sky-100"
                        >
                          <span className="font-medium text-gray-800">{r.role}</span>
                          <span className="text-sm text-gray-600">
                            {r.score} · {r.level}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid md:grid-cols-2 gap-6">
                  <ListSection title="Strengths" items={corpus.strengths || []} />
                  <ListSection title="Weaknesses" items={corpus.weaknesses || []} />
                </div>
              </div>
            </div>
          )}

          {/* OPENAI SECOND */}
          {result && (
            <div className="rounded-2xl border border-sky-100 bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sky-800">OpenAI Feedback</h3>
                {!ai && (
                  <span className="text-xs px-2 py-1 rounded-lg bg-gray-100 text-gray-700 font-semibold">
                    Disabled / No API Key
                  </span>
                )}
              </div>

              {!ai && (
                <p className="mt-3 text-sm text-gray-600">
                  To enable OpenAI feedback, set <span className="font-mono">OPENAI_API_KEY</span> in your backend <span className="font-mono">.env</span>.
                </p>
              )}

              {ai?.error && (
                <p className="mt-3 text-sm text-red-600">
                  OpenAI error: {ai.error}
                </p>
              )}

              {ai?.ai_feedback && (
                <pre className="mt-4 whitespace-pre-wrap bg-gray-50 border rounded-xl p-4 text-sm text-gray-800">
                  {ai.ai_feedback}
                </pre>
              )}

              {/* In case your ai_fallback returns {analysis: "..."} */}
              {ai?.analysis && (
                <pre className="mt-4 whitespace-pre-wrap bg-gray-50 border rounded-xl p-4 text-sm text-gray-800">
                  {ai.analysis}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- UI helpers (NO dynamic tailwind classes) ---------- */

function Badge({ label, value, tone = "sky" }) {
  const tones = {
    sky: "bg-sky-100 text-sky-700",
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
  };

  return (
    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${tones[tone] || tones.sky}`}>
      {label}: {value}
    </span>
  );
}

function ListSection({ title, items }) {
  return (
    <div className="rounded-xl border border-sky-100 bg-sky-50/30 p-4">
      <p className="font-semibold text-sky-800 mb-2">{title}</p>
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">No items.</p>
      ) : (
        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
          {items.map((i, idx) => (
            <li key={idx}>{i}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TagList({ items }) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-gray-600">No skills detected.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <span key={i} className="px-3 py-1 rounded-lg bg-sky-100 text-sky-700 text-sm">
          {item}
        </span>
      ))}
    </div>
  );
}
