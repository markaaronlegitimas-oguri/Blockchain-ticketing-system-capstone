// relayerContract.js
// Returns the EventTicket contract of ONE event, signed by the relayer (organizer) wallet.
const { ethers } = require('ethers');
require('dotenv').config();
const contractJson = require('./EventTicket.json');

const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
const relayer = new ethers.Wallet(process.env.SEPOLIA_PRIVATE_KEY, provider);

function getEventContract(address) {
  const target = address || process.env.CONTRACT_ADDRESS;
  return new ethers.Contract(target, contractJson.abi, relayer);
}

module.exports = { relayer, getEventContract };
