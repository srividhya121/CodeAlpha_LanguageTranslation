import { useState, useEffect } from "react";
import "./App.css";

// "code" is what the API understands; "label" is what the human sees.
const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "te", label: "Telugu" },
  { code: "ta", label: "Tamil" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" },
  { code: "ar", label: "Arabic" },
  { code: "zh", label: "Chinese" },
];

function labelFor(code) {
  return LANGUAGES.find((l) => l.code === code)?.label || code;
}

export default function App() {
  const [sourceText, setSourceText] = useState("");
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("hi");
  const [translated, setTranslated] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Whether the browser actually has voices ready for text-to-speech.
  const [canSpeak, setCanSpeak] = useState(false);

  useEffect(() => {
    // Speech voices load asynchronously. We check now and on the load event.
    function check() {
      setCanSpeak("speechSynthesis" in window);
    }
    check();
    if ("speechSynthesis" in window) {
      // Calling getVoices() kicks off async loading in Chrome; the
      // onvoiceschanged event fires once the list is actually ready.
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = check;
    }
  }, []);

  // A tiny toast helper so copy/speak give visible feedback instead of failing silently.
  function flash(message) {
    setToast(message);
    setTimeout(() => setToast(""), 1800);
  }

  // THE CORE FUNCTION.
  // We now use the Google-backed endpoint of the free, no-key translate service.
  // It returns much cleaner results than MyMemory did.
  async function handleTranslate() {
    if (!sourceText.trim()) {
      setError("Type something to translate first.");
      return;
    }

    setLoading(true);
    setError("");
    setTranslated("");

    try {
      const url =
        "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=" +
        sourceLang +
        "&tl=" +
        targetLang +
        "&q=" +
        encodeURIComponent(sourceText);

      const response = await fetch(url);
      if (!response.ok) throw new Error("bad response");
      const data = await response.json();

      // This endpoint returns a nested array; the translated chunks live in data[0].
      // Each chunk is [translatedPiece, originalPiece, ...]. We join the pieces.
      const result = data[0].map((chunk) => chunk[0]).join("");

      if (result) {
        setTranslated(result);
      } else {
        setError("Could not translate. Try different text or languages.");
      }
    } catch (err) {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSwap() {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(translated || sourceText);
    setTranslated("");
  }

  // FIXED copy. Tries the modern clipboard API, falls back to the old method
  // if it's blocked (which happens on non-https pages), and always reports.
  async function handleCopy() {
    if (!translated) return;
    try {
      await navigator.clipboard.writeText(translated);
      flash("Copied to clipboard");
    } catch (err) {
      // Fallback for environments where the clipboard API is blocked.
      const ta = document.createElement("textarea");
      ta.value = translated;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        flash("Copied to clipboard");
      } catch {
        flash("Copy failed — select and copy manually");
      }
      document.body.removeChild(ta);
    }
  }

  // SPEAK — now picks an actual installed voice for the target language.
  // The "no sound" bug happens when the OS has no voice for, say, Hindi:
  // the browser silently does nothing. Here we look for a matching voice,
  // and if none exists we tell the user honestly instead of pretending.
  function handleSpeak() {
    if (!translated || !("speechSynthesis" in window)) {
      flash("Speech not supported in this browser");
      return;
    }

    window.speechSynthesis.cancel();

    const voices = window.speechSynthesis.getVoices();

    // Try to find a voice whose language matches our target, e.g. "hi" -> "hi-IN".
    const match = voices.find((v) =>
      v.lang.toLowerCase().startsWith(targetLang.toLowerCase())
    );

    const utterance = new SpeechSynthesisUtterance(translated);
    utterance.rate = 0.95;

    if (match) {
      utterance.voice = match;
      utterance.lang = match.lang;
      window.speechSynthesis.speak(utterance);
      flash("Speaking");
    } else {
      // No installed voice for this language. Speak anyway with the default
      // voice (some systems still manage it) but warn the user clearly.
      utterance.lang = targetLang;
      window.speechSynthesis.speak(utterance);
      flash("No " + labelFor(targetLang) + " voice installed on this device");
    }
  }

  return (
    <div className="page">
      <div className="grain" aria-hidden="true" />

      <header className="masthead">
        <span className="kicker">A bilingual translation tool</span>
        <h1>Lingua</h1>
        <span className="rule" />
      </header>

      <div className="lang-bar">
        <select
          className="lang-select"
          value={sourceLang}
          onChange={(e) => setSourceLang(e.target.value)}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>

        <button className="swap-btn" onClick={handleSwap} title="Swap languages">
          &#8644;
        </button>

        <select
          className="lang-select"
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div className="spread">
        <section className="panel panel-source">
          <span className="panel-label">{labelFor(sourceLang)}</span>
          <textarea
            className="input"
            placeholder="Enter text..."
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
          />
        </section>

        <div className="gutter" aria-hidden="true" />

        <section className="panel panel-target">
          <span className="panel-label">{labelFor(targetLang)}</span>
          <div className="output">
            {loading ? (
              <span className="placeholder">Translating...</span>
            ) : translated ? (
              <p className="translation">{translated}</p>
            ) : (
              <span className="placeholder">Translation appears here</span>
            )}
          </div>

          {translated && !loading && (
            <div className="actions">
              <button className="ghost-btn" onClick={handleCopy}>
                Copy
              </button>
              {canSpeak && (
                <button className="ghost-btn" onClick={handleSpeak}>
                  Speak
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      <button className="translate-btn" onClick={handleTranslate} disabled={loading}>
        {loading ? "Translating" : "Translate"}
      </button>

      {error && <p className="error">{error}</p>}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
