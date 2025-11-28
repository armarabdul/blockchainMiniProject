import { useState, useEffect } from 'react';
import UserImg from '../../../assets/user.png';
import { ClockIcon, CurrencyDollarIcon, StarIcon } from '@heroicons/react/20/solid';
import { useOnboarding } from '../../../context/OnboardingContext';
import EditUserInfoModal from '../modals/EditUserInfoModal';

const UserInfo = ({className}) => {
  const { formData } = useOnboarding();
  const [isModalOpen, setIsModalOpen] = useState(false);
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

  return (
    <div className={`bg-white rounded-lg p-6 shadow-md ${className}`}>
      <div className="flex lg:flex-nowrap flex-wrap  items-start gap-6 max-lg:justify-center">
        <div className='flex flex-col items-center max-lg:gap-5 max-xs:gap-0'>
          <div className='w-[220px] h-[220px] overflow-hidden rounded-lg'>
            <img 
              src={getProfileImage()}
              alt="Profile" 
              className="rounded-lg object-cover h-full w-full"
              onError={(e) => {
                // If image fails to load, use default
                e.target.src = UserImg;
              }}
            />
          </div>   
          <div className="flex max-lg:flex-row max-xs:flex-col flex-col justify-items-center lg:items-start items-center max-lg:gap-5 max-xs:gap-0 mt-4 space-y-2 text-sm text-gray-600">
            <span className='capitalize'>🌍 {formData.contactInfo.city && formData.contactInfo.country ? (formData.contactInfo.city, formData.contactInfo.country) : "Melbourne, USA"}</span>
            <span className='flex gap-1'> 
              <ClockIcon className='h-5' /> 
              It's currently 4:45 PM here
            </span>
            <span>📅 Joined September 1, 2021</span>
          </div>        
        </div>

        <div className="w-fit">
          <div className="space-x-2 space-y-4">
            <div className='flex xs:flex-nowrap flex-wrap justify-between items-center'>
              <div>
                <h1 className="text-3xl font-bold capitalize">{getDisplayName()}</h1>
                <p className="text-gray-400 capitalize">{getDisplayTitle()}</p>             
              </div>
              <button 
                className="px-10 py-3 max-xs:mt-5 text-sm h-fit border border-[#FF4C4A] rounded-full text-[#FF4C4A] font-bold" 
                onClick={() => setIsModalOpen(true)}>
                Edit Profile
              </button>
            </div>
          
            <div className="flex xs:flex-nowrap flex-wrap items-center max-xs:px-2 gap-4 mt-2 text-xs text-gray-600">
              <span className='text-gray-400'>
                <span className='flex'>
                  <StarIcon className={`h-3 ${true ? 'text-[#FF4C4A]' : 'text-gray-300'}`} />
                  <StarIcon className={`h-3 ${true ? 'text-[#FF4C4A]' : 'text-gray-300'}`} />
                  <StarIcon className={`h-3 ${true ? 'text-[#FF4C4A]' : 'text-gray-300'}`} />
                  <StarIcon className={`h-3 ${!true ? 'text-[#FF4C4A]' : 'text-gray-300'}`} />
                  <StarIcon className={`h-3 ${!true ? 'text-[#FF4C4A]' : 'text-gray-300'}`} />
                  </span> 
                4.6 (25 Reviews)
              </span>
              <span className='h-5 w-[1px] bg-gray-300' />
              <span className='flex items-center gap-1'>
                <CurrencyDollarIcon className='h-5' /> 
                <span className='flex flex-col'>
                  <span className='font-semibold'>{formData.hourlyRate ? formData.hourlyRate : "50"}USD/ Hr</span>
                  <span>Total earnings- {formData.hourlyRate * 24}k USD</span>
                </span>
              </span>
              <span className='h-5 w-[1px] bg-gray-300' />
              <span className='font-semibold'>🎯 25 projects completed</span>
            </div>
            
          </div>
          <div className="mt-10 text-gray-700 px-4 max-h-52 h-fit overflow-y-scroll scrollbar-custom">
            {formData.profileDescription ? formData.profileDescription : 'I am a talented and experienced Graphic Design Designer looking to be hired. In my work experience I have versatility as a Website Design Developer working on many different projects. I strive to put in my maximum effort and complete all my work with excellence. For any targeted task, I will involve myself sincerely in your team and can handle as an experienced person too. You can trust on me for any of your work. I am always ready to learn new things in prompt manner. I am looking forward to be outsourced by you.'}            
          </div>
        </div>
      </div>

      <EditUserInfoModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};

export default UserInfo;