/* pages/_app.js - FINAL VERSION (Link to /my-nfts) */
import '../styles/globals.css'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { ethers } from 'ethers'

function MyApp({ Component, pageProps }) {
  const [userAddress, setUserAddress] = useState('Kraunama...')

  useEffect(() => {
    checkAddress()
  }, [])

  async function checkAddress() {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum)
        // Prašome leidimo matyti adresus
        const accounts = await provider.send("eth_requestAccounts", []);
        
        if (accounts.length > 0) {
          setUserAddress(accounts[0])
        } else {
          setUserAddress('Neprisijungta')
        }
        
        window.ethereum.on('accountsChanged', function (accounts) {
            if (accounts.length > 0) {
                setUserAddress(accounts[0])
            } else {
                setUserAddress('Neprisijungta')
            }
        })
      } catch (error) {
        console.log("Klaida:", error)
        setUserAddress('Klaida')
      }
    } else {
        setUserAddress('Nėra MetaMask')
    }
  }

  // Adreso trumpinimas vaizdavimui
  const formatAddress = (addr) => {
      if (!addr || addr.length < 10) return addr;
      return `${addr.substring(0, 6)}...${addr.substring(38)}`;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* NAVIGACIJOS JUOSTA */}
      <nav className="bg-white shadow-md border-b border-gray-200 p-4">
        <div className="container mx-auto flex flex-wrap justify-between items-center">
          
          <p className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-pink-500">
            NFT Rinka
          </p>

          <div className="flex items-center mt-4 sm:mt-0">
            <Link href="/"><a className="mr-6 text-gray-700 font-bold hover:text-pink-500 text-xl">Home</a></Link>
            <Link href="/create-item"><a className="mr-6 text-gray-700 font-bold hover:text-pink-500 text-xl">Create</a></Link>
            
            {/* --- NUORODA Į MY NFTS --- */}
            <Link href="/my-nfts"><a className="mr-6 text-gray-700 font-bold hover:text-pink-500 text-xl">My NFTs</a></Link>
            {/* ------------------------- */}
          </div>
          
          {/* ADRESO BURBULAS */}
          <div className="mt-4 sm:mt-0">
              <div className={`px-4 py-2 rounded-full font-mono font-bold text-sm border-2 ${userAddress.startsWith('0x') ? 'bg-green-100 border-green-500 text-green-800' : 'bg-red-100 border-red-500 text-red-800'}`}>
                {userAddress.startsWith('0x') ? '🟢 ' : '🔴 '}
                {formatAddress(userAddress)}
              </div>
          </div>

        </div>
      </nav>
      
      <div className="container mx-auto py-6">
        <Component {...pageProps} />
      </div>
    </div>
  )
}

export default MyApp