import { Link } from "react-router-dom";
import React, { useState, useEffect } from 'react';
import {MagnifyingGlassIcon} from '@heroicons/react/20/solid';
import { useNavigate } from "react-router-dom";
import nojob from '../../../assets/nojob.svg';
import backgroundImage from '../../../assets/gridImg.png';
import profile from '../../../assets/profile.svg'; 
import mariya from '../../../assets/mariya.svg';
import star from '../../../assets/star.svg';
import dullstar from '../../../assets/dullstar.svg'; 
import flag from '../../../assets/flag.svg';
import active from '../../../assets/active.svg'; 
import complete from '../../../assets/complete.svg'; 
import cancled from '../../../assets/cancled.svg'; 
import filter from '../../../assets/filter.svg';
import identitybody from '../../../assets/identitybody.svg';
import identity from '../../../assets/identity.svg';
import phone from '../../../assets/phone.svg'
import email from '../../../assets/email.svg'
import { getUsers } from "../../../services/api";

function ClientHomepage() {

  const navigate = useNavigate();



  const handleCompleteProfile = () => {

    navigate("/freelancer/onboarding");

  };



  const [searchTerm, setSearchTerm] = useState("");

  const [talentData, setTalentData] = useState([]);



  useEffect(() => {

    const fetchTalent = async () => {

      try {

        const users = await getUsers();

        setTalentData(users);

      } catch (error) {

        console.error("Failed to fetch talent", error);

      }

    };



    fetchTalent();

  }, []);



  return (

    <div className="flex flex-col items-center justify-center w-full px-4 lg:px-0">

      <div className="w-full lg:w-[80vw] xl:w-[70vw]">

        <div className="flex flex-col lg:flex-row lg:gap-8">

          {/* Left side */}

          <div className="flex flex-col items-center w-full lg:w-[60vw]">

            {talentData.length > 0 ? (

              talentData.map((talent) => {

                const ratingStyles = {

                  "Top rated": { ratingBgColor: "bg-[#4260DA]" },

                  "Best match": { ratingBgColor: "bg-[#C12D71]" },

                  "": { ratingBgColor: "transparent" },

                };



                const defaultStyles = { ratingBgColor: "transparent" };



                const { ratingBgColor } =

                  ratingStyles[talent.stats?.averageRating] || defaultStyles;



                return (

                  <div

                    key={talent._id}

                    className="Jobs flex flex-col justify-center items-center gap-4 bg-white p-4 rounded-lg shadow-lg relative w-full mb-8"

                  >

                    <div

                      className={`rating rounded-full ${ratingBgColor} w-[104px] h-[25px] flex justify-center items-center text-white font-bold absolute -top-[5px] left-[29px] text-base`}

                    >

                      {talent.stats?.averageRating}

                    </div>

                    <Link

                      to={"/client/invite"}

                      className="invite rounded-full w-[147px] h-[39px] flex justify-center items-center text-[#FF4C4A] border border-[#FF4C4A] font-bold absolute top-[39px] right-[17px] text-base"

                    >

                      Invite

                    </Link>



                    <div className="discription flex flex-col gap-4 justify-between mt-[38px] items-start w-full xl:flex-row xl:w-full">

                      {/* Image */}

                      <div className="image relative">

                        <img

                          src={profile}

                          alt="Profile"

                          className="w-10 h-10 rounded-full"

                        />

                        <span className="absolute top-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></span>

                      </div>



                      {/* Text */}

                      <div className="text flex flex-col gap-3">

                        {/* Name */}

                        <div className="name text-[#2A1E17] font-semibold text-xl">

                          {talent.profile?.name}

                        </div>

                        {/* Description */}

                        <div className="description font-semibold text-sm opacity-60">

                          {talent.profile?.title}

                        </div>

                        {/* Package */}

                        <div className="package font-semibold text-sm">{`${

                          talent.profile?.hourlyRate || 0

                        }/hr`}</div>

                        {/* Total */}

                        <div className="total font-semibold text-sm">{`Total earnings ${

                          talent.stats?.totalEarnings || 0

                        }k on web and mobile design`}</div>

                        {/* Skills */}

                        <div className="skills flex flex-wrap gap-3 justify-start items-center">

                          {talent.profile?.skills?.map((skill) => (

                            <div

                              key={skill}

                              className="rounded-full flex justify-center items-center bg-[#F0F0F0] text-[#0000] h-[28px] px-4 py-2 text-sm"

                            >

                              {skill}

                            </div>

                          ))}

                          <div className="more text-[#FF4C4A]">more</div>

                        </div>



                        <div className="performance flex gap-4 items-center">

                          {/* Stars */}

                          <div className="flex gap-2 items-center">

                            <img src={star} alt="" />

                            <img src={star} alt="" />

                            <img src={star} alt="" />

                            <img src={star} alt="" />

                            <img src={dullstar} alt="" />

                          </div>



                          {/* Reviews */}

                          <div className="reviews opacity-60">{`${

                            talent.stats?.totalReviews || 0

                          } Reviews`}</div>

                          {/* Location Flag */}

                          <img src={flag} alt="" />

                          {/* Location */}

                          <div className="location opacity-60">

                            {talent.profile?.timezone || "N/A"}

                          </div>

                        </div>

                      </div>

                    </div>

                  </div>

                );

              })

            ) : (

              <p className="text-center font-semibold text-xl lg:text-2xl">

                Talent not found

              </p>

            )}

            <Link

              to={"/client/createjob"}

              className="invite rounded-full w-[147px] h-[39px] flex justify-center items-center text-[#FF4C4A] border border-[#FF4C4A] font-bold text-base lg:mb-[5em]"

            >

              Learn more

            </Link>

          </div>



          {/* Right wing */}

          <div className="flex flex-col items-start justify-start my-[5em] gap-6 shadow-lg rounded-lg lg:mb-0 lg:w-[30vw] lg:mt-[0]">

            {/* Content for the right wing can go here */}

          </div>

        </div>

      </div>

    </div>

  );

}

export default ClientHomepage;







