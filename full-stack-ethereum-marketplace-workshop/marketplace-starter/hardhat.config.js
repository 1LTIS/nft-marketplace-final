require("@nomiclabs/hardhat-waffle");

module.exports = {
  solidity: "0.8.3",
  paths: {
    artifacts: './artifacts',
  },
  networks: {
    hardhat: {
      chainId: 1337,
      initialBaseFeePerGas: 0 // Panaikina base fee problemas
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 1337
    }
  }
};