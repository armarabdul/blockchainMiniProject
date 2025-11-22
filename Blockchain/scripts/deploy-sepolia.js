import hre from 'hardhat';
import fs from 'fs';

async function main() {
  console.log('Deploying contracts to Sepolia...');

  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying with account:', deployer.address);

  // Deploy Escrow
  const Escrow = await hre.ethers.getContractFactory('Escrow');
  const escrow = await Escrow.deploy();
  await escrow.deployed();

  console.log('Escrow deployed to:', escrow.address);

  const deploymentInfo = {
    network: hre.network.name,
    escrowAddress: escrow.address,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(`deployment-${hre.network.name}.json`, JSON.stringify(deploymentInfo, null, 2));
  console.log('Wrote deployment file deployment-' + hre.network.name + '.json');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
