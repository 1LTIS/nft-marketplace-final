/* pages/my-nfts.js - FINAL FIX FOR RESELL */
import { ethers } from 'ethers'
import { useEffect, useState } from 'react'
import Web3Modal from "web3modal"

// Importuojame adresus
import { nftaddress, nftmarketaddress } from '../config'

import NFT from '../artifacts/contracts/NFT.sol/NFT.json'
import Market from '../artifacts/contracts/NFTMarket.sol/NFTMarket.json'

export default function MyAssets() {
  const [myNFTs, setMyNFTs] = useState([]) 
  const [createdNFTs, setCreatedNFTs] = useState([]) 
  const [loadingState, setLoadingState] = useState('not-loaded')
  const [userAddress, setUserAddress] = useState('') 

  useEffect(() => {
    checkAddress()
    loadAllData()
  }, [])

  async function checkAddress() {
    if (window.ethereum) {
      const provider = new ethers.providers.Web3Provider(window.ethereum)
      const accounts = await provider.listAccounts()
      if (accounts.length > 0) setUserAddress(accounts[0])
      window.ethereum.on('accountsChanged', function (accounts) {
        setUserAddress(accounts[0] || '')
        loadAllData()
      })
    }
  }

  async function loadAllData() {
    const web3Modal = new Web3Modal()
    const connection = await web3Modal.connect()
    const provider = new ethers.providers.Web3Provider(connection)
    const signer = provider.getSigner()
      
    const marketContract = new ethers.Contract(nftmarketaddress, Market.abi, signer)
    const tokenContract = new ethers.Contract(nftaddress, NFT.abi, provider)
    
    // 1. Ką nusipirkau / Turiu (Owned)
    const dataOwned = await marketContract.fetchMyNFTs()
    const itemsOwned = await Promise.all(dataOwned.map(async i => {
      const tokenUri = await tokenContract.tokenURI(i.tokenId)
      let meta = parseURI(tokenUri) 
      let price = ethers.utils.formatUnits(i.price.toString(), 'ether')
      return {
        price,
        itemId: i.itemId.toNumber(), // <--- ČIA BUVO TRŪKUMAS! DABAR PATAISYTA
        tokenId: i.tokenId.toNumber(),
        seller: i.seller,
        owner: i.owner,
        image: meta.image,
        name: meta.name,
      }
    }))

    // 2. Ką sukūriau (Created)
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
      if (!tokenUri || !tokenUri.includes('|')) return { name: "NFT", image: "https://via.placeholder.com/350" };
      const parts = tokenUri.split('|');
      return { name: parts[0], description: parts[1], image: parts[2] }
  }

  // --- RESELL FUNKCIJA ---
  async function resellItem(nft) {
      let price = prompt("Už kiek norite parduoti? (ETH)");
      if (!price) return;

      try {
        const web3Modal = new Web3Modal()
        const connection = await web3Modal.connect()
        const provider = new ethers.providers.Web3Provider(connection)
        const signer = provider.getSigner()
        
        // 1. Approval
        const tokenContract = new ethers.Contract(nftaddress, NFT.abi, signer)
        let approvalTx = await tokenContract.setApprovalForAll(nftmarketaddress, true);
        await approvalTx.wait();

        // 2. Resell
        const marketContract = new ethers.Contract(nftmarketaddress, Market.abi, signer)
        let listingPrice = await marketContract.getListingPrice()
        listingPrice = listingPrice.toString()
        const priceInWei = ethers.utils.parseUnits(price, 'ether')

        // Dabar nft.itemId jau egzistuoja ir funkcija veiks!
        const transaction = await marketContract.resellToken(nftaddress, nft.itemId, priceInWei, { value: listingPrice, gasLimit: 5000000 })
        await transaction.wait()
        
        alert("Įkelta į rinką!");
        loadAllData();
      } catch (error) {
          console.log(error);
          alert("Klaida. Patikrinkite konsolę.");
      }
  }

  async function updatePrice(nft) {
      let newPrice = prompt(`Nauja kaina (ETH):`);
      if (!newPrice) return;
      try {
        const web3Modal = new Web3Modal()
        const connection = await web3Modal.connect()
        const provider = new ethers.providers.Web3Provider(connection)
        const signer = provider.getSigner()
        const contract = new ethers.Contract(nftmarketaddress, Market.abi, signer)
        const priceInWei = ethers.utils.parseUnits(newPrice, 'ether')
        const transaction = await contract.updateMarketItemPrice(nft.itemId, priceInWei, { gasLimit: 5000000 })
        await transaction.wait()
        alert("Kaina atnaujinta!");
        loadAllData();
      } catch (e) { alert("Klaida."); }
  }

  async function cancelListing(nft) {
      if(!confirm("Atšaukti?")) return;
      try {
        const web3Modal = new Web3Modal()
        const connection = await web3Modal.connect()
        const provider = new ethers.providers.Web3Provider(connection)
        const signer = provider.getSigner()
        const contract = new ethers.Contract(nftmarketaddress, Market.abi, signer)
        const transaction = await contract.cancelMarketItem(nftaddress, nft.itemId, { gasLimit: 5000000 })
        await transaction.wait()
        alert("Atšaukta!");
        loadAllData();
      } catch (e) { alert("Klaida."); }
  }

  if (loadingState === 'loaded' && !myNFTs.length && !createdNFTs.length) 
    return (
        <div className="flex justify-center flex-col items-center">
            <div className="w-full p-4 bg-gray-900 text-white flex justify-between items-center shadow-lg mb-6">
                <h2 className="text-xl font-bold text-purple-400">VALDYMO PULTAS</h2>
                <div className="px-4 py-2 bg-gray-700 rounded font-mono">
                    {userAddress ? `👤 ${userAddress.substring(0, 6)}...` : "🔴"}
                </div>
            </div>
            <h1 className="py-10 px-20 text-3xl">Jūs neturite NFT.</h1>
        </div>
    )

  return (
    <div className="flex justify-center flex-col items-center">
      
      <div className="w-full p-4 bg-gray-900 text-white flex justify-between items-center shadow-lg mb-6">
          <h2 className="text-xl font-bold text-purple-400">VALDYMO PULTAS</h2>
          <div className="px-4 py-2 bg-gray-700 rounded-lg font-mono border border-gray-500">
            {userAddress ? 
                `👤 ${userAddress.substring(0, 6)}...${userAddress.substring(38)}` 
                : "🔴 Neprisijungta"}
          </div>
      </div>

      <div className="p-4" style={{width: '100%', maxWidth: '1600px'}}>
        
        {/* 1. TURIMI (OWNED) - Čia gali parduoti */}
        {myNFTs.length > 0 && (
            <div className="mb-10">
              <h2 className="text-2xl py-2 font-bold text-green-600 border-b">Ką aš turiu (Owned)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
              {myNFTs.map((nft, i) => (
                  <div key={i} className="border shadow rounded-xl overflow-hidden">
                      <img src={nft.image} style={{height: '200px', width: '100%', objectFit: 'cover'}}/>
                      <div className="p-4 bg-white">
                          <p className="text-xl font-bold">{nft.name}</p>
                          <p className="text-gray-500">Vertė: {nft.price} ETH</p>
                          
                          {/* RESELL MYGTUKAS */}
                          <button onClick={() => resellItem(nft)} className="mt-2 w-full bg-pink-500 text-white font-bold py-2 rounded hover:bg-pink-600">
                              PARDUOTI IŠ NAUJO
                          </button>
                      </div>
                  </div>
              ))}
              </div>
            </div>
        )}

        {/* 2. ISTORIJA (CREATED/SELLING) */}
        {createdNFTs.length > 0 && (
            <div>
              <h2 className="text-2xl py-2 font-bold text-blue-600 border-b">Istorija (Sukurti/Parduodami)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
              {createdNFTs.map((nft, i) => (
                  <div key={i} className="border shadow rounded-xl overflow-hidden bg-white">
                      <img src={nft.image} style={{height: '200px', width: '100%', objectFit: 'cover'}}/>
                      <div className="p-4">
                          <p className="text-xl font-bold text-black">{nft.name}</p>
                          <p className="text-blue-600 font-bold mt-2">Kaina: {nft.price} ETH</p>
                          
                          {!nft.sold ? (
                              <div className="flex gap-2 mt-4">
                                  <button onClick={() => updatePrice(nft)} className="flex-1 bg-black text-white font-bold py-2 px-2 rounded text-sm hover:bg-gray-800">
                                      Keisti Kainą
                                  </button>
                                  <button onClick={() => cancelListing(nft)} className="flex-1 bg-red-600 text-white font-bold py-2 px-2 rounded text-sm hover:bg-red-800">
                                      Atšaukti
                                  </button>
                              </div>
                          ) : (
                              <div className={`mt-4 p-2 text-center rounded font-bold ${nft.price == "0.0" ? "bg-red-100 text-red-600" : "bg-green-100 text-green-700"}`}>
                                  {nft.price == "0.0" ? "❌ ATŠAUKTA" : "💰 PARDUOTA"}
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