#!/bin/bash
# Simple curl-based test script for x402 endpoints
# Usage: ./test-endpoint.sh <NGROK_URL>

NGROK_URL="${1:-${NGROK_URL}}"

if [ -z "$NGROK_URL" ]; then
  echo "❌ Error: Please provide your ngrok URL"
  echo "Usage: ./test-endpoint.sh <NGROK_URL>"
  echo "Example: ./test-endpoint.sh https://abc-123.ngrok-free.app"
  exit 1
fi

echo "🧪 Testing x402 OpenRouter Endpoints"
echo "📍 URL: $NGROK_URL"
echo ""

# Test free endpoints
echo "1️⃣  Testing GET / (free endpoint)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s "$NGROK_URL/" | jq '.' || curl -s "$NGROK_URL/"
echo ""
echo ""

echo "2️⃣  Testing GET /config (free endpoint)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s "$NGROK_URL/config" | jq '.' || curl -s "$NGROK_URL/config"
echo ""
echo ""

# Test paid endpoint (will fail without payment, but shows payment headers)
echo "3️⃣  Testing POST /generate-text (paid endpoint - $0.001 USDC)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "⚠️  This requires payment! Use x402-fetch or wallet-enabled client."
echo ""
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$NGROK_URL/generate-text" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Hello! Tell me a fun fact."}')

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

echo "HTTP Status: $HTTP_CODE"
echo "Response:"
echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
echo ""

if [ "$HTTP_CODE" = "402" ] || [ "$HTTP_CODE" = "401" ]; then
  echo "💡 Payment required! This is expected without x402 payment."
  echo "💡 Use the TypeScript test script with x402-fetch for actual payment testing."
fi

echo ""
echo "✅ Testing complete!"
echo ""
echo "💡 To test with actual payments, use:"
echo "   tsx test-endpoint.ts paid $NGROK_URL"
echo ""
echo "💡 To check for payments, use:"
echo "   tsx test-endpoint.ts check"
