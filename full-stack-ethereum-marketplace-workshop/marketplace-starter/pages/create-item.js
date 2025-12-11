/* pages/create-item.js - FIXED ID VERSION */
import { useState } from 'react'
import { ethers } from 'ethers'
import { useRouter } from 'next/router'
import Web3Modal from 'web3modal'

import {
  nftaddress, nftmarketaddress
} from '../config'

import NFT from '../artifacts/contracts/NFT.sol/NFT.json'
import Market from '../artifacts/contracts/NFTMarket.sol/NFTMarket.json'

export default function CreateItem() {
  const [formInput, updateFormInput] = useState({ price: '', name: '', description: '', image: '' })
  const router = useRouter()

  async function createSale(url) {
    const web3Modal = new Web3Modal()
    const connection = await web3Modal.connect()
    const provider = new ethers.providers.Web3Provider(connection)    
    const signer = provider.getSigner()

    /* 1. Kuriame NFT */
    console.log("1. Kuriame NFT...")
    let contract = new ethers.Contract(nftaddress, NFT.abi, signer)
    let transaction = await contract.createToken(url)
    let tx = await transaction.wait()
    
    // --- ČIA BUVO KLAIDA, DABAR TAISOME ---
    // Mes paimame tikrąjį ID iš įvykio (Event)
    // Transfer eventas paprastai būna pirmas arba paskutinis.
    // Ieškome evento, kuris turi args
    let event = tx.events.find(e => e.event === "Transfer") || tx.events[0];
    let value = event.args[2]; 
    let tokenId = value.toNumber();
    
    console.log("Tikrasis Token ID:", tokenId)

    /* 2. Approval */
    console.log("2. Approval...")
    let approvalTx = await contract.setApprovalForAll(nftmarketaddress, true);
    await approvalTx.wait();

    /* 3. Market */
    console.log("3. Market...")
    const price = ethers.utils.parseUnits(formInput.price, 'ether')
    contract = new ethers.Contract(nftmarketaddress, Market.abi, signer)
    
    let listingPrice = await contract.getListingPrice()
    listingPrice = listingPrice.toString()

    // Naudojame tikrąjį tokenId kintamąjį
    transaction = await contract.createMarketItem(
        nftaddress, 
        tokenId, 
        price, 
        { value: listingPrice, gasLimit: 5000000 }
    )
    await transaction.wait()
    
    router.push('/')
  }

  async function createMarket() {
    const { name, description, price, image } = formInput
    if (!name || !description || !price || !image) {
        alert("Užpildykite visus laukus!");
        return;
    }
    const url = `${name}|${description}|${image}`;
    try {
      await createSale(url)
    } catch (error) {
      console.log('Error:', error);
      alert("Klaida: " + error.message);
    }  
  }

  return (
    <div className="flex justify-center">
      <div className="w-1/2 flex flex-col pb-12">
        <input 
          placeholder="NFT Pavadinimas"
          className="mt-8 border rounded p-4"
          onChange={e => updateFormInput({ ...formInput, name: e.target.value })}
        />
        <input
          placeholder="Aprašymas"
          className="mt-2 border rounded p-4"
          onChange={e => updateFormInput({ ...formInput, description: e.target.value })}
        />
        <input
          placeholder="Kaina (ETH)"
          className="mt-2 border rounded p-4"
          type="number"
          onChange={e => updateFormInput({ ...formInput, price: e.target.value })}
        />
        <input
          placeholder="Nuotraukos URL (pvz: https://...)"
          className="mt-2 border rounded p-4"
          onChange={e => updateFormInput({ ...formInput, image: e.target.value })}
        />
        { formInput.image && (<img className="rounded mt-4" width="350" src={formInput.image} onError={(e)=>{e.target.style.display='none'}} />) }
        <button onClick={createMarket} className="mt-4 bg-blue-500 text-white rounded p-4 shadow-lg">Create NFT</button>
      </div>
    </div>
  )
}