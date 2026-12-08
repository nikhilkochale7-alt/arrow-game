/*
  Local Django API default. Start leaderboard_server on port 8000.
  On deployed public origins (such as Vercel), leave empty so the browser
  never probes 127.0.0.1 and triggers Android/Chrome local-network permission prompts.
  For a deployed backend, replace '' with your public HTTPS API origin.
*/
(function () {
  var host = (typeof window !== 'undefined' && window.location && window.location.hostname) || '';
  var isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  window.ARROW_PUZZLE_API_BASE = isLocalHost ? 'http://127.0.0.1:8000' : '';
})();
