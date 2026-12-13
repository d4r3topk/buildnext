---
# Copy to ~/.config/buildnext/profile.md (all projects) or ./.buildnext/profile.md (this project).
# Every field is optional. The skills read this automatically and never ask for it.

background: >
  Backend engineer, 6 years. Python, TypeScript, Postgres, AWS.
  Interested in developer tools and data privacy.

# Extra pass/fail gates, applied literally on top of the defaults.
extra_gates:
  - Must not require a hosted service to run.
  - Must not compete with my employer's products.

# Override or add dimension weights. They are renormalized to sum to 100.
weights:
  self_use: 12
  monetization: 5

# Minimum score for buildnext to recommend building (default 75).
threshold: 72
---

Free-text notes for the agent: what you enjoy building, what you never want to build, who your audience is.
