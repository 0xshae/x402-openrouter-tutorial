#!/usr/bin/env tsx
/**
 * Test script for x402 OpenRouter endpoints
 * 
 * Usage:
 *   # Test free endpoints
 *   tsx test-endpoint.ts free <NGROK_URL>
 * 
 *   # Test paid endpoint (requires wallet)
 *   tsx test-endpoint.ts paid <NGROK_URL>
 * 
 *   # Check payments (requires wallet address)
 *   tsx test-endpoint.ts check <WALLET_ADDRESS>
 */

import { config } from "dotenv";
import { createSigner, wrapFetchWithPayment, type Signer } from "x402-fetch";

config();

const fetch = globalThis.fetch;

const NGROK_URL = process.argv[3] || process.env.NGROK_URL;
const WALLET_ADDRESS = process.env.ADDRESS;
const PRIVATE_KEY = process.env.PRIVATE_KEY as `0x${string}` | undefined;
const networkName = process.env.X402_ENV === "mainnet" ? "base" : "base-sepolia";

let walletClient: Signer | undefined;

async function getFetchWithPay() {
  if (!PRIVATE_KEY) {
    return { fetchImpl: fetch, hasWallet: false };
  }
  if (!walletClient) {
    walletClient = await createSigner(networkName, PRIVATE_KEY);
  }
  return { fetchImpl: wrapFetchWithPayment(fetch, walletClient), hasWallet: true };
}

if (!NGROK_URL && process.argv[2] !== "check") {
  console.error("❌ Error: Please provide your ngrok URL");
  console.error("Usage: tsx test-endpoint.ts <command> <ngrok_url>");
  console.error("Example: tsx test-endpoint.ts free https://abc-123.ngrok-free.app");
  process.exit(1);
}

async function testFreeEndpoints() {
  console.log("\n🧪 Testing FREE endpoints...\n");

  try {
    // Test root endpoint
    console.log("1️⃣  Testing GET /");
    const rootResponse = await fetch(`${NGROK_URL}/`);
    const rootData = await rootResponse.json();
    console.log("✅ Root endpoint:", JSON.stringify(rootData, null, 2));

    // Test config endpoint
    console.log("\n2️⃣  Testing GET /config");
    const configResponse = await fetch(`${NGROK_URL}/config`);
    const configData = await configResponse.json();
    console.log("✅ Config endpoint:", JSON.stringify(configData, null, 2));

    console.log("\n✅ All free endpoints working!");
  } catch (error) {
    console.error("❌ Error testing free endpoints:", error);
    process.exit(1);
  }
}

async function testPaidEndpoint() {
  console.log("\n💰 Testing PAID endpoint (POST /generate-text)...\n");
  console.log("⚠️  This endpoint costs $0.001 USDC and will likely return 402");
  const { fetchImpl, hasWallet } = await getFetchWithPay();
  if (!hasWallet) {
    console.log("⚠️  Set PRIVATE_KEY (0x...) in .env to auto-pay with wrapFetchWithPayment.\n");
  } else {
    console.log("✅ Using wallet from PRIVATE_KEY with wrapFetchWithPayment.\n");
  }

  try {
    const response = await fetchImpl(`${NGROK_URL}/generate-text`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: "Hello! What was the biggest crypto scam in history?",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Request failed:", response.status, errorText);
      
      // Check for payment headers
      const paymentHeader = response.headers.get("X-PAYMENT");
      const wwwAuth = response.headers.get("WWW-Authenticate");
      
      if (paymentHeader || wwwAuth) {
        console.log("\n💡 Payment required! Headers:");
        if (paymentHeader) console.log("   X-PAYMENT:", paymentHeader);
        if (wwwAuth) console.log("   WWW-Authenticate:", wwwAuth);
        console.log("\n💡 Use an x402-enabled client (wrapFetchWithPayment + wallet signer) to pay.");
      }
      
      process.exit(1);
    }

    const data = await response.json();
    console.log("✅ Paid endpoint response:");
    console.log(JSON.stringify(data, null, 2));

    // Check payment headers
    const paymentResponse = response.headers.get("X-Payment-Response");
    if (paymentResponse) {
      console.log("\n💳 Payment info:", paymentResponse);
    }

    console.log("\n✅ Paid endpoint working! Payment processed successfully!");
  } catch (error) {
    console.error("❌ Error testing paid endpoint:", error);
    process.exit(1);
  }
}

async function checkPayments() {
  console.log("\n💳 Checking for payments...\n");

  if (!WALLET_ADDRESS) {
    console.error("❌ Error: ADDRESS not found in .env file");
    console.error("Please set ADDRESS in your .env file");
    process.exit(1);
  }

  const network = process.env.X402_ENV === "mainnet" ? "base" : "base-sepolia";
  const explorerUrl = network === "base" 
    ? `https://basescan.org/address/${WALLET_ADDRESS}`
    : `https://sepolia.basescan.org/address/${WALLET_ADDRESS}`;

  console.log(`📍 Wallet Address: ${WALLET_ADDRESS}`);
  console.log(`🌐 Network: ${network}`);
  console.log(`\n🔍 View transactions on block explorer:`);
  console.log(`   ${explorerUrl}\n`);

  console.log("💡 To check payments:");
  console.log("   1. Open the block explorer link above");
  console.log("   2. Look for incoming USDC transactions");
  console.log("   3. Each successful API call = $0.001 USDC payment");
  console.log("\n💡 Or use a wallet app (MetaMask, Coinbase Wallet, etc.)");
  console.log("   to view your transaction history and balance.\n");
}

// Main
const command = process.argv[2];

switch (command) {
  case "free":
    testFreeEndpoints();
    break;
  case "paid":
    testPaidEndpoint();
    break;
  case "check":
    checkPayments();
    break;
  default:
    console.log("📋 x402 Endpoint Tester\n");
    console.log("Usage:");
    console.log("  tsx test-endpoint.ts free <NGROK_URL>    - Test free endpoints");
    console.log("  tsx test-endpoint.ts paid <NGROK_URL>    - Test paid endpoint (requires wallet)");
    console.log("  tsx test-endpoint.ts check                - Check for payments\n");
    console.log("Examples:");
    console.log("  tsx test-endpoint.ts free https://abc-123.ngrok-free.app");
    console.log("  tsx test-endpoint.ts paid https://abc-123.ngrok-free.app");
    console.log("  tsx test-endpoint.ts check\n");
    process.exit(1);
}
