import type { PendingReading } from '../models/PendingReading';

export interface ClientPendingBillGroup {
  cadastralKey: string;
  address: string;
  rate: string;
  clientName: string;
  clientId: string;
  bills: PendingReading[];
  totalGeneral: number;
  totalEpaa: number;
  totalTrash: number;
  totalImprovements: number;
  totalToPay: number;
}

/**
 * Pure domain service: groups pending readings by cadastral key and aggregates
 * their billing totals.
 */
export function groupPendingReadingsByCadastralKey(
  pendingReadings: PendingReading[]
): ClientPendingBillGroup[] {
  const groups = new Map<string, ClientPendingBillGroup>();

  pendingReadings.forEach((bill) => {
    const key = bill.cadastralKey || 'NO_KEY';
    if (!groups.has(key)) {
      groups.set(key, {
        cadastralKey: bill.cadastralKey,
        address: bill.address || 'Sin dirección',
        rate: bill.rate || 'RESIDENCIAL',
        clientName: `${bill.name || ''} ${bill.lastName || ''}`.trim(),
        clientId: bill.cardId,
        bills: [],
        totalGeneral: 0,
        totalEpaa: 0,
        totalTrash: 0,
        totalImprovements: 0,
        totalToPay: 0
      });
    }

    const group = groups.get(key)!;
    group.bills.push(bill);

    group.totalGeneral += Number(bill.total) || 0;
    group.totalEpaa += Number(bill.totalEpaaValue) || 0;
    group.totalTrash += Number(bill.totalTrashRate) || 0;
    group.totalImprovements += 0;
    group.totalToPay += Number(bill.adjustedTotal) || 0;
  });

  return Array.from(groups.values());
}
