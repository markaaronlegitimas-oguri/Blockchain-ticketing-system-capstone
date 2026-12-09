import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { Ticket, TicketStatus } from '../../lib/chain/ticketTypes';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../wallet/WalletProvider';

interface TicketDetail {
  dbId?: string;
  onchainTicketId: number;
  eventName: string | null;
  sessionDate: string | null;
  seatLabel: string | null;
  tier: string | null;
  status?: string | null;
  purchaseTx?: string | null;
  contractAddress?: string | null;
  refundPending?: boolean;
}


function mapDbStatus(status?: string | null): TicketStatus {
  switch ((status || '').toLowerCase()) {
    case 'used':
      return TicketStatus.Used;
    case 'cancelled':
      return TicketStatus.Cancelled;
    case 'refunded':
      return TicketStatus.Refunded;
    default:
      return TicketStatus.Sold;
  }
}

export function useMyTickets() {
  const { getContract, account } = useWallet();
  const { accessToken, isAuthenticated } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated && !account) return;
    setLoading(true);
    setError(null);

    try {
      const merged = new Map<string, Ticket>();

      // 1. Load all tickets owned by the logged-in user in Supabase (includes GCash, Maya, QRPh, and MetaMask)
      if (accessToken) {
        const { tickets: details } = await apiRequest<{ tickets: TicketDetail[] }>('/tickets/my-tickets', {
          token: accessToken,
        });
        for (const d of details || []) {
          const key = `${(d.contractAddress || 'default').toLowerCase()}-${d.onchainTicketId}`;
          merged.set(key, {
            id: d.onchainTicketId,
            dbId: d.dbId,
            status: mapDbStatus(d.status),
            tier: d.tier !== null && d.tier !== undefined ? (Number(d.tier) as any) : undefined,
            eventName: d.eventName ?? undefined,
            sessionDate: d.sessionDate ? formatDateTime(d.sessionDate) : undefined,
            seatLabel: d.seatLabel ?? undefined,
            purchaseTx: d.purchaseTx ?? undefined,
            contractAddress: d.contractAddress ?? undefined,
            refundPending: !!d.refundPending,
          });
        }
      }

      // 2. If a MetaMask wallet is connected, refresh the live on-chain status for each event contract
      if (account) {
        const addrs = new Set<string>();
        for (const t of merged.values()) if (t.contractAddress) addrs.add(t.contractAddress);
        const defaultC = getContract(null);
        if (defaultC) addrs.add(defaultC.address);
        for (const addr of addrs) {
          try {
            const c: any = getContract(addr);
            if (!c) continue;
            const ids = await c.getTicketsOwnedBy(account);
            await Promise.all(
              ids.map(async (raw: any) => {
                const id = Number(raw.toString());
                const onchain = await c.getTicket(id);
                const key = `${addr.toLowerCase()}-${id}`;
                const existing = merged.get(key);
                merged.set(key, {
                  ...existing,
                  id,
                  contractAddress: existing?.contractAddress ?? addr,
                  status: Number(onchain.status) as TicketStatus,
                });
              })
            );
          } catch (chainErr) {
            console.warn('Could not read wallet tickets from chain:', addr, chainErr);
          }
        }
      }

      setTickets(Array.from(merged.values()));
    } catch (e: any) {
      setError(e?.message || 'Could not load your tickets');
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [getContract, account, accessToken, isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { tickets, loading, error, refresh };
}
