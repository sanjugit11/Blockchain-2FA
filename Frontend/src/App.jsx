import { useEffect, useState } from 'react'
import { ethers } from 'ethers'
import './App.css'

// Vite exposes env variables prefixed with VITE_ through `import.meta.env`.
// Do NOT use `dotenv` inside client-side React code — that runs in the browser.
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || ''
console.log('Using contract address:', CONTRACT_ADDRESS)
const TIME_STEP_SECONDS = 30

const contractAbi = [
  {
    inputs: [
      { internalType: 'string', name: '_username', type: 'string' },
      { internalType: 'uint256', name: '_seed', type: 'uint256' }
    ],
    name: 'registerUser',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function'
  },
  {
    inputs: [{ internalType: 'address', name: '_userAddress', type: 'address' }],
    name: 'isUserRegistered',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function'
  },
  {
    inputs: [{ internalType: 'address', name: '_userAddress', type: 'address' }],
    name: 'getUser',
    outputs: [
      { internalType: 'string', name: 'username', type: 'string' },
      { internalType: 'address', name: 'publicKey', type: 'address' }
    ],
    stateMutability: 'view',
    type: 'function'
  },
  {
    inputs: [{ internalType: 'address', name: '_userAddress', type: 'address' }],
    name: 'generateCurrentOTP',
    outputs: [
      { internalType: 'uint256', name: '', type: 'uint256' },
      { internalType: 'uint256', name: '', type: 'uint256' }
    ],
    stateMutability: 'view',
    type: 'function'
  },
  {
    inputs: [{ internalType: 'uint256', name: '_submittedOTP', type: 'uint256' }],
    name: 'authenticate',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function'
  }
]

function App() {
  const [account, setAccount] = useState('')
  const [networkName, setNetworkName] = useState('')
  const [statusConsole, setStatusConsole] = useState('Ready to connect your wallet.')
  const [registered, setRegistered] = useState(false)
  const [registeredName, setRegisteredName] = useState('')
  const [usernameInput, setUsernameInput] = useState('')
  const [seedInput, setSeedInput] = useState('')
  const [otpSeedInput, setOtpSeedInput] = useState('')
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false)
  const [generatedOtp, setGeneratedOtp] = useState('')
  const [generatedWindow, setGeneratedWindow] = useState('')
  const [chainOtp, setChainOtp] = useState('')
  const [chainWindow, setChainWindow] = useState('')
  const [authOtpInput, setAuthOtpInput] = useState('')
  const [contract, setContract] = useState(null)

  useEffect(() => {
    if (!window.ethereum) {
      setStatusConsole('MetaMask is required. Install MetaMask and refresh.')
      return
    }

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        setAccount('')
        setStatusConsole('Wallet disconnected.')
        setRegistered(false)
        setRegisteredName('')
        setChainOtp('')
        setChainWindow('')
        return
      }
      setAccount(ethers.getAddress(accounts[0]))
      setStatusConsole('Wallet detected. Ready to connect.')
    }

    const handleChainChanged = () => window.location.reload()

    window.ethereum.on('accountsChanged', handleAccountsChanged)
    window.ethereum.on('chainChanged', handleChainChanged)

    window.ethereum.request({ method: 'eth_accounts' }).then((accounts) => {
      if (accounts.length > 0) {
        setAccount(ethers.getAddress(accounts[0]))
      }
    })

    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
        window.ethereum.removeListener('chainChanged', handleChainChanged)
      }
    }
  }, [])

  useEffect(() => {
    if (!window.ethereum || !account || !CONTRACT_ADDRESS) {
      return
    }

    const provider = new ethers.BrowserProvider(window.ethereum)
    const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, provider)
    setContract(contractInstance)

    provider.getNetwork().then((network) => {
      const networkLabel = network.name || `Chain ${network.chainId}`
      console.log('Connected to network.chainId:', network.chainId)
      setNetworkName(networkLabel)
      const chainIdNum = typeof network.chainId === 'bigint' ? Number(network.chainId) : Number(network.chainId)
      const isSepolia = chainIdNum === 11155111
      setIsCorrectNetwork(isSepolia)
      if (!isSepolia) {
        setStatusConsole(`Connected to ${networkLabel}. Switch MetaMask to Sepolia.`)
      }
    }).catch((error) => {
      console.error(error)
      setStatusConsole('Unable to detect network. Check MetaMask connection.')
    })
  }, [account])

  useEffect(() => {
    if (!contract || !account) {
      return
    }
    refreshRegistration()
  }, [contract, account])

  useEffect(() => {
    if (contract && account && registered) {
      refreshCurrentOtp()
    }
  }, [contract, account, registered])

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask is not installed.')
      }
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
      if (accounts.length > 0) {
        setAccount(ethers.getAddress(accounts[0]))
        setStatusConsole('Wallet connected successfully.')
      }
    } catch (error) {
      setStatusConsole(error?.message || 'Unable to connect wallet.')
    }
  }

  const disconnectWallet = () => {
    setAccount('')
    setContract(null)
    setRegistered(false)
    setRegisteredName('')
    setStatusConsole('Wallet disconnected.')
  }

  const refreshRegistration = async () => {
    try {
      const isRegistered = await contract.isUserRegistered(account)
      setRegistered(isRegistered)
      if (isRegistered) {
        const [name] = await contract.getUser(account)
        setRegisteredName(name)
        setStatusConsole(`Registered as ${name}. Ready for authentication.`)
      } else {
        setRegisteredName('')
        setStatusConsole('Account is not registered yet.')
      }
    } catch (error) {
      setStatusConsole('Could not read registration data from contract.')
    }
  }

  const refreshCurrentOtp = async () => {
    try {
      const [otpBN, windowBN] = await contract.generateCurrentOTP(account)
      setChainOtp(otpBN.toString().padStart(6, '0'))
      setChainWindow(windowBN.toString())
    } catch (error) {
      setStatusConsole('Could not read current OTP from contract.')
    }
  }

  const handleRegister = async (event) => {
    event.preventDefault()

    if (!contract) {
      setStatusConsole('Contract not initialized. Connect MetaMask and ensure you are on Sepolia.')
      return
    }

    if (!usernameInput.trim()) {
      setStatusConsole('Please enter a unique username.')
      return
    }

    if (!seedInput.trim() || isNaN(seedInput) || BigInt(seedInput) <= 0n) {
      setStatusConsole('Please enter a valid numeric seed.')
      return
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum)
      await provider.send('eth_requestAccounts', [])
      const signer = await provider.getSigner(account)
      const contractWithSigner = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer)
      const tx = await contractWithSigner.registerUser(usernameInput.trim(), BigInt(seedInput))
      setStatusConsole('Submitting registration transaction...')
      await tx.wait()
      setStatusConsole('Registration successful. You can now authenticate.')
      setRegistered(true)
      setRegisteredName(usernameInput.trim())
      refreshCurrentOtp()
    } catch (error) {
      console.error(error)
      setStatusConsole(error?.data?.message || error?.reason || error?.message || 'Registration failed.')
    }
  }

  const computeOtp = (seedValue) => {
    try {
      const seedBigInt = BigInt(seedValue)
      const currentWindow = BigInt(Math.floor(Date.now() / 1000 / TIME_STEP_SECONDS))
      const packed = ethers.solidityPacked(['uint256', 'uint256'], [seedBigInt, currentWindow])
      const hash = ethers.keccak256(packed)
      const otp = (BigInt(hash) % 1000000n).toString().padStart(6, '0')
      return { otp, currentWindow: currentWindow.toString() }
    } catch {
      return null
    }
  }

  const handleGenerateOtp = (event) => {
    event.preventDefault()
    const result = computeOtp(otpSeedInput)
    if (!result) {
      setStatusConsole('Enter a valid numeric seed to generate OTP.')
      return
    }
    setGeneratedOtp(result.otp)
    setGeneratedWindow(result.currentWindow)
    setStatusConsole('OTP generated locally for the current time window.')
  }

  const handleAuthenticate = async (event) => {
    event.preventDefault()

    if (!authOtpInput.trim()) {
      setStatusConsole('Please enter the OTP to authenticate.')
      return
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum)
      await provider.send('eth_requestAccounts', [])
      const signer = await provider.getSigner(account)
      const contractWithSigner = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer)
      const tx = await contractWithSigner.authenticate(BigInt(authOtpInput.trim()))
      setStatusConsole('Submitting authentication transaction...')
      const receipt = await tx.wait()
      if (receipt.status === 1) {
        setStatusConsole('Authentication succeeded. Replay protection enforced for this time window.')
      } else {
        setStatusConsole('Authentication transaction reverted.')
      }
      refreshCurrentOtp()
    } catch (error) {
      setStatusConsole(error?.data?.message || error?.reason || error?.message || 'Authentication failed.')
    }
  }

  // compute disabled state and human-friendly reason for the Register button
  const registerDisabled = !account || !CONTRACT_ADDRESS || !contract || registered || !isCorrectNetwork
  let registerDisabledReason = null
  if (!account) registerDisabledReason = 'Connect your MetaMask wallet.'
  else if (!CONTRACT_ADDRESS) registerDisabledReason = 'Contract address not configured. Set VITE_CONTRACT_ADDRESS in Frontend/.env.'
  else if (!isCorrectNetwork) registerDisabledReason = 'Switch MetaMask to Sepolia network.'
  else if (!contract) registerDisabledReason = 'Waiting for contract initialization.'
  else if (registered) registerDisabledReason = 'This account is already registered.'

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <p className="eyebrow">Decentralized 2FA</p>
          <h1>Blockchain Two-Factor Authentication</h1>
          <p className="subtitle">
            Register your account, generate OTPs from your seed, and authenticate with
            MetaMask.
          </p>
        </div>

        <div className="wallet-panel">
          <div className="wallet-card">
            <span className="label">Wallet</span>
            <strong>{account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Disconnected'}</strong>
            <span className="network">{networkName || 'No network yet'}</span>
          </div>
          <button
            className="button primary"
            type="button"
            onClick={account ? disconnectWallet : connectWallet}
          >
            {account ? 'Disconnect' : 'Connect Wallet'}
          </button>
        </div>
      </header>

      <section className="status-card">
        <div>
          <h2>Runtime status</h2>
          <p>{statusConsole}</p>
        </div>
        <div className="contract-meta">
          <p>
            <span className="meta-label">Contract Address :- </span>
            {CONTRACT_ADDRESS || 'Set VITE_CONTRACT_ADDRESS in Frontend/.env'}
          </p>
        </div>
      </section>

      <div className="grid">
        <section className="card">
          <h2>User registration</h2>
          <p>Register with a username and seed. The public key is taken from MetaMask.</p>
          <form onSubmit={handleRegister} className="form-grid">
            <label>
              Username
              <input
                value={usernameInput}
                onChange={(event) => setUsernameInput(event.target.value)}
                placeholder="Unique username"
              />
            </label>
            <label>
              Seed
              <input
                value={seedInput}
                onChange={(event) => setSeedInput(event.target.value)}
                placeholder="Numeric seed"
              />
            </label>
            <button className="button primary" type="submit" disabled={registerDisabled}>
              Register
            </button>
            {registerDisabledReason && (
              <div className="info-line" style={{ color: '#c44d4d', marginTop: '8px' }}>{registerDisabledReason}</div>
            )}
          </form>
          <div className="info-line">
            {registered ? `Registered as ${registeredName}` : 'No registered profile for this account.'}
          </div>
        </section>

        <section className="card">
          <h2>OTP generation</h2>
          <p>Generate a one-time password from your seed and the current time window.</p>
          <form onSubmit={handleGenerateOtp} className="form-grid">
            <label>
              OTP seed
              <input
                value={otpSeedInput}
                onChange={(event) => setOtpSeedInput(event.target.value)}
                placeholder="Same seed used to register"
              />
            </label>
            <button className="button primary" type="submit">
              Generate OTP
            </button>
          </form>
          {generatedOtp && (
            <div className="otp-box">
              <span>{generatedOtp}</span>
              <small>Local time window: {generatedWindow}</small>
            </div>
          )}
          {chainOtp && (
            <div className="otp-box secondary">
              <span>{chainOtp}</span>
              <small>On-chain time window: {chainWindow}</small>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Authentication</h2>
          <p>Submit the current OTP. The contract validates the time window and prevents replay attacks.</p>
          <form onSubmit={handleAuthenticate} className="form-grid">
            <label>
              OTP code
              <input
                value={authOtpInput}
                onChange={(event) => setAuthOtpInput(event.target.value)}
                placeholder="Enter current OTP"
              />
            </label>
            <button className="button primary" type="submit" disabled={!account || !CONTRACT_ADDRESS || !contract || !isCorrectNetwork}>
              Authenticate
            </button>
          </form>
          <div className="info-line">
            {registered ? 'Your OTP will be validated on-chain.' : 'Register first to authenticate.'}
          </div>
        </section>
      </div>
    </div>
  )
}

export default App
