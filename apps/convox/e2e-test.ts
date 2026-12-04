// e2e-test.ts
async function runTests() {
  console.log("Starting E2E Tests...");
  
  // 1. Health check
  try {
    const health = await fetch("http://localhost:3020/api/healthCheck");
    if (!health.ok) throw new Error("Health check failed");
    console.log("PASS: Health Check Passed");
  } catch (err) {
    console.error("FAIL: Health Check Failed:", err);
  }

  // 2. Fetch campaigns
  try {
    const campaigns = await fetch("http://localhost:3020/api/campaigns");
    if (!campaigns.ok) throw new Error("Fetch campaigns failed");
    console.log("PASS: Fetch Campaigns Passed");
  } catch (err) {
    console.error("FAIL: Fetch Campaigns Failed:", err);
  }

  console.log("E2E Tests Completed.");
}

runTests();
