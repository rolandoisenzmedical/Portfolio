const mode = new URLSearchParams(window.location.search).get("mode");
window.location.replace("https://rolandoisenzmedical.github.io/spending-ledger/" + (mode === "personal" ? "?mode=personal" : ""));
