import { useEffect, useState } from 'react';
import UserImg from '../../../assets/freelanceUserImg.png';
import { useOnboarding  } from '../../../context/OnboardingContext';

const Home = () => {
  const { formData } = useOnboarding();
  const [userData, setUserData] = useState(null);
  const currentDate = new Date();
  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  const formattedDate = currentDate.toLocaleDateString('en-US', options);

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

  return (
    <div className="bg-white px-10 py-5 rounded-lg shadow-md relative flex flex-wrap xs:justify-between justify-center gap-5 items-center">
      <div className='relative z-10'> 
        <h1 className="text-md text-gray-600 font-bold">{formattedDate}  {currentDate.getFullYear()}</h1>
        <p className="text-lg mt-2 font-semibold">Welcome back</p>
        <span className="font-bold text-3xl text-[#FF4C4A]">{getDisplayName()}</span>
      </div>
      <div className='w-40 z-0'>
        <img src={UserImg} className='w-full h-full object-cover' alt="" />
      </div>
    </div>
  );
};

export default Home;
