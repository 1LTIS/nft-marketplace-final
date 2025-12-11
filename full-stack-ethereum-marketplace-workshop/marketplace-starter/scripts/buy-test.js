const hre = require("hardhat");

async function main() {
  /* ------------------------------------------------ */
  /* ĮRAŠYK SAVO ADRESUS ČIA (IŠ DEPLOY TERMINALO)    */
  /* ------------------------------------------------ */
  const nftMarketAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const nftAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  /* ------------------------------------------------ */

  // Gauname prisijungimus (0 = pardavėjas, 1 = pirkėjas)
  const [seller, buyer] = await hre.ethers.getSigners();

  console.log("Pardavėjas:", seller.address);
  console.log("Pirkėjas:", buyer.address);

  // Prisijungiame prie kontraktų
  const Market = await hre.ethers.getContractFactory("NFTMarket");
  const marketContract = Market.attach(nftMarketAddress);

  // 1. Patikriname, ar yra prekių
  const items = await marketContract.fetchMarketItems();
  console.log("Rinkoje rasta prekių:", items.length);

  if (items.length === 0) {
    console.log("KLAIDA: Rinkoje nėra prekių! Pirmiausia sukurk NFT per naršyklę.");
    return;
  }

  // Paimame pirmą prekę
  const itemToBuy = items[0];
  const itemId = itemToBuy.itemId;
  const price = itemToBuy.price;

  console.log(`Bandoma pirkti Prekę ID: ${itemId}, Kaina: ${hre.ethers.utils.formatEther(price)} ETH`);

  // 2. Pirkimo veiksmas (Buyer perka iš Seller)
  // connect(buyer) reiškia, kad veiksmą atlieka antrasis accountas
  const transaction = await marketContract.connect(buyer).createMarketSale(
      nftAddress, 
      itemId, 
      { value: price }
  );
  
  await transaction.wait();

  console.log("------------------------------------------------");
  console.log("🎉 SĖKMĖ! Pirkimas įvyko sėkmingai.");
  console.log("Pinigai pervesti, NFT savininkas pasikeitė.");
  console.log("------------------------------------------------");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });