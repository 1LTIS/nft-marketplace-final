/* pages/my-nfts.js - FINAL VERSION (BLACK BUTTONS) */
import { ethers } from 'ethers'
import { useEffect, useState } from 'react'
import Web3Modal from "web3modal"

import NFT from '../artifacts/contracts/NFT.sol/NFT.json'
import Market from '../artifacts/contracts/NFTMarket.sol/NFTMarket.json'

export default function MyAssets() {
  const [myNFTs, setMyNFTs] = useState([]) 
  const [createdNFTs, setCreatedNFTs] = useState([]) 
  const [loadingState, setLoadingState] = useState('not-loaded')
  const [userAddress, setUserAddress] = useState('') 

  /* --- 1. ĮRAŠYK SAVO ADRESUS ČIA --- */
  const marketAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; 
  const nftAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; 
  /* ---------------------------------- */

  useEffect(() => {
    checkAddress()
    loadAllData()
  }, [])

  async function checkAddress() {
    if (window.ethereum) {
      const provider = new ethers.providers.Web3Provider(window.ethereum)
      const accounts = await provider.listAccounts()
      if (accounts.length > 0) setUserAddress(accounts[0])
    }
  }

  async function loadAllData() {
    const web3Modal = new Web3Modal()
    const connection = await web3Modal.connect()
    const provider = new ethers.providers.Web3Provider(connection)
    const signer = provider.getSigner()
      
    const marketContract = new ethers.Contract(marketAddress, Market.abi, signer)
    const tokenContract = new ethers.Contract(nftAddress, NFT.abi, provider)
    
    // 1. Ką nusipirkau
    const dataOwned = await marketContract.fetchMyNFTs()
    const itemsOwned = await Promise.all(dataOwned.map(async i => {
      const tokenUri = await tokenContract.tokenURI(i.tokenId)
      let meta = parseURI(tokenUri) 
      let price = ethers.utils.formatUnits(i.price.toString(), 'ether')
      return {
        price,
        tokenId: i.tokenId.toNumber(),
        seller: i.seller,
        owner: i.owner,
        image: meta.image,
        name: meta.name,
      }
    }))

    // 2. Ką sukūriau
    const dataCreated = await marketContract.fetchItemsCreated()
    const itemsCreated = await Promise.all(dataCreated.map(async i => {
      const tokenUri = await tokenContract.tokenURI(i.tokenId)
      let meta = parseURI(tokenUri) 
      let price = ethers.utils.formatUnits(i.price.toString(), 'ether')
      return {
        price,
        itemId: i.itemId.toNumber(),
        tokenId: i.tokenId.toNumber(),
        seller: i.seller,
        owner: i.owner,
        image: meta.image,
        name: meta.name,
        description: meta.description,
        sold: i.sold
      }
    }))

    setMyNFTs(itemsOwned)
    setCreatedNFTs(itemsCreated)
    setLoadingState('loaded') 
  }

  function parseURI(tokenUri) {
      if (!tokenUri) return { name: "NFT", image: "https://via.placeholder.com/350" };
      if (tokenUri.includes('|')) {
          const parts = tokenUri.split('|');
          return { name: parts[0], description: parts[1], image: parts[2] }
      }
      return { name: "NFT", image: "https://via.placeholder.com/350" }
  }

  async function updatePrice(nft) {
      let newPrice = prompt(`Įveskite naują kainą (ETH):`);
      if (!newPrice) return;
      try {
        const web3Modal = new Web3Modal()
        const connection = await web3Modal.connect()
        const provider = new ethers.providers.Web3Provider(connection)
        const signer = provider.getSigner()
        const contract = new ethers.Contract(marketAddress, Market.abi, signer)
        const priceInWei = ethers.utils.parseUnits(newPrice, 'ether')
        const transaction = await contract.updateMarketItemPrice(nft.itemId, priceInWei, { gasLimit: 5000000 })
        await transaction.wait()
        alert("Kaina atnaujinta!");
        loadAllData();
      } catch (error) {
          console.log(error);
          alert("Klaida.");
      }
  }

  async function cancelListing(nft) {
      if(!confirm("Ar tikrai norite atšaukti pardavimą?")) return;
      try {
        const web3Modal = new Web3Modal()
        const connection = await web3Modal.connect()
        const provider = new ethers.providers.Web3Provider(connection)
        const signer = provider.getSigner()
        const contract = new ethers.Contract(marketAddress, Market.abi, signer)
        const transaction = await contract.cancelMarketItem(nftAddress, nft.itemId, { gasLimit: 5000000 })
        await transaction.wait()
        alert("Atšaukta!");
        loadAllData();
      } catch (error) {
          console.log(error);
          alert("Klaida atšaukiant.");
      }
  }

  if (loadingState === 'loaded' && !myNFTs.length && !createdNFTs.length) 
    return (
        <div className="p-10 text-center">
            <h1 className="text-3xl">Jūs neturite NFT.</h1>
            <p>Adresas: {userAddress}</p>
        </div>
    )

  return (
    <div className="flex justify-center flex-col items-center">
      
      {/* ADRESO JUOSTA */}
      <div className="w-full p-4 bg-black text-white flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">MANO VALDYMO PULTAS</h2>
          <div className="px-4 py-2 bg-gray-800 rounded font-mono border border-gray-600">
            {userAddress ? `👤 ${userAddress.substring(0, 6)}...` : "🔴"}
          </div>
      </div>

      <div className="p-4" style={{width: '100%', maxWidth: '1600px'}}>
        
        {/* NUSIPIRKTI */}
        {myNFTs.length > 0 && (
            <div className="mb-10">
              <h2 className="text-2xl py-2 font-bold text-green-600 border-b">Ką aš turiu (Owned)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
              {myNFTs.map((nft, i) => (
                  <div key={i} className="border shadow rounded-xl overflow-hidden">
                      <img src={nft.image} style={{height: '200px', width: '100%', objectFit: 'cover'}}/>
                      <div className="p-4 bg-gray-100">
                          <p className="text-xl font-bold">{nft.name}</p>
                          <p className="text-gray-500 text-sm">Nusipirkta už: {nft.price} ETH</p>
                      </div>
                  </div>
              ))}
              </div>
            </div>
        )}

        {/* PARDUODAMI */}
        {createdNFTs.length > 0 && (
            <div>
              <h2 className="text-2xl py-2 font-bold text-blue-600 border-b">Ką aš parduodu (Selling)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
              {createdNFTs.map((nft, i) => (
                  <div key={i} className="border shadow rounded-xl overflow-hidden bg-white">
                      <img src={nft.image} style={{height: '200px', width: '100%', objectFit: 'cover'}}/>
                      <div className="p-4">
                          <p className="text-xl font-bold text-black">{nft.name}</p>
                          <p className="text-blue-600 font-bold mt-2">Kaina: {nft.price} ETH</p>
                          
                          {/* ČIA TURI BŪTI 2 MYGTUKAI */}
                          {!nft.sold ? (
                              <div className="flex gap-2 mt-4">
                                  <button onClick={() => updatePrice(nft)} className="flex-1 bg-black text-white font-bold py-2 px-2 rounded text-sm hover:bg-gray-800">
                                      Keisti Kainą
                                  </button>
                                  <button onClick={() => cancelListing(nft)} className="flex-1 bg-gray-600 text-white font-bold py-2 px-2 rounded text-sm hover:bg-gray-800">
                                      Atšaukti
                                  </button>
                              </div>
                          ) : (
                              <div className="mt-4 p-2 bg-gray-300 text-center rounded font-bold text-gray-600">
                                  Parduota
                              </div>
                          )}
                      </div>
                  </div>
              ))}
              </div>
            </div>
        )}
      </div>
    </div>
  )
}