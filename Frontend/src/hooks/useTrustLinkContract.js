import { useContract, useContractWrite, useContractRead } from 'wagmi';
import TrustLinkABI from '../../config/contracts/TrustLink.json';

export function useTrustLinkContract() {
  const contractAddress = import.meta.env.VITE_TRUSTLINK_CONTRACT_ADDRESS;
  
  const { data: contract } = useContract({
    address: contractAddress,
    abi: TrustLinkABI.abi,
  });

  return contract;
}

export function useCreateJob() {
  const contractAddress = import.meta.env.VITE_TRUSTLINK_CONTRACT_ADDRESS;
  
  const { write, isLoading, isSuccess, error } = useContractWrite({
    address: contractAddress,
    abi: TrustLinkABI.abi,
    functionName: 'createJob',
  });

  return { createJob: write, isLoading, isSuccess, error };
}