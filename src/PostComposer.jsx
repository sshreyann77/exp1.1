import React, { useState, useMemo } from "react";
import "./PostComposer.css";

// ---------------------------------------------------------------------------
// 1. PLATFORM CONFIGURATION
//    Each platform defines its own constraints. Adding a new platform later
//    only means adding an entry here -- nothing else in the component changes.
// ---------------------------------------------------------------------------
const PLATFORMS = {
  twitter: {
    label: "X (Twitter)",
    icon: "𝕏",
    color: "#000000",
    charLimit: 280,
    maxHashtags: 10,
    requiresMedia: false,
    maxMedia: 4,
  },
  instagram: {
    label: "Instagram",
    icon: "📷",
    color: "#C13584",
    charLimit: 2200,
    maxHashtags: 30,
    requiresMedia: true, // Instagram posts must include at least one image/video
    maxMedia: 10,
  },
  linkedin: {
    label: "LinkedIn",
    icon: "in",
    color: "#0A66C2",
    charLimit: 3000,
    maxHashtags: 15,
    requiresMedia: false,
    maxMedia: 9,
  },
  facebook: {
    label: "Facebook",
    icon: "f",
    color: "#1877F2",
    charLimit: 63206,
    maxHashtags: 0, // 0 = no strict cap
    requiresMedia: false,
    maxMedia: 10,
  },
};

// ---------------------------------------------------------------------------
// 2. VALIDATION LOGIC
//    Pure function: given content + media state + one platform's rules,
//    return a list of { type: 'error' | 'warning', message } objects.
//    Keeping this separate from the UI makes it easy to unit test.
// ---------------------------------------------------------------------------
function validateForPlatform(platform, content, hasMedia) {
  const rules = PLATFORMS[platform];
  const issues = [];

  const length = content.length;
  const hashtagCount = (content.match(/#[\w]+/g) || []).length;

  if (length === 0) {
    issues.push({ type: "warning", message: "Nothing written yet." });
  }

  if (length > rules.charLimit) {
    issues.push({
      type: "error",
      message: `${length - rules.charLimit} characters over the ${rules.charLimit} limit.`,
    });
  }

  if (rules.maxHashtags > 0 && hashtagCount > rules.maxHashtags) {
    issues.push({
      type: "warning",
      message: `${hashtagCount} hashtags used, ${rules.label} performs best under ${rules.maxHashtags}.`,
    });
  }

  if (rules.requiresMedia && !hasMedia) {
    issues.push({
      type: "error",
      message: `${rules.label} requires at least one image or video.`,
    });
  }

  return issues;
}

// ---------------------------------------------------------------------------
// 3. CHARACTER METER
//    Small presentational component: shows used / limit and a colored bar
//    that shifts from ok -> warning -> danger as the user approaches the cap.
// ---------------------------------------------------------------------------
function CharMeter({ used, limit }) {
  const percent = Math.min((used / limit) * 100, 100);
  let state = "ok";
  if (percent >= 100) state = "danger";
  else if (percent >= 85) state = "warning";

  return (
    <div className="char-meter">
      <div className="char-meter-track">
        <div
          className={`char-meter-fill char-meter-fill--${state}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className={`char-meter-label char-meter-label--${state}`}>
        {used} / {limit}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. MAIN COMPOSER COMPONENT
// ---------------------------------------------------------------------------
export default function PostComposer() {
  const [content, setContent] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState(["twitter"]);
  const [hasMedia, setHasMedia] = useState(false);

  const togglePlatform = (key) => {
    setSelectedPlatforms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  // Re-computed on every keystroke / selection change, memoized so we don't
  // re-validate platforms that aren't even selected.
  const validationResults = useMemo(() => {
    const results = {};
    selectedPlatforms.forEach((key) => {
      results[key] = validateForPlatform(key, content, hasMedia);
    });
    return results;
  }, [content, selectedPlatforms, hasMedia]);

  const hasBlockingErrors = useMemo(
    () =>
      Object.values(validationResults).some((issues) =>
        issues.some((issue) => issue.type === "error")
      ),
    [validationResults]
  );

  const canPost = selectedPlatforms.length > 0 && !hasBlockingErrors;

  const handlePost = () => {
    if (!canPost) return;
    alert(
      `Post sent to: ${selectedPlatforms.map((p) => PLATFORMS[p].label).join(", ")}`
    );
    setContent("");
    setHasMedia(false);
  };

  return (
    <div className="composer-card">
      <h2 className="composer-title">Create post</h2>

      {/* --- Platform selection --- */}
      <div className="platform-row">
        {Object.entries(PLATFORMS).map(([key, platform]) => {
          const active = selectedPlatforms.includes(key);
          return (
            <button
              key={key}
              type="button"
              className={`platform-chip ${active ? "platform-chip--active" : ""}`}
              style={active ? { borderColor: platform.color, color: platform.color } : {}}
              onClick={() => togglePlatform(key)}
              aria-pressed={active}
            >
              <span className="platform-chip-icon">{platform.icon}</span>
              {platform.label}
            </button>
          );
        })}
      </div>

      {/* --- Text area --- */}
      <textarea
        className="composer-textarea"
        placeholder="What do you want to share?"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={6}
      />

      {/* --- Media toggle (simulated attachment for validation demo) --- */}
      <label className="media-toggle">
        <input
          type="checkbox"
          checked={hasMedia}
          onChange={(e) => setHasMedia(e.target.checked)}
        />
        Attach image / video
      </label>

      {/* --- Per-platform feedback --- */}
      {selectedPlatforms.length === 0 && (
        <p className="empty-state">Select at least one platform to post to.</p>
      )}

      <div className="platform-feedback-list">
        {selectedPlatforms.map((key) => {
          const platform = PLATFORMS[key];
          const issues = validationResults[key];
          return (
            <div key={key} className="platform-feedback-card">
              <div className="platform-feedback-header">
                <span style={{ color: platform.color, fontWeight: 600 }}>
                  {platform.icon} {platform.label}
                </span>
                <CharMeter used={content.length} limit={platform.charLimit} />
              </div>
              {issues.length > 0 && (
                <ul className="issue-list">
                  {issues.map((issue, i) => (
                    <li key={i} className={`issue issue--${issue.type}`}>
                      {issue.message}
                    </li>
                  ))}
                </ul>
              )}
              {issues.length === 0 && (
                <p className="issue issue--success">Ready to publish.</p>
              )}
            </div>
          );
        })}
      </div>

      {/* --- Submit --- */}
      <button
        type="button"
        className="post-button"
        disabled={!canPost}
        onClick={handlePost}
      >
        {hasBlockingErrors ? "Fix errors to post" : "Post"}
      </button>
    </div>
  );
}
