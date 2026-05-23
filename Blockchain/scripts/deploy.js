const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Deploying to network:", hre.network.name);

    if (hre.network.name === "sepolia" && !process.env.PRIVATE_KEY) {
        throw new Error("Missing PRIVATE_KEY in .env for Sepolia deployment.");
    }

    const Blockchain2FA = await hre.ethers.getContractFactory("Blockchain2FA");
    const contract = await Blockchain2FA.deploy();

    await contract.waitForDeployment();
    const address = await contract.getAddress();

    console.log("Smart Contract deployed successfully to address:", address);

    const frontendEnvPath = path.resolve(__dirname, "../../Frontend/.env");
    let frontendEnv = "";
    if (fs.existsSync(frontendEnvPath)) {
        frontendEnv = fs.readFileSync(frontendEnvPath, "utf8");
    }

    const lines = frontendEnv
        .split(/\r?\n/)
        .filter(Boolean)
        .filter((line) => !line.startsWith("VITE_CONTRACT_ADDRESS="));
    lines.push(`VITE_CONTRACT_ADDRESS=${address}`);
    fs.writeFileSync(frontendEnvPath, lines.join("\n") + "\n");

    console.log(`Frontend contract address written to ${frontendEnvPath}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
