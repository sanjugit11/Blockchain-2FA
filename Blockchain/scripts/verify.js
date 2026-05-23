const hre = require("hardhat");

async function main() {
  const contractAddress = "0x1AaF9F29093Ce7aCfD35D1c6fc9ae513A5Ad28Da";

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
