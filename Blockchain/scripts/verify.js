const hre = require("hardhat");

async function main() {
  const contractAddress = "0xc86fb31EdAa41cDD822076550Aa6ec08a729E769";

  console.log(`Verifying contract at ${contractAddress} on network ${hre.network.name}...`);

  await hre.run("verify:verify", {
    address: contractAddress,
    constructorArguments: [],
  });

  console.log("Verification submitted.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
