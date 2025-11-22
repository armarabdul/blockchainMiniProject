import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from '../components/Auth/Login';
import Signup from '../components/Auth/Signup';
import ClientHome from '../components/Client/homepage/ClientHomepage.jsx';
import Createjob from '../components/Client/createjob/Createjob.jsx';
import Postedjob from '../components/Client/createjob/PostedJob.jsx';
import ViewProposal from '../components/Client/createjob/ViewProposal.jsx';
import Dashboard from '../pages/Dashboard';
// import PrivateRoute from './PrivateRoutes';
import FreeLancerProfile from '../components/Freelancer/FreeLancerProfile.jsx';
import Onboarding from '../components/Freelancer/Onboarding';
import Invite from '../components/Client/createjob/Invite.jsx'
import FreeLancerHome from '../components/Freelancer/FreeLancerHome.jsx';
import Hire from '../components/Client/createjob/Hire.jsx';
import WorkSubmission from '../components/Client/createjob/WorkSubmission.jsx';
import Searchjob from '../components/Freelancer/proposal/Searchjob.jsx';
import Proposal from '../components/Freelancer/proposal/Proposal.jsx';
import SubmitProposal from '../components/Freelancer/proposal/SubmitProposal.jsx';
import WithdrawProposal from '../components/Freelancer/proposal/WithdrawProposal.jsx';
import MilestoneTracker from '../components/Freelancer/contractpages/MilestoneTracker.jsx';
import ReviewContract from '../components/Freelancer/contractpages/ReviewContract.jsx';
import JobPosting from '../components/Freelancer/contractpages/JobPosting.jsx';
import TestComponent from '../components/TestComponent.jsx';


const RedirectByRole = () => {
  const navigate = useNavigate();
  const role = (localStorage.getItem('role') || 'client');
  useEffect(() => {
    if (role === 'freelancer') navigate('/freelancer/home', { replace: true });
    else navigate('/client/home', { replace: true });
  }, [role, navigate]);
  return null;
};

const AppRoutes = () => {
  console.log('AppRoutes component rendering...');

  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const signedIn = localStorage.getItem('isSignedIn') === 'true';
    setIsSignedIn(signedIn);
  }, []);

  const handleSignIn = () => {
    setIsSignedIn(true);
    localStorage.setItem('isSignedIn', 'true');
  };

  // const handleSignOut = () => {
  //   setIsSignedIn(false);
  //   localStorage.removeItem('isSignedIn');
  // };
 
  console.log('AppRoutes render - current path:', window.location.hash);
  
  return (
    <Routes>
      {/* Default Route */}
      <Route path="/" element={<Dashboard />} />
      <Route path="*" element={<Dashboard />} />
      
      {/* Public Routes */}
      <Route path="/login" element={<Login isSignedIn={handleSignIn} />} />
      <Route path="/signup" element={<Signup />} />
      
      {/* Test route */}
      <Route path="/test" element={<TestComponent />} />
      
      {/* Protected Routes */}
      {/* <Route element={<PrivateRoute />}> */}
        <Route path="/dashboard" element={<RedirectByRole />} />

          {/* Freelancer routes */}
          <Route path="/freelancer/home" element={<FreeLancerHome />} />
          <Route path="/freelancer/profile" element={<FreeLancerProfile />} />
          <Route path="/freelancer/onboarding/*" element={<Onboarding />} />
          <Route path="/freelancer/Searchjob/*" element={<Searchjob />} />
          <Route path="/freelancer/proposal/*" element={<Proposal />} />
          <Route path="/freelancer/submitproposal/*" element={<SubmitProposal />} />
          <Route path="/freelancer/WithdrawProposal/*" element={<WithdrawProposal />} />
          <Route path='/freelancer/milestonetracker' element={<MilestoneTracker />} />
          <Route path='/freelancer/review_contract' element={<ReviewContract />} />
          <Route path='/freelancer/jobposting' element={<JobPosting />} />
          





        {/* Client routes */}
        <Route path="/client/home" element={<ClientHome />} />
        <Route path="/client/createjob" element={<Createjob />} />
        <Route path="/client/postedjob" element={<Postedjob />} />
        <Route path="/client/viewproposal" element={<ViewProposal />} />
        <Route path="/client/invite" element={<Invite />} />
        <Route path="/client/hire" element={<Hire />} />
        <Route path="/client/worksubmission" element={<WorkSubmission />} />

    </Routes>
  );
};

export default AppRoutes;
