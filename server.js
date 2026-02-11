const express = require('express');
const cors = require('cors');
const app = express();

// Load environment variables (or use defaults for this specific task context if env not set)
// In production, these must be set in the server environment
const APP_KEY = process.env.MYSCRIPT_APP_KEY || '11b6907b-b2f7-45dc-af49-952a47f41b76';
const HMAC_KEY = process.env.MYSCRIPT_HMAC_KEY || 'eec481b3-178f-48ca-ac8c-1d65c6336a56';

app.use(cors());

app.get('/api/myscript/sign', (req, res) => {
  // Return credentials required by the client SDK.
  // Note: For iink-js WebSocket, the client typically needs the keys to establish the handshake.
  // This endpoint prevents embedding them in the frontend source bundle.
  res.json({
    applicationKey: APP_KEY,
    hmacKey: HMAC_KEY
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`MyScript Signing Server running on port ${PORT}`);
});
