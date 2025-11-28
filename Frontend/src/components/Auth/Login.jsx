import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { useAccount, useSignMessage, useConnect } from "wagmi";
import { modal } from '../../context/index';
import { getNonce, verifySignature, socialAuth, testConnection } from "../../services/api";
import { toast } from "react-hot-toast";

const Login = () => {
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { connectAsync, connectors } = useConnect();
  const [role, setRole] = useState('client');
  const [email, setEmail] = useState('');

  console.log('Login component rendered');
  console.log('Address:', address);
  console.log('Is Connected:', isConnected);

  const handleLogin = async () => {
    try {
      let signerAddress = address;

      // Ensure wallet is connected. Try programmatic connect first, fall back to modal.
      if (!isConnected) {
        try {
          const firstConnector = connectors && connectors[0];
          if (firstConnector) {
            const connectResult = await connectAsync({ connector: firstConnector });
            signerAddress = connectResult?.account || signerAddress;
          } else {
            // If no connectors available, open modal for user to pick
            await modal.open();
            toast('Please connect your wallet and then click Login again');
            return;
          }
        } catch (connectError) {
          console.error('Wallet connect error:', connectError);
          toast.error('Wallet connection was cancelled or failed. Please try again.');
          return;
        }
      }

      // Get nonce from backend using the connected address
      const { nonce } = await getNonce(signerAddress);

      // Sign the nonce message
      let signature;
      try {
        signature = await signMessageAsync({ message: nonce });
      } catch (signError) {
        console.error('Sign message error:', signError);
        const msg = signError?.message || '';
        if (msg.toLowerCase().includes('user denied') || msg.includes('denied')) {
          toast.error('You rejected the signature request. Please approve the signature to login.');
        } else {
          toast.error('Signing the message failed. Please try again.');
        }
        return;
      }

      // Verify signature and get JWT token
      const { token, user: userData } = await verifySignature(signerAddress, signature);

      // Store token and full user info from backend
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({
        address: signerAddress,
        ...userData, // Include all user data from backend (name, email, etc.)
        name: userData?.name || userData?.profile?.name || null
      }));
      localStorage.setItem('role', role);

      toast.success('Successfully logged in!');
      if (role === 'freelancer') {
        navigate('/freelancer/home');
      } else {
        navigate('/client/home');
      }
    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to login';
      toast.error(errorMessage);
    }
  };

  const handleEmailLogin = async () => {
    try {
      if (!email) {
        toast.error('Please enter your email');
        return;
      }
      
      console.log('Attempting email login with:', email);
      console.log('API Base URL:', import.meta.env.VITE_API_URL || 'http://localhost:5000/api');
      
      // Try the actual login request directly
      const { token, user: userData } = await socialAuth(email, 'google', 'dummy');
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify({
        email,
        ...userData, // Include all user data from backend
        name: userData?.name || userData?.profile?.name || email.split('@')[0]
      }));
      localStorage.setItem('role', role);
      toast.success('Logged in with email');
      if (role === 'freelancer') {
        navigate('/freelancer/home');
      } else {
        navigate('/client/home');
      }
    } catch (error) {
      console.error('Email login error:', error);
      const errorMessage = error?.message || 'Email login failed';
      
      // Provide more helpful error messages
      if (errorMessage.includes('Cannot connect') || errorMessage.includes('Network Error')) {
        toast.error('Cannot connect to backend. Please ensure the backend server is running on http://localhost:5000');
      } else {
        toast.error(errorMessage);
      }
    }
  };
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
      <div className="bg-white shadow-lg rounded-lg py-10 sm:px-24 px-8 sm:w-[600px] w-full">
        <h1 className="text-2xl font-bold mb-6 text-center">Connect your wallet</h1>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            onClick={() => setRole('client')}
            className={`py-2 rounded-full border ${role==='client' ? 'bg-black text-white' : 'bg-white text-black'}`}
          >
            Sign in as Client
          </button>
          <button
            onClick={() => setRole('freelancer')}
            className={`py-2 rounded-full border ${role==='freelancer' ? 'bg-black text-white' : 'bg-white text-black'}`}
          >
            Sign in as Freelancer
          </button>
        </div>
        <button
          onClick={handleLogin}
          className="w-full bg-[#FF4C4A] text-white py-2 rounded-full hover:bg-red-600 transition"
        >
          {isConnected ? 'Login with Wallet' : 'Connect Wallet'}
        </button>
        <div className="my-4 flex items-center gap-3">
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
            onClick={handleEmailLogin}
            className="bg-black text-white px-4 py-2 rounded-full text-sm"
          >
            Continue with Email
          </button>
        </div>
        <div className="flex gap-2 items-center justify-center my-6 flex-wrap">
          <span>Don't have an account? </span>
            <Link to={'/signup'} className="text-[#FF4C4A]">
              Sign up
            </Link> 
          </div>
      </div>
    </div>  
  )
}

export default Login