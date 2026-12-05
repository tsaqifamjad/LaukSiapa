import type { Bill } from './types'

export function createDemoMamakBill(): Bill {
  return {
    restaurantName: 'Restoran Nasi Kandar Hameed Pelita',
    date: '2026-12-05',
    items: [
      { id: 'demo-1', name: 'Nasi Kandar Ayam Madu', quantity: 2, unitPrice: 12.5 },
      { id: 'demo-2', name: 'Teh Tarik Ais', quantity: 3, unitPrice: 2.8 },
      { id: 'demo-3', name: 'Telur Dadar', quantity: 1, unitPrice: 3.5 },
      { id: 'demo-4', name: 'Kangkung Belacan', quantity: 1, unitPrice: 6.0 },
    ],
    // 2×12.50 + 3×2.80 + 3.50 + 6.00 = 40.90
    subtotal: 40.9,
    discount: 0,
    serviceCharge: 10,
    sst: 6,
    serviceChargeMode: 'percent',
    sstMode: 'percent',
    rounding: 0,
  }
}
