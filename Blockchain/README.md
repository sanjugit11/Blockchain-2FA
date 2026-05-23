# Two-Factor Authentication DApp

This project implements a two-factor authentication system using a Solidity smart contract and a basic user interface.

## Project Structure

```
two-factor-auth-dapp
├── contracts
│   └── TwoFactorAuth.sol
├── scripts
│   └── deploy.js
├── src
│   ├── index.html
│   ├── app.js
│   ├── styles.css
│   └── components
│       ├── Login.js
│       └── TwoFactorSetup.js
├── test
│   └── TwoFactorAuth.test.js
├── package.json
├── hardhat.config.js
└── README.md
```

## Setup Instructions

1. **Clone the repository:**
   ```
   git clone <repository-url>
   cd two-factor-auth-dapp
   ```

2. **Install dependencies:**
   ```
   npm install
   ```

3. **Compile the smart contract:**
   ```
   npx hardhat compile
   ```

4. **Deploy the smart contract:**
   ```
   npx hardhat run scripts/deploy.js --network sepolia
   ```
   ```
   npx hardhat run scripts/verify.js --network sepolia  
    ```

5. **Run the frontend:**
   Open `src/index.html` in your browser.

## Usage

- Register a new user through the TwoFactorSetup component.
- Log in using the Login component by entering the OTP sent to your registered email.

## Testing

Run the tests for the smart contract using:
```
npx hardhat test
```

## License

This project is licensed under the MIT License.