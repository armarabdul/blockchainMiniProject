import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAccount, useSignMessage } from "wagmi";
import { modal } from '../../context/index';
import { wagmiAdapter, projectId } from "../../../config/index";
import { getNonce, verifySignature, socialAuth, testConnection } from "../../services/api";
import { toast } from "react-hot-toast";

function Signup() {
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [role, setRole] = useState('client');
  const [email, setEmail] = useState('');

  const handleConnectWallet = async () => {
    try {
      if (!isConnected) {
        await modal.open();
        return;
      }

      // Get nonce from backend
      const { nonce } = await getNonce(address);

      // Sign the nonce message
      const signature = await signMessageAsync({
        message: nonce,
      });

      // Verify signature and get JWT token
      const { token, user: userData } = await verifySignature(address, signature);

      // Store token and full user info from backend
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({
        address,
        ...userData, // Include all user data from backend (name, email, etc.)
        name: userData?.name || userData?.profile?.name || null
      }));
      localStorage.setItem('role', role);

      toast.success('Successfully connected wallet!');
      if (role === 'freelancer') {
        navigate('/freelancer/onboarding');
      } else {
        navigate('/client/home');
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      toast.error(error.message || 'Failed to connect wallet');
    }
  };

  const handleEmailSignup = async () => {
    try {
      if (!email) {
        toast.error('Please enter your email');
        return;
      }
      
      console.log('Attempting email signup with:', email);
      console.log('API Base URL:', import.meta.env.VITE_API_URL || 'http://localhost:5000/api');
      
      // Try the actual signup request directly - if it fails, we'll get a proper error
      const { token, user: userData } = await socialAuth(email, 'google', 'dummy');
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({
        email,
        ...userData, // Include all user data from backend
        name: userData?.name || userData?.profile?.name || email.split('@')[0]
      }));
      localStorage.setItem('role', role);
      toast.success('Signed up with email');
      if (role === 'freelancer') {
        navigate('/freelancer/onboarding');
      } else {
        navigate('/client/home');
      }
    } catch (error) {
      console.error('Email signup error:', error);
      console.error('Full error object:', error);
      const errorMessage = error?.message || 'Email signup failed';
      
      // Provide more helpful error messages
      if (errorMessage.includes('Cannot connect') || errorMessage.includes('Network Error')) {
        toast.error('Cannot connect to backend. Please ensure the backend server is running on http://localhost:5000');
      } else {
        toast.error(errorMessage);
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
      <div className="bg-white shadow-lg rounded-lg py-10 sm:px-24 px-8 sm:w-[600px] w-full">
        <h1 className="text-2xl font-semibold mb-6 text-center">Connect your wallet</h1>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            onClick={() => setRole('client')}
            className={`py-2 rounded-full border ${role==='client' ? 'bg-black text-white' : 'bg-white text-black'}`}
          >
            Sign up as Client
          </button>
          <button
            onClick={() => setRole('freelancer')}
            className={`py-2 rounded-full border ${role==='freelancer' ? 'bg-black text-white' : 'bg-white text-black'}`}
          >
            Sign up as Freelancer
          </button>
        </div>
        <div className="space-y-4">
          <button
            onClick={handleConnectWallet}
            className="w-full bg-[#FF4C4A] text-white py-2 rounded-full hover:bg-red-600 transition"
          >
            {isConnected ? 'Continue with Wallet' : 'Connect Wallet'}
          </button>
          <div className="my-2 flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-gray-500 text-sm">or</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>
          <div className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 border rounded-full px-4 py-2 text-sm"
            />
            <button
              onClick={handleEmailSignup}
              className="bg-black text-white px-4 py-2 rounded-full text-sm"
            >
              Continue with Email
            </button>
          </div>
          {isConnected && (
            <div className="text-center mt-4">
              <w3m-network-button />
            </div>
          )}
        </div>
        <div className="flex gap-2 items-center justify-center my-6">
          <span>Already have an account? </span>
          <Link to="/login" className="text-[#FF4C4A]">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Signup;
