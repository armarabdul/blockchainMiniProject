import { useEffect, useState } from 'react';
import UserImg from '../../../assets/user.png';
import { Link } from 'react-router-dom';
import { useOnboarding } from '../../../context/OnboardingContext';

const ProfileSummary = () => {
  const { formData } = useOnboarding();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    // Get user data from localStorage
    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    setUserData(storedUser);
  }, []);

  // Get display name - prioritize formData, then userData, then wallet address
  const getDisplayName = () => {
    if (formData.firstName && formData.lastName) {
      return `${formData.firstName} ${formData.lastName}`;
    }
    // Check multiple possible locations for name
    const userName = userData?.name || 
                     userData?.profile?.name || 
                     (userData?.firstName && userData?.lastName ? `${userData.firstName} ${userData.lastName}` : null);
    if (userName) {
      return userName;
    }
    if (userData?.address) {
      return userData.address.slice(0, 6) + '...' + userData.address.slice(-4);
    }
    return 'Freelancer';
  };

  // Get display title
  const getDisplayTitle = () => {
    if (formData.title) {
      return formData.title;
    }
    // Check multiple possible locations for title
    const userTitle = userData?.title || 
                      userData?.profile?.title || 
                      userData?.role;
    if (userTitle) {
      return userTitle;
    }
    return 'Blockchain Developer';
  };

  // Get profile image - check multiple sources
  const getProfileImage = () => {
    // 1. Check onboarding formData (if user is in onboarding)
    if (formData.profileImage) {
      return URL.createObjectURL(formData.profileImage);
    }
    // 2. Check userData from backend/localStorage (profileImage URL)
    if (userData?.profileImage) {
      return userData.profileImage;
    }
    if (userData?.profile?.imageUrl) {
      return userData.profile.imageUrl;
    }
    // 3. Fallback to default image
    return UserImg;
  };

  const calculateProfileProgress = () => {
    let completedSections = 0;
    let totalSections = 7; // UserInfo, Skills, Education, Experiences, Portfolio, Verification, Reviews

    // Check onboarding data
    if (formData.firstName && formData.lastName) completedSections++;
    if (formData.title) completedSections++;
    if (formData.profileImage) completedSections++;
    if (formData.skills && formData.skills.length > 0) completedSections++;
    if (formData.education && formData.education.length > 0) completedSections++;
    if (formData.experience && formData.experience.length > 0) completedSections++;
    if (formData.portfolio && formData.portfolio.length > 0) completedSections++;

    return Math.round((completedSections / totalSections) * 100);
  };

  const setupProgress = calculateProfileProgress();

  return (
    <div className="bg-white p-10 rounded-lg shadow-md flex flex-col items-center">
      <div className='w-[220px] h-[220px] overflow-hidden rounded-lg'>
        <img 
          src={getProfileImage()}
          alt="Profile" 
          className="rounded-lg object-cover w-full h-full"
          onError={(e) => {
            // If image fails to load, use default
            e.target.src = UserImg;
          }}
        />
      </div>  
      <h3 className="text-2xl font-bold mt-2">{getDisplayName()}</h3>
      <p className="text-gray-600">{getDisplayTitle()}</p>
      <div className="mt-4 w-full flex flex-col">
        <p className="text-gray-700 font-bold flex justify-between">
          Set up your account: <span>{setupProgress}%</span>
        </p>
        <input 
          type="range" 
          value={setupProgress} 
          max="100" 
          readOnly 
          className="w-full mt-2"
          style={{ accentColor: '#4064f4' }} 
        />
        <Link to={'/freelancer/profile'} className='self-center'>
          <button className="mt-4 px-10 py-2 rounded-full border border-[#FF4C4A] text-[#FF4C4A]">
            {setupProgress === 100 ? 'View Profile' : 'Complete your profile'}
          </button>
        </Link>
      </div>
      <i className='text-gray-400 text-center text-sm mt-2'>100% completion of your profile will help you get more reach</i>
    </div>
  );
};

export default ProfileSummary;
