import "@nomicfoundation/hardhat-toolbox";
import "dotenv/config";

// Helper function to validate private key
function getValidPrivateKey() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey || privateKey.trim() === '' || privateKey === 'your_private_key_here') {
    return null;
  }
  // Check if it's a valid hex string (64 characters, optionally with 0x prefix)
  const cleanKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
  if (cleanKey.length !== 64 || !/^[0-9a-fA-F]+$/.test(cleanKey)) {
    return null;
  }
  return privateKey;
}

const validPrivateKey = getValidPrivateKey();

const config = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    citrea: {
      url: process.env.CITREA_RPC_URL || "https://rpc.testnet.citrea.xyz",
      accounts: validPrivateKey ? [validPrivateKey] : [],
      chainId: 5115,
      timeout: 60000,
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || process.env.SEPOLIA_RPC || "https://sepolia.infura.io/v3/YOUR_INFURA_KEY",
      accounts: validPrivateKey ? [validPrivateKey] : [],
      chainId: 11155111,
      timeout: 60000,
    },
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      chainId: 31337,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
    coinmarketcap: process.env.COINMARKETCAP_API_KEY,
  },
  mocha: {
    timeout: 40000,
  },
};

export default config;