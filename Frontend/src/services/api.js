import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

console.log('API_BASE_URL configured as:', API_BASE_URL);

// Configure axios defaults
axios.defaults.timeout = parseInt(import.meta.env.VITE_API_TIMEOUT || 30000);
axios.defaults.withCredentials = false; // Don't send credentials for CORS

// Add request interceptor for debugging
axios.interceptors.request.use(
  (config) => {
    console.log('Making request to:', config.url);
    console.log('Full URL:', config.baseURL || API_BASE_URL + config.url);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Normalize axios errors to always throw an Error with a message
function normalizeAxiosError(error) {
  console.log('Normalizing error:', error);
  
  if (error?.response?.data) {
    // If backend responded with structured error, prefer its message
    const data = error.response.data;
    const message = data.message || data.error || JSON.stringify(data);
    return new Error(message);
  }
  
  // Network or other axios error - provide more helpful messages
  if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error') || error.message?.includes('ERR_NETWORK')) {
    console.error('Network connection error detected');
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    return new Error('Cannot connect to server. Please make sure the backend is running on http://localhost:5000. Check the browser console for more details.');
  }
  
  if (error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
    return new Error('Request timed out. Please check your connection and ensure the backend is running.');
  }
  
  // CORS errors
  if (error.message?.includes('CORS') || error.message?.includes('cross-origin')) {
    return new Error('CORS error: Backend may not be allowing requests from this origin. Check CORS configuration.');
  }
  
  return new Error(error.message || 'Network Error');
}

// Auth API
export const getNonce = async (address) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/auth/nonce/${address}`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

export const verifySignature = async (address, signature) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/verify`, {
      address,
      signature,
    });
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

// Social (email) Auth - mocked provider/token supported by backend
export const socialAuth = async (email, provider = 'google', token = 'dummy') => {
  try {
    // Backend route expects /auth/google for google social auth
    const url = provider === 'google' ? `${API_BASE_URL}/auth/google` : `${API_BASE_URL}/auth/social`;
    console.log('Making request to:', url);
    console.log('API_BASE_URL:', API_BASE_URL);
    const response = await axios.post(url, {
      provider,
      token,
      email,
    });
    return response.data;
  } catch (error) {
    console.error('Social auth error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      response: error.response?.data,
      status: error.response?.status
    });
    throw normalizeAxiosError(error);
  }
};

// Job API
export const createJob = async (jobData) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found. Please login again.');
    }
    
    console.log('Creating job with token:', token ? 'Token exists' : 'No token');
    const response = await axios.post(`${API_BASE_URL}/jobs`, jobData, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Create job error:', error);
    if (error.response?.status === 401) {
      // Token is invalid - clear it and ask user to login again
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      throw new Error('Your session has expired. Please login again.');
    }
    throw normalizeAxiosError(error);
  }
};

export const getJobs = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/jobs`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

export const getUsers = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/users`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

export const getJobById = async (jobId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/jobs/${jobId}`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

// Proposal API
export const submitProposal = async (proposalData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/proposals`, proposalData);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

export const getProposalsByJob = async (jobId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/proposals/job/${jobId}`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

export const getProposalsByFreelancer = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/proposals/freelancer`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

export const acceptProposal = async (jobId, proposalId) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/jobs/${jobId}/proposals/${proposalId}/accept`);
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};

// Test backend connection (simplified - just try to reach the health endpoint)
export const testConnection = async () => {
  try {
    // Use the base URL without /api for health check, or use /api/health
    const healthUrl = `${API_BASE_URL}/health`;
    console.log('Testing backend connection at:', healthUrl);
    const response = await axios.get(healthUrl, { 
      timeout: 5000,
      validateStatus: (status) => status < 500 // Accept any status < 500
    });
    console.log('Backend connection test successful:', response.data);
    return true;
  } catch (error) {
    console.error('Backend connection test failed:', error);
    // Don't block - just log the error
    return false;
  }
};

// Add axios interceptor for authentication
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('Added auth token to request:', config.url);
    } else {
      console.warn('No token found in localStorage for request:', config.url);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
axios.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      console.error('401 Unauthorized - Token may be expired or invalid');
      console.error('Response:', error.response?.data);
      
      // Clear invalid token
      const currentToken = localStorage.getItem('token');
      if (currentToken) {
        console.log('Clearing invalid token');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // Show user-friendly message
        if (typeof window !== 'undefined' && window.location) {
          // Only show alert if not already on login page
          if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/signup')) {
            alert('Your session has expired. Please login again.');
            window.location.href = '/login';
          }
        }
      }
    }
    
    // Log detailed error information
    if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
      console.error('Connection refused - Backend might not be running');
      console.error('Expected backend URL:', API_BASE_URL);
      console.error('Try checking: http://localhost:5000/health');
    }
    return Promise.reject(error);
  }
);
