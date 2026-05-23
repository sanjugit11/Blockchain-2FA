const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Blockchain2FA", function () {

    let Blockchain2FA;
    let contract;
    let owner;
    let user;

    beforeEach(async function () {

        Blockchain2FA =
            await ethers.getContractFactory("Blockchain2FA");

        [owner, user] = await ethers.getSigners();

        contract = await Blockchain2FA.deploy();

        await contract.waitForDeployment();
    });

    describe("User Registration", function () {

        it("should register a user", async function () {

            const tx =
                await contract.registerUser(
                    "alice",
                    12345
                );

            await expect(tx)
                .to.emit(contract, "UserRegistered")
                .withArgs(owner.address, "alice");
        });

        it("should not register same user twice", async function () {

            await contract.registerUser("alice", 12345);

            await expect(
                contract.registerUser("bob", 67890)
            ).to.be.revertedWith(
                "User already registered."
            );
        });

        it("should reject empty username", async function () {

            await expect(
                contract.registerUser("", 12345)
            ).to.be.revertedWith(
                "Username cannot be empty."
            );
        });

        it("should reject zero seed", async function () {

            await expect(
                contract.registerUser("alice", 0)
            ).to.be.revertedWith(
                "Seed cannot be zero."
            );
        });
    });

    describe("OTP Generation", function () {

        it("should generate OTP correctly", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            const [otp, timeWindow] =
                await contract.generateCurrentOTP(
                    owner.address
                );

            expect(otp).to.be.a("bigint");

            expect(otp).to.be.lessThan(1000000n);

            expect(timeWindow).to.be.a("bigint");
        });

        it("should fail for unregistered user", async function () {

            await expect(
                contract.generateCurrentOTP(
                    user.address
                )
            ).to.be.revertedWith(
                "User not registered."
            );
        });
    });

    describe("Authentication", function () {

        it("should authenticate with correct OTP", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            const [otp] =
                await contract.generateCurrentOTP(
                    owner.address
                );

            const tx =
                await contract.authenticate(otp);

            await expect(tx)
                .to.emit(contract, "AuthSuccess");

            const receipt =
                await tx.wait();

            expect(receipt.status).to.equal(1);
        });

        it("should fail with incorrect OTP", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            const tx =
                await contract.authenticate(
                    999999
                );

            await expect(tx)
                .to.emit(contract, "AuthFailed");

            const result =
                await contract.authenticate.staticCall(
                    999999
                );

            expect(result).to.equal(false);
        });

        it("should prevent replay attacks", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            const [otp] =
                await contract.generateCurrentOTP(
                    owner.address
                );

            // First authentication succeeds
            await expect(
                contract.authenticate(otp)
            ).to.emit(
                contract,
                "AuthSuccess"
            );

            // Second attempt should revert
            await expect(
                contract.authenticate(otp)
            ).to.be.revertedWith(
                "OTP already used"
            );
        });

        it("should fail for unregistered user", async function () {

            await expect(
                contract.authenticate(123456)
            ).to.be.revertedWith(
                "User not registered"
            );
        });

        it("should not allow another user to authenticate on behalf", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            const [otp] =
                await contract.generateCurrentOTP(
                    owner.address
                );

            await expect(
                contract.connect(user)
                    .authenticateUser(
                        owner.address,
                        otp
                    )
            ).to.be.revertedWith(
                "Only the listed public key can authenticate."
            );
        });
    });

    describe("User Info", function () {

        it("should retrieve user info", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            const [username, publicKey] =
                await contract.getUser(
                    owner.address
                );

            expect(username)
                .to.equal("alice");

            expect(publicKey)
                .to.equal(owner.address);
        });

        it("should check user registration status", async function () {

            await contract.registerUser(
                "alice",
                12345
            );

            expect(
                await contract.isUserRegistered(
                    owner.address
                )
            ).to.equal(true);

            expect(
                await contract.isUserRegistered(
                    user.address
                )
            ).to.equal(false);
        });
    });
});