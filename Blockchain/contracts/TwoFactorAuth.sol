// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Blockchain2FA {
    
    struct User {
        string username;
        address publicKey;
        uint256 seed;
        bool isRegistered;
    }

    uint256 public constant TIME_STEP = 30 seconds;

    mapping(address => User) private users;
    mapping(address => mapping(uint256 => bool)) private usedOTPs;

    event UserRegistered(address indexed userAddress, string username);
    event AuthSuccess(address indexed userAddress, uint256 indexed timeWindow, uint256 timestamp);
    event AuthFailed(address indexed userAddress, string reason, uint256 timestamp);

    function registerUser(string memory _username, uint256 _seed) external {
        require(!users[msg.sender].isRegistered, "User already registered.");
        require(_seed != 0, "Seed cannot be zero.");
        require(bytes(_username).length > 0, "Username cannot be empty.");

        users[msg.sender] = User({
            username: _username,
            publicKey: msg.sender,
            seed: _seed,
            isRegistered: true
        });

        emit UserRegistered(msg.sender, _username);
    }

    function generateCurrentOTP(address _userAddress) external view returns (uint256, uint256) {
        require(users[_userAddress].isRegistered, "User not registered.");
        
        User memory user = users[_userAddress];
        uint256 currentTimeWindow = block.timestamp / TIME_STEP;
        
        bytes32 hash = keccak256(abi.encodePacked(user.seed, currentTimeWindow));
        uint256 otp = uint256(hash) % 1000000;
        
        return (otp, currentTimeWindow);
    }

    function authenticate(uint256 _submittedOTP) external returns (bool) {
        return authenticateUser(msg.sender, _submittedOTP);
    }

    function authenticateUser(address _userAddress, uint256 _submittedOTP) public returns (bool) {
        require(_userAddress == msg.sender, "Only the listed public key can authenticate.");
        return _authenticate(_userAddress, _submittedOTP);
    }

    function _authenticate(address userAddress, uint256 _submittedOTP) internal returns (bool) {
        require(users[userAddress].isRegistered, "Authentication failed: User profile does not exist.");

        uint256 currentTimeWindow = block.timestamp / TIME_STEP;

        if (usedOTPs[userAddress][currentTimeWindow]) {
            emit AuthFailed(userAddress, "Replay attack detected: OTP already consumed in this window.", block.timestamp);
            return false;
        }

        bytes32 expectedHash = keccak256(abi.encodePacked(users[userAddress].seed, currentTimeWindow));
        uint256 expectedOTP = uint256(expectedHash) % 1000000;

        if (_submittedOTP == expectedOTP) {
            usedOTPs[userAddress][currentTimeWindow] = true;
            emit AuthSuccess(userAddress, currentTimeWindow, block.timestamp);
            return true;
        } else {
            emit AuthFailed(userAddress, "Invalid OTP code provided.", block.timestamp);
            return false;
        }
    }

    function getUser(address _userAddress) external view returns (string memory username, address publicKey) {
        require(users[_userAddress].isRegistered, "User not found.");
        return (users[_userAddress].username, users[_userAddress].publicKey);
    }

    function isUserRegistered(address _userAddress) external view returns (bool) {
        return users[_userAddress].isRegistered;
    }
}