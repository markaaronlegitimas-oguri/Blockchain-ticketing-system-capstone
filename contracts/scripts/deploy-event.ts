import { network } from "hardhat";

// Deploys one event contract and issues its 500 tickets (General 300, Premium 150, VIP 50), in batches.
// Usage (from the contracts folder):
//   EVENT_NAME="PMP Live: Manila Night" EVENT_END="2027-02-01T00:00:00+08:00" \
//   npx hardhat run scripts/deploy-event.ts --network sepolia
async function main() {
  const eventName = process.env.EVENT_NAME;
  const endText = process.env.EVENT_END;
  if (!eventName || !endText) throw new Error("Set EVENT_NAME and EVENT_END (ISO date with +08:00).");
  const eventEnd = Math.floor(new Date(endText).getTime() / 1000);
  if (!Number.isFinite(eventEnd) || eventEnd < Date.now() / 1000) throw new Error("EVENT_END must be a future date.");

  const { ethers } = await network.connect();
  const tiers = [
    { name: "General", price: "0.01", count: 300 },
    { name: "Premium", price: "0.02", count: 150 },
    { name: "VIP", price: "0.03", count: 50 },
  ];
  const maxTickets = tiers.reduce((sum, t) => sum + t.count, 0);

  console.log(`Deploying "${eventName}" (event end ${endText})...`);
  const EventTicket = await ethers.getContractFactory("EventTicket");
  const c = await EventTicket.deploy(
    eventName, maxTickets, eventEnd,
    ethers.parseEther(tiers[0].price), ethers.parseEther(tiers[1].price), ethers.parseEther(tiers[2].price)
  );
  await c.waitForDeployment();
  const address = await c.getAddress();
  console.log(`DEPLOYED: ${address}`);

  for (let tier = 0; tier < tiers.length; tier++) {
    let left = tiers[tier].count;
    while (left > 0) {
      const batch = Math.min(50, left);
      await (await c.issueTickets(tier, batch)).wait();
      left -= batch;
      console.log(`   issued ${batch} ${tiers[tier].name} tickets`);
    }
  }

  const all = await c.getAllTickets();
  const unsold = all.filter((t: any) => Number(t.status) === 0).length;
  console.log(`CHECK: ${all.length} tickets issued, ${unsold} unsold.`);
  console.log(`NEW_CONTRACT_ADDRESS=${address}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
