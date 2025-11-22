const { Wallet } = require('ethers');

const base = 'http://localhost:5001/api';

(async () => {
  try {
    const wallet = Wallet.createRandom();
    const address = wallet.address;
    console.log('Test wallet address:', address);

    // Request nonce
    const nonceResp = await fetch(`${base}/auth/nonce/${address}`);
    if (!nonceResp.ok) {
      const text = await nonceResp.text();
      throw new Error(`Nonce request failed: ${nonceResp.status} ${text}`);
    }
    const nonceData = await nonceResp.json();
    console.log('Nonce response:', nonceData);

    const message = nonceData.nonce;
    if (!message) throw new Error('No nonce message returned');

    // Sign message
    const signature = await wallet.signMessage(message);
    console.log('Signature:', signature);

    // Verify signature
    const verifyResp = await fetch(`${base}/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ address, signature })
    });

    const verifyData = await verifyResp.json();
    console.log('Verify response status:', verifyResp.status);
    console.log('Verify response:', verifyData);
  } catch (err) {
    console.error('Smoke test error:', err);
    process.exit(1);
  }
})();
