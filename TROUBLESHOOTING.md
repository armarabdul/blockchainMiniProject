# Troubleshooting Guide - TrustLink Application

## Common Issues and Solutions

### 1. "Cannot connect to server" Error

**Symptoms:**
- Frontend shows "Cannot connect to server. Please make sure the backend is running on http://localhost:5000"
- Login/Signup buttons don't work

**Solutions:**

1. **Check if backend is running:**
   ```powershell
   # Check if port 5000 is in use
   Test-NetConnection -ComputerName localhost -Port 5000
   
   # Or open in browser:
   # http://localhost:5000/api/health
   ```

2. **Start the backend:**
   ```powershell
   cd Backend
   npm start
   ```
   
   You should see:
   ```
   Server running on port 5000
   Connected to MongoDB
   ```

3. **Check browser console (F12):**
   - Look for CORS errors
   - Look for network errors
   - Check the actual URL being requested

4. **Clear browser cache:**
   - Press Ctrl+Shift+Delete
   - Clear cached images and files
   - Or use Incognito/Private mode

5. **Verify both servers are running:**
   - Backend: `http://localhost:5000` (check `/api/health`)
   - Frontend: `http://localhost:3000`

### 2. Port Already in Use Error

**Error:** `Error: listen EADDRINUSE: address already in use :::5000`

**Solution:**
```powershell
# Stop all Node.js processes
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force

# Or stop only the process on port 5000
$process = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
if ($process) { Stop-Process -Id $process -Force }
```

### 3. CORS Errors

**Symptoms:**
- Browser console shows CORS errors
- Requests fail with "Access-Control-Allow-Origin" errors

**Solution:**
- Backend CORS is configured to allow `http://localhost:3000`
- If using a different port, update `Backend/src/index.js` CORS configuration
- Make sure backend is restarted after CORS changes

### 4. MongoDB Connection Issues

**Symptoms:**
- Backend shows "MongoDB connection error"
- App runs in "limited mode"

**Solution:**
- Check `.env` file has correct `MONGODB_URI`
- For testing, the app will work without MongoDB (limited functionality)
- Authentication will still work (users stored in MongoDB)

### 5. Blockchain Service Errors

**Symptoms:**
- "BlockchainService: Invalid or missing OPERATOR_PRIVATE_KEY - running in mock mode"

**Solution:**
- This is **NORMAL** for development
- Blockchain features won't work, but login/signup will
- To enable blockchain features, configure:
  - `OPERATOR_PRIVATE_KEY` (real private key)
  - `TRUSTLINK_CONTRACT_ADDRESS` (deployed contract)
  - `CITREA_RPC_URL` (already set)

### 6. Frontend Not Connecting to Backend

**Checklist:**
1. ✅ Backend is running on port 5000
2. ✅ Frontend is running on port 3000
3. ✅ No firewall blocking localhost connections
4. ✅ Browser console shows the API URL being used
5. ✅ CORS is properly configured

**Debug Steps:**
1. Open browser console (F12)
2. Look for "API_BASE_URL configured as:" message
3. Try accessing `http://localhost:5000/api/health` directly in browser
4. Check Network tab in browser DevTools to see failed requests

### 7. Email Signup/Login Not Working

**If you see "Cannot connect to server":**
1. Verify backend is running: `http://localhost:5000/api/health`
2. Check browser console for actual error
3. Try in Incognito mode (clears cache)
4. Restart both frontend and backend

**If you see other errors:**
- Check browser console for detailed error messages
- Verify MongoDB is connected (users need to be saved)
- Check backend terminal for error logs

## Quick Start Commands

```powershell
# Terminal 1 - Backend
cd Backend
npm start

# Terminal 2 - Frontend  
cd Frontend
npm run dev

# Terminal 3 - Blockchain (optional)
cd Blockchain
npm run compile
```

## Testing the Connection

1. **Test backend directly:**
   ```powershell
   Invoke-RestMethod -Uri http://localhost:5000/api/health
   ```

2. **Test authentication:**
   ```powershell
   $body = @{email='test@example.com'; token='dummy'} | ConvertTo-Json
   Invoke-RestMethod -Uri http://localhost:5000/api/auth/google -Method POST -Body $body -ContentType 'application/json'
   ```

3. **Check browser console:**
   - Open `http://localhost:3000`
   - Press F12
   - Go to Console tab
   - Look for API requests and errors

## Still Having Issues?

1. **Check all logs:**
   - Backend terminal output
   - Browser console (F12)
   - Browser Network tab

2. **Verify environment:**
   - Node.js version: `node --version` (should be v16+)
   - Backend dependencies: `cd Backend && npm list`
   - Frontend dependencies: `cd Frontend && npm list`

3. **Reset everything:**
   ```powershell
   # Stop all Node processes
   Get-Process node | Stop-Process -Force
   
   # Restart backend
   cd Backend
   npm start
   
   # In another terminal, restart frontend
   cd Frontend
   npm run dev
   ```

