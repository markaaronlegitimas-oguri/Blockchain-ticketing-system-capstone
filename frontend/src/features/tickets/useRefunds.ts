import { useCallback, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../wallet/WalletProvider';
import type { Notice } from '../events/usePurchase';

type TxLike = { hash: string; wait: () => Promise<unknown> };

/** Cancel / refund / withdraw actions on the smart contract, mirrored in the database. */
export function useRefunds(contractAddress?: string | null, onDone?: () => void) {
  const { accessToken } = useAuth();
  const { getContract } = useWallet();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const run = useCallback(
    async (send: (c: any) => Promise<TxLike>, syncPath: string | null, successText: string) => {
      setNotice(null);
      const c: any = getContract(contractAddress);
      if (!c || !accessToken) {
        setNotice({ severity: 'warning', text: 'Please log in and connect your wallet on the Sepolia network first.' });
        return;
      }
      let txHash: string | null = null;
      setBusy(true);
      try {
        const tx = await send(c);
        txHash = tx.hash;
        await tx.wait();
        if (syncPath) {
          // The chain action is final. Retry the database update a few times before giving up.
          let lastErr: any = null;
          for (let i = 0; i < 4; i++) {
            try {
              await apiRequest(syncPath, { method: 'POST', token: accessToken, body: { txHash } });
              lastErr = null;
              break;
            } catch (err: any) {
              lastErr = err;
              await new Promise((r) => setTimeout(r, 2500));
            }
          }
          if (lastErr) throw lastErr;
        }
        setNotice({ severity: 'success', text: successText });
        onDone?.();
      } catch (e: any) {
        if (e?.code === 4001 || e?.code === 'ACTION_REJECTED') {
          setNotice({ severity: 'info', text: 'Cancelled in MetaMask.' });
        } else if (txHash) {
          setNotice({
            severity: 'error',
            text: `Your action was confirmed on the blockchain (${txHash}), but the system could not update its record yet (${e?.message}). Refresh the page in a minute; if the ticket still shows as active, send this transaction hash to the organizer.`,
          });
        } else {
          setNotice({ severity: 'error', text: e?.reason || e?.data?.message || e?.message || 'The action failed' });
        }
      } finally {
        setBusy(false);
      }
    },
    [accessToken, getContract, contractAddress, onDone]
  );

  return {
    busy,
    notice,
    clearNotice: () => setNotice(null),
    claimRefund: (ticketId: number) =>
      run((c) => c.claimEventRefund(ticketId), '/tickets/sync-refund', 'Refund claimed. The ticket price was returned to your wallet.'),
    cancelTicket: (ticketId: number) =>
      run((c) => c.cancelTicket(ticketId), '/tickets/sync-refund', 'Ticket cancelled. The ticket price was returned to your wallet.'),
    cancelEvent: () =>
      run((c) => c.cancelEvent(), '/tickets/sync-event-cancel', 'Event cancelled. Ticket holders were notified and can claim refunds.'),
    withdrawProceeds: () =>
      run((c) => c.withdrawProceeds(), null, 'Proceeds withdrawn to the organizer wallet.'),
  };
}