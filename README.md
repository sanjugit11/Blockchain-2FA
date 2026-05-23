# Blockchain 2FA System

A decentralized two-factor authentication system using Solidity smart contracts with blockchain-native TOTP (Time-Based One-Time Password) algorithm.

## Architecture

### Smart Contract (Blockchain)
- Uses Keccak-256 hash-based OTP generation
- 30-second time windows for token validity
- Replay attack prevention
- Immutable audit logs

### Frontend
- Web3 wallet integration (MetaMask)
- Live 6-digit OTP display
- User registration and authentication
- Simple vanilla JavaScript implementation

## Quick Start

### Prerequisites
- Node.js (v16+)
- MetaMask wallet extension
- Hardhat local node running

### Blockchain Setup

1. **Install dependencies:**
   ```bash
   cd Blockchain
   npm install
   ```

2. **Start local Ethereum node:**
   ```bash
   npm run node
   ```
   This runs on `http://127.0.0.1:8545`

3. **Deploy contract (in another terminal):**
   ```bash
   npm run deploy:localhost
   ```
   Note the contract address printed in console.

4. **Run tests:**
   ```bash
   npm test
   ```

### Frontend Setup

1. **Install dependencies:**
   ```bash
   cd Frontend
   npm install
   ```

2. **Update contract address:**
   Open `Frontend/src/app.js` and replace:
   ```javascript
   const CONTRACT_ADDRESS = "0x..."; // Your deployed address
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```
   Opens on `http://localhost:5173`

## Usage Flow

1. **Connect Wallet**: Click "Connect MetaMask Wallet"
2. **Register**: Enter username → generates secure seed → writes to blockchain
3. **Authenticate**: 
   - Live 6-digit code updates every 30 seconds
   - Enter code and submit
   - Blockchain validates against current time window
   - Replay attacks are prevented

## Contract Functions

### registerUser(string username, uint256 seed)
Registers a user with a unique seed for OTP generation.

### generateCurrentOTP(address user) → (uint256 otp, uint256 timeWindow)
Generates the current valid OTP using the formula:
```
OTP = keccak256(seed || timeWindow) mod 1000000
```

### authenticate(uint256 otp) → bool
Validates submitted OTP and prevents replay attacks.

### getUser(address user) → (string username, address publicKey)
Retrieves user information.

## OTP Algorithm

Blockchain-native TOTP using Keccak-256:
- **Time Step**: 30 seconds
- **Hash Function**: keccak256(seed, timeWindow)
- **Output**: 6-digit number (0-999999)
- **Advantage**: Gas-efficient, no external dependencies

## Files Structure

```
Blockchain/
├── contracts/TwoFactorAuth.sol      # Smart contract
├── scripts/deploy.js                 # Deployment script
├── test/TwoFactorAuth.test.js       # Test cases
├── hardhat.config.js                 # Hardhat config
└── package.json

Frontend/
├── src/
│   ├── index.html                    # Main UI
│   ├── app.js                        # Web3 integration
│   ├── styles.css                    # Styling
│   └── components/
│       ├── Login.js                  # Auth component
│       └── TwoFactorSetup.js         # Setup component
```

## Security Features

1. **Cryptographic Seed**: Random 256-bit seed per user
2. **Time-Window Validation**: 30-second refresh rate
3. **Replay Protection**: OTP marked as used per time window
4. **Immutable Audit Logs**: All authentication attempts logged on-chain
5. **Keccak-256 Hashing**: Same hash function as Ethereum

## Testing

Run comprehensive test suite:
```bash
cd Blockchain
npm test
```

Tests cover:
- User registration
- OTP generation
- Authentication success/failure
- Replay attack prevention
- User lookup

## Troubleshooting

**Contract address not found:**
- Make sure `npm run node` is running in one terminal
- Run `npm run deploy:localhost` in another terminal
- Copy the address from deployment output

**MetaMask connection issues:**
- Add localhost network (http://127.0.0.1:8545) to MetaMask
- Switch to Hardhat network in MetaMask
- Refresh the page

**OTP not updating:**
- Check browser console for errors
- Ensure contract address is correct
- Verify user is registered on-chain

## Gas Optimization

- Single keccak256 hash per OTP generation
- Efficient replay prevention mapping
- Minimal storage footprint per user

## Future Enhancements

- QR code generation for seed backup
- Multiple recovery codes
- Device registration management
- Rate limiting on failed attempts
