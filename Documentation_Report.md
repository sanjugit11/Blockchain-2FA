# Blockchain 2FA DApp Documentation Report

## 1. Architecture and Design

### Overview of the solution
The project implements a decentralized two-factor authentication (2FA) system using a Solidity smart contract deployed on Ethereum Sepolia testnet and a React + Vite frontend. The architecture links a user wallet in MetaMask with an on-chain registration and authentication process. The user stores a numeric seed in the contract and uses time-based OTP generation to authenticate.

### Structure of the smart contract
The smart contract is named `Blockchain2FA` and contains the following major structures:

- `struct User`: stores `username`, `publicKey`, `seed`, and `isRegistered`.
- `mapping(address => User) users`: maps wallet addresses to registered user profiles.
- `mapping(address => mapping(uint256 => bool)) usedOTPs`: tracks OTP consumption per user per time window.

The contract defines constants and functions for registration, OTP generation, authentication, and status checks.

### Roles of key components
- `Blockchain2FA.sol`: on-chain logic for registering users, generating OTPs, validating OTPs, and preventing replay.
- `Frontend/src/App.jsx`: React-based UI that connects to MetaMask, calls contract read/write methods, and manages user interactions.
- `Hardhat`: development toolchain used to compile, deploy, and test the contract.
- `Vite`: frontend bundler used to build the React application.

### Interaction flow between users, the client application, and the smart contract
1. User opens the frontend in browser with MetaMask installed.
2. User connects MetaMask wallet through the frontend.
3. Frontend detects wallet account and network, and reads contract state.
4. User registers by entering username and numeric seed. Frontend calls `registerUser` on contract with signer from MetaMask.
5. For OTP generation, the frontend computes a local OTP using the same seed and time window, allowing the user to compare local and on-chain values.
6. User submits the OTP to authenticate. Frontend calls `authenticate` on the contract using MetaMask signer.
7. Smart contract verifies the OTP, enforces current time window, and marks it consumed to block reuse.

## 2. Features and Functions

### User registration process
- A user must connect a MetaMask wallet before registration.
- The frontend requires a unique username and a numeric seed.
- The contract enforces:
  - no duplicate registration for the same wallet address,
  - non-zero seed,
  - non-empty username.
- On successful registration, the contract stores the user profile keyed by the wallet address.

### OTP generation and time-based expiration logic
- The contract uses a constant time step of `30 seconds`.
- Current OTP is derived from `keccak256(abi.encodePacked(seed, currentTimeWindow)) % 1000000`.
- `currentTimeWindow` is calculated as `block.timestamp / TIME_STEP`.
- This means an OTP is valid only for the current 30-second window and changes every interval.

### Authentication mechanism and validation steps
- User sends the current OTP to the contract via `authenticate`.
- Smart contract validates:
  - the user is registered,
  - the caller is the registered wallet address,
  - the submitted OTP matches the expected OTP for the current time window.
- If valid, the contract marks the OTP as used in `usedOTPs[userAddress][currentTimeWindow]`.
- Successful authentication returns `true`; failure returns `false` and emits a failure event.

### Security measures implemented
- Registration is locked to the wallet address calling `registerUser`.
- OTPs are generated based on a cryptographic hash of seed and time window.
- Replay protection is enabled by storing used OTP windows per user.
- Only the registered `msg.sender` can authenticate for that profile.
- The contract disallows reusing a valid OTP within the same time window.

## 3. Implementation Details

### Blockchain platform used and reasons for the choice
- Platform: Ethereum Sepolia testnet.
- Reason: Sepolia is a public Ethereum test network that supports full EVM compatibility and MetaMask integration, making it suitable for DApp testing without real value transfer.
- Hardhat is used to deploy and test the contract to Sepolia.

### Technologies/tools for client application development
- React: for building interactive UI components.
- Vite: for fast bundling and hot module replacement during development.
- ethers.js v6: for wallet integration, provider access, signer management, and contract interaction.
- MetaMask: wallet provider for user authentication and transaction signing.

### Libraries/frameworks used for the smart contract
- Solidity 0.8.20: language version used to write the smart contract.
- Hardhat: development, compilation, deployment, and testing framework.
- `keccak256` from Solidity: used for OTP generation.

## 4. Security Considerations

### Replay attack prevention
- The contract records each consumed OTP by the pair `(userAddress, timeWindow)`.
- If the same OTP is submitted again during the same time window, the contract rejects it and emits `AuthFailed` with reason `Replay attack detected: OTP already consumed in this window.`
- This prevents reusing the same OTP within a single validity interval.

### Measures ensuring OTP validity and preventing reuse
- OTP validity is tied to a `30 second` time window.
- The contract recomputes OTP from the stored `seed` and `currentTimeWindow` on each authentication attempt.
- Used OTP windows are stored and blocked from subsequent use in the same interval.
- The contract only accepts OTPs from the currently authenticated `msg.sender`.

### Securing sensitive data and operations
- The seed is stored in-chain, but direct exposure is limited because the contract uses a one-way keccak256 hash for OTP generation.
- Sensitive operations like `registerUser` and `authenticate` require MetaMask-signed transactions.
- Read-only operations (`generateCurrentOTP`, `getUser`, `isUserRegistered`) are separated from state-changing operations.
- The frontend uses signer-backed contract calls for all transactions.

## 5. Testing and Results

### Step-by-step deployment and testing instructions
1. Install dependencies in both folders:
   - `Blockchain`: `npm install`
   - `Frontend`: `npm install`
2. Compile the smart contract:
   - `cd Blockchain`
   - `npx hardhat compile`
3. Deploy to Sepolia:
   - `npx hardhat run scripts/deploy.js --network sepolia`
4. Configure the frontend contract address:
   - Set `VITE_CONTRACT_ADDRESS` in `Frontend/.env` to deployed contract address.
5. Run the frontend:
   - `cd Frontend`
   - `npm run dev`
6. Open the app in browser and connect MetaMask to Sepolia.
7. Register a user, generate an OTP, and authenticate.

### Summary of test cases validating each feature
- Registration test case:
  - Connect wallet on Sepolia.
  - Enter non-empty username and non-zero numeric seed.
  - Submit registration and verify success message in frontend.
- OTP generation test case:
  - Enter the same seed used for registration.
  - Generate OTP locally and compare with on-chain OTP displayed by the app.
- Authentication test case:
  - Enter the current OTP from the generated value.
  - Submit authentication and verify success transaction receipt.
- Replay prevention test case:
  - Submit the same OTP again during the same 30-second window.
  - Confirm authentication fails with replay protection logic.

### Logs and evidence of successful operations
Example frontend status messages during successful workflow:
- `Wallet connected successfully.`
- `Registration successful. You can now authenticate.`
- `OTP generated locally for the current time window.`
- `Authentication succeeded. Replay protection enforced for this time window.`

Example on-chain events from the contract:
- `UserRegistered(address, username)`
- `AuthSuccess(address, timeWindow, timestamp)`
- `AuthFailed(address, reason, timestamp)`

> Note: Actual screenshots can be captured from the browser UI and MetaMask confirmation dialogs during runtime.

## 6. Conclusion
This DApp provides a clear proof-of-concept for decentralized two-factor authentication using blockchain. The design ensures that user registration and authentication are anchored to the wallet address, uses time-based OTP logic, and includes protection against replay attacks. The frontend and contract are implemented with standard development tools and can be extended further for production-ready security enhancements.
