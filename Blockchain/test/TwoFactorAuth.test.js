const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Blockchain2FA", function () {
    let Blockchain2FA;
    let contract;
    let owner;
    let user;

    beforeEach(async function () {
        Blockchain2FA = await ethers.getContractFactory("Blockchain2FA");
        [owner, user] = await ethers.getSigners();
        contract = await Blockchain2FA.deploy();
        await contract.waitForDeployment();
    });

    it("should register a user", async function () {
        const tx = await contract.registerUser("alice", 12345);
        await expect(tx).to.emit(contract, "UserRegistered").withArgs(owner.address, "alice");
    });

    it("should not register same user twice", async function () {
        await contract.registerUser("alice", 12345);
        await expect(contract.registerUser("bob", 67890)).to.be.revertedWith("User already registered.");
    });

    it("should generate OTP correctly", async function () {
        await contract.registerUser("alice", 12345);
        const [otp, timeWindow] = await contract.generateCurrentOTP(owner.address);
        expect(otp).to.be.a("bigint");
        expect(otp).to.be.lessThanOrEqual(1000000n);
        expect(timeWindow).to.be.a("bigint");
    });

    it("should authenticate with correct OTP", async function () {
        await contract.registerUser("alice", 12345);
        const [otp] = await contract.generateCurrentOTP(owner.address);
        await expect(contract.authenticate(otp)).to.emit(contract, "AuthSuccess");
    });

    it("should fail with incorrect OTP", async function () {
        await contract.registerUser("alice", 12345);
        await expect(contract.authenticate(999999)).to.emit(contract, "AuthFailed");
    });

    it("should prevent replay attacks", async function () {
        await contract.registerUser("alice", 12345);
        const [otp] = await contract.generateCurrentOTP(owner.address);
        await contract.authenticate(otp);
        await expect(contract.authenticate(otp)).to.emit(contract, "AuthFailed");
    });

    it("should retrieve user info", async function () {
        await contract.registerUser("alice", 12345);
        const [username, publicKey] = await contract.getUser(owner.address);
        expect(username).to.equal("alice");
        expect(publicKey).to.equal(owner.address);
    });
});