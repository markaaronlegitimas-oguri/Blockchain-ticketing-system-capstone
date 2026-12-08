import { ethers } from 'ethers';
import { TicketStatus } from './ticketTypes';

// A seat is on sale when it was never sold, or when its owner cancelled it.
const isForSale = (t: any) =>
  Number(t.status) === TicketStatus.Unsold || Number(t.status) === TicketStatus.Cancelled;

export interface PurchaseResult {
  txHash: string;
  ticketId: number;
}

export async function purchaseTicketOnChain(
  contract: ethers.Contract,
  tier: number,
  preferredTicketId?: number
): Promise<PurchaseResult> {
  const prices = await contract.getTierPrices();
  const price = prices[tier];
  const all = await contract.getAllTickets();

  if (preferredTicketId !== undefined && preferredTicketId !== null) {
    const target = all.find(
      (t: any) =>
        Number(t.id.toString()) === Number(preferredTicketId) &&
        isForSale(t) &&
        Number(t.tier) === tier
    );
    if (!target) {
      throw new Error('The selected seat is no longer available. Please pick another seat.');
    }
    const tx = await contract.purchaseTicket(preferredTicketId, { value: price });
    await tx.wait();
    return { txHash: tx.hash, ticketId: preferredTicketId };
  }

  const available: number[] = all
    .filter((t: any) => isForSale(t) && Number(t.tier) === tier)
    .map((t: any) => Number(t.id.toString()));

  if (available.length === 0) {
    throw new Error('Sold out: no tickets are available in this tier');
  }

  let lastError: unknown = null;
  for (const ticketId of available) {
    try {
      const tx = await contract.purchaseTicket(ticketId, { value: price });
      await tx.wait();
      return { txHash: tx.hash, ticketId };
    } catch (err: any) {
      if (err?.code === 4001 || err?.code === 'ACTION_REJECTED') throw err;
      const t = await contract.getTicket(ticketId);
      if (isForSale(t)) throw err;
      lastError = err;
    }
  }
  throw lastError ?? new Error('Could not purchase a ticket');
}
