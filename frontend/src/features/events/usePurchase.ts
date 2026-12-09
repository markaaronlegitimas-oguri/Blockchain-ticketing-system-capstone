import { useCallback, useState } from 'react';
import { apiRequest, ApiError } from '../../lib/api';
import { purchaseTicketOnChain } from '../../lib/chain/purchaseTicket';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../wallet/WalletProvider';
import { PaymentMethod } from './PaymentMethodModal';

export interface Notice {
  severity: 'success' | 'error' | 'warning' | 'info';
  text: string;
}

export function usePurchase(onPurchased: () => void) {
  const { accessToken, isAuthenticated } = useAuth();
  const { getContract, isConnected } = useWallet();
  const [buyingTierId, setBuyingTierId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const buy = useCallback(
    async (
      tierId: string,
      method: PaymentMethod = 'metamask',
      referenceNo?: string,
      preferredTicketId?: number,
      contractAddress?: string | null
    ) => {
      setNotice(null);
      if (!isAuthenticated || !accessToken) {
        setNotice({ severity: 'warning', text: 'Please log in first (Log in / Register at the top).' });
        return false;
      }

      if (method === 'metamask' && (!isConnected || !getContract(contractAddress))) {
        setNotice({ severity: 'warning', text: 'Please connect your MetaMask wallet on the Sepolia network first.' });
        return false;
      }

      let txHash: string | null = null;
      setBuyingTierId(tierId);
      try {
        const { booking, tier } = await apiRequest(`/slots/${tierId}/book`, { method: 'POST', token: accessToken });

        let ticket: any;
        if (method === 'metamask') {
          const paid = await purchaseTicketOnChain(getContract(contractAddress)!, Number(tier), preferredTicketId);
          txHash = paid.txHash;
          const verified = await apiRequest('/tickets/verify-purchase', {
            method: 'POST',
            token: accessToken,
            body: { txHash, bookingId: booking.id },
          });
          ticket = verified.ticket;
        } else {
          const fiatRes = await apiRequest('/tickets/fiat-purchase', {
            method: 'POST',
            token: accessToken,
            body: { bookingId: booking.id, paymentMethod: method, referenceNo, preferredTicketId },
          });
          txHash = fiatRes.txHash;
          ticket = fiatRes.ticket;
        }

        await apiRequest(`/bookings/${booking.id}/confirm`, {
          method: 'POST',
          token: accessToken,
          body: { ticketId: ticket.id },
        });

        setNotice({
          severity: 'success',
          text: `Ticket purchased via ${method.toUpperCase()}! Open My tickets to view your entry QR code.`,
        });
        onPurchased();
        return true;
      } catch (e: any) {
        if (e?.code === 4001 || e?.code === 'ACTION_REJECTED') {
          setNotice({ severity: 'info', text: 'Purchase cancelled in MetaMask.' });
        } else if (e instanceof ApiError && e.status === 401) {
          setNotice({ severity: 'warning', text: e.message });
        } else if (txHash) {
          setNotice({
            severity: 'error',
            text: `Payment went through (transaction ${txHash}) but recording it failed: ${e.message}. Do not buy again.`,
          });
        } else {
          setNotice({ severity: 'error', text: e?.reason || e?.message || 'Purchase failed' });
        }
        return false;
      } finally {
        setBuyingTierId(null);
      }
    },
    [accessToken, getContract, isAuthenticated, isConnected, onPurchased]
  );

  return { buy, buyingTierId, notice, clearNotice: () => setNotice(null) };
}
