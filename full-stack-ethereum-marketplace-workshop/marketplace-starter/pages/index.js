/* pages/index.js - SU APSAUGA NUO PIRKIMO IŠ SAVĘS */
import { ethers } from 'ethers'
import { useEffect, useState } from 'react'
import Web3Modal from "web3modal"

import { nftaddress, nftmarketaddress } from '../config'

import NFT from '../artifacts/contracts/NFT.sol/NFT.json'
import Market from '../artifacts/contracts/NFTMarket.sol/NFTMarket.json'

export default function Home() {
  const [nfts, setNfts] = useState([])
  const [loadingState, setLoadingState] = useState('not-loaded')
  const [userAddress, setUserAddress] = useState('') 

  useEffect(() => {
    checkAddress()
    loadNFTs()
  }, [])

  // --- SVARBU: GAUTI VARTOTOJO ADRESĄ ---
  async function checkAddress() {
    if (window.ethereum) {
      const provider = new ethers.providers.Web3Provider(window.ethereum)
      const accounts = await provider.listAccounts()
      if (accounts.length > 0) {
        setUserAddress(accounts[0].toLowerCase()) // Konvertuojame į mažąsias raides palyginimui
      }
      
      window.ethereum.on('accountsChanged', function (accounts) {
        if(accounts.length > 0) setUserAddress(accounts[0].toLowerCase())
        else setUserAddress('')
        loadNFTs()
      })
    }
  }

  async function loadNFTs() {
    const provider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545")
    const marketContract = new ethers.Contract(nftmarketaddress, Market.abi, provider)
    const tokenContract = new ethers.Contract(nftaddress, NFT.abi, provider)
    
    try {
      const data = await marketContract.fetchMarketItems()
      
      const items = await Promise.all(data.map(async i => {
        try {
            const tokenUri = await tokenContract.tokenURI(i.tokenId)
            let name, description, image;
            if (tokenUri.includes('|')) {
                const parts = tokenUri.split('|');
                name = parts[0];
                description = parts[1];
                image = parts[2];
            } else {
                name = "NFT #" + i.tokenId.toNumber();
                description = "Senas formatas";
                image = "https://via.placeholder.com/350";
            }

            let price = ethers.utils.formatUnits(i.price.toString(), 'ether')
            return {
                price,
                itemId: i.itemId.toNumber(),
                tokenId: i.tokenId.toNumber(),
                seller: i.seller.toLowerCase(), // Konvertuojame į mažąsias raides
                owner: i.owner.toLowerCase(),
                image: image,
                name: name,
                description: description
            }
        } catch(e) {
            return null
        }
      }))
      setNfts(items.filter(i => i))
      setLoadingState('loaded') 
    } catch (error) {
      console.log("Klaida:", error);
      setLoadingState('loaded') 
    }
  }

  async function buyNft(nft) {
    const web3Modal = new Web3Modal()
    const connection = await web3Modal.connect()
    const provider = new ethers.providers.Web3Provider(connection)
    const signer = provider.getSigner()
    const contract = new ethers.Contract(nftmarketaddress, Market.abi, signer)

    const price = ethers.utils.parseUnits(nft.price.toString(), 'ether')
    const transaction = await contract.createMarketSale(nftaddress, nft.itemId, { value: price, gasLimit: 5000000 })
    await transaction.wait()
    loadNFTs()
  }

  return (
    <div className="flex justify-center flex-col items-center">
      
      {/* ADRESO JUOSTA */}
      <div className="w-full p-4 bg-gray-800 text-white flex justify-between items-center shadow-lg mb-6">
          <h2 className="text-xl font-bold">🏠 Home Page</h2>
          <div className="px-4 py-2 bg-blue-600 rounded-lg font-mono border border-blue-400">
            {userAddress ? 
                `🟢 Prisijungta: ${userAddress.substring(0, 6)}...${userAddress.substring(38)}` 
                : "🔴 Neprisijungta (Įdiekite MetaMask)"}
          </div>
      </div>

      <div className="px-4" style={{ maxWidth: '1600px' }}>
        {loadingState === 'loaded' && !nfts.length ? (
            <h1 className="text-3xl text-gray-500">Šiuo metu niekas nieko neparduoda... Sukurk pirmas!</h1>
        ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
            {
                nfts.map((nft, i) => (
                <div key={i} className="border shadow rounded-xl overflow-hidden bg-white">
                    <img src={nft.image} style={{ height: '200px', width: '100%', objectFit: 'cover' }} />
                    <div className="p-4">
                    <p className="text-2xl font-semibold">{nft.name}</p>
                    <div className="overflow-hidden h-16">
                        <p className="text-gray-400">{nft.description}</p>
                    </div>
                    </div>
                    <div className="p-4 bg-black">
                    <p className="text-2xl mb-4 font-bold text-white">{nft.price} ETH</p>
                    
                    {/* --- APSAUGA NUO PIRKIMO IŠ SAVĘS --- */}
                    {userAddress === nft.seller ? (
                        <button className="w-full bg-gray-500 text-white font-bold py-2 px-12 rounded cursor-not-allowed">
                            Jūs parduodate šį NFT
                        </button>
                    ) : (
                        <button className="w-full bg-pink-500 text-white font-bold py-2 px-12 rounded hover:bg-pink-700" onClick={() => buyNft(nft)}>
                            Buy
                        </button>
                    )}
                    {/* ------------------------------------ */}

                    </div>
                </div>
                ))
            }
            </div>
        )}
      </div>
    </div>
  )
}