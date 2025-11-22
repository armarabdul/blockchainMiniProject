import hre from 'hardhat';
import fs from 'fs';

async function main() {
  console.log('Deploying TrustLink contract...');

  let paymentTokenAddress = process.env.PAYMENT_TOKEN_ADDRESS;

  if (!paymentTokenAddress && (hre.network.name === 'localhost' || hre.network.name === 'hardhat')) {
    console.log('Deploying MockERC20 for local testing...');
    const MockERC20 = await hre.ethers.getContractFactory('MockERC20');
    const mockERC20 = await MockERC20.deploy('Mock Token', 'MTK', 18);
    await mockERC20.waitForDeployment();
    paymentTokenAddress = await mockERC20.getAddress();
    console.log('MockERC20 deployed to:', paymentTokenAddress);
  } else {
    console.log('Using existing payment token:', paymentTokenAddress);
  }

  const platformFee = 250; // 2.5%

  const TrustLink = await hre.ethers.getContractFactory('TrustLink');
  const trustLink = await TrustLink.deploy(paymentTokenAddress, platformFee);
  await trustLink.waitForDeployment();

  const trustLinkAddress = await trustLink.getAddress();
  console.log('TrustLink deployed to:', trustLinkAddress);

  if (hre.network.name !== 'hardhat' && hre.network.name !== 'localhost') {
    console.log('Waiting for block confirmations...');
    const deployTx = trustLink.deploymentTransaction();
    if(deployTx) {
        await deployTx.wait(6);
        console.log('Contract deployment confirmed!');
    }
  }

  const deploymentInfo = {
    network: hre.network.name,
    trustLinkAddress: trustLinkAddress,
    paymentTokenAddress: paymentTokenAddress,
    platformFee: platformFee,
    deploymentTime: new Date().toISOString(),
  };

  fs.writeFileSync(
    `deployment-${hre.network.name}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });