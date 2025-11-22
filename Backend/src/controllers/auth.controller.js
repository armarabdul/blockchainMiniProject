const User = require('../models/user.model');
const jwt = require('jsonwebtoken');
// Use named exports from ethers v6 to avoid destructuring a non-existent `ethers` property
const { isAddress, verifyMessage } = require('ethers');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');

// Only initialize Google OAuth client if CLIENT_ID is provided
const client = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null;

class AuthController {
  async getNonce(req, res) {
    // ... (existing getNonce implementation is preserved)
    try {
      const { address } = req.params;
      if (!isAddress(address)) {
        return res.status(400).json({ message: 'Invalid Ethereum address' });
      }
      const nonce = crypto.randomBytes(32).toString('hex');
      let user = await User.findOne({ address: address.toLowerCase() });
      if (!user) {
        user = new User({ address: address.toLowerCase(), nonce });
      } else {
        user.nonce = nonce;
      }
      await user.save();
      res.json({ nonce: `Welcome to TrustLink!\n\nPlease sign this message to verify your identity.\n\nNonce: ${nonce}`, address: user.address });
    } catch (error) {
      console.error('Get nonce error:', error);
      res.status(500).json({ message: 'Failed to generate nonce', error: error.message });
    }
  }

  async verifySignature(req, res) {
    // ... (existing verifySignature implementation is preserved)
    try {
        const { address, signature } = req.body;
    if (!isAddress(address)) {
      return res.status(400).json({ message: 'Invalid Ethereum address' });
    }
        const user = await User.findOne({ address: address.toLowerCase() });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const message = `Welcome to TrustLink!\n\nPlease sign this message to verify your identity.\n\nNonce: ${user.nonce}`;
  const recoveredAddress = verifyMessage(message, signature);
        if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
            return res.status(401).json({ message: 'Invalid signature' });
        }
        user.nonce = crypto.randomBytes(32).toString('hex');
        await user.save();
        const token = jwt.sign({ address: user.address, id: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
        res.json({ message: 'Authentication successful', token, user: user.toPublicProfile() });
    } catch (error) {
        console.error('Verify signature error:', error);
        res.status(500).json({ message: 'Authentication failed', error: error.message });
    }
  }

  async googleAuth(req, res) {
    try {
      const { token, email, provider } = req.body;
      
      // If token is 'dummy' or not provided, allow email-only authentication for testing
      if ((!token || token === 'dummy') && email) {
        // Inline email authentication logic
        if (!email || !email.includes('@')) {
          return res.status(400).json({ message: 'Valid email is required' });
        }

        if (!process.env.JWT_SECRET) {
          console.error('JWT_SECRET is not set in environment variables');
          return res.status(500).json({ message: 'Server configuration error: JWT_SECRET missing' });
        }

        let user = await User.findOne({ email: email.toLowerCase() });
        
        if (!user) {
          // Create new user with temporary address
          const tempAddress = `0x${crypto.randomBytes(20).toString('hex')}`;
          user = new User({
            address: tempAddress,
            email: email.toLowerCase(),
            nonce: crypto.randomBytes(32).toString('hex'),
            profile: {
              name: email.split('@')[0] // Use email prefix as name
            },
            verification: {
              isEmailVerified: false // Not verified without OAuth
            }
          });
          await user.save();
        }

        // Generate JWT token
        const jwtToken = jwt.sign(
          { email: user.email, id: user._id, address: user.address },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );

        return res.json({
          message: 'Email authentication successful',
          token: jwtToken,
          user: user.toPublicProfile()
        });
      }

      // Otherwise, try Google OAuth verification
      const socialProfile = await this.verifyGoogleToken(token);

      if (!socialProfile) {
        return res.status(401).json({ message: 'Invalid Google token' });
      }

      let user = await User.findOne({ email: socialProfile.email });
      if (!user) {
        const tempAddress = `0x${crypto.randomBytes(20).toString('hex')}`;
        user = new User({
          address: tempAddress,
          email: socialProfile.email,
          nonce: crypto.randomBytes(32).toString('hex'),
          profile: {
            name: socialProfile.name
          },
          verification: {
            isEmailVerified: true
          }
        });
      }

      if (!user.profile.name) {
        user.profile.name = socialProfile.name;
      }

      await user.save();

      const jwtToken = jwt.sign(
        { email: user.email, id: user._id, address: user.address },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        message: 'Google authentication successful',
        token: jwtToken,
        user: user.toPublicProfile()
      });
    } catch (error) {
      console.error('Google auth error:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({ message: 'Google authentication failed', error: error.message });
    }
  }

  // Simple email-based authentication for testing (without OAuth)
  async emailAuth(req, res, email) {
    try {
      if (!email || !email.includes('@')) {
        return res.status(400).json({ message: 'Valid email is required' });
      }

      if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not set in environment variables');
        return res.status(500).json({ message: 'Server configuration error: JWT_SECRET missing' });
      }

      let user = await User.findOne({ email: email.toLowerCase() });
      
      if (!user) {
        // Create new user with temporary address
        const tempAddress = `0x${crypto.randomBytes(20).toString('hex')}`;
        user = new User({
          address: tempAddress,
          email: email.toLowerCase(),
          nonce: crypto.randomBytes(32).toString('hex'),
          profile: {
            name: email.split('@')[0] // Use email prefix as name
          },
          verification: {
            isEmailVerified: false // Not verified without OAuth
          }
        });
        await user.save();
      }

      // Generate JWT token
      const jwtToken = jwt.sign(
        { email: user.email, id: user._id, address: user.address },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        message: 'Email authentication successful',
        token: jwtToken,
        user: user.toPublicProfile()
      });
    } catch (error) {
      console.error('Email auth error:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({ message: 'Email authentication failed', error: error.message });
    }
  }

  async verifyGoogleToken(token) {
    try {
      if (!client || !process.env.GOOGLE_CLIENT_ID) {
        console.warn('Google OAuth not configured - GOOGLE_CLIENT_ID missing');
        return null;
      }
      const ticket = await client.verifyIdToken({
          idToken: token,
          audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (payload.email_verified) {
        return {
          email: payload.email,
          name: payload.name,
        };
      }
      return null;
    } catch (error) {
      console.error('Error verifying Google token:', error);
      return null;
    }
  }

  async linkWallet(req, res) {
    // ... (existing linkWallet implementation is preserved)
    try {
        const { address, signature } = req.body;
    if (!isAddress(address)) {
      return res.status(400).json({ message: 'Invalid Ethereum address' });
    }
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const message = `Link wallet ${address} to TrustLink account\nNonce: ${user.nonce}`;
  const recoveredAddress = verifyMessage(message, signature);
        if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
            return res.status(401).json({ message: 'Invalid signature' });
        }
        user.address = address.toLowerCase();
        user.nonce = crypto.randomBytes(32).toString('hex');
        await user.save();
        res.json({ message: 'Wallet linked successfully', user: user.toPublicProfile() });
    } catch (error) {
        console.error('Link wallet error:', error);
        res.status(500).json({ message: 'Failed to link wallet', error: error.message });
    }
  }
}

module.exports = new AuthController();